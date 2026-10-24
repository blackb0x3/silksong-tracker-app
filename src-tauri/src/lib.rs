mod commands;
mod stored_variables;
mod tracking;

pub fn run() -> Result<(), tauri::Error> {
    tauri::Builder::default()
        .manage(tracking::TrackingState::default())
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
        .setup(|_| {
            log::info!(target: "lifecycle", "{{\"event\":\"backend_initialized\"}}");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            tracking::tracking_snapshot,
            stored_variables::get_stored_variable,
            stored_variables::set_stored_variable,
            stored_variables::delete_stored_variable,
        ])
        .run(tauri::generate_context!())
}
