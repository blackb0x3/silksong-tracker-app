pub mod discovery;
pub mod model;
mod preferences;

use model::{Health, Selection, SelectionSource, Snapshot};
use std::{path::PathBuf, sync::Mutex};

pub struct TrackingState {
    pub inner: Mutex<Snapshot>,
    pub preferences: PathBuf,
    pub root: Option<PathBuf>,
}
impl TrackingState {
    pub fn new(preferences: PathBuf, root: Option<PathBuf>) -> Self {
        let mut snapshot = Snapshot::default();
        match preferences::read(&preferences) {
            Ok(Some(selection)) => {
                snapshot.selection = Some(selection);
                snapshot.selection_source = SelectionSource::Remembered;
                snapshot.generation = 1;
                snapshot.health = if root.is_some() {
                    Health::Reading
                } else {
                    Health::Unsupported
                };
            }
            Ok(None) => {}
            Err(_) => snapshot.health = Health::PreferencesError,
        }
        Self {
            inner: Mutex::new(snapshot),
            preferences,
            root,
        }
    }
    pub fn snapshot(&self) -> Result<Snapshot, &'static str> {
        self.inner
            .lock()
            .map(|snapshot| snapshot.clone())
            .map_err(|_| "tracking_unavailable")
    }
    pub fn select(&self, selection: Option<Selection>) -> Result<Snapshot, &'static str> {
        let mut snapshot = self.inner.lock().map_err(|_| "tracking_unavailable")?;
        if let Some(ref selection) = selection {
            if !selection.valid() {
                return Err("invalid_selection");
            }
            let root = self.root.as_deref().ok_or("unsupported_platform")?;
            discovery::selected_path(root, selection)?;
        }
        if let Err(error) = preferences::write(&self.preferences, selection.clone()) {
            snapshot.health = Health::PreferencesError;
            snapshot.revision += 1;
            return Err(error);
        }
        let generation = snapshot.generation + 1;
        let revision = snapshot.revision + 1;
        *snapshot = Snapshot {
            selection_source: if selection.is_some() {
                SelectionSource::Explicit
            } else {
                SelectionSource::None
            },
            health: if selection.is_some() {
                Health::Reading
            } else {
                Health::ChooseSlot
            },
            selection,
            generation,
            revision,
            ..Snapshot::default()
        };
        log::info!(target: "tracking", "{{\"event\":\"tracking_selection_changed\"}}");
        Ok(snapshot.clone())
    }
}

#[tauri::command]
pub fn tracking_snapshot(state: tauri::State<'_, TrackingState>) -> Result<Snapshot, &'static str> {
    state.snapshot()
}
#[tauri::command]
pub fn discover_saves(state: tauri::State<'_, TrackingState>) -> discovery::Discovery {
    discovery::discover(state.root.as_deref())
}
#[tauri::command]
pub fn select_save(
    selection: Option<Selection>,
    state: tauri::State<'_, TrackingState>,
) -> Result<Snapshot, &'static str> {
    state.select(selection)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    #[test]
    fn explicit_choice_survives_restart_and_missing_file_without_fallback()
    -> Result<(), Box<dyn std::error::Error>> {
        let directory =
            std::env::temp_dir().join(format!("silksong-selection-{}", std::process::id()));
        let root = directory.join("game");
        let prefs = directory.join("app");
        fs::create_dir_all(root.join("123"))?;
        fs::write(root.join("123/user2.dat"), [])?;
        let state = TrackingState::new(prefs.clone(), Some(root.clone()));
        assert_eq!(state.snapshot()?.selection, None);
        let choice = Selection {
            account: "123".into(),
            slot: 2,
        };
        let selected = state.select(Some(choice.clone()))?;
        assert_eq!(selected.generation, 1);
        fs::remove_file(root.join("123/user2.dat"))?;
        let restored = TrackingState::new(prefs, Some(root));
        assert_eq!(restored.snapshot()?.selection, Some(choice));
        assert_eq!(
            restored.snapshot()?.selection_source,
            SelectionSource::Remembered
        );
        assert!(restored.select(None)?.selection.is_none());
        fs::remove_dir_all(directory)?;
        Ok(())
    }
}
