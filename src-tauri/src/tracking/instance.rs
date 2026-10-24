use std::{fs, path::Path};

/// Held for the application lifetime; prevents two processes racing fixed staging files.
pub struct StorageLease {
    _file: fs::File,
}
pub fn acquire(directory: &Path) -> Result<StorageLease, &'static str> {
    fs::create_dir_all(directory).map_err(|_| "Tracker storage is unavailable")?;
    let file = fs::OpenOptions::new()
        .read(true)
        .write(true)
        .create(true)
        .truncate(false)
        .open(directory.join("tracking.lock"))
        .map_err(|_| "Tracker storage is unavailable")?;
    file.try_lock()
        .map_err(|_| "Tracker storage is already in use or cannot be locked")?;
    Ok(StorageLease { _file: file })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn competing_storage_handles_cannot_write_concurrently()
    -> Result<(), Box<dyn std::error::Error>> {
        let directory = std::env::temp_dir().join(format!("silksong-lock-{}", std::process::id()));
        let first = acquire(&directory)?;
        assert!(acquire(&directory).is_err());
        drop(first);
        let next = acquire(&directory)?;
        drop(next);
        fs::remove_dir_all(directory)?;
        Ok(())
    }
}
