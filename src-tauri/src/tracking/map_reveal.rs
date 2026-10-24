//! Allowlisted map-rendering inputs. Visits are deliberately not substituted for mapping records.
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::{collections::BTreeMap, sync::OnceLock};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum MapValue {
    Bool(bool),
    Number(f64),
    Text(String),
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MapReveal {
    pub mapped_scene_ids: Option<Vec<String>>,
    pub all_rooms: Option<bool>,
    pub has_quill: Option<bool>,
    pub values: BTreeMap<String, MapValue>,
}
#[derive(Deserialize)]
struct Rules {
    fields: Vec<String>,
}
fn fields() -> Result<&'static [String], &'static str> {
    static RULES: OnceLock<Result<Rules, serde_json::Error>> = OnceLock::new();
    RULES
        .get_or_init(|| {
            serde_json::from_str(include_str!("../../../src/content/map-reveal-rules.json"))
        })
        .as_ref()
        .map(|rules| rules.fields.as_slice())
        .map_err(|_| "map_rules_unavailable")
}
fn optional_bool(player: &Map<String, Value>, name: &str) -> Result<Option<bool>, &'static str> {
    player
        .get(name)
        .map(|value| value.as_bool().ok_or("invalid_fields"))
        .transpose()
}
pub fn project(player: &Map<String, Value>) -> Result<MapReveal, &'static str> {
    let mapped_scene_ids = player
        .get("scenesMapped")
        .map(|value| {
            let array = value
                .as_array()
                .filter(|values| values.len() <= 10000)
                .ok_or("invalid_fields")?;
            array
                .iter()
                .map(|value| {
                    value
                        .as_str()
                        .filter(|id| !id.is_empty() && id.len() <= 128)
                        .map(str::to_owned)
                        .ok_or("invalid_fields")
                })
                .collect::<Result<Vec<_>, _>>()
        })
        .transpose()?;
    let mut values = BTreeMap::new();
    for field in fields()? {
        let Some(value) = player.get(field) else {
            continue;
        };
        let value = match value {
            Value::Bool(value) => MapValue::Bool(*value),
            Value::String(value) if value.len() <= 256 => MapValue::Text(value.clone()),
            Value::Number(value) => MapValue::Number(
                value
                    .as_f64()
                    .filter(|v| v.is_finite())
                    .ok_or("invalid_fields")?,
            ),
            _ => return Err("invalid_fields"),
        };
        values.insert(field.clone(), value);
    }
    Ok(MapReveal {
        mapped_scene_ids,
        all_rooms: optional_bool(player, "mapAllRooms")?,
        has_quill: optional_bool(player, "hasQuill")?,
        values,
    })
}
pub fn valid(reveal: &MapReveal) -> bool {
    let Ok(fields) = fields() else {
        return false;
    };
    reveal.mapped_scene_ids.as_ref().is_none_or(|ids| {
        ids.len() <= 10000 && ids.iter().all(|id| !id.is_empty() && id.len() <= 128)
    }) && reveal.values.len() <= fields.len()
        && reveal.values.iter().all(|(key, value)| {
            fields.contains(key)
                && match value {
                    MapValue::Bool(_) => true,
                    MapValue::Number(value) => value.is_finite(),
                    MapValue::Text(value) => value.len() <= 256,
                }
        })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_map_inputs_are_projected_and_visits_do_not_unlock()
    -> Result<(), Box<dyn std::error::Error>> {
        let player = serde_json::json!({"scenesVisited":["Synthetic"], "scenesMapped":[], "hasQuill":false,"mapAllRooms":false,"HasMossGrottoMap":true,"privateField":"private"});
        let result = project(player.as_object().ok_or("object")?)?;
        assert_eq!(result.mapped_scene_ids, Some(vec![]));
        assert_eq!(result.has_quill, Some(false));
        assert_eq!(result.values.len(), 1);
        assert!(valid(&result));
        let empty = project(&Map::new())?;
        assert_eq!(empty.mapped_scene_ids, None);
        assert_eq!(empty.has_quill, None);
        let malformed = serde_json::json!({"scenesMapped":[1]});
        assert!(project(malformed.as_object().ok_or("object")?).is_err());
        Ok(())
    }
}
