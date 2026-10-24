#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() -> std::process::ExitCode {
    match silksong_tracker_app_lib::run() {
        Ok(()) => std::process::ExitCode::SUCCESS,
        Err(_) => {
            log::error!(target: "lifecycle", "{{\"event\":\"backend_startup_failed\"}}");
            std::process::ExitCode::FAILURE
        }
    }
}
