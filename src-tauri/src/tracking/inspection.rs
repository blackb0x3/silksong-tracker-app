use super::{
    TrackingState, acquisition, decoder, discovery,
    model::{Progress, Selection},
};
use serde::Serialize;
use std::sync::Arc;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Inspection {
    pub selection: Option<Selection>,
    pub generation: Option<u64>,
    pub json: String,
    pub progress: Option<Progress>,
    pub supported: bool,
}
fn inspect(bytes: &[u8], format: &str) -> Result<Inspection, &'static str> {
    let value = match format {
        "binary" => decoder::decode_json(bytes)?,
        "json" => decoder::parse_json(bytes)?,
        _ => return Err("invalid_format"),
    };
    if !value
        .get("playerData")
        .is_some_and(serde_json::Value::is_object)
        || !value
            .get("sceneData")
            .is_some_and(serde_json::Value::is_object)
    {
        return Err("invalid_fields");
    }
    let progress = match decoder::project(&value) {
        Ok(progress) => Some(progress),
        Err("unsupported_version") => None,
        Err(error) => return Err(error),
    };
    let json = serde_json::to_string(&value).map_err(|_| "invalid_save")?;
    Ok(Inspection {
        selection: None,
        generation: None,
        supported: progress.is_some(),
        progress,
        json,
    })
}
#[tauri::command]
pub async fn inspect_save(bytes: Vec<u8>, format: String) -> Result<Inspection, &'static str> {
    if bytes.len() > decoder::MAX_ENCODED {
        return Err("save_too_large");
    }
    tauri::async_runtime::spawn_blocking(move || inspect(&bytes, &format))
        .await
        .map_err(|_| "inspection_failed")?
}
#[tauri::command]
pub async fn inspect_selected(
    state: tauri::State<'_, Arc<TrackingState>>,
) -> Result<Inspection, &'static str> {
    let state = Arc::clone(&state);
    tauri::async_runtime::spawn_blocking(move || {
        let snapshot = state.snapshot()?;
        let selection = snapshot.selection.ok_or("no_selection")?;
        let root = state.root.as_deref().ok_or("unsupported_platform")?;
        let first = acquisition::read_bounded(&discovery::selected_path(root, &selection)?)?;
        std::thread::sleep(std::time::Duration::from_millis(150));
        let second = acquisition::read_bounded(&discovery::selected_path(root, &selection)?)?;
        if first != second {
            return Err("changing_save");
        }
        let mut result = inspect(&second, "binary")?;
        if state.snapshot()?.generation != snapshot.generation {
            return Err("selection_changed");
        }
        result.selection = Some(selection);
        result.generation = Some(snapshot.generation);
        Ok(result)
    })
    .await
    .map_err(|_| "inspection_failed")?
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn imported_progress_has_no_observation_channel() -> Result<(), Box<dyn std::error::Error>> {
        let imported = inspect(
            br#"{"playerData":{"version":"1.0.30000","hasDash":true},"sceneData":{}}"#,
            "json",
        )?;
        assert!(imported.progress.is_some());
        assert!(imported.selection.is_none());
        let serialized = serde_json::to_value(imported)?;
        assert!(serialized.get("recentItems").is_none());
        Ok(())
    }
    #[test]
    fn explicit_json_has_no_binary_fallback_and_unknown_version_is_diagnostic()
    -> Result<(), Box<dyn std::error::Error>> {
        let data = br#"{"playerData":{"version":"future"},"sceneData":{}}"#;
        let inspection = inspect(data, "json")?;
        assert!(!inspection.supported);
        assert!(inspection.progress.is_none());
        assert!(inspect(data, "binary").is_err());
        assert!(inspect(b"{", "json").is_err());
        assert!(
            inspect(
                br#"{"playerData":{},"sceneData":{},"sceneData":{}}"#,
                "json"
            )
            .is_err()
        );
        assert!(inspect(&vec![0; decoder::MAX_DECODED + 1], "json").is_err());
        assert!(inspection.selection.is_none());
        assert!(inspection.generation.is_none());
        Ok(())
    }
}
