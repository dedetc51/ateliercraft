use serde::Serialize;
use std::{
    fs::{self, OpenOptions},
    io::{Read, Write},
    path::PathBuf,
    sync::Mutex,
};
use tauri::{Manager, State};
use tauri_plugin_dialog::DialogExt;
const LIMIT: u64 = 512 * 1024;
#[derive(Serialize)]
pub struct LogView {
    pub text: String,
    pub version: String,
    pub platform: String,
}
pub struct Diagnostics {
    directory: PathBuf,
    gate: Mutex<()>,
}
impl Diagnostics {
    pub fn new(directory: PathBuf) -> std::io::Result<Self> {
        fs::create_dir_all(&directory)?;
        Ok(Self {
            directory,
            gate: Mutex::new(()),
        })
    }
    pub fn record(&self, level: &str, code: &str) -> Result<(), String> {
        let _guard = self.gate.lock().map_err(|_| "Journal indisponible.")?;
        let path = self.directory.join("ateliercraft.log");
        if fs::metadata(&path)
            .map(|m| m.len() >= LIMIT)
            .unwrap_or(false)
        {
            let previous = self.directory.join("ateliercraft.previous.log");
            if previous.exists() {
                fs::remove_file(&previous).map_err(|_| "Rotation du journal impossible.")?;
            }
            fs::rename(&path, previous).map_err(|_| "Rotation du journal impossible.")?;
        }
        let line = serde_json::json!({"timestamp":atelier_core::timestamp().map_err(|e|e.to_string())?,"level":level,"code":code,"version":env!("CARGO_PKG_VERSION"),"os":std::env::consts::OS,"arch":std::env::consts::ARCH});
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(path)
            .map_err(|_| "Écriture du journal impossible.")?;
        writeln!(file, "{line}").map_err(|_| "Écriture du journal impossible.".into())
    }
    fn text(&self) -> Result<String, String> {
        let _guard = self.gate.lock().map_err(|_| "Journal indisponible.")?;
        let mut text = String::new();
        for name in ["ateliercraft.previous.log", "ateliercraft.log"] {
            let path = self.directory.join(name);
            if path.exists() {
                text.push_str(&{
                    let file =
                        fs::File::open(path).map_err(|_| "Lecture du journal impossible.")?;
                    let mut bounded = String::new();
                    file.take(LIMIT + 1024)
                        .read_to_string(&mut bounded)
                        .map_err(|_| "Lecture du journal impossible.")?;
                    bounded
                });
            }
        }
        let lines: Vec<_> = text.lines().rev().take(500).collect();
        Ok(lines.into_iter().rev().collect::<Vec<_>>().join("\n"))
    }
}
#[tauri::command]
pub fn read_logs(state: State<'_, Diagnostics>) -> Result<LogView, String> {
    Ok(LogView {
        text: state.text()?,
        version: env!("CARGO_PKG_VERSION").into(),
        platform: format!("{} / {}", std::env::consts::OS, std::env::consts::ARCH),
    })
}
#[tauri::command]
pub fn record_diagnostic(code: String, state: State<'_, Diagnostics>) -> Result<(), String> {
    // Fixed codes prevent project names, paths, JS exception contents or tokens entering the log.
    let (level, code) = match code.as_str() {
        "workshop.drawing.ok"
        | "workshop.room.ok"
        | "workshop.furniture.ok"
        | "workshop.panel.ok"
        | "project.new.ok"
        | "project.open.ok"
        | "project.save.ok"
        | "project.resize.ok"
        | "history.ok" => ("INFO", code.as_str()),
        "workshop.drawing.failed"
        | "workshop.room.failed"
        | "workshop.furniture.failed"
        | "workshop.panel.failed"
        | "project.new.failed"
        | "project.open.failed"
        | "project.save.failed"
        | "project.resize.failed"
        | "history.failed"
        | "frontend.error"
        | "frontend.rejection"
        | "viewport.failed"
        | "ipc.failed" => ("ERROR", code.as_str()),
        _ => return Err("Code de diagnostic inconnu.".into()),
    };
    state.record(level, code)
}
#[tauri::command]
pub async fn export_logs(app: tauri::AppHandle) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let text = app.state::<Diagnostics>().text()?;
        let Some(file) = app
            .dialog()
            .file()
            .set_file_name("AtelierCraft-diagnostic.txt")
            .add_filter("Diagnostic", &["txt"])
            .blocking_save_file()
        else {
            return Ok(false);
        };
        fs::write(file.into_path().map_err(|e| e.to_string())?, text)
            .map_err(|_| "Export du diagnostic impossible.")?;
        Ok(true)
    })
    .await
    .map_err(|e| e.to_string())?
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn logs_survive_restart_and_rotate() {
        let dir = tempfile::tempdir().unwrap();
        let logs = Diagnostics::new(dir.path().into()).unwrap();
        logs.record("INFO", "app.started").unwrap();
        assert!(Diagnostics::new(dir.path().into())
            .unwrap()
            .text()
            .unwrap()
            .contains("app.started"));
        fs::write(
            dir.path().join("ateliercraft.log"),
            vec![b' '; LIMIT as usize],
        )
        .unwrap();
        logs.record("ERROR", "ipc.failed").unwrap();
        assert!(dir.path().join("ateliercraft.previous.log").exists());
        assert!(
            fs::metadata(dir.path().join("ateliercraft.log"))
                .unwrap()
                .len()
                < LIMIT
        );
    }
}
