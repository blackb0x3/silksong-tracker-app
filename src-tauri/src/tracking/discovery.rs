use super::model::Selection;
use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Discovery {
    pub status: &'static str,
    pub candidates: Vec<Selection>,
}

pub fn platform_root() -> Option<PathBuf> {
    if !cfg!(target_os = "windows") {
        return None;
    }
    std::env::var_os("USERPROFILE")
        .map(|home| PathBuf::from(home).join("AppData/LocalLow/Team Cherry/Hollow Knight Silksong"))
}
fn io_status(error: &std::io::Error) -> &'static str {
    match error.kind() {
        std::io::ErrorKind::NotFound => "missing",
        std::io::ErrorKind::PermissionDenied => "permission_denied",
        _ => "unavailable",
    }
}
pub fn discover(root: Option<&Path>) -> Discovery {
    let Some(root) = root else {
        return Discovery {
            status: "unsupported",
            candidates: vec![],
        };
    };
    match scan(root) {
        Ok(candidates) => Discovery {
            status: "ready",
            candidates,
        },
        Err(status) => Discovery {
            status,
            candidates: vec![],
        },
    }
}
fn scan(root: &Path) -> Result<Vec<Selection>, &'static str> {
    let directories = fs::read_dir(root).map_err(|e| io_status(&e))?;
    let mut candidates = Vec::new();
    for (index, entry) in directories.enumerate() {
        if index >= 256 {
            return Err("unavailable");
        }
        let entry = entry.map_err(|e| io_status(&e))?;
        if !entry.file_type().map_err(|e| io_status(&e))?.is_dir() {
            continue;
        }
        let Some(account) = entry.file_name().to_str().map(str::to_owned) else {
            continue;
        };
        for slot in 1..=4 {
            let selection = Selection {
                account: account.clone(),
                slot,
            };
            if !selection.valid() {
                continue;
            }
            let path = entry.path().join(format!("user{slot}.dat"));
            match fs::symlink_metadata(path) {
                Ok(metadata) if metadata.file_type().is_file() => candidates.push(selection),
                Ok(_) => {}
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
                Err(error) => return Err(io_status(&error)),
            }
        }
    }
    candidates.sort_by(|a, b| a.account.cmp(&b.account).then(a.slot.cmp(&b.slot)));
    Ok(candidates)
}
pub fn selected_path(root: &Path, selection: &Selection) -> Result<PathBuf, &'static str> {
    if !selection.valid() {
        return Err("invalid_selection");
    }
    let account = root.join(&selection.account);
    let metadata = fs::symlink_metadata(&account).map_err(|e| io_status(&e))?;
    if !metadata.file_type().is_dir() {
        return Err("missing");
    }
    let path = account.join(format!("user{}.dat", selection.slot));
    let metadata = fs::symlink_metadata(&path).map_err(|e| io_status(&e))?;
    if !metadata.file_type().is_file() {
        return Err("missing");
    }
    Ok(path)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn bounded_discovery_keeps_accounts_and_ignores_backups()
    -> Result<(), Box<dyn std::error::Error>> {
        let root = std::env::temp_dir().join(format!("silksong-discovery-{}", std::process::id()));
        for account in ["123", "456", "not-an-account"] {
            fs::create_dir_all(root.join(account))?;
        }
        for file in [
            "123/user2.dat",
            "456/user2.dat",
            "123/user3.dat.new",
            "123/user1.dat.bak1",
            "not-an-account/user1.dat",
        ] {
            fs::write(root.join(file), [])?;
        }
        let found = discover(Some(&root));
        assert_eq!(found.status, "ready");
        assert_eq!(found.candidates.len(), 2);
        assert_eq!(found.candidates[0].account, "123");
        assert_eq!(discover(None).status, "unsupported");
        assert_eq!(discover(Some(&root.join("missing"))).status, "missing");
        assert!(
            selected_path(
                &root,
                &Selection {
                    account: "../123".into(),
                    slot: 2
                }
            )
            .is_err()
        );
        fs::remove_dir_all(root)?;
        Ok(())
    }
}
