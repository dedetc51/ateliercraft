#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use atelier_core::{load, save, timestamp, Project};
use serde::Serialize;
use std::{path::PathBuf, sync::Mutex};
use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};
use tauri::{Emitter, Manager, State};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};

#[derive(Default)]
struct Session {
    project: Option<Project>,
    saved: Option<Project>,
    path: Option<PathBuf>,
    undo: Vec<Project>,
    redo: Vec<Project>,
}
#[derive(Serialize)]
struct Snapshot {
    project: Option<Project>,
    path: Option<String>,
    dirty: bool,
    can_undo: bool,
    can_redo: bool,
}
impl Session {
    fn snapshot(&self) -> Snapshot {
        Snapshot {
            project: self.project.clone(),
            path: self.path.as_ref().map(|p| p.to_string_lossy().into_owned()),
            dirty: self.project != self.saved,
            can_undo: !self.undo.is_empty(),
            can_redo: !self.redo.is_empty(),
        }
    }
}
fn lock(state: &Mutex<Session>) -> Result<std::sync::MutexGuard<'_, Session>, String> {
    state
        .lock()
        .map_err(|_| "La session est indisponible. Redémarrez l’application.".into())
}
#[tauri::command]
fn current_project(state: State<'_, Mutex<Session>>) -> Result<Snapshot, String> {
    Ok(lock(&state)?.snapshot())
}
#[tauri::command]
fn new_project(name: String, state: State<'_, Mutex<Session>>) -> Result<Snapshot, String> {
    let project = Project::new(&name).map_err(|e| e.to_string())?;
    let mut session = lock(&state)?;
    *session = Session {
        project: Some(project),
        ..Session::default()
    };
    Ok(session.snapshot())
}
#[tauri::command]
fn resize_panel(
    id: String,
    length: String,
    width: String,
    thickness: String,
    state: State<'_, Mutex<Session>>,
) -> Result<Snapshot, String> {
    let mut session = lock(&state)?;
    let previous = session.project.clone().ok_or("Aucun projet ouvert.")?;
    let mut next = previous.clone();
    let panel = next
        .panels
        .iter_mut()
        .find(|p| p.id.to_string() == id)
        .ok_or("Panneau introuvable.")?;
    panel
        .resize(&length, &width, &thickness)
        .map_err(|e| e.to_string())?;
    if next == previous {
        return Ok(session.snapshot());
    }
    next.modified_at = timestamp().map_err(|e| e.to_string())?.max(next.created_at);
    next.validate().map_err(|e| e.to_string())?;
    if session.undo.len() == 100 {
        session.undo.remove(0);
    }
    session.undo.push(previous);
    session.redo.clear();
    session.project = Some(next);
    Ok(session.snapshot())
}
#[tauri::command]
fn history(redo: bool, state: State<'_, Mutex<Session>>) -> Result<Snapshot, String> {
    let mut session = lock(&state)?;
    let target = if redo {
        session.redo.pop()
    } else {
        session.undo.pop()
    };
    if let Some(target) = target {
        if let Some(current) = session.project.replace(target) {
            if redo {
                session.undo.push(current);
            } else {
                session.redo.push(current);
            }
        }
    }
    Ok(session.snapshot())
}
#[tauri::command]
async fn confirm_discard(app: tauri::AppHandle) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || {
        app.dialog()
            .message("Ce projet contient des modifications non enregistrées. Les abandonner ?")
            .title("AtelierCraft")
            .kind(MessageDialogKind::Warning)
            .buttons(MessageDialogButtons::OkCancel)
            .blocking_show()
    })
    .await
    .map_err(|e| e.to_string())
}
#[tauri::command]
async fn open_project(app: tauri::AppHandle) -> Result<Option<Snapshot>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let Some(file) = app
            .dialog()
            .file()
            .add_filter("Projet AtelierCraft", &["ateliercraft"])
            .blocking_pick_file()
        else {
            return Ok(None);
        };
        let path = file.into_path().map_err(|e| e.to_string())?;
        let project = load(&path).map_err(|e| e.to_string())?;
        let state = app.state::<Mutex<Session>>();
        let mut session = lock(&state)?;
        *session = Session {
            project: Some(project.clone()),
            saved: Some(project),
            path: Some(path),
            ..Session::default()
        };
        Ok(Some(session.snapshot()))
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
async fn save_project(save_as: bool, app: tauri::AppHandle) -> Result<Option<Snapshot>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let state = app.state::<Mutex<Session>>();
        let mut session = lock(&state)?;
        let project = session.project.as_ref().ok_or("Aucun projet ouvert.")?;
        let path = if save_as || session.path.is_none() {
            let Some(file) = app
                .dialog()
                .file()
                .add_filter("Projet AtelierCraft", &["ateliercraft"])
                .set_file_name("MonProjet.ateliercraft")
                .blocking_save_file()
            else {
                return Ok(None);
            };
            let mut path = file.into_path().map_err(|e| e.to_string())?;
            if path.extension().is_none() {
                path.set_extension("ateliercraft");
            }
            path
        } else {
            session.path.clone().ok_or("Chemin absent.")?
        };
        save(&path, project).map_err(|e| e.to_string())?;
        session.saved = session.project.clone();
        session.path = Some(path);
        Ok(Some(session.snapshot()))
    })
    .await
    .map_err(|e| e.to_string())?
}
fn main() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Mutex::new(Session::default()))
        .setup(|app| {
            let new_item = MenuItemBuilder::with_id("project-new", "Nouveau projet…")
                .accelerator("CmdOrCtrl+N")
                .build(app)?;
            let open_item = MenuItemBuilder::with_id("project-open", "Ouvrir…")
                .accelerator("CmdOrCtrl+O")
                .build(app)?;
            let save_item = MenuItemBuilder::with_id("project-save", "Enregistrer")
                .accelerator("CmdOrCtrl+S")
                .build(app)?;
            let save_as = MenuItemBuilder::with_id("project-save-as", "Enregistrer sous…")
                .accelerator("CmdOrCtrl+Shift+S")
                .build(app)?;
            let file = SubmenuBuilder::new(app, "Fichier")
                .items(&[&new_item, &open_item, &save_item, &save_as])
                .build()?;
            let edit = SubmenuBuilder::new(app, "Édition")
                .cut()
                .copy()
                .paste()
                .select_all()
                .build()?;
            let view = SubmenuBuilder::new(app, "Affichage")
                .text("page-editor", "Atelier de conception")
                .text("page-home", "Accueil")
                .text("page-settings", "Paramètres")
                .build()?;
            let menu = MenuBuilder::new(app)
                .items(&[&file, &edit, &view])
                .build()?;
            app.set_menu(menu)?;
            Ok(())
        })
        .on_menu_event(|app, event| {
            let id = event.id().as_ref();
            if id.starts_with("project-") || id.starts_with("page-") {
                if let Err(error) = app.emit("desktop-action", id) {
                    eprintln!("Action du menu indisponible : {error}");
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            current_project,
            confirm_discard,
            new_project,
            resize_panel,
            history,
            open_project,
            save_project
        ])
        .run(tauri::generate_context!());
    if let Err(error) = result {
        eprintln!("Impossible de démarrer AtelierCraft : {error}");
        std::process::exit(1);
    }
}
