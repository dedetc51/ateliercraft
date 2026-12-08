use crate::{Error, Project, FORMAT_VERSION};
use serde::{Deserialize, Serialize};
use std::{
    fs::File,
    io::{Read, Write},
    path::Path,
};
use zip::{write::SimpleFileOptions, ZipArchive, ZipWriter};
const MAX_BYTES: u64 = 4 * 1024 * 1024;

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Manifest {
    format_version: u32,
    app_version: String,
    project_id: uuid::Uuid,
    created_at: u64,
    modified_at: u64,
}

/// Atomically replaces the destination only after a complete, synced archive exists.
pub fn save(path: &Path, project: &Project) -> Result<(), Error> {
    project.validate()?;
    if path.extension().and_then(|v| v.to_str()) != Some("ateliercraft") {
        return Err(Error::Invalid(
            "L’extension du projet doit être .ateliercraft.".into(),
        ));
    }
    let manifest = Manifest {
        format_version: FORMAT_VERSION,
        app_version: env!("CARGO_PKG_VERSION").into(),
        project_id: project.id,
        created_at: project.created_at,
        modified_at: project.modified_at,
    };
    let project_bytes = serde_json::to_vec(project)?;
    let manifest_bytes = serde_json::to_vec(&manifest)?;
    if (project_bytes.len() + manifest_bytes.len()) as u64 > MAX_BYTES {
        return Err(Error::Invalid("Projet trop volumineux.".into()));
    }
    let parent = path
        .parent()
        .filter(|v| !v.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    let mut temporary = tempfile::NamedTempFile::new_in(parent)?;
    {
        let mut archive = ZipWriter::new(temporary.as_file_mut());
        let options =
            SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
        archive.start_file("manifest.json", options)?;
        archive.write_all(&manifest_bytes)?;
        archive.start_file("project.json", options)?;
        archive.write_all(&project_bytes)?;
        archive.finish()?;
    }
    temporary.as_file().sync_all()?;
    backup_legacy(path, parent)?;
    temporary
        .persist(path)
        .map_err(|err| Error::Io(err.error))?;
    #[cfg(unix)]
    File::open(parent)?.sync_all()?;
    Ok(())
}

// Preserve a valid v1 archive before the first replacement with the expanded v2 model.
fn backup_legacy(path: &Path, parent: &Path) -> Result<(), Error> {
    if !path.exists() || std::fs::metadata(path)?.len() > MAX_BYTES {
        return Ok(());
    }
    let mut archive = match ZipArchive::new(File::open(path)?) {
        Ok(archive) => archive,
        Err(_) => return Ok(()),
    };
    let manifest = match archive.by_name("manifest.json") {
        Ok(entry) => entry,
        Err(_) => return Ok(()),
    };
    let mut bytes = Vec::new();
    manifest.take(65537).read_to_end(&mut bytes)?;
    if bytes.len() > 65536 {
        return Ok(());
    }
    let is_legacy = serde_json::from_slice::<Manifest>(&bytes)
        .is_ok_and(|manifest| manifest.format_version == 1);
    if !is_legacy || load(path).is_err() {
        return Ok(());
    }
    let mut name = path
        .file_name()
        .ok_or_else(|| Error::Invalid("Nom de projet invalide.".into()))?
        .to_os_string();
    name.push(format!(".v1-{}.bak", uuid::Uuid::new_v4()));
    let mut backup = tempfile::NamedTempFile::new_in(parent)?;
    backup.write_all(&std::fs::read(path)?)?;
    backup.as_file().sync_all()?;
    backup
        .persist_noclobber(parent.join(name))
        .map_err(|error| Error::Io(error.error))?;
    Ok(())
}

pub fn load(path: &Path) -> Result<Project, Error> {
    let file = File::open(path)?;
    if file.metadata()?.len() > MAX_BYTES {
        return Err(Error::Invalid(
            "Archive trop volumineuse (4 Mio maximum).".into(),
        ));
    }
    let mut archive = ZipArchive::new(file)?;
    if archive.len() != 2 {
        return Err(Error::Invalid(
            "L’archive doit contenir uniquement manifest.json et project.json.".into(),
        ));
    }
    let mut entries = std::collections::HashMap::new();
    let mut total: u64 = 0;
    for index in 0..archive.len() {
        let mut entry = archive.by_index(index)?;
        let name = entry.name()?.into_owned();
        if !matches!(name.as_str(), "manifest.json" | "project.json")
            || entries.contains_key(&name)
            || entry.is_dir()
            || entry
                .unix_mode()
                .is_some_and(|mode| mode & 0o170000 == 0o120000)
        {
            return Err(Error::Invalid(
                "Entrée d’archive interdite ou dupliquée.".into(),
            ));
        }
        total = total
            .checked_add(entry.size())
            .ok_or_else(|| Error::Invalid("Taille d’archive invalide.".into()))?;
        if total > MAX_BYTES {
            return Err(Error::Invalid(
                "Contenu décompressé trop volumineux.".into(),
            ));
        }
        let mut bytes = Vec::new();
        (&mut entry).take(MAX_BYTES + 1).read_to_end(&mut bytes)?;
        if bytes.len() as u64 > MAX_BYTES {
            return Err(Error::Invalid("Entrée trop volumineuse.".into()));
        }
        entries.insert(name, bytes);
    }
    let manifest: Manifest = serde_json::from_slice(
        entries
            .get("manifest.json")
            .ok_or_else(|| Error::Invalid("Manifeste absent.".into()))?,
    )?;
    if !matches!(manifest.format_version, 1 | FORMAT_VERSION) {
        return Err(Error::Invalid(
            "Version de projet non prise en charge. Aucune conversion automatique.".into(),
        ));
    }
    let project: Project = serde_json::from_slice(
        entries
            .get("project.json")
            .ok_or_else(|| Error::Invalid("Projet absent.".into()))?,
    )?;
    project.validate()?;
    if manifest.project_id != project.id
        || manifest.created_at != project.created_at
        || manifest.modified_at != project.modified_at
    {
        return Err(Error::Invalid(
            "Le manifeste ne correspond pas au projet.".into(),
        ));
    }
    Ok(project)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn migrates_v1_and_keeps_original_backup() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("legacy.ateliercraft");
        let project = Project::new("Ancien projet").unwrap();
        let mut data = serde_json::to_value(&project).unwrap();
        data.as_object_mut().unwrap().remove("room");
        data.as_object_mut().unwrap().remove("furniture");
        for panel in data["panels"].as_array_mut().unwrap() {
            for key in ["position_um", "orientation", "furniture_id"] {
                panel.as_object_mut().unwrap().remove(key);
            }
        }
        let manifest = Manifest {
            format_version: 1,
            app_version: "0.1.0".into(),
            project_id: project.id,
            created_at: project.created_at,
            modified_at: project.modified_at,
        };
        let mut archive = ZipWriter::new(File::create(&path).unwrap());
        archive
            .start_file("manifest.json", SimpleFileOptions::default())
            .unwrap();
        archive
            .write_all(&serde_json::to_vec(&manifest).unwrap())
            .unwrap();
        archive
            .start_file("project.json", SimpleFileOptions::default())
            .unwrap();
        archive
            .write_all(&serde_json::to_vec(&data).unwrap())
            .unwrap();
        archive.finish().unwrap();
        let original = std::fs::read(&path).unwrap();
        let loaded = load(&path).unwrap();
        assert_eq!(loaded, project);
        save(&path, &loaded).unwrap();
        assert_eq!(load(&path).unwrap(), project);
        let backups: Vec<_> = std::fs::read_dir(dir.path())
            .unwrap()
            .filter_map(Result::ok)
            .filter(|entry| entry.file_name().to_string_lossy().ends_with(".bak"))
            .collect();
        assert_eq!(backups.len(), 1);
        assert_eq!(std::fs::read(backups[0].path()).unwrap(), original);
    }
    #[test]
    fn roundtrip_and_atomic_overwrite() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("test.ateliercraft");
        let mut project = Project::new("Bureau").unwrap();
        save(&path, &project).unwrap();
        assert_eq!(load(&path).unwrap(), project);
        project.panels[0].resize("600", "400", "19").unwrap();
        save(&path, &project).unwrap();
        assert_eq!(load(&path).unwrap(), project);
        let before = std::fs::read(&path).unwrap();
        project.panels[0].length_um = 0;
        assert!(save(&path, &project).is_err());
        assert_eq!(std::fs::read(&path).unwrap(), before);
    }
    #[test]
    fn refuses_path_traversal_and_broken_files() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("bad.ateliercraft");
        {
            let mut archive = ZipWriter::new(File::create(&path).unwrap());
            archive
                .start_file("../project.json", SimpleFileOptions::default())
                .unwrap();
            archive.write_all(b"{}").unwrap();
            archive
                .start_file("manifest.json", SimpleFileOptions::default())
                .unwrap();
            archive.write_all(b"{}").unwrap();
            archive.finish().unwrap();
        }
        assert!(load(&path).is_err());
        std::fs::write(&path, b"not a zip").unwrap();
        assert!(load(&path).is_err());
    }
    #[test]
    fn rejects_future_version_and_oversized_content() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("future.ateliercraft");
        let project = Project::new("Test").unwrap();
        let manifest = Manifest {
            format_version: 999,
            app_version: "999".into(),
            project_id: project.id,
            created_at: project.created_at,
            modified_at: project.modified_at,
        };
        let mut archive = ZipWriter::new(File::create(&path).unwrap());
        archive
            .start_file("manifest.json", SimpleFileOptions::default())
            .unwrap();
        archive
            .write_all(&serde_json::to_vec(&manifest).unwrap())
            .unwrap();
        archive
            .start_file("project.json", SimpleFileOptions::default())
            .unwrap();
        archive
            .write_all(&serde_json::to_vec(&project).unwrap())
            .unwrap();
        archive.finish().unwrap();
        assert!(load(&path).is_err());
        let mut archive = ZipWriter::new(File::create(&path).unwrap());
        let options =
            SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
        archive.start_file("manifest.json", options).unwrap();
        archive.write_all(b"{}").unwrap();
        archive.start_file("project.json", options).unwrap();
        archive
            .write_all(&vec![b' '; MAX_BYTES as usize + 1])
            .unwrap();
        archive.finish().unwrap();
        assert!(load(&path).is_err());
    }
}
