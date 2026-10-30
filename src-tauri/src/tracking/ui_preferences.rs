//! Bounded, app-owned display preferences. Corrupt/future files are preserved.
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::{Read, Write},
    path::Path,
};

const MAX_BYTES: u64 = 16_384;
const ERROR: &str = "ui_preferences_error";
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MapViewport {
    pub scene_id: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}
impl MapViewport {
    fn valid(&self) -> bool {
        !self.scene_id.is_empty()
            && self.scene_id.len() <= 128
            && [self.x, self.y, self.width, self.height]
                .iter()
                .all(|value| value.is_finite() && value.abs() <= 1_000_000.0)
            && self.width > 0.0
            && self.height > 0.0
    }
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UiPreferences {
    pub version: u8,
    pub section: String,
    pub acts: Vec<String>,
    pub status: String,
    pub spoilers: bool,
    pub map_visited_only: bool,
    #[serde(default)]
    pub map_unlocked_only: bool,
    #[serde(default = "show_collected_default")]
    pub map_show_collected: bool,
    pub map_categories: Vec<String>,
    #[serde(default)]
    pub map_viewport: Option<MapViewport>,
}
fn show_collected_default() -> bool {
    true
}
impl Default for UiPreferences {
    fn default() -> Self {
        Self {
            version: 1,
            section: "Main Progress".into(),
            acts: vec!["1".into(), "2".into(), "3".into()],
            status: "all".into(),
            spoilers: false,
            map_visited_only: false,
            map_unlocked_only: false,
            map_show_collected: true,
            map_categories: Vec::new(),
            map_viewport: None,
        }
    }
}
impl UiPreferences {
    fn valid(&self) -> bool {
        self.map_viewport.as_ref().is_none_or(MapViewport::valid)
            && self.version == 1
            && !self.section.is_empty()
            && self.section.len() <= 64
            && self.acts.len() <= 3
            && self
                .acts
                .iter()
                .all(|act| matches!(act.as_str(), "1" | "2" | "3"))
            && unique(&self.acts)
            && matches!(self.status.as_str(), "all" | "yes" | "no" | "unknown")
            && self.map_categories.len() <= 100
            && self.map_categories.iter().all(|id| valid_content_id(id))
            && unique(&self.map_categories)
    }
}
fn valid_content_id(id: &str) -> bool {
    id.len() <= 96
        && id.as_bytes().first().is_some_and(u8::is_ascii_lowercase)
        && id.split(['.', '-']).all(|segment| {
            !segment.is_empty()
                && segment
                    .bytes()
                    .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit())
        })
}
fn unique(values: &[String]) -> bool {
    let mut seen = std::collections::HashSet::new();
    values.iter().all(|value| seen.insert(value))
}

pub fn read(directory: &Path) -> Result<UiPreferences, &'static str> {
    let primary = directory.join("ui-preferences.json");
    let backup = directory.join("ui-preferences.json.bak");
    let path = if primary.try_exists().map_err(|_| ERROR)? {
        primary
    } else if backup.try_exists().map_err(|_| ERROR)? {
        backup
    } else {
        return Ok(UiPreferences::default());
    };
    let file = fs::File::open(path).map_err(|_| ERROR)?;
    let mut bytes = Vec::new();
    file.take(MAX_BYTES + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| ERROR)?;
    if bytes.len() as u64 > MAX_BYTES {
        return Err(ERROR);
    }
    let value: UiPreferences = serde_json::from_slice(&bytes).map_err(|_| ERROR)?;
    if !value.valid() {
        return Err(ERROR);
    }
    Ok(value)
}

