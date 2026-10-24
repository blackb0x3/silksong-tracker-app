use super::{TrackingState, decoder};
use std::{fs, io::Write, path::Path, sync::Arc};
use tauri_plugin_dialog::DialogExt;

fn write_new_json(path: &Path, json: &str, game_root: Option<&Path>) -> Result<(), &'static str> {
    if path.extension().and_then(|s| s.to_str()) != Some("json") {
        return Err("choose_new_json_file");
    }
    let parent = path
        .parent()
        .ok_or("export_failed")?
        .canonicalize()
        .map_err(|_| "export_failed")?;
    if let Some(root) = game_root.and_then(|r| r.canonicalize().ok())
        && parent.starts_with(root)
    {
        return Err("choose_non_game_directory");
    }
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(path)
        .map_err(|error| {
            if error.kind() == std::io::ErrorKind::AlreadyExists {
                "choose_new_json_file"
            } else {
                "export_failed"
            }
        })?;
    file.write_all(json.as_bytes())
        .and_then(|()| file.sync_all())
        .map_err(|_| "export_failed")
}
#[tauri::command]
pub async fn export_inspection(
    json: String,
    app: tauri::AppHandle,
    state: tauri::State<'_, Arc<TrackingState>>,
) -> Result<&'static str, &'static str> {
    let value = decoder::parse_json(json.as_bytes())?;
    if !value.is_object() {
        return Err("invalid_save");
    }
    let root = state.root.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let choice = app
            .dialog()
            .file()
            .set_title("Export inspected JSON to a new file")
            .add_filter("Decoded JSON", &["json"])
            .set_file_name("silksong-inspection.json")
            .blocking_save_file();
        let Some(choice) = choice else {
            return Ok("cancelled");
        };
        let path = choice.into_path().map_err(|_| "export_failed")?;
        write_new_json(&path, &json, root.as_deref())?;
        Ok("saved")
    })
    .await
    .map_err(|_| "export_failed")?
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn export_roundtrips_without_overwriting_files_or_game_directory()
    -> Result<(), Box<dyn std::error::Error>> {
        let root = std::env::temp_dir().join(format!("silksong-export-{}", std::process::id()));
        let game = root.join("game");
        fs::create_dir_all(&game)?;
        let json = "{\"synthetic\":true}";
        let target = root.join("export.json");
        write_new_json(&target, json, Some(&game))?;
        assert_eq!(fs::read_to_string(&target)?, json);
        assert_eq!(
            write_new_json(&target, "{}", Some(&game)),
            Err("choose_new_json_file")
        );
        assert_eq!(
            write_new_json(&game.join("export.json"), json, Some(&game)),
            Err("choose_non_game_directory")
        );
        assert!(write_new_json(&root.join("user2.dat"), json, None).is_err());
        fs::remove_dir_all(root)?;
        Ok(())
    }
}
