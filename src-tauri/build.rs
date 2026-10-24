fn main() {
    let attributes =
        tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
            "app_info",
            "open_reference",
            "tracking_snapshot",
            "discover_saves",
            "select_save",
            "inspect_save",
            "inspect_selected",
            "export_inspection",
            "reset_tracking",
            "retry_tracking",
            "get_ui_preferences",
            "set_ui_preferences",
            "get_stored_variable",
            "set_stored_variable",
            "delete_stored_variable",
        ]));
    if tauri_build::try_build(attributes).is_err() {
        eprintln!("Tauri build configuration failed");
        std::process::exit(1);
    }
}
