//! Original projection of the attributed, bundled factual catalog.
//! Missing records are unknown; inventory quantities never prove lifetime acquisition.
use super::model::{Fact, Item, Room};
use serde::Deserialize;
use serde_json::Value;
use std::sync::OnceLock;

#[derive(Deserialize)]
struct Catalog {
    entries: Vec<Entry>,
    rooms: Vec<CatalogRoom>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CatalogRoom {
    id: String,
    scene_id: String,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Entry {
    id: String,
    rules: Vec<Rule>,
    kill_target: Option<u64>,
    category_id: String,
    #[serde(default)]
    variants: Vec<String>,
    #[serde(default)]
    upgrades: Vec<String>,
}
#[derive(Deserialize)]
struct Rule {
    kind: String,
    args: Vec<Value>,
}
static CATALOG: OnceLock<Result<Catalog, &'static str>> = OnceLock::new();

fn safe_quantity(value: &Value) -> Option<u64> {
    value
        .as_u64()
        .filter(|quantity| *quantity <= 9_007_199_254_740_991)
}

fn boolean(value: Option<&Value>) -> Fact {
    match value.and_then(Value::as_bool) {
        Some(true) => Fact::Yes,
        Some(false) => Fact::No,
        None => Fact::Unknown,
    }
}
fn any(facts: impl IntoIterator<Item = Fact>) -> Fact {
    let mut result = Fact::No;
    let mut seen = false;
    for fact in facts {
        seen = true;
        match fact {
            Fact::Yes => return Fact::Yes,
            Fact::Unknown => result = Fact::Unknown,
            Fact::No => {}
        }
    }
    if seen { result } else { Fact::Unknown }
}
fn collection<'a>(player: &'a Value, name: &str, id: &str) -> Option<&'a Value> {
    player
        .get(name)?
        .get("savedData")?
        .as_array()?
        .iter()
        .find(|entry| entry.get("Name").and_then(Value::as_str) == Some(id))?
        .get("Data")
}
fn scene<'a>(root: &'a Value, name: &str, rule: &Rule) -> Option<&'a Value> {
    let room = rule.args.first()?.as_str()?;
    let id = rule.args.get(1)?.as_str()?;
    root.get("sceneData")?
        .get(name)?
        .get("serializedList")?
        .as_array()?
        .iter()
        .find(|entry| {
            entry.get("SceneName").and_then(Value::as_str) == Some(room)
                && entry.get("ID").and_then(Value::as_str) == Some(id)
        })?
        .get("Value")
}
fn evaluate(root: &Value, rule: &Rule, target: Option<u64>) -> (Fact, Option<u64>) {
    let unknown = (Fact::Unknown, None);
    let Some(player) = root.get("playerData") else {
        return unknown;
    };
    if rule.kind == "quillVariant" {
        return (
            match (
                player.get("hasQuill").and_then(Value::as_bool),
                player.get("QuillState").and_then(Value::as_u64),
                rule.args.first().and_then(Value::as_u64),
            ) {
                (Some(false), _, _) => Fact::No,
                (Some(true), Some(actual), Some(required)) => {
                    if actual == required {
                        Fact::Yes
                    } else {
                        Fact::No
                    }
                }
                _ => Fact::Unknown,
            },
            None,
        );
    }
    let Some(id) = rule.args.first().and_then(Value::as_str) else {
        return unknown;
    };
    let field = player.get(id);
    let fact = match rule.kind.as_str() {
        "flag" => boolean(field),
        "flagAnyOf" => any(rule
            .args
            .iter()
            .map(|arg| boolean(arg.as_str().and_then(|key| player.get(key))))),
        "flagMin" => match (
            field.and_then(Value::as_f64),
            rule.args.get(1).and_then(Value::as_f64),
        ) {
            (Some(actual), Some(required)) => {
                if actual >= required {
                    Fact::Yes
                } else {
                    Fact::No
                }
            }
            _ => Fact::Unknown,
        },
        "flagReturn" => return (Fact::Unknown, field.and_then(safe_quantity)),
        "tool" => any(rule.args.iter().map(|arg| {
            boolean(
                arg.as_str()
                    .and_then(|key| collection(player, "Tools", key))
                    .and_then(|data| data.get("IsUnlocked")),
            )
        })),
        "crest" => {
            boolean(collection(player, "ToolEquips", id).and_then(|data| data.get("IsUnlocked")))
        }
        "collectable" => {
            return (
                Fact::Unknown,
                collection(player, "Collectables", id)
                    .and_then(|data| data.get("Amount"))
                    .and_then(safe_quantity),
            );
        }
        "relic" => any([
            boolean(collection(player, "Relics", id).and_then(|data| data.get("IsCollected"))),
            boolean(
                collection(player, "Relics", id).and_then(|data| data.get("HasSeenInRelicBoard")),
            ),
        ]),
        // Entries are a constructed Materium board's collection, distinct from
        // obtaining the physical Materium pickup. Missing construction is unknown.
        "materium" => match boolean(player.get("ConstructedMaterium")) {
            Fact::Yes => any([
                boolean(
                    collection(player, "MateriumCollected", id)
                        .and_then(|data| data.get("IsCollected")),
                ),
                boolean(
                    collection(player, "MateriumCollected", id)
                        .and_then(|data| data.get("HasSeenInRelicBoard")),
                ),
            ]),
            other => other,
        },
        "mementoDeposit" => boolean(
            collection(player, "MementosDeposited", id).and_then(|data| data.get("IsDeposited")),
        ),
        "quest" => boolean(
            collection(player, "QuestCompletionData", id).and_then(|data| data.get("IsCompleted")),
        ),
        "quill" => {
            return (
                boolean(field),
                player.get("QuillState").and_then(safe_quantity),
            );
        }
        "journal" => {
            let kills = player
                .get("EnemyJournalKillData")
                .and_then(|data| data.get("list"))
                .and_then(Value::as_array)
                .and_then(|entries| {
                    entries
                        .iter()
                        .find(|entry| entry.get("Name").and_then(Value::as_str) == Some(id))
                })
                .and_then(|entry| entry.get("Record"))
                .and_then(|record| record.get("Kills"))
                .and_then(safe_quantity);
            return (
                match kills {
                    Some(kills) if kills >= target.unwrap_or(1) => Fact::Yes,
                    Some(_) => Fact::No,
                    None => Fact::Unknown,
                },
                kills,
            );
        }
        "sceneVisited" => match player.get("scenesVisited").and_then(Value::as_array) {
            Some(rooms) if rooms.iter().all(Value::is_string) => {
                if rooms.iter().any(|room| room.as_str() == Some(id)) {
                    Fact::Yes
                } else {
                    Fact::No
                }
            }
            _ => Fact::Unknown,
        },
        "sceneDataBool" => boolean(scene(root, "persistentBools", rule)),
        "sceneDataInt" => match (
            scene(root, "persistentInts", rule).and_then(Value::as_i64),
            rule.args.get(2).and_then(Value::as_i64),
        ) {
            (Some(actual), Some(required)) => {
                if actual == required {
                    Fact::Yes
                } else {
                    Fact::No
                }
            }
            _ => Fact::Unknown,
        },
        // Upstream labels cache/rock zero and sentinel semantics provisional.
        // Unsupported rules remain visible without fabricated completion.
        _ => Fact::Unknown,
    };
    (fact, None)
}

