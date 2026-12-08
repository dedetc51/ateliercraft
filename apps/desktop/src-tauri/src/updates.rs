use crate::diagnostics::Diagnostics;
use reqwest::{blocking::Client, redirect::Policy, Url};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    io::{Read, Write},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    time::Duration,
};
use tauri::{Emitter, Manager};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
const REPO: &str = "dedetc51/ateliercraft";
const MAX_PACKAGE: u64 = 1024 * 1024 * 1024;
#[derive(Clone, Deserialize)]
struct Asset {
    name: String,
    browser_download_url: String,
    size: u64,
    digest: Option<String>,
}
#[derive(Deserialize)]
struct Release {
    tag_name: String,
    draft: bool,
    body: Option<String>,
    assets: Vec<Asset>,
}
#[derive(Clone)]
struct Candidate {
    version: String,
    notes: String,
    asset: Asset,
}
#[derive(Default)]
pub struct Updates(Mutex<Option<Candidate>>, AtomicBool);
#[derive(Serialize)]
pub struct UpdateStatus {
    pub current: String,
    pub version: Option<String>,
    pub notes: String,
    pub size: u64,
    pub message: String,
}
fn allowed(url: &Url) -> bool {
    url.scheme() == "https"
        && url.username().is_empty()
        && url.password().is_none()
        && url.port_or_known_default() == Some(443)
        && matches!(
            url.host_str(),
            Some(
                "github.com"
                    | "api.github.com"
                    | "release-assets.githubusercontent.com"
                    | "objects.githubusercontent.com"
            )
        )
}
fn client() -> Result<Client, String> {
    Client::builder()
        .user_agent("AtelierCraft-alpha")
        .connect_timeout(Duration::from_secs(10))
        .timeout(Duration::from_secs(900))
        .redirect(Policy::custom(|attempt| {
            if attempt.previous().len() >= 5 || !allowed(attempt.url()) {
                attempt.stop()
            } else {
                attempt.follow()
            }
        }))
        .build()
        .map_err(|_| "Initialisation réseau impossible.".into())
}
fn compatible(name: &str, os: &str, arch: &str) -> bool {
    match (os, arch) {
        ("windows", "x86_64") => name.ends_with("_x64-setup.exe"),
        ("macos", "aarch64") => name.ends_with("_aarch64.dmg"),
        ("linux", "x86_64") => name.ends_with("_amd64.AppImage"),
        _ => false,
    }
}
fn select(
    releases: Vec<Release>,
    current: &str,
    os: &str,
    arch: &str,
) -> Result<Option<Candidate>, String> {
    let current = semver::Version::parse(current).map_err(|_| "Version installée invalide.")?;
    let mut candidates = Vec::new();
    for release in releases.into_iter().filter(|r| !r.draft) {
        let Ok(version) = semver::Version::parse(release.tag_name.trim_start_matches('v')) else {
            continue;
        };
        if version <= current {
            continue;
        }
        for asset in release.assets {
            let Ok(url) = Url::parse(&asset.browser_download_url) else {
                continue;
            };
            let expected = format!("https://github.com/{REPO}/releases/download/");
            let valid_digest = asset.digest.as_deref().is_some_and(|s| {
                s.strip_prefix("sha256:")
                    .is_some_and(|h| h.len() == 64 && h.bytes().all(|c| c.is_ascii_hexdigit()))
            });
            if compatible(&asset.name, os, arch)
                && asset
                    .name
                    .starts_with(&format!("AtelierCraft_{}_", version))
                && !asset.name.contains(['/', '\\'])
                && asset.name.len() <= 240
                && asset
                    .name
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_' | '+'))
                && allowed(&url)
                && asset.browser_download_url.starts_with(&expected)
                && (1..=MAX_PACKAGE).contains(&asset.size)
                && valid_digest
            {
                candidates.push((
                    version.clone(),
                    Candidate {
                        version: version.to_string(),
                        notes: release
                            .body
                            .clone()
                            .unwrap_or_default()
                            .chars()
                            .take(10000)
                            .collect(),
                        asset,
                    },
                ));
                break;
            }
        }
    }
    Ok(candidates
        .into_iter()
        .max_by(|a, b| a.0.cmp(&b.0))
        .map(|(_, c)| c))
}
fn audit(app: &tauri::AppHandle, level: &str, code: &str) {
    if let Err(e) = app.state::<Diagnostics>().record(level, code) {
        eprintln!("{e}");
    }
}
#[tauri::command]
pub async fn check_updates(app: tauri::AppHandle) -> Result<UpdateStatus, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<Updates>();
        *state.0.lock().map_err(|_| "Recherche indisponible.")? = None;
        audit(&app, "INFO", "update.check.started");
        let result = (|| {
            let client = client()?;
            let mut releases = Vec::new();
            for page in 1..=5 {
                let response = client
                    .get(format!(
                        "https://api.github.com/repos/{REPO}/releases?per_page=100&page={page}"
                    ))
                    .timeout(Duration::from_secs(20))
                    .header("Accept", "application/vnd.github+json")
                    .header("X-GitHub-Api-Version", "2026-03-10")
                    .send()
                    .map_err(|_| "GitHub est inaccessible. Vérifiez la connexion Internet.")?;
                if !response.status().is_success() {
                    return Err(format!(
                        "GitHub répond avec le statut {}. Réessayez plus tard.",
                        response.status().as_u16()
                    ));
                }
                let mut bytes = Vec::new();
                response
                    .take(2 * 1024 * 1024 + 1)
                    .read_to_end(&mut bytes)
                    .map_err(|_| "Réponse GitHub interrompue.")?;
                if bytes.len() > 2 * 1024 * 1024 {
                    return Err("Réponse GitHub trop volumineuse.".into());
                }
                let batch: Vec<Release> =
                    serde_json::from_slice(&bytes).map_err(|_| "Réponse GitHub invalide.")?;
                let count = batch.len();
                releases.extend(batch);
                if count < 100 {
                    break;
                }
                if page == 5 {
                    return Err("Catalogue de versions trop volumineux pour cette alpha.".into());
                }
            }
            let empty = releases.is_empty();
            let candidate = select(
                releases,
                env!("CARGO_PKG_VERSION"),
                std::env::consts::OS,
                std::env::consts::ARCH,
            )?;
            let status = UpdateStatus {
                current: env!("CARGO_PKG_VERSION").into(),
                version: candidate.as_ref().map(|c| c.version.clone()),
                notes: candidate
                    .as_ref()
                    .map(|c| c.notes.clone())
                    .unwrap_or_default(),
                size: candidate.as_ref().map(|c| c.asset.size).unwrap_or(0),
                message: if candidate.is_some() {
                    "Une mise à jour est disponible."
                } else if empty {
                    "Aucune version n’est encore publiée sur GitHub."
                } else {
                    "Aucune mise à jour compatible et vérifiable n’est disponible."
                }
                .into(),
            };
            *state.0.lock().map_err(|_| "Recherche indisponible.")? = candidate;
            Ok(status)
        })();
        audit(
            &app,
            if result.is_ok() { "INFO" } else { "ERROR" },
            if result.is_ok() {
                "update.check.completed"
            } else {
                "update.check.failed"
            },
        );
        result
    })
    .await
    .map_err(|e| e.to_string())?
}
fn receive_package(
    mut reader: impl Read,
    mut output: impl Write,
    size: u64,
    digest: &str,
    cancelled: &AtomicBool,
    mut progress: impl FnMut(u64) -> Result<(), String>,
) -> Result<(), String> {
    let mut hash = Sha256::new();
    let mut received = 0u64;
    let mut buffer = [0u8; 65536];
    let mut last = 0;
    loop {
        if cancelled.load(Ordering::SeqCst) {
            return Err("Téléchargement annulé.".into());
        }
        let count = reader
            .read(&mut buffer)
            .map_err(|_| "Téléchargement interrompu.")?;
        if count == 0 {
            break;
        }
        received += count as u64;
        if received > size {
            return Err("Taille du paquet invalide.".into());
        }
        hash.update(&buffer[..count]);
        output
            .write_all(&buffer[..count])
            .map_err(|_| "Écriture du téléchargement impossible.")?;
        let percent = received * 100 / size;
        if percent != last {
            progress(percent)?;
            last = percent;
        }
    }
    let actual = hash
        .finalize()
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect::<String>();
    if received != size || !actual.eq_ignore_ascii_case(digest) {
        return Err("Le paquet téléchargé est incomplet ou corrompu. Il a été supprimé.".into());
    }
    Ok(())
}
#[tauri::command]
pub async fn download_update(app: tauri::AppHandle) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state=app.state::<Updates>();
        let guard=state.0.lock().map_err(|_|"Mise à jour indisponible.")?;
        let candidate=guard.as_ref().ok_or("Recherchez d’abord une mise à jour.")?;
        state.1.store(false,Ordering::SeqCst);
        let prompt=format!("Télécharger AtelierCraft {} ({:.1} Mo) ? Le logiciel ne sera pas installé automatiquement.",candidate.version,candidate.asset.size as f64/1_000_000.0);
        if !app.dialog().message(prompt).title("Mise à jour alpha").buttons(MessageDialogButtons::OkCancel).blocking_show(){return Ok(false);}
        let Some(file)=app.dialog().file().set_file_name(&candidate.asset.name).blocking_save_file() else{return Ok(false);};
        let path=file.into_path().map_err(|_|"Chemin de téléchargement invalide.")?;
        let result=(|| {
            let parent=path.parent().ok_or("Dossier de destination invalide.")?;
            let mut temp=tempfile::NamedTempFile::new_in(parent).map_err(|_|"Impossible de créer le téléchargement temporaire.")?;
            let response=client()?.get(&candidate.asset.browser_download_url).send().map_err(|_|"Téléchargement impossible.")?;
            if !response.status().is_success(){return Err("Le serveur de téléchargement a refusé la demande.".into());}
            let expected=candidate.asset.digest.as_deref().and_then(|d|d.strip_prefix("sha256:")).ok_or("Empreinte absente.")?;
            receive_package(response,&mut temp,candidate.asset.size,expected,&state.1,|percent|app.emit("update-progress",percent).map_err(|_|"Affichage de progression impossible.".into()))?;
            temp.as_file().sync_all().map_err(|_|"Synchronisation du paquet impossible.")?;
            temp.persist(path).map_err(|_|"Enregistrement du paquet impossible.")?;
            Ok(true)
        })();
        audit(&app,if result.is_ok(){"INFO"}else{"ERROR"},if result.is_ok(){"update.download.completed"}else{"update.download.failed"});
        result
    }).await.map_err(|e|e.to_string())?
}
#[tauri::command]
pub fn cancel_update(state: tauri::State<'_, Updates>) {
    state.1.store(true, Ordering::SeqCst);
}
#[cfg(test)]
mod tests {
    use super::*;
    fn release(version: &str, url: &str) -> Release {
        Release {
            tag_name: version.into(),
            draft: false,
            body: None,
            assets: vec![Asset {
                name: format!(
                    "AtelierCraft_{}_x64-setup.exe",
                    version.trim_start_matches('v')
                ),
                browser_download_url: url.into(),
                size: 10,
                digest: Some(format!("sha256:{}", "a".repeat(64))),
            }],
        }
    }
    #[test]
    fn download_rejects_truncation_corruption_and_cancellation() {
        let digest = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
        let cancelled = AtomicBool::new(false);
        let mut output = Vec::new();
        let mut progress = 0;
        receive_package(&b"hello"[..], &mut output, 5, digest, &cancelled, |value| {
            progress = value;
            Ok(())
        })
        .unwrap();
        assert_eq!(output, b"hello");
        assert_eq!(progress, 100);
        assert!(receive_package(
            &b"hello"[..],
            Vec::new(),
            10,
            digest,
            &cancelled,
            |_| Ok(())
        )
        .is_err());
        assert!(
            receive_package(&b"hello"[..], Vec::new(), 2, digest, &cancelled, |_| Ok(())).is_err()
        );
        assert!(receive_package(
            &b"hello"[..],
            Vec::new(),
            5,
            &"0".repeat(64),
            &cancelled,
            |_| Ok(())
        )
        .is_err());
        cancelled.store(true, Ordering::SeqCst);
        output.clear();
        assert!(receive_package(
            &b"hello"[..],
            &mut output,
            5,
            digest,
            &cancelled,
            |_| Ok(())
        )
        .is_err());
        assert!(output.is_empty());
    }
    #[test]
    fn rejects_drafts_missing_digests_and_mismatched_asset_versions() {
        let url = "https://github.com/dedetc51/ateliercraft/releases/download/v0.2.0/setup.exe";
        let mut draft = release("0.2.0", url);
        draft.draft = true;
        let mut missing = release("0.2.0", url);
        missing.assets[0].digest = None;
        let mut mismatch = release("0.2.0", url);
        mismatch.assets[0].name = "AtelierCraft_0.1.0_x64-setup.exe".into();
        for item in [draft, missing, mismatch] {
            assert!(select(vec![item], "0.1.0", "windows", "x86_64")
                .unwrap()
                .is_none());
        }
    }
    #[test]
    fn compares_alpha_versions_and_platforms() {
        let url =
            "https://github.com/dedetc51/ateliercraft/releases/download/v0.2.0-alpha.2/setup.exe";
        assert!(select(
            vec![release("0.2.0-alpha.2", url)],
            "0.2.0-alpha.1",
            "windows",
            "x86_64"
        )
        .unwrap()
        .is_some());
        assert!(select(
            vec![release("0.2.0-alpha.1", url)],
            "0.2.0-alpha.2",
            "windows",
            "x86_64"
        )
        .unwrap()
        .is_none());
        assert!(
            select(vec![release("0.2.0", url)], "0.1.0", "macos", "aarch64")
                .unwrap()
                .is_none()
        );
        assert!(select(
            vec![release("0.2.0", "https://evil.example/setup.exe")],
            "0.1.0",
            "windows",
            "x86_64"
        )
        .unwrap()
        .is_none());
    }
}
