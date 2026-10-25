use super::{
    TrackingState,
    model::{Health, Selection, Snapshot},
};
use std::{fs, path::Path, sync::Arc};

fn remove_file(path: &Path) -> Result<(), &'static str> {
    match fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(_) => Err("reset_failed"),
    }
}
fn profile(directory: &Path, selection: &Selection) -> Result<(), &'static str> {
    if !selection.valid() {
        return Err("invalid_selection");
    }
    let profiles = directory.join("profiles");
    match fs::symlink_metadata(&profiles) {
        Ok(metadata) if metadata.file_type().is_dir() => {}
        Ok(_) => return Err("reset_failed"),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(_) => return Err("reset_failed"),
    }
    for suffix in ["json", "json.new", "json.bak"] {
        remove_file(&profiles.join(format!(
            "{}-{}.{}",
            selection.account, selection.slot, suffix
        )))?;
    }
    Ok(())
}
fn all(directory: &Path) -> Result<(), &'static str> {
    let profiles = directory.join("profiles");
    match fs::symlink_metadata(&profiles) {
        Ok(metadata) if !metadata.file_type().is_dir() => return Err("reset_failed"),
        Ok(_) => {
            for entry in fs::read_dir(&profiles).map_err(|_| "reset_failed")? {
                let entry = entry.map_err(|_| "reset_failed")?;
                let name = entry.file_name();
                let Some(name) = name.to_str() else {
                    continue;
                };
                let stem = [".json", ".json.bak", ".json.new"]
                    .iter()
                    .find_map(|suffix| name.strip_suffix(suffix));
                let Some((account, slot)) = stem.and_then(|s| s.split_once('-')) else {
                    continue;
                };
                let Ok(slot) = slot.parse::<u8>() else {
                    continue;
                };
                let selection = Selection {
                    account: account.into(),
                    slot,
                };
                if selection.valid() {
                    profile(directory, &selection)?;
                }
            }
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
        Err(_) => return Err("reset_failed"),
    }
    for name in [
        "tracking.json",
        "tracking.json.new",
        "tracking.json.bak",
        "ui-preferences.json",
        "ui-preferences.json.new",
        "ui-preferences.json.bak",
    ] {
        remove_file(&directory.join(name))?;
    }
    Ok(())
}
impl TrackingState {
    fn reset(&self, scope: &str, expected_generation: u64) -> Result<Snapshot, &'static str> {
        let _guard = self
            .refresh_lock
            .lock()
            .map_err(|_| "tracking_unavailable")?;
        let mut snapshot = self.inner.lock().map_err(|_| "tracking_unavailable")?;
        if snapshot.generation != expected_generation {
            return Err("selection_changed");
        }
        let selection = snapshot.selection.clone();
        match scope {
            "selected_cache" => {
                profile(&self.preferences, selection.as_ref().ok_or("no_selection")?)?
            }
            "all" => all(&self.preferences)?,
            _ => return Err("invalid_reset_scope"),
        }
        let generation = snapshot.generation + 1;
        let revision = snapshot.revision + 1;
        let source = snapshot.selection_source.clone();
        *snapshot = Snapshot {
            generation,
            revision,
            ..Snapshot::default()
        };
        if scope == "selected_cache" {
            snapshot.selection = selection;
            snapshot.selection_source = source;
            snapshot.health = Health::Reading;
        }
        Ok(snapshot.clone())
    }
}
#[tauri::command]
pub fn reset_tracking(
    scope: String,
    expected_generation: u64,
    state: tauri::State<'_, Arc<TrackingState>>,
) -> Result<Snapshot, &'static str> {
    state.reset(&scope, expected_generation)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stale_confirmation_does_not_clear_a_different_profile()
    -> Result<(), Box<dyn std::error::Error>> {
        let directory =
            std::env::temp_dir().join(format!("silksong-reset-generation-{}", std::process::id()));
        fs::create_dir_all(directory.join("profiles"))?;
        fs::write(directory.join("profiles/456-2.json"), b"keep")?;
        let state = TrackingState::new(directory.clone(), None);
        {
            let mut snapshot = state.inner.lock().map_err(|_| "lock")?;
            snapshot.generation = 2;
            snapshot.selection = Some(Selection {
                account: "456".into(),
                slot: 2,
            });
        }
        let project = |dash| {
            super::super::decoder::project(
                &serde_json::json!({"playerData":{"version":"1.0.30000","hasDash":dash},"sceneData":{}}),
            )
        };
        state.apply(2, Ok(project(false)?), 1)?;
        state.apply(2, Ok(project(true)?), 2)?;
        assert_eq!(state.snapshot()?.recent_items.rows.len(), 1);
        assert!(matches!(
            state.reset("selected_cache", 1),
            Err("selection_changed")
        ));
        // The stale confirmation retains both the accepted cache and observation feed.
        assert!(directory.join("profiles/456-2.json").exists());
        assert_eq!(state.snapshot()?.recent_items.rows.len(), 1);
        let reset = state.reset("selected_cache", 2)?;
        assert!(!reset.recent_items.ready);
        assert!(reset.recent_items.rows.is_empty());
        fs::remove_dir_all(directory)?;
        Ok(())
    }
    #[test]
    fn reset_keeps_other_profiles_and_unrelated_files() -> Result<(), Box<dyn std::error::Error>> {
        let directory = std::env::temp_dir().join(format!("silksong-reset-{}", std::process::id()));
        fs::create_dir_all(directory.join("profiles"))?;
        for name in ["123-2.json", "456-2.json", "unrelated.txt"] {
            fs::write(directory.join("profiles").join(name), b"keep")?;
        }
        fs::write(directory.join("tracking.json"), b"{}")?;
        fs::write(directory.join("user2.dat"), b"synthetic game sentinel")?;
        profile(
            &directory,
            &Selection {
                account: "123".into(),
                slot: 2,
            },
        )?;
        assert!(directory.join("profiles/456-2.json").exists());
        assert!(!directory.join("profiles/123-2.json").exists());
        all(&directory)?;
        assert!(!directory.join("profiles/456-2.json").exists());
        assert!(directory.join("profiles/unrelated.txt").exists());
        assert_eq!(
            fs::read(directory.join("user2.dat"))?,
            b"synthetic game sentinel"
        );
        fs::remove_dir_all(directory)?;
        Ok(())
    }
}
