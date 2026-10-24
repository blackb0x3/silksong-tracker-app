mod commands;
mod reference_links;
mod stored_variables;
mod tracking;

use tauri::Manager;

pub fn run() -> Result<(), tauri::Error> {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(log::LevelFilter::Info)
                .targets([
                    tauri_plugin_log::Target::new(tauri_plugin_log::TargetKind::Stdout),
                    tauri_plugin_log::Target::new(tauri_plugin_log::TargetKind::LogDir {
                        file_name: Some("silksong-tracker-app".into()),
                    }),
                ])
                .max_file_size(1_000_000)
                .build(),
        )
        .setup(|app| {
            let directory = app.path().app_local_data_dir()?;
            let lease = tracking::instance::acquire(&directory)?;
            let tracking = std::sync::Arc::new(
                tracking::TrackingState::new(directory, tracking::discovery::platform_root())
                    .with_storage_lease(lease),
            );
            tracking::start(&tracking)?;
            app.manage(tracking);
            log::info!(target: "lifecycle", "{{\"event\":\"backend_initialized\"}}");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            reference_links::open_reference,
            tracking::tracking_snapshot,
            tracking::discover_saves,
            tracking::select_save,
            tracking::inspection::inspect_save,
            tracking::inspection::inspect_selected,
            tracking::export::export_inspection,
            tracking::reset::reset_tracking,
            tracking::retry_tracking,
            tracking::get_ui_preferences,
            tracking::set_ui_preferences,
            stored_variables::get_stored_variable,
            stored_variables::set_stored_variable,
            stored_variables::delete_stored_variable,
        ])
        .run(tauri::generate_context!())
}
