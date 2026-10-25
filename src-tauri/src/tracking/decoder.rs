use super::model::{Progress, Summary};
use aes::cipher::{BlockDecryptMut, KeyInit, block_padding::Pkcs7};
use base64::{Engine, engine::general_purpose::STANDARD};
use serde_json::Value;

pub const MAX_ENCODED: usize = 8 * 1024 * 1024;
pub const MAX_DECODED: usize = 4 * 1024 * 1024;
const HEADER: [u8; 22] = [
    0, 1, 0, 0, 0, 255, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0, 0, 6, 1, 0, 0, 0,
];
const KEY: &[u8; 32] = b"UKu52ePUBwetZ9wNX88o54dnfKRu0T1l";
const SUPPORTED_VERSIONS: [&str; 2] = ["1.0.29315", "1.0.30000"];

pub fn supports_version(version: &str) -> bool {
    SUPPORTED_VERSIONS.contains(&version)
}
const MAX_SAFE_INTEGER: u64 = 9_007_199_254_740_991;

pub fn decode(bytes: &[u8]) -> Result<Progress, &'static str> {
    project(&decode_json(bytes)?)
}
pub fn decode_json(bytes: &[u8]) -> Result<Value, &'static str> {
    if bytes.len() > MAX_ENCODED {
        return Err("save_too_large");
    }
    if bytes.len() < 22 {
        return Err("invalid_save");
    }
    if bytes.get(..22) != Some(HEADER.as_slice()) {
        return Err("unsupported_format");
    }
    let mut length = 0usize;
    let mut width = 0;
    for index in 0..5 {
        let byte = *bytes.get(22 + index).ok_or("invalid_save")?;
        length |= usize::from(byte & 127) << (7 * index);
        width += 1;
        if byte < 128 {
            break;
        }
    }
    let last = *bytes.get(21 + width).ok_or("invalid_save")?;
    if last >= 128 || (width > 1 && last == 0) || length > 0x7fffffff {
        return Err("invalid_save");
    }
    let end = 22 + width + length;
    if bytes.len() != end + 1 || bytes.get(end) != Some(&11) {
        return Err("invalid_save");
    }
    let payload = &bytes[22 + width..end];
    let mut encrypted = STANDARD.decode(payload).map_err(|_| "invalid_save")?;
    if encrypted.is_empty()
        || encrypted.len() % 16 != 0
        || STANDARD.encode(&encrypted).as_bytes() != payload
    {
        return Err("invalid_save");
    }
    if encrypted.len() > MAX_DECODED + 16 {
        return Err("save_too_large");
    }
    let plaintext = ecb::Decryptor::<aes::Aes256>::new(KEY.into())
        .decrypt_padded_mut::<Pkcs7>(&mut encrypted)
        .map_err(|_| "invalid_save")?;
    parse_json(plaintext)
}
pub fn parse_json(bytes: &[u8]) -> Result<Value, &'static str> {
    if bytes.len() > MAX_DECODED {
        return Err("save_too_large");
    }
    let strict: super::strict_json::StrictValue =
        serde_json::from_slice(bytes).map_err(|_| "invalid_save")?;
    let value = strict.0;
    let mut count = 0;
    validate_tree(&value, 0, &mut count)?;
    Ok(value)
}
fn validate_tree(value: &Value, depth: usize, count: &mut usize) -> Result<(), &'static str> {
    *count += 1;
    if depth > 64 || *count > 100_000 {
        return Err("save_too_large");
    }
    match value {
        Value::Array(values) => {
            for value in values {
                validate_tree(value, depth + 1, count)?;
            }
        }
        Value::Object(values) => {
            for value in values.values() {
                validate_tree(value, depth + 1, count)?;
            }
        }
        _ => {}
    }
    Ok(())
}
fn count(
    player: &serde_json::Map<String, Value>,
    field: &str,
) -> Result<Option<u64>, &'static str> {
    match player.get(field) {
        None => Ok(None),
        Some(value) => value
            .as_u64()
            .filter(|value| *value <= MAX_SAFE_INTEGER)
            .map(Some)
            .ok_or("invalid_fields"),
    }
}
fn nonnegative_number(
    player: &serde_json::Map<String, Value>,
    field: &str,
) -> Result<Option<f64>, &'static str> {
    match player.get(field) {
        None => Ok(None),
        Some(value) => value
            .as_f64()
            .filter(|value| value.is_finite() && *value >= 0.0)
            .map(Some)
            .ok_or("invalid_fields"),
    }
}
pub fn project(value: &Value) -> Result<Progress, &'static str> {
    let root = value.as_object().ok_or("invalid_fields")?;
    let player = root
        .get("playerData")
        .and_then(Value::as_object)
        .ok_or("invalid_fields")?;
    if !root.get("sceneData").is_some_and(Value::is_object) {
        return Err("invalid_fields");
    }
    let version = player
        .get("version")
        .and_then(Value::as_str)
        .filter(|version| supports_version(version))
        .ok_or("unsupported_version")?;
    let play_time = nonnegative_number(player, "playTime")?;
    let mut visited_scene_ids = Vec::new();
    if let Some(visited) = player.get("scenesVisited") {
        let visited = visited
            .as_array()
            .filter(|a| a.len() <= 10000)
            .ok_or("invalid_fields")?;
        let mut seen = std::collections::BTreeSet::new();
        for scene in visited {
            let id = scene
                .as_str()
                .filter(|s| !s.is_empty() && s.len() <= 128)
                .ok_or("invalid_fields")?;
            if seen.insert(id) {
                visited_scene_ids.push(id.to_owned());
            }
        }
    }
    Ok(Progress {
        game_version: version.into(),
        summary: Summary {
            completion_percentage: nonnegative_number(player, "completionPercentage")?,
            play_time,
            rosaries: count(player, "geo")?,
            shell_shards: count(player, "ShellShards")?,
            permadeath_mode: count(player, "permadeathMode")?,
        },
        items: super::catalog::project(value)?,
        map_reveal: Some(super::map_reveal::project(player)?),
        rooms: super::catalog::rooms(&visited_scene_ids, player.contains_key("scenesVisited"))?,
        visited_scene_ids,
        visited_scenes_known: player.contains_key("scenesVisited"),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn older_observed_schema_decodes_without_relabeling_or_fabricating_evidence()
    -> Result<(), Box<dyn std::error::Error>> {
        // Synthetic Node AES fixture; contains no real player save contents.
        let bytes = STANDARD.decode(
            include_str!("../../../src/__tests__/fixtures/tracking-save-1.0.29315.base64").trim(),
        )?;
        let progress = decode(&bytes)?;
        assert_eq!(progress.game_version, "1.0.29315");
        assert_eq!(progress.summary.completion_percentage, Some(90.5));
        assert_eq!(progress.summary.permadeath_mode, Some(0));
        assert_eq!(progress.visited_scene_ids, ["Tut_02", "Bone_12"]);
        assert_eq!(
            progress
                .map_reveal
                .as_ref()
                .and_then(|reveal| reveal.mapped_scene_ids.as_ref()),
            Some(&vec!["Tut_02".to_owned()])
        );
        let mut value = decode_json(&bytes)?;
        let newer = {
            value["playerData"]["version"] = Value::String("1.0.30000".into());
            project(&value)?
        };
        assert_eq!(progress.items, newer.items);
        assert_eq!(progress.rooms, newer.rooms);
        assert!(
            progress
                .items
                .iter()
                .any(|item| item.acquired == super::super::model::Fact::Unknown)
        );
        value["playerData"]["version"] = Value::String("1.0.29316".into());
        assert_eq!(project(&value), Err("unsupported_version"));
        value["playerData"]["version"] = Value::String("1.0.29315".into());
        value["playerData"]["geo"] = Value::String("123".into());
        assert_eq!(project(&value), Err("invalid_fields"));
        Ok(())
    }
    #[test]
    fn independent_node_fixture_decodes_and_preserves_unknowns()
    -> Result<(), Box<dyn std::error::Error>> {
        let bytes = STANDARD
            .decode(include_str!("../../../src/__tests__/fixtures/tracking-save.base64").trim())?;
        let progress = decode(&bytes)?;
        assert_eq!(progress.summary.rosaries, Some(12));
        assert_eq!(progress.summary.shell_shards, None);
        assert_eq!(progress.visited_scene_ids.len(), 1);
        assert_eq!(progress.rooms.len(), 565);
        assert!(
            progress
                .rooms
                .iter()
                .all(|room| room.map_owned == super::super::model::Fact::Unknown)
        );
        assert!(decode(&bytes[..bytes.len() - 1]).is_err());
        assert_eq!(decode(&[]), Err("invalid_save"));
        assert_eq!(decode(&bytes[..10]), Err("invalid_save"));
        let mut extra = bytes.clone();
        extra.push(0);
        assert!(decode(&extra).is_err());
        assert!(decode(&vec![0; MAX_ENCODED + 1]).is_err());
        Ok(())
    }
    #[test]
    fn completion_accepts_decimal_json_without_weakening_counts()
    -> Result<(), Box<dyn std::error::Error>> {
        for (token, expected) in [("0.0", 0.0), ("12.5", 12.5), ("12", 12.0)] {
            let json = format!(
                r#"{{"playerData":{{"version":"1.0.30000","completionPercentage":{token}}},"sceneData":{{}}}}"#
            );
            let progress = project(&parse_json(json.as_bytes())?)?;
            assert_eq!(progress.summary.completion_percentage, Some(expected));
        }
        for token in ["-0.5", "null", "true", r#""12.5""#] {
            let json = format!(
                r#"{{"playerData":{{"version":"1.0.30000","completionPercentage":{token}}},"sceneData":{{}}}}"#
            );
            assert_eq!(
                project(&parse_json(json.as_bytes())?),
                Err("invalid_fields")
            );
        }
        let fractional_count =
            parse_json(br#"{"playerData":{"version":"1.0.30000","geo":1.5},"sceneData":{}}"#)?;
        assert_eq!(project(&fractional_count), Err("invalid_fields"));
        Ok(())
    }
    #[test]
    fn strict_json_and_semantics_reject_ambiguous_or_unsupported_data() {
        assert!(parse_json(br#"{"a":1,"a":2}"#).is_err());
        assert!(parse_json(br#"{"a":{"b":1,"b":2}}"#).is_err());
        assert!(parse_json(&[255]).is_err());
        assert!(parse_json(&vec![b' '; MAX_DECODED + 1]).is_err());
        for version in ["", "future"] {
            assert_eq!(
                project(&serde_json::json!({"playerData":{"version":version},"sceneData":{}})),
                Err("unsupported_version")
            );
        }
        assert!(
            project(
                &serde_json::json!({"playerData":{"version":"1.0.30000","geo":-1},"sceneData":{}})
            )
            .is_err()
        );
        assert!(project(&serde_json::json!({"playerData":{"version":"1.0.30000","scenesVisited":[1]},"sceneData":{}})).is_err());
    }
}
