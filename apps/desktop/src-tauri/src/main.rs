#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod diagnostics;
mod updates;
use atelier_core::{load, parse_mm, save, timestamp, Project, Room};
use serde::{Deserialize, Serialize};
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
#[derive(Deserialize)]
struct RoomInput {
    length: String,
    width: String,
    height: String,
}
impl RoomInput {
    fn parse(&self) -> Result<Room, String> {
        Room::new(
            parse_mm(&self.length).map_err(|e| e.to_string())?,
            parse_mm(&self.width).map_err(|e| e.to_string())?,
            parse_mm(&self.height).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())
    }
}
fn mutate(
    state: &Mutex<Session>,
    edit: impl FnOnce(&mut Project) -> Result<(), String>,
) -> Result<Snapshot, String> {
    let mut session = lock(state)?;
    let previous = session.project.clone().ok_or("Aucun projet ouvert.")?;
    let mut next = previous.clone();
    edit(&mut next)?;
    next.validate().map_err(|e| e.to_string())?;
    if next != previous {
        next.modified_at = timestamp().map_err(|e| e.to_string())?.max(next.created_at);
        if session.undo.len() == 100 {
            session.undo.remove(0);
        }
        session.undo.push(previous);
        session.redo.clear();
        session.project = Some(next);
    }
    Ok(session.snapshot())
}
#[derive(Deserialize)]
struct DrawingInput {
    kind: atelier_core::DrawingKind,
    start_um: [i64; 2],
    end_um: [i64; 2],
    height: String,
    thickness: String,
    shelves: usize,
    snap_um: i64,
}
#[tauri::command]
fn draw_rectangle(
    drawing: DrawingInput,
    state: State<'_, Mutex<Session>>,
) -> Result<Snapshot, String> {
    mutate(&state, |project| {
        project
            .draw_rectangle(atelier_core::Drawing {
                kind: drawing.kind,
                start_um: drawing.start_um,
                end_um: drawing.end_um,
                height_um: parse_mm(&drawing.height).map_err(|e| e.to_string())?,
                thickness_um: parse_mm(&drawing.thickness).map_err(|e| e.to_string())?,
                shelves: drawing.shelves,
                snap_um: drawing.snap_um,
            })
            .map_err(|error| error.to_string())
    })
}
#[tauri::command]
fn configure_room(room: RoomInput, state: State<'_, Mutex<Session>>) -> Result<Snapshot, String> {
    mutate(&state, |p| {
        p.set_room(room.parse()?).map_err(|e| e.to_string())
    })
}
#[derive(Deserialize)]
struct FurnitureInput {
    id: Option<String>,
    name: String,
    width: String,
    height: String,
    depth: String,
    thickness: String,
    shelves: usize,
}
#[tauri::command]
fn put_furniture(
    input: FurnitureInput,
    state: State<'_, Mutex<Session>>,
) -> Result<Snapshot, String> {
    mutate(&state, |p| {
        let id = input
            .id
            .as_ref()
            .map(|id| id.parse().map_err(|_| "Identifiant invalide.".to_string()))
            .transpose()?;
        p.put_furniture(
            id,
            &input.name,
            [
                parse_mm(&input.width).map_err(|e| e.to_string())?,
                parse_mm(&input.height).map_err(|e| e.to_string())?,
                parse_mm(&input.depth).map_err(|e| e.to_string())?,
                parse_mm(&input.thickness).map_err(|e| e.to_string())?,
            ],
            input.shelves,
        )
        .map_err(|e| e.to_string())
    })
}
#[derive(Deserialize)]
struct PanelInput {
    length: String,
    width: String,
    thickness: String,
}
#[tauri::command]
fn add_panel(input: PanelInput, state: State<'_, Mutex<Session>>) -> Result<Snapshot, String> {
    mutate(&state, |p| {
        let mut panel = Project::new("Panneau")
            .map_err(|e| e.to_string())?
            .panels
            .remove(0);
        panel.name = format!("Panneau libre {}", p.panels.len() + 1);
        panel
            .resize(&input.length, &input.width, &input.thickness)
            .map_err(|e| e.to_string())?;
        if let Some(room) = &p.room {
            if panel.length_um > room.length_um
                || panel.width_um > room.width_um
                || panel.thickness_um > room.height_um
            {
                return Err("Le panneau dépasse la pièce.".into());
            }
            panel.position_um = [
                panel.length_um / 2,
                panel.thickness_um / 2,
                panel.width_um / 2,
            ];
        }
        p.panels.push(panel);
        Ok(())
    })
}
#[tauri::command]
fn current_project(state: State<'_, Mutex<Session>>) -> Result<Snapshot, String> {
    Ok(lock(&state)?.snapshot())
}
#[tauri::command]
fn new_project(
    name: String,
    room: Option<RoomInput>,
    empty: Option<bool>,
    state: State<'_, Mutex<Session>>,
) -> Result<Snapshot, String> {
    let mut project = Project::new(&name).map_err(|e| e.to_string())?;
    if empty.unwrap_or(false) {
        project.panels.clear();
    }
    if let Some(room) = room {
        project.panels.clear();
        project.set_room(room.parse()?).map_err(|e| e.to_string())?;
    }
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
    if panel.furniture_id.is_some() {
        return Err("Modifiez les paramètres du meuble pour recalculer ses panneaux.".into());
    }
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
        .manage(updates::Updates::default())
        .setup(|app| {
            let logs = diagnostics::Diagnostics::new(app.path().app_log_dir()?)?;
            logs.record("INFO", "app.started")
                .map_err(std::io::Error::other)?;
            app.manage(logs);
            let handle = app.handle().clone();
            let previous = std::panic::take_hook();
            std::panic::set_hook(Box::new(move |info| {
                if let Some(logs) = handle.try_state::<diagnostics::Diagnostics>() {
                    if let Err(error) = logs.record(
                        "ERROR",
                        &info
                            .location()
                            .map(|location| {
                                format!(
                                    "native.panic:{}:{}",
                                    std::path::Path::new(location.file())
                                        .file_name()
                                        .and_then(|name| name.to_str())
                                        .unwrap_or("source"),
                                    location.line()
                                )
                            })
                            .unwrap_or_else(|| "native.panic".into()),
                    ) {
                        eprintln!("{error}");
                    }
                }
                previous(info);
            }));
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
                .text("page-logs", "Journaux de diagnostic")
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
            diagnostics::read_logs,
            diagnostics::record_diagnostic,
            diagnostics::export_logs,
            updates::check_updates,
            updates::download_update,
            updates::cancel_update,
            draw_rectangle,
            configure_room,
            put_furniture,
            add_panel,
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
