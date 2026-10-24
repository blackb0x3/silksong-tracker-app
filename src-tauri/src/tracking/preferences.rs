use super::model::Selection;
use serde::{Deserialize, Serialize};
use std::{fs, path::Path};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Preferences {
    version: u8,
    selection: Option<Selection>,
}

pub fn read(directory: &Path) -> Result<Option<Selection>, &'static str> {
    let primary = directory.join("tracking.json");
    let backup = directory.join("tracking.json.bak");
    let file = if primary.try_exists().map_err(|_| "preferences_error")? {
        primary
    } else if backup.try_exists().map_err(|_| "preferences_error")? {
        backup
    } else {
        return Ok(None);
    };
    use std::io::Read;
    let file = fs::File::open(file).map_err(|_| "preferences_error")?;
    let mut bytes = Vec::new();
    file.take(4097)
        .read_to_end(&mut bytes)
        .map_err(|_| "preferences_error")?;
    if bytes.len() > 4096 {
        return Err("preferences_error");
    }
    let preferences: Preferences =
        serde_json::from_slice(&bytes).map_err(|_| "preferences_error")?;
    if preferences.version != 1 || preferences.selection.as_ref().is_some_and(|s| !s.valid()) {
        return Err("preferences_error");
    }
    Ok(preferences.selection)
}

pub fn write(directory: &Path, selection: Option<Selection>) -> Result<(), &'static str> {
    if selection.as_ref().is_some_and(|s| !s.valid()) {
        return Err("invalid_selection");
    }
    // Preserve corrupt/future preferences until the user explicitly resets them.
    read(directory)?;
    fs::create_dir_all(directory).map_err(|_| "preferences_error")?;
    let primary = directory.join("tracking.json");
    let temporary = directory.join("tracking.json.new");
    let backup = directory.join("tracking.json.bak");
    let bytes = serde_json::to_vec(&Preferences {
        version: 1,
        selection,
    })
    .map_err(|_| "preferences_error")?;
    use std::io::Write;
    let mut file = fs::File::create(&temporary).map_err(|_| "preferences_error")?;
    file.write_all(&bytes)
        .and_then(|()| file.sync_all())
        .map_err(|_| "preferences_error")?;
    drop(file);
    if primary.try_exists().map_err(|_| "preferences_error")? {
        if backup.exists() {
            fs::remove_file(&backup).map_err(|_| "preferences_error")?;
        }
        fs::rename(&primary, &backup).map_err(|_| "preferences_error")?;
    }
    if fs::rename(&temporary, &primary).is_err() {
        return Err("preferences_error");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn choice_is_stable_and_interrupted_write_recovers() -> Result<(), Box<dyn std::error::Error>> {
        let directory = std::env::temp_dir().join(format!("silksong-prefs-{}", std::process::id()));
        fs::create_dir_all(&directory)?;
        let selected = Selection {
            account: "123".into(),
            slot: 2,
        };
        write(&directory, Some(selected.clone()))?;
        assert_eq!(read(&directory)?, Some(selected.clone()));
        fs::rename(
            directory.join("tracking.json"),
            directory.join("tracking.json.bak"),
        )?;
        fs::write(directory.join("tracking.json.new"), b"{")?;
        assert_eq!(read(&directory)?, Some(selected));
        write(&directory, None)?;
        assert_eq!(read(&directory)?, None);
        fs::write(
            directory.join("tracking.json"),
            b"{\"version\":99,\"selection\":null}",
        )?;
        assert_eq!(write(&directory, None), Err("preferences_error"));
        fs::remove_dir_all(directory)?;
        Ok(())
    }
}
