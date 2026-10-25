use super::model::{Progress, Selection};
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::{Read, Write},
    path::{Path, PathBuf},
};

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CachedProgress {
    version: u8,
    selection: Selection,
    pub progress: Progress,
    pub last_success_at: u64,
}
fn path(directory: &Path, selection: &Selection) -> Result<PathBuf, &'static str> {
    if !selection.valid() {
        return Err("cache_error");
    }
    Ok(directory
        .join("profiles")
        .join(format!("{}-{}.json", selection.account, selection.slot)))
}
fn valid(cache: &CachedProgress, selection: &Selection) -> bool {
    const MAX: u64 = 9_007_199_254_740_991;
    let p = &cache.progress;
    let counts = [
        p.summary.rosaries,
        p.summary.shell_shards,
        p.summary.permadeath_mode,
    ];
    cache.version == 1
        && &cache.selection == selection
        && super::decoder::supports_version(&p.game_version)
        && cache.last_success_at <= 8_640_000_000_000_000
        && counts.iter().all(|n| n.is_none_or(|v| v <= MAX))
        && p.summary
            .completion_percentage
            .is_none_or(|n| n.is_finite() && n >= 0.0)
        && p.summary
            .play_time
            .is_none_or(|n| n.is_finite() && n >= 0.0)
        && p.map_reveal.as_ref().is_none_or(super::map_reveal::valid)
        && p.items.len() <= 10000
        && p.rooms.len() <= 10000
        && p.visited_scene_ids.len() <= 10000
        && p.visited_scene_ids
            .iter()
            .all(|id| !id.is_empty() && id.len() <= 128)
        && p.items.iter().all(|item| {
            !item.id.is_empty() && item.id.len() <= 96 && item.quantity.is_none_or(|v| v <= MAX)
        })
        && p.rooms
            .iter()
            .all(|room| !room.id.is_empty() && room.id.len() <= 128)
}
pub fn read(
    directory: &Path,
    selection: &Selection,
) -> Result<Option<CachedProgress>, &'static str> {
    let target = path(directory, selection)?;
    let file = match fs::File::open(&target) {
        Ok(file) => file,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            match fs::File::open(target.with_extension("json.bak")) {
                Ok(file) => file,
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
                Err(_) => return Err("cache_error"),
            }
        }
        Err(_) => return Err("cache_error"),
    };
    let mut bytes = Vec::new();
    file.take(4 * 1024 * 1024 + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| "cache_error")?;
    if bytes.len() > 4 * 1024 * 1024 {
        return Err("cache_error");
    }
    let cache = serde_json::from_slice(&bytes).map_err(|_| "cache_error")?;
    if !valid(&cache, selection) {
        return Err("cache_error");
    }
    Ok(Some(cache))
}
pub fn write(
    directory: &Path,
    selection: &Selection,
    progress: &Progress,
    last_success_at: u64,
) -> Result<(), &'static str> {
    read(directory, selection)?;
    let cache = CachedProgress {
        version: 1,
        selection: selection.clone(),
        progress: progress.clone(),
        last_success_at,
    };
    if !valid(&cache, selection) {
        return Err("cache_error");
    }
    let target = path(directory, selection)?;
    fs::create_dir_all(directory.join("profiles")).map_err(|_| "cache_error")?;
    let temporary = target.with_extension("json.new");
    let backup = target.with_extension("json.bak");
    let bytes = serde_json::to_vec(&cache).map_err(|_| "cache_error")?;
    let mut file = fs::File::create(&temporary).map_err(|_| "cache_error")?;
    file.write_all(&bytes)
        .and_then(|()| file.sync_all())
        .map_err(|_| "cache_error")?;
    drop(file);
    if target.exists() {
        if backup.exists() {
            fs::remove_file(&backup).map_err(|_| "cache_error")?;
        }
        fs::rename(&target, &backup).map_err(|_| "cache_error")?;
    }
    fs::rename(&temporary, &target).map_err(|_| "cache_error")
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn observed_schema_versions_round_trip_and_unknown_versions_are_rejected()
    -> Result<(), Box<dyn std::error::Error>> {
        let directory =
            std::env::temp_dir().join(format!("silksong-cache-versions-{}", std::process::id()));
        let selection = Selection {
            account: "123".into(),
            slot: 1,
        };
        for version in ["1.0.29315", "1.0.30000"] {
            let progress = super::super::decoder::project(
                &serde_json::json!({"playerData":{"version":version},"sceneData":{}}),
            )?;
            write(&directory, &selection, &progress, 10)?;
            assert_eq!(
                read(&directory, &selection)?.map(|cache| cache.progress),
                Some(progress.clone())
            );
            let mut unsupported = progress;
            unsupported.game_version = "1.0.29316".into();
            assert_eq!(
                write(&directory, &selection, &unsupported, 11),
                Err("cache_error")
            );
        }
        fs::remove_dir_all(directory)?;
        Ok(())
    }
    #[test]
    fn caches_are_partitioned_and_corruption_is_preserved() -> Result<(), Box<dyn std::error::Error>>
    {
        let directory = std::env::temp_dir().join(format!("silksong-cache-{}", std::process::id()));
        let a = Selection {
            account: "123".into(),
            slot: 2,
        };
        let b = Selection {
            account: "456".into(),
            slot: 2,
        };
        let progress = super::super::decoder::project(
            &serde_json::json!({"playerData":{"version":"1.0.30000","geo":1,"completionPercentage":12.5},"sceneData":{}}),
        )?;
        write(&directory, &a, &progress, 10)?;
        assert_eq!(
            read(&directory, &a)?.map(|c| c.progress),
            Some(progress.clone())
        );
        assert!(read(&directory, &b)?.is_none());
        let target = path(&directory, &a)?;
        fs::rename(&target, target.with_extension("json.bak"))?;
        assert_eq!(
            read(&directory, &a)?.map(|c| c.progress),
            Some(progress.clone())
        );
        fs::write(&target, b"{\"version\":999}")?;
        assert!(write(&directory, &a, &progress, 11).is_err());
        assert_eq!(fs::read(&target)?, b"{\"version\":999}");
        fs::remove_dir_all(directory)?;
        Ok(())
    }
}