pub fn project(root: &Value) -> Result<Vec<Item>, &'static str> {
    let catalog = CATALOG.get_or_init(|| {
        serde_json::from_str(include_str!("../../../src/content/catalog.json"))
            .map_err(|_| "invalid_catalog")
    });
    let catalog = catalog.as_ref().map_err(|error| *error)?;
    Ok(catalog
        .entries
        .iter()
        .map(|entry| {
            let results: Vec<_> = entry
                .rules
                .iter()
                .map(|rule| evaluate(root, rule, entry.kill_target))
                .collect();
            let quantity = results.iter().find_map(|(_, quantity)| *quantity);
            let discovered = if entry.rules.iter().any(|rule| rule.kind == "journal") {
                if quantity.is_some_and(|count| count > 0) {
                    Fact::Yes
                } else {
                    Fact::Unknown
                }
            } else {
                Fact::Unknown
            };
            let active = any(entry
                .rules
                .iter()
                .filter(|rule| rule.kind == "quest")
                .map(|rule| {
                    boolean(
                        root.get("playerData")
                            .and_then(|player| {
                                rule.args
                                    .first()
                                    .and_then(Value::as_str)
                                    .and_then(|id| collection(player, "QuestCompletionData", id))
                            })
                            .and_then(|data| data.get("IsAccepted")),
                    )
                }));
            Item {
                id: entry.id.clone(),
                discovered,
                active,
                acquired: any(results.into_iter().map(|(fact, _)| fact)),
                quantity,
            }
        })
        .collect())
}

pub fn rooms(visited: &[String], known: bool) -> Result<Vec<Room>, &'static str> {
    let catalog = CATALOG.get_or_init(|| {
        serde_json::from_str(include_str!("../../../src/content/catalog.json"))
            .map_err(|_| "invalid_catalog")
    });
    let catalog = catalog.as_ref().map_err(|error| *error)?;
    Ok(catalog
        .rooms
        .iter()
        .map(|room| Room {
            id: room.id.clone(),
            visited: if !known {
                Fact::Unknown
            } else if visited.contains(&room.scene_id) {
                Fact::Yes
            } else {
                Fact::No
            },
            map_owned: Fact::Unknown,
            revealed: Fact::Unknown,
        })
        .collect())
}

