mod acquisition;
mod cache;
mod catalog;
mod decoder;
pub mod discovery;
pub mod export;
pub mod inspection;
pub mod instance;
mod map_reveal;
pub mod model;
mod observations;
mod preferences;
pub mod reset;
mod strict_json;
mod ui_preferences;

use model::{Freshness, Health, Progress, Selection, SelectionSource, Snapshot};
use std::{path::PathBuf, sync::Mutex};

pub struct TrackingState {
    pub inner: Mutex<Snapshot>,
    refresh_lock: Mutex<()>,
    _storage_lease: Option<instance::StorageLease>,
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
        if let Some(selection) = snapshot.selection.as_ref() {
            match cache::read(&preferences, selection) {
                Ok(Some(cached)) => {
                    snapshot.progress = Some(cached.progress);
                    snapshot.last_success_at = Some(cached.last_success_at);
                    snapshot.freshness = Freshness::Cached;
                }
                Ok(None) => {}
                Err(_) => {
                    log::warn!(target: "tracking", "{{\"event\":\"progress_cache_unavailable\"}}")
                }
            }
        }
        Self {
            inner: Mutex::new(snapshot),
            refresh_lock: Mutex::new(()),
            _storage_lease: None,
            preferences,
            root,
        }
    }
    pub fn with_storage_lease(mut self, lease: instance::StorageLease) -> Self {
        self._storage_lease = Some(lease);
        self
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

impl TrackingState {
    fn apply(
        &self,
        generation: u64,
        progress: Result<Progress, &'static str>,
        now: u64,
    ) -> Result<(), &'static str> {
        let mut snapshot = self.inner.lock().map_err(|_| "tracking_unavailable")?;
        if snapshot.generation != generation || snapshot.selection.is_none() {
            return Ok(());
        }
        match progress {
            Ok(progress) => {
                if snapshot.progress.as_ref() == Some(&progress)
                    && snapshot.health == Health::Watching
                {
                    return Ok(());
                }
                if let Some(selection) = snapshot.selection.as_ref()
                    && cache::write(&self.preferences, selection, &progress, now).is_err()
                {
                    log::warn!(target: "tracking", "{{\"event\":\"progress_cache_unavailable\"}}");
                }
                let Snapshot {
                    progress: previous,
                    recent_items,
                    ..
                } = &mut *snapshot;
                recent_items.observe(previous.as_ref(), &progress, now)?;
                snapshot.progress = Some(progress);
                snapshot.freshness = Freshness::Saved;
                snapshot.last_success_at = Some(now);
                snapshot.health = Health::Watching;
                log::info!(target: "tracking", "{{\"event\":\"saved_progress_updated\"}}");
            }
            Err(error) => {
                snapshot.recent_items.mark_gap();
                let health = match error {
                    "unsupported_platform" | "unsupported_format" | "unsupported_version" => {
                        Health::Unsupported
                    }
                    "permission_denied" => Health::PermissionDenied,
                    "missing" => Health::Missing,
                    _ => Health::Stale,
                };
                if snapshot.health == health {
                    return Ok(());
                }
                snapshot.health = health;
            }
        }
        snapshot.revision += 1;
        Ok(())
    }
    fn refresh(&self) -> Result<(), &'static str> {
        let _refresh = self
            .refresh_lock
            .lock()
            .map_err(|_| "tracking_unavailable")?;
        let snapshot = self.snapshot()?;
        let Some(selection) = snapshot.selection else {
            return Ok(());
        };
        let progress = match self.root.as_deref() {
            None => Err("unsupported_platform"),
            Some(root) => acquisition::stable_snapshot(
                || acquisition::read_bounded(&discovery::selected_path(root, &selection)?),
                || std::thread::sleep(std::time::Duration::from_millis(150)),
            ),
        };
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_err(|_| "clock_unavailable")?
            .as_millis();
        self.apply(
            snapshot.generation,
            progress,
            u64::try_from(now).map_err(|_| "clock_unavailable")?,
        )
    }
}
pub fn start(state: &std::sync::Arc<TrackingState>) -> Result<(), std::io::Error> {
    let weak = std::sync::Arc::downgrade(state);
    std::thread::Builder::new()
        .name("saved-progress".into())
        .spawn(move || {
            while let Some(state) = weak.upgrade() {
                if state.refresh().is_err() {
                    log::warn!(target: "tracking", "{{\"event\":\"tracking_unavailable\"}}");
                }
                drop(state);
                std::thread::sleep(std::time::Duration::from_secs(1));
            }
        })?;
    Ok(())
}

#[tauri::command]
pub fn tracking_snapshot(
    state: tauri::State<'_, std::sync::Arc<TrackingState>>,
) -> Result<Snapshot, &'static str> {
    state.snapshot()
}
#[tauri::command]
pub fn discover_saves(
    state: tauri::State<'_, std::sync::Arc<TrackingState>>,
) -> discovery::Discovery {
    discovery::discover(state.root.as_deref())
}
#[tauri::command]
pub fn select_save(
    selection: Option<Selection>,
    state: tauri::State<'_, std::sync::Arc<TrackingState>>,
) -> Result<Snapshot, &'static str> {
    state.select(selection)
}

