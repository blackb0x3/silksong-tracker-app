pub mod model;

use model::Snapshot;
use std::sync::Mutex;

#[derive(Default)]
pub struct TrackingState(pub Mutex<Snapshot>);

#[tauri::command]
pub fn tracking_snapshot(state: tauri::State<'_, TrackingState>) -> Result<Snapshot, &'static str> {
    let snapshot = state.0.lock().map_err(|_| "tracking_unavailable")?;
    if snapshot
        .selection
        .as_ref()
        .is_some_and(|selection| !selection.valid())
    {
        return Err("invalid_selection");
    }
    Ok(snapshot.clone())
}