/// Conservative, audited physical acquisition policy. See docs/recent-items-policy.md.
pub(super) fn observation_policy() -> Result<&'static [super::observations::Eligible], &'static str>
{
    static POLICY: OnceLock<Result<Vec<super::observations::Eligible>, &'static str>> =
        OnceLock::new();
    POLICY
        .get_or_init(build_observation_policy)
        .as_ref()
        .map(Vec::as_slice)
        .map_err(|error| *error)
}
fn build_observation_policy() -> Result<Vec<super::observations::Eligible>, &'static str> {
    let catalog = CATALOG
        .get_or_init(|| {
            serde_json::from_str(include_str!("../../../src/content/catalog.json"))
                .map_err(|_| "invalid_catalog")
        })
        .as_ref()
        .map_err(|error| *error)?;
    Ok(catalog
        .entries
        .iter()
        .filter(|entry| {
            let category = entry.category_id.trim_start_matches("category.");
            matches!(
                category,
                "abilities"
                    | "tools"
                    | "crests"
                    | "keys"
                    | "mapping-supplies"
                    | "craftmetals"
                    | "mask-shards"
                    | "memory-lockets"
                    | "mossberries"
                    | "pale-oil"
                    | "relics"
                    | "materium"
                    | "silkeaters"
                    | "spool-fragments"
                    | "upgrades"
            ) && (entry.variants.is_empty() || entry.id == "item.mapping-supplies.quill")
                && !entry.id.starts_with("item.upgrades.base-")
                && !entry.rules.is_empty()
                && entry.rules.iter().all(|rule| {
                    matches!(
                        rule.kind.as_str(),
                        "tool"
                            | "crest"
                            | "flag"
                            | "flagAnyOf"
                            | "flagMin"
                            | "sceneDataBool"
                            | "relic"
                            | "materium"
                            | "quill"
                    )
                })
        })
        .map(|entry| super::observations::Eligible {
            id: entry.id.clone(),
            upgrade: entry.category_id == "category.upgrades"
                || catalog
                    .entries
                    .iter()
                    .any(|other| other.upgrades.contains(&entry.id)),
            upgrades: entry.upgrades.clone(),
            alternatives: catalog
                .entries
                .iter()
                .find(|parent| {
                    parent.variants.contains(&entry.id)
                        && parent.variants.iter().all(|id| {
                            catalog
                                .entries
                                .iter()
                                .find(|child| &child.id == id)
                                .is_some_and(|child| child.upgrades.is_empty())
                        })
                })
                .map(|parent| parent.variants.clone())
                .unwrap_or_default(),
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn acquired(root: &Value, id: &str) -> Result<Fact, Box<dyn std::error::Error>> {
        Ok(project(root)?
            .into_iter()
            .find(|item| item.id == id)
            .ok_or("missing coverage item")?
            .acquired)
    }

    #[test]
    fn reviewed_coverage_separates_pickups_from_deposits_and_installation()
    -> Result<(), Box<dyn std::error::Error>> {
        // Entirely synthetic: no user-save data is embedded in this fixture.
        let root: Value = serde_json::from_str(include_str!(
            "../../../src/__tests__/fixtures/tracking-coverage.json"
        ))?;
        let ids = [
            "item.abilities.beastling-call",
            "item.abilities.elegy-of-the-deep",
            "item.keys.bellhome-key",
            "item.keys.white-key",
            "item.collectibles.farsight",
            "item.collectibles.materium",
            "item.collectibles.crawbell",
            "item.collectibles.conjoined-heart",
            "item.silkeaters.silkeater-underworks",
            "item.memory-lockets.memory-locket-bone-bottom",
            "item.spool-fragments.spool-fragment-7",
            "item.collectibles.hunter-s-journal",
            "item.collectibles.plasmium-gland",
            "item.collectibles.growstone",
        ];
        for id in ids {
            assert_eq!(acquired(&root, id)?, Fact::Yes, "{id}");
            assert_eq!(
                acquired(&json!({"playerData": {}}), id)?,
                Fact::Unknown,
                "{id}"
            );
        }
        for id in [
            "item.bellhome.farsight",
            "item.bellhome.materium",
            "item.bellhome.crawbell",
            "item.mementos.conjoined-heart",
        ] {
            assert_eq!(acquired(&root, id)?, Fact::No, "{id}");
        }
        // Rollback and malformed records never retain prior acquisition.
        for (replacement, expected) in [(json!(false), Fact::No), (json!("true"), Fact::Unknown)] {
            let mut changed = root.clone();
            if let Some(player) = changed["playerData"].as_object_mut() {
                for value in player.values_mut().filter(|value| value.is_boolean()) {
                    *value = replacement.clone();
                }
            }
            if let Some(records) =
                changed["sceneData"]["persistentBools"]["serializedList"].as_array_mut()
            {
                for record in records {
                    record["Value"] = replacement.clone();
                }
            }
            if let Some(quests) =
                changed["playerData"]["QuestCompletionData"]["savedData"].as_array_mut()
            {
                for quest in quests {
                    quest["Data"]["IsCompleted"] = replacement.clone();
                }
            }
            for id in ids {
                assert_eq!(acquired(&changed, id)?, expected, "{id}");
            }
        }
        Ok(())
    }

    #[test]
    fn alternate_locket_and_white_key_routes_do_not_require_current_inventory()
    -> Result<(), Box<dyn std::error::Error>> {
        for (quest, pickup) in [(true, false), (false, true), (true, true)] {
            let root = json!({
                "playerData": {"QuestCompletionData": {"savedData": [
                    {"Name":"Rock Rollers", "Data":{"IsCompleted":quest}}
                ]}},
                "sceneData": {"persistentBools": {"serializedList": [
                    {"SceneName":"Bone_10", "ID":"Collectable Item Pickup Locket", "Value":pickup}
                ]}}
            });
            assert_eq!(
                acquired(&root, "item.memory-lockets.memory-locket-bone-bottom")?,
                Fact::Yes
            );
        }
        for (found, bought) in [(true, false), (false, true)] {
            let root =
                json!({"playerData": {"collectedWardKey":found, "MerchantEnclaveWardKey":bought}});
            assert_eq!(acquired(&root, "item.keys.white-key")?, Fact::Yes);
        }
        Ok(())
    }

    #[test]
    fn troupe_location_is_not_spool_reward_evidence() -> Result<(), Box<dyn std::error::Error>> {
        let id = "item.spool-fragments.spool-fragment-7";
        assert_eq!(
            acquired(&json!({"playerData":{"CaravanTroupeLocation":10}}), id)?,
            Fact::Unknown
        );
        assert_eq!(
            acquired(
                &json!({"playerData":{"CaravanTroupeLocation":10,"MetCaravanTroupeLeaderJudge":false}}),
                id
            )?,
            Fact::No
        );
        assert_eq!(
            acquired(
                &json!({"playerData":{"CaravanTroupeLocation":0,"MetCaravanTroupeLeaderJudge":true}}),
                id
            )?,
            Fact::Yes
        );
        Ok(())
    }

    const CONSUMED_PICKUPS: [(&str, &str); 4] = [
        ("item.collectibles.cogheart-piece-memorium", "Arborium_10"),
        (
            "item.collectibles.cogheart-piece-whispering-vaults",
            "Library_16",
        ),
        ("item.collectibles.cogheart-piece-citadel-halls", "Song_26"),
        ("item.collectibles.ruined-tool", "Shadow_Weavehome"),
    ];

    #[test]
    fn silkshot_variants_complete_the_parent_without_completing_other_repairs()
    -> Result<(), Box<dyn std::error::Error>> {
        let variants = [
            ("WebShot Forge", "item.tools.silkshot-forge"),
            ("WebShot Architect", "item.tools.silkshot-architect"),
            ("WebShot Weaver", "item.tools.silkshot-weaver"),
        ];
        for (name, owned_id) in variants {
            let root = json!({"playerData":{"Tools":{"savedData":[
                {"Name":name,"Data":{"IsUnlocked":true,"IsHidden":false}}
            ]}}});
            assert_eq!(acquired(&root, "item.tools.silkshot")?, Fact::Yes);
            for (_, id) in variants {
                assert_eq!(
                    acquired(&root, id)?,
                    if id == owned_id {
                        Fact::Yes
                    } else {
                        Fact::Unknown
                    }
                );
            }
        }
        Ok(())
    }

    #[test]
    fn crawbell_pickup_and_installation_require_their_own_persistent_evidence()
    -> Result<(), Box<dyn std::error::Error>> {
        let pickup_id = "item.collectibles.crawbell";
        let installation_id = "item.bellhome.crawbell";
        for (pickup, installed, amount, acquired_pickup, acquired_installation) in [
            (
                Value::Null,
                json!(false),
                Value::Null,
                Fact::Unknown,
                Fact::No,
            ),
            (json!(true), json!(false), json!(1), Fact::Yes, Fact::No),
            (json!(true), json!(false), json!(0), Fact::Yes, Fact::No),
            (Value::Null, json!(true), json!(0), Fact::Yes, Fact::Yes),
            (json!(false), json!(false), json!(0), Fact::No, Fact::No),
            (
                json!("true"),
                json!("true"),
                json!(1),
                Fact::Unknown,
                Fact::Unknown,
            ),
            // Held quantity is not the tracker's lifetime-acquisition contract.
            (Value::Null, json!(false), json!(1), Fact::Unknown, Fact::No),
        ] {
            let root = json!({"playerData":{
                "CrawbellInstalled":installed,
                "Collectables":{"savedData":[{"Name":"Crawbell","Data":{"Amount":amount}}]}
            },"sceneData":{"persistentBools":{"serializedList":[
                {"SceneName":"Room_CrowCourt_02","ID":"Collectable Item Pickup Crawbell","Value":pickup}
            ]}}});
            assert_eq!(acquired(&root, pickup_id)?, acquired_pickup);
            assert_eq!(acquired(&root, installation_id)?, acquired_installation);
        }
        let unrelated = json!({"playerData":{
            "CrawbellInstalled":false,
            "MementosDeposited":{"savedData":[{"Name":"Crowman Memento","Data":{"IsDeposited":true}}]}
        },"sceneData":{"persistentBools":{"serializedList":[
            {"SceneName":"Wrong_Room","ID":"Collectable Item Pickup Crawbell","Value":true},
            {"SceneName":"Room_CrowCourt_02","ID":"Collectable Item Pickup","Value":true}
        ]}}});
        assert_eq!(acquired(&unrelated, pickup_id)?, Fact::Unknown);
        assert_eq!(acquired(&unrelated, installation_id)?, Fact::No);
        Ok(())
    }

    #[test]
    fn silk_skill_flags_cover_restore_points_before_tool_records()
    -> Result<(), Box<dyn std::error::Error>> {
        for (skill, flag, tool) in [
            ("silkspear", "hasNeedleThrow", "Silk Spear"),
            ("thread-storm", "hasThreadSphere", "Thread Sphere"),
            ("cross-stitch", "hasParry", "Parry"),
            ("sharpdart", "hasSilkCharge", "Silk Charge"),
            ("rune-rage", "hasSilkBomb", "Silk Bomb"),
            ("pale-nails", "hasSilkBossNeedle", "Silk Boss Needle"),
        ] {
            let id = format!("item.abilities.{skill}");
            let flag_only = json!({"playerData": {flag: true}});
            assert_eq!(acquired(&flag_only, &id)?, Fact::Yes);
            let tool_only = json!({"playerData": {"Tools":{"savedData":[
                {"Name":tool,"Data":{"IsUnlocked":true}}
            ]}}});
            assert_eq!(acquired(&tool_only, &id)?, Fact::Yes);
            let negative = json!({"playerData": {flag: false,"Tools":{"savedData":[
                {"Name":tool,"Data":{"IsUnlocked":false}}
            ]}}});
            assert_eq!(acquired(&negative, &id)?, Fact::No);
            assert_eq!(
                acquired(&json!({"playerData": {flag: "true"}}), &id)?,
                Fact::Unknown
            );
            assert_eq!(acquired(&json!({"playerData": {}}), &id)?, Fact::Unknown);
        }
        Ok(())
    }

    #[test]
    fn scene_object_identity_preserves_significant_whitespace()
    -> Result<(), Box<dyn std::error::Error>> {
        let id = "item.caches-secrets.breakable-wall-second-song-10";
        for (object, expected) in [
            ("Breakable Wall  second", Fact::Yes),
            ("Breakable Wall second", Fact::Unknown),
        ] {
            let root = json!({"playerData":{},"sceneData":{"persistentBools":{"serializedList":[
                {"SceneName":"Song_10","ID":object,"Value":true}
            ]}}});
            assert_eq!(acquired(&root, id)?, expected);
        }
        Ok(())
    }

    #[test]
    fn materium_entries_require_the_constructed_board() -> Result<(), Box<dyn std::error::Error>> {
        for evidence in ["IsCollected", "HasSeenInRelicBoard"] {
            for (built, expected) in [
                (json!(true), Fact::Yes),
                (json!(false), Fact::No),
                (Value::Null, Fact::Unknown),
                (json!("true"), Fact::Unknown),
            ] {
                let root = json!({"playerData":{
                    "ConstructedMaterium":built,
                    "MateriumCollected":{"savedData":[{"Name":"Silk","Data":{evidence:true}}]}
                }});
                assert_eq!(acquired(&root, "item.materium.silk")?, expected);
                // A board entry cannot prove the physical pickup was collected.
                assert_eq!(
                    acquired(&root, "item.collectibles.materium")?,
                    Fact::Unknown
                );
            }
        }
        assert_eq!(
            acquired(
                &json!({"playerData":{"ConstructedMaterium":true}}),
                "item.materium.silk"
            )?,
            Fact::Unknown
        );
        Ok(())
    }

    #[test]
    fn consumed_quest_pickups_use_persistent_location_evidence()
    -> Result<(), Box<dyn std::error::Error>> {
        // Synthetic snapshots: inventory can empty after use without erasing
        // the per-location pickup. Each profile is projected independently.
        for (collected, amount, expected) in [
            (false, 0, Fact::No),
            (true, 1, Fact::Yes),
            (true, 0, Fact::Yes),
            (false, 0, Fact::No),
        ] {
            let pickups: Vec<_> = CONSUMED_PICKUPS
                .iter()
                .map(|(_, scene)| {
                    json!({"SceneName": scene, "ID": "Collectable Item Pickup", "Value": collected})
                })
                .collect();
            let root = json!({
                "playerData": {
                    "Collectables": {"savedData": [
                        {"Name": "Broken SilkShot", "Data": {"Amount": amount}},
                        {"Name": "Cog Heart Pieces", "Data": {"Amount": amount * 3}}
                    ]},
                    "Tools": {"savedData": [
                        {"Name": "WebShot Forge", "Data": {"IsUnlocked": collected && amount == 0}}
                    ]},
                    "defeatedSongChevalierBoss": false
                },
                "sceneData": {"persistentBools": {"serializedList": pickups}}
            });
            let items = project(&root)?;
            for (id, _) in CONSUMED_PICKUPS {
                let item = items
                    .iter()
                    .find(|item| item.id == id)
                    .ok_or("missing pickup")?;
                assert_eq!(item.acquired, expected, "{id}");
                assert_eq!(item.quantity, None);
            }
            // Collecting/using the Cogheart is not evidence of a boss defeat.
            assert_eq!(
                items
                    .iter()
                    .find(|item| item.id == "item.bosses.second-sentinel")
                    .ok_or("missing boss")?
                    .acquired,
                Fact::No
            );
        }
        Ok(())
    }

    #[test]
    fn quest_pickups_require_the_exact_scene_and_boolean() -> Result<(), Box<dyn std::error::Error>>
    {
        for (id, scene) in CONSUMED_PICKUPS {
            for value in [Value::Null, json!("true"), json!(1), json!({})] {
                let root = json!({
                    "playerData": {},
                    "sceneData": {"persistentBools": {"serializedList": [
                        {"SceneName": scene, "ID": "Collectable Item Pickup", "Value": value},
                        {"SceneName": "Other_Room", "ID": "Collectable Item Pickup", "Value": true}
                    ]}}
                });
                assert_eq!(
                    project(&root)?
                        .iter()
                        .find(|item| item.id == id)
                        .ok_or("missing pickup")?
                        .acquired,
                    Fact::Unknown
                );
            }
            let root = json!({"playerData": {}, "sceneData": {"persistentBools": {"serializedList": [
                {"SceneName": scene, "ID": "Collectable Item Pickup", "Value": true}
            ]}}});
            let items = project(&root)?;
            for (other_id, _) in CONSUMED_PICKUPS {
                assert_eq!(
                    items
                        .iter()
                        .find(|item| item.id == other_id)
                        .ok_or("missing pickup")?
                        .acquired,
                    if other_id == id {
                        Fact::Yes
                    } else {
                        Fact::Unknown
                    }
                );
            }
        }
        // Inventory, tool completion and boss defeat alone do not fabricate
        // per-location pickup evidence when those records are unavailable.
        let root = json!({"playerData": {
            "Collectables": {"savedData": [
                {"Name": "Broken SilkShot", "Data": {"Amount": 1}},
                {"Name": "Cog Heart Pieces", "Data": {"Amount": 3}}
            ]},
            "Tools": {"savedData": [{"Name": "WebShot Forge", "Data": {"IsUnlocked": true}}]},
            "defeatedSongChevalierBoss": true
        }});
        let items = project(&root)?;
        for (id, _) in CONSUMED_PICKUPS {
            assert_eq!(
                items
                    .iter()
                    .find(|item| item.id == id)
                    .ok_or("missing pickup")?
                    .acquired,
                Fact::Unknown
            );
        }
        Ok(())
    }

    #[test]
    fn quill_variants_require_owned_quill_and_exact_state() -> Result<(), Box<dyn std::error::Error>>
    {
        for state in [1, 2, 3] {
            let root = json!({"playerData":{"hasQuill":true,"QuillState":state}});
            assert_eq!(
                check(&root, "quillVariant", json!([state]), None)?.0,
                Fact::Yes
            );
            assert_eq!(
                check(&root, "quillVariant", json!([state + 1]), None)?.0,
                Fact::No
            );
        }
        assert_eq!(
            check(&json!({"playerData":{}}), "quillVariant", json!([1]), None)?.0,
            Fact::Unknown
        );
        assert_eq!(
            check(
                &json!({"playerData":{"hasQuill":false,"QuillState":1}}),
                "quillVariant",
                json!([1]),
                None
            )?
            .0,
            Fact::No
        );
        Ok(())
    }
    #[test]
    fn journal_encounter_and_accepted_wish_are_separate_from_completion()
    -> Result<(), Box<dyn std::error::Error>> {
        let visited = rooms(&["Tut_02".into()], true)?;
        assert_eq!(
            visited
                .iter()
                .find(|room| room.id == "room.tut-02")
                .map(|room| &room.visited),
            Some(&Fact::Yes)
        );
        assert!(
            visited
                .iter()
                .all(|room| room.map_owned == Fact::Unknown && room.revealed == Fact::Unknown)
        );
        assert!(
            rooms(&[], false)?
                .iter()
                .all(|room| room.visited == Fact::Unknown)
        );
        let root = json!({"playerData": {"EnemyJournalKillData": {"list": [{"Name":"MossBone Crawler","Record":{"Kills":1}}]}, "QuestCompletionData":{"savedData":[{"Name":"Citadel Seeker", "Data":{"IsAccepted":true,"IsCompleted":false}}]}}});
        let catalog = CATALOG
            .get_or_init(|| {
                serde_json::from_str(include_str!("../../../src/content/catalog.json"))
                    .map_err(|_| "invalid_catalog")
            })
            .as_ref()
            .map_err(|error| *error)?;
        let projected = project(&root)?;
        for entry in &catalog.entries {
            if entry.rules.iter().any(|rule| {
                rule.kind == "quest"
                    && rule.args.first().and_then(Value::as_str) == Some("Citadel Seeker")
            }) {
                let item = projected
                    .iter()
                    .find(|item| item.id == entry.id)
                    .ok_or("missing fixture item")?;
                assert_eq!(item.active, Fact::Yes);
                assert_eq!(item.acquired, Fact::No);
            }
        }
        Ok(())
    }
    fn check(
        root: &Value,
        kind: &str,
        args: Value,
        target: Option<u64>,
    ) -> Result<(Fact, Option<u64>), Box<dyn std::error::Error>> {
        let rule: Rule = serde_json::from_value(json!({"kind":kind,"args":args}))?;
        Ok(evaluate(root, &rule, target))
    }
    #[test]
    fn families_preserve_positive_negative_and_unknown() -> Result<(), Box<dyn std::error::Error>> {
        let root = json!({"playerData":{
            "yes":true,"no":false,"bad":"true","level":2,"hasQuill":true,"QuillState":3,"scenesVisited":["Room"],
            "Tools":{"savedData":[{"Name":"Tool","Data":{"IsUnlocked":true}}]},
            "ToolEquips":{"savedData":[{"Name":"Crest","Data":{"IsUnlocked":false}}]},
            "QuestCompletionData":{"savedData":[{"Name":"Quest","Data":{"IsCompleted":false,"IsAccepted":true}}]},
            "Relics":{"savedData":[{"Name":"Relic","Data":{"IsCollected":true}}]},
            "ConstructedMaterium":true,"MateriumCollected":{"savedData":[{"Name":"Material","Data":{"HasSeenInRelicBoard":true}}]},
            "MementosDeposited":{"savedData":[{"Name":"Memory","Data":{"IsDeposited":true}}]},
            "EnemyJournalKillData":{"list":[{"Name":"Enemy","Record":{"Kills":3}}]}
        },"sceneData":{"persistentBools":{"serializedList":[{"SceneName":"Room","ID":"Pickup","Value":true}]},"persistentInts":{"serializedList":[{"SceneName":"Room","ID":"Mimic","Value":-1}]}}});
        for (kind, args, expected) in [
            ("flag", json!(["yes"]), Fact::Yes),
            ("flag", json!(["no"]), Fact::No),
            ("flag", json!(["bad"]), Fact::Unknown),
            ("flagAnyOf", json!(["no", "missing"]), Fact::Unknown),
            ("flagAnyOf", json!(["missing", "yes"]), Fact::Yes),
            ("flagMin", json!(["level", 2]), Fact::Yes),
            ("flagMin", json!(["level", 3]), Fact::No),
            ("tool", json!(["Tool"]), Fact::Yes),
            ("crest", json!(["Crest"]), Fact::No),
            ("quest", json!(["Quest"]), Fact::No),
            ("relic", json!(["Relic"]), Fact::Yes),
            ("materium", json!(["Material"]), Fact::Yes),
            ("mementoDeposit", json!(["Memory"]), Fact::Yes),
            ("quill", json!(["hasQuill"]), Fact::Yes),
            ("sceneVisited", json!(["Room"]), Fact::Yes),
            ("sceneVisited", json!(["Elsewhere"]), Fact::No),
            ("sceneDataBool", json!(["Room", "Pickup"]), Fact::Yes),
            ("sceneDataInt", json!(["Room", "Mimic", -1]), Fact::Yes),
        ] {
            assert_eq!(
                check(&root, kind, args.clone(), None)?.0,
                expected,
                "{kind}"
            );
            assert_eq!(check(&json!({}), kind, args, None)?.0, Fact::Unknown);
        }
        assert_eq!(
            check(&root, "journal", json!(["Enemy"]), Some(5))?,
            (Fact::No, Some(3))
        );
        assert_eq!(
            check(&root, "journal", json!(["Enemy"]), Some(3))?,
            (Fact::Yes, Some(3))
        );
        for kind in ["sceneDataGeo", "sceneDataIntShards", "sceneDataIntRosaries"] {
            assert_eq!(
                check(&root, kind, json!(["Room", "Mimic"]), None)?.0,
                Fact::Unknown
            );
        }
        Ok(())
    }
    #[test]
    fn malformed_records_and_wrong_rooms_do_not_become_false()
    -> Result<(), Box<dyn std::error::Error>> {
        let root = json!({"playerData": {
            "Tools": {"savedData": [{"Name":"Tool","Data":{"IsUnlocked":1}}]},
            "Collectables": {"savedData": [{"Name":"Resource","Data":{"Amount":-1}}]},
            "scenesVisited": ["Room", 42]
        }, "sceneData": {"persistentBools":{"serializedList":[
            {"SceneName":"Other","ID":"Pickup","Value":true},
            {"SceneName":"Room","ID":"Pickup","Value":"false"}
        ]}}});
        for (kind, args) in [
            ("tool", json!(["Tool"])),
            ("collectable", json!(["Resource"])),
            ("sceneVisited", json!(["Room"])),
            ("sceneDataBool", json!(["Room", "Pickup"])),
        ] {
            assert_eq!(check(&root, kind, args, None)?, (Fact::Unknown, None));
        }
        assert_eq!(any([Fact::No, Fact::Unknown]), Fact::Unknown);
        assert_eq!(any([Fact::Unknown, Fact::Yes]), Fact::Yes);
        assert_eq!(any([Fact::No, Fact::No]), Fact::No);
        Ok(())
    }
    #[test]
    fn boss_journal_rules_require_a_recorded_defeat() -> Result<(), Box<dyn std::error::Error>> {
        // Reference bosses.json specifies required:1 for these journal-backed bosses.
        // The MIT parser's >=0 fallback would falsely finish a zero-kill record.
        for kills in [0, 1] {
            let root = json!({"playerData":{"EnemyJournalKillData":{"list":[{"Name":"Garmond_Zaza","Record":{"Kills":kills}}]}}});
            assert_eq!(
                check(&root, "journal", json!(["Garmond_Zaza"]), None)?.0,
                if kills == 0 { Fact::No } else { Fact::Yes }
            );
        }
        Ok(())
    }
    #[test]
    fn quantities_respect_the_ipc_safe_integer_boundary() -> Result<(), Box<dyn std::error::Error>>
    {
        for (value, expected) in [
            (9_007_199_254_740_991_u64, Some(9_007_199_254_740_991_u64)),
            (9_007_199_254_740_992_u64, None),
            (u64::MAX, None),
        ] {
            let root = json!({"playerData":{
                "counter":value,"hasQuill":true,"QuillState":value,
                "Collectables":{"savedData":[{"Name":"Resource","Data":{"Amount":value}}]},
                "EnemyJournalKillData":{"list":[{"Name":"Enemy","Record":{"Kills":value}}]}
            }});
            for (kind, args) in [
                ("flagReturn", json!(["counter"])),
                ("quill", json!(["hasQuill"])),
                ("collectable", json!(["Resource"])),
                ("journal", json!(["Enemy"])),
            ] {
                assert_eq!(check(&root, kind, args, None)?.1, expected, "{kind}");
            }
            if expected.is_none() {
                assert_eq!(
                    check(&root, "journal", json!(["Enemy"]), Some(1))?.0,
                    Fact::Unknown
                );
            }
        }
        Ok(())
    }
    #[test]
    fn consumed_quantity_does_not_erase_location_and_rollback_replaces_it()
    -> Result<(), Box<dyn std::error::Error>> {
        for amount in [3, 0] {
            let root = json!({"playerData":{"Collectables":{"savedData":[{"Name":"Mossberry","Data":{"Amount":amount}}]}},"sceneData":{"persistentBools":{"serializedList":[{"SceneName":"Tut_02","ID":"moss_berry_fruit","Value":true}]}}});
            let items = project(&root)?;
            let berry = items
                .iter()
                .find(|item| item.id == "item.mossberries.mossberry-1")
                .ok_or("missing berry catalog entry")?;
            assert_eq!(berry.acquired, Fact::Yes);
            assert_eq!(
                check(&root, "collectable", json!(["Mossberry"]), None)?,
                (Fact::Unknown, Some(amount))
            );
        }
        let rolled_back = project(
            &json!({"playerData":{},"sceneData":{"persistentBools":{"serializedList":[{"SceneName":"Tut_02","ID":"moss_berry_fruit","Value":false}]}}}),
        )?;
        assert_eq!(
            rolled_back
                .iter()
                .find(|item| item.id == "item.mossberries.mossberry-1")
                .ok_or("missing berry")?
                .acquired,
            Fact::No
        );
        assert!(project(&json!({}))?.len() > 1400);
        assert!(
            project(&json!({}))?
                .iter()
                .all(|item| item.acquired == Fact::Unknown)
        );
        Ok(())
    }
}