#[tauri::command]
pub async fn retry_tracking(
    state: tauri::State<'_, std::sync::Arc<TrackingState>>,
) -> Result<Snapshot, &'static str> {
    let state = std::sync::Arc::clone(&state);
    tauri::async_runtime::spawn_blocking(move || {
        state.refresh()?;
        state.snapshot()
    })
    .await
    .map_err(|_| "tracking_unavailable")?
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    #[test]
    fn saved_updates_replace_rollback_and_reject_old_generation()
    -> Result<(), Box<dyn std::error::Error>> {
        let directory =
            std::env::temp_dir().join(format!("silksong-updates-{}", std::process::id()));
        let root = directory.join("game");
        fs::create_dir_all(root.join("123"))?;
        fs::write(root.join("123/user2.dat"), [])?;
        let state = TrackingState::new(directory.join("app"), Some(root));
        let selection = Selection {
            account: "123".into(),
            slot: 2,
        };
        let generation = state.select(Some(selection.clone()))?.generation;
        let earlier = decoder::project(
            &serde_json::json!({"playerData":{"version":"1.0.30000","geo":1,"scenesVisited":["Synthetic_A"]},"sceneData":{}}),
        )?;
        let later = decoder::project(
            &serde_json::json!({"playerData":{"version":"1.0.30000","geo":9,"scenesVisited":["Synthetic_A","Synthetic_B"]},"sceneData":{}}),
        )?;
        state.apply(generation, Ok(later.clone()), 10)?;
        let revision = state.snapshot()?.revision;
        state.apply(generation, Ok(later.clone()), 11)?;
        assert_eq!(state.snapshot()?.revision, revision);
        state.apply(generation, decoder::decode(&[]), 12)?;
        assert_eq!(state.snapshot()?.progress, Some(later));
        assert_eq!(state.snapshot()?.health, Health::Stale);
        state.apply(generation, Ok(earlier.clone()), 13)?;
        assert_eq!(state.snapshot()?.progress, Some(earlier.clone()));
        state.select(Some(selection))?;
        state.apply(generation, Ok(earlier), 14)?;
        assert_eq!(state.snapshot()?.progress, None);
        fs::remove_dir_all(directory)?;
        Ok(())
    }
    #[test]
    fn observation_lifecycle_keeps_skipped_revisions_and_ignores_cache_and_old_generation()
    -> Result<(), Box<dyn std::error::Error>> {
        let directory =
            std::env::temp_dir().join(format!("silksong-observations-{}", std::process::id()));
        let root = directory.join("game");
        fs::create_dir_all(root.join("123"))?;
        fs::write(root.join("123/user2.dat"), [])?;
        let prefs = directory.join("app");
        let state = TrackingState::new(prefs.clone(), Some(root.clone()));
        let choice = Selection {
            account: "123".into(),
            slot: 2,
        };
        let generation = state.select(Some(choice.clone()))?.generation;
        let project = |dash, jump| {
            decoder::project(
                &serde_json::json!({"playerData":{"version":"1.0.30000", "hasDash":dash, "hasDoubleJump":jump},"sceneData":{}}),
            )
        };
        state.apply(generation, Ok(project(false, false)?), 1)?;
        state.apply(generation, Ok(project(true, false)?), 2)?;
        state.apply(generation, Ok(project(true, true)?), 3)?;
        let feed = state.snapshot()?.recent_items;
        assert_eq!(feed.rows.len(), 2);
        state.apply(generation, Err("invalid_save"), 4)?;
        assert_eq!(state.snapshot()?.recent_items.rows, feed.rows);
        assert!(state.snapshot()?.recent_items.gap);
        state.apply(generation, Ok(project(true, true)?), 5)?;
        assert_eq!(state.snapshot()?.recent_items.rows.len(), 2);
        let restored = TrackingState::new(prefs, Some(root));
        assert!(!restored.snapshot()?.recent_items.ready);
        restored.apply(restored.snapshot()?.generation, Ok(project(true, true)?), 6)?;
        assert!(restored.snapshot()?.recent_items.rows.is_empty());
        let generation2 = state.select(Some(choice))?.generation;
        state.apply(generation, Ok(project(true, true)?), 7)?;
        assert!(!state.snapshot()?.recent_items.ready);
        state.apply(generation2, Ok(project(true, true)?), 8)?;
        assert!(state.snapshot()?.recent_items.rows.is_empty());
        fs::remove_dir_all(directory)?;
        Ok(())
    }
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

#[tauri::command]
pub fn get_ui_preferences(
    state: tauri::State<'_, std::sync::Arc<TrackingState>>,
) -> Result<ui_preferences::UiPreferences, &'static str> {
    let _guard = state
        .refresh_lock
        .lock()
        .map_err(|_| "ui_preferences_error")?;
    ui_preferences::read(&state.preferences)
}
#[tauri::command]
pub fn set_ui_preferences(
    value: ui_preferences::UiPreferences,
    state: tauri::State<'_, std::sync::Arc<TrackingState>>,
) -> Result<ui_preferences::UiPreferences, &'static str> {
    let _guard = state
        .refresh_lock
        .lock()
        .map_err(|_| "ui_preferences_error")?;
    ui_preferences::write(&state.preferences, value)
}
