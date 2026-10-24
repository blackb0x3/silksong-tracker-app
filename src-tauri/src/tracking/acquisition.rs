use super::{
    decoder::{MAX_ENCODED, decode},
    model::Progress,
};
use std::{fs::File, io::Read, path::Path};

pub fn read_bounded(path: &Path) -> Result<Vec<u8>, &'static str> {
    let file = File::open(path).map_err(|error| match error.kind() {
        std::io::ErrorKind::NotFound => "missing",
        std::io::ErrorKind::PermissionDenied => "permission_denied",
        _ => "read_failed",
    })?;
    if file.metadata().map_err(|_| "read_failed")?.len() > MAX_ENCODED as u64 {
        return Err("save_too_large");
    }
    let mut bytes = Vec::new();
    file.take((MAX_ENCODED + 1) as u64)
        .read_to_end(&mut bytes)
        .map_err(|_| "read_failed")?;
    if bytes.len() > MAX_ENCODED {
        return Err("save_too_large");
    }
    Ok(bytes)
}
pub fn stable_snapshot(
    mut read: impl FnMut() -> Result<Vec<u8>, &'static str>,
    pause: impl FnOnce(),
) -> Result<Progress, &'static str> {
    let first = read()?;
    pause();
    let second = read()?;
    if first != second {
        return Err("changing_save");
    }
    decode(&second)
}
#[cfg(test)]
mod tests {
    use super::*;
    use base64::{Engine, engine::general_purpose::STANDARD};
    #[test]
    fn partial_change_and_permission_failure_do_not_publish()
    -> Result<(), Box<dyn std::error::Error>> {
        let bytes = STANDARD
            .decode(include_str!("../../../src/__tests__/fixtures/tracking-save.base64").trim())?;
        let mut reads = 0;
        let changed = stable_snapshot(
            || {
                reads += 1;
                if reads == 1 {
                    Ok(bytes.clone())
                } else {
                    Ok(vec![0])
                }
            },
            || {},
        );
        assert_eq!(changed, Err("changing_save"));
        assert_eq!(
            stable_snapshot(|| Err("permission_denied"), || {}),
            Err("permission_denied")
        );
        assert!(stable_snapshot(|| Ok(vec![0]), || {}).is_err());
        assert!(stable_snapshot(|| Ok(bytes.clone()), || {}).is_ok());
        Ok(())
    }
}
