use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Selection {
    pub account: String,
    pub slot: u8,
}
impl Selection {
    pub fn valid(&self) -> bool {
        !self.account.is_empty()
            && self.account.len() <= 20
            && self.account.bytes().all(|b| b.is_ascii_digit())
            && (1..=4).contains(&self.slot)
    }
}
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Fact {
    Yes,
    No,
    #[default]
    Unknown,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Summary {
    pub completion_percentage: Option<f64>,
    pub play_time: Option<f64>,
    pub rosaries: Option<u64>,
    pub shell_shards: Option<u64>,
    pub permadeath_mode: Option<u64>,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Item {
    pub id: String,
    pub acquired: Fact,
    pub quantity: Option<u64>,
    #[serde(default)]
    pub discovered: Fact,
    #[serde(default)]
    pub active: Fact,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Room {
    pub id: String,
    pub visited: Fact,
    pub map_owned: Fact,
    pub revealed: Fact,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Progress {
    pub game_version: String,
    pub summary: Summary,
    pub items: Vec<Item>,
    pub rooms: Vec<Room>,
    pub visited_scenes_known: bool,
    pub visited_scene_ids: Vec<String>,
    #[serde(default)]
    pub map_reveal: Option<super::map_reveal::MapReveal>,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Health {
    ChooseSlot,
    Reading,
    Watching,
    Missing,
    Stale,
    Unsupported,
    PermissionDenied,
    PreferencesError,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SelectionSource {
    None,
    Explicit,
    Remembered,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Freshness {
    None,
    Saved,
    Cached,
}
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub selection: Option<Selection>,
    pub selection_source: SelectionSource,
    pub generation: u64,
    pub revision: u64,
    pub loaded_slot: &'static str,
    pub health: Health,
    pub last_success_at: Option<u64>,
    pub freshness: Freshness,
    pub progress: Option<Progress>,
    pub recent_items: super::observations::RecentItems,
}
impl Default for Snapshot {
    fn default() -> Self {
        Self {
            selection: None,
            selection_source: SelectionSource::None,
            generation: 0,
            revision: 0,
            loaded_slot: "unknown",
            health: Health::ChooseSlot,
            last_success_at: None,
            freshness: Freshness::None,
            progress: None,
            recent_items: super::observations::RecentItems::default(),
        }
    }
}
#[cfg(test)]
mod tests {
    #[test]
    fn empty_snapshot_matches_shared_fixture() -> Result<(), Box<dyn std::error::Error>> {
        let expected: serde_json::Value = serde_json::from_str(include_str!(
            "../../../src/__tests__/fixtures/tracking-empty.json"
        ))?;
        assert_eq!(serde_json::to_value(super::Snapshot::default())?, expected);
        assert!(
            super::Selection {
                account: "123".into(),
                slot: 2
            }
            .valid()
        );
        assert!(
            !super::Selection {
                account: "../123".into(),
                slot: 2
            }
            .valid()
        );
        Ok(())
    }
}