pub fn write(directory: &Path, value: UiPreferences) -> Result<UiPreferences, &'static str> {
    if !value.valid() {
        return Err("invalid_ui_preferences");
    }
    // Refuse to overwrite a corrupt/future primary, even if its backup is valid.
    read(directory)?;
    let bytes = serde_json::to_vec(&value).map_err(|_| ERROR)?;
    if bytes.len() as u64 > MAX_BYTES {
        return Err("invalid_ui_preferences");
    }
    fs::create_dir_all(directory).map_err(|_| ERROR)?;
    let primary = directory.join("ui-preferences.json");
    let temporary = directory.join("ui-preferences.json.new");
    let backup = directory.join("ui-preferences.json.bak");
    let mut file = fs::File::create(&temporary).map_err(|_| ERROR)?;
    file.write_all(&bytes)
        .and_then(|()| file.sync_all())
        .map_err(|_| ERROR)?;
    drop(file);
    if primary.try_exists().map_err(|_| ERROR)? {
        if backup.try_exists().map_err(|_| ERROR)? {
            fs::remove_file(&backup).map_err(|_| ERROR)?;
        }
        fs::rename(&primary, &backup).map_err(|_| ERROR)?;
    }
    fs::rename(&temporary, &primary).map_err(|_| ERROR)?;
    Ok(value)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn directory(name: &str) -> std::path::PathBuf {
        std::env::temp_dir().join(format!("silksong-ui-prefs-{name}-{}", std::process::id()))
    }
    #[test]
    fn collected_visibility_defaults_for_legacy_and_rejects_malformed_values()
    -> Result<(), Box<dyn std::error::Error>> {
        let mut legacy = serde_json::to_value(UiPreferences::default())?;
        if let Some(object) = legacy.as_object_mut() {
            object.remove("mapShowCollected");
        }
        let parsed: UiPreferences = serde_json::from_value(legacy.clone())?;
        assert!(parsed.map_show_collected);
        for malformed in [
            serde_json::json!("false"),
            serde_json::Value::Null,
            serde_json::json!(0),
        ] {
            legacy["mapShowCollected"] = malformed;
            assert!(serde_json::from_value::<UiPreferences>(legacy.clone()).is_err());
        }
        Ok(())
    }
    #[test]
    fn content_ids_match_frontend_contract() {
        for id in ["category.tools", "a", "map.1-2", "a0.b9"] {
            assert!(valid_content_id(id));
        }
        for id in [
            "",
            "1.tools",
            "Category.tools",
            "category..tools",
            "a--b",
            "a.",
            "a_b",
            "a/b",
            "a.é",
        ] {
            assert!(!valid_content_id(id));
        }
    }
    #[test]
    fn default_roundtrip_and_interrupted_write_recovery() -> Result<(), Box<dyn std::error::Error>>
    {
        let directory = directory("recovery");
        if directory.exists() {
            fs::remove_dir_all(&directory)?;
        }
        assert_eq!(read(&directory)?, UiPreferences::default());
        let chosen = UiPreferences {
            section: "Journal".into(),
            acts: vec!["2".into()],
            status: "unknown".into(),
            spoilers: true,
            map_visited_only: true,
            map_show_collected: false,
            map_categories: vec!["category.explicit-types".into(), "category.crests".into()],
            ..UiPreferences::default()
        };
        assert_eq!(write(&directory, chosen.clone())?, chosen);
        assert_eq!(read(&directory)?, chosen);
        fs::rename(
            directory.join("ui-preferences.json"),
            directory.join("ui-preferences.json.bak"),
        )?;
        fs::write(directory.join("ui-preferences.json.new"), b"{")?;
        assert_eq!(read(&directory)?, chosen);
        write(&directory, UiPreferences::default())?;
        assert_eq!(read(&directory)?, UiPreferences::default());
        fs::remove_dir_all(directory)?;
        Ok(())
    }
    #[test]
    fn invalid_values_do_not_mutate_existing_preferences() -> Result<(), Box<dyn std::error::Error>>
    {
        let directory = directory("invalid");
        if directory.exists() {
            fs::remove_dir_all(&directory)?;
        }
        write(&directory, UiPreferences::default())?;
        let before = fs::read(directory.join("ui-preferences.json"))?;
        for invalid in [
            UiPreferences {
                version: 2,
                ..UiPreferences::default()
            },
            UiPreferences {
                section: "x".repeat(65),
                ..UiPreferences::default()
            },
            UiPreferences {
                acts: vec!["1".into(), "1".into()],
                ..UiPreferences::default()
            },
            UiPreferences {
                acts: vec!["4".into()],
                ..UiPreferences::default()
            },
            UiPreferences {
                status: "active".into(),
                ..UiPreferences::default()
            },
            UiPreferences {
                map_categories: vec!["x".repeat(97)],
                ..UiPreferences::default()
            },
            UiPreferences {
                map_categories: (0..101).map(|n| n.to_string()).collect(),
                ..UiPreferences::default()
            },
        ] {
            assert_eq!(write(&directory, invalid), Err("invalid_ui_preferences"));
        }
        assert_eq!(fs::read(directory.join("ui-preferences.json"))?, before);
        fs::remove_dir_all(directory)?;
        Ok(())
    }
    #[test]
    fn corrupt_future_and_oversized_primary_are_preserved() -> Result<(), Box<dyn std::error::Error>>
    {
        let directory = directory("preserve");
        fs::create_dir_all(&directory)?;
        fs::write(
            directory.join("ui-preferences.json.bak"),
            serde_json::to_vec(&UiPreferences::default())?,
        )?;
        let future = UiPreferences {
            version: 99,
            ..UiPreferences::default()
        };
        for bytes in [
            b"{".to_vec(),
            serde_json::to_vec(&future)?,
            vec![b' '; 16_385],
        ] {
            fs::write(directory.join("ui-preferences.json"), &bytes)?;
            assert_eq!(read(&directory), Err(ERROR));
            assert_eq!(write(&directory, UiPreferences::default()), Err(ERROR));
            assert_eq!(fs::read(directory.join("ui-preferences.json"))?, bytes);
        }
        fs::remove_dir_all(directory)?;
        Ok(())
    }
}
