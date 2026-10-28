//! Session-local observations, captured before frontend polling can skip snapshots.
use super::model::{Fact, Progress};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};

pub(super) struct Eligible {
    pub id: String,
    pub upgrade: bool,
    pub upgrades: Vec<String>,
    pub alternatives: Vec<String>,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Evidence {
    ChangedFromMissing,
    NewlyObserved,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Observation {
    pub item_id: String,
    pub batch: u64,
    pub observed_at: u64,
    pub evidence: Evidence,
    pub kind: &'static str,
}
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentItems {
    pub ready: bool,
    pub segment: u64,
    pub sequence: u64,
    pub reset: bool,
    pub gap: bool,
    pub truncated: bool,
    pub rows: Vec<Observation>,
    #[serde(skip)]
    seen: BTreeSet<String>,
}
impl RecentItems {
    pub fn mark_gap(&mut self) {
        if self.ready {
            self.gap = true;
        }
    }
    pub fn observe(
        &mut self,
        previous: Option<&Progress>,
        current: &Progress,
        now: u64,
    ) -> Result<(), &'static str> {
        let policy = super::catalog::observation_policy()?;
        self.apply(previous, current, now, policy);
        Ok(())
    }
    fn apply(
        &mut self,
        previous: Option<&Progress>,
        current: &Progress,
        now: u64,
        policy: &[Eligible],
    ) {
        let facts = |progress: &Progress| {
            progress
                .items
                .iter()
                .map(|item| (item.id.clone(), item.acquired.clone()))
                .collect::<BTreeMap<_, _>>()
        };
        let next = facts(current);
        let before = previous.map(facts).unwrap_or_default();
        let fact =
            |map: &BTreeMap<String, Fact>, id: &str| map.get(id).cloned().unwrap_or_default();
        let backwards = previous.is_some_and(|old| {
            old.game_version != current.game_version
            || matches!((old.summary.play_time, current.summary.play_time), (Some(a), Some(b)) if b < a)
            || matches!((old.summary.permadeath_mode, current.summary.permadeath_mode), (Some(a), Some(b)) if a != b)
            || policy.iter().any(|entry| matches!((fact(&before, &entry.id), fact(&next, &entry.id)), (Fact::Yes, Fact::No | Fact::Unknown) | (Fact::No, Fact::Unknown)))
        });
        if !self.ready || backwards {
            self.reset = self.ready;
            self.segment += 1;
            self.ready = true;
            self.rows.clear();
            self.truncated = false;
            self.gap = false;
            self.seen = policy
                .iter()
                .filter(|entry| fact(&next, &entry.id) == Fact::Yes)
                .map(|entry| entry.id.clone())
                .collect();
            return;
        }
        self.sequence += 1;
        // Catalog order is display order only, never inferred gameplay order.
        for entry in policy {
            if fact(&next, &entry.id) != Fact::Yes || self.seen.contains(&entry.id) {
                continue;
            }
            let alternative_seen = entry.alternatives.iter().any(|id| self.seen.contains(id));
            self.seen.insert(entry.id.clone());
            if alternative_seen {
                continue;
            }
            if entry.upgrades.iter().any(|id| fact(&next, id) == Fact::Yes) {
                continue;
            }
            self.rows.push(Observation {
                item_id: entry.id.clone(),
                batch: self.sequence,
                observed_at: now,
                evidence: if fact(&before, &entry.id) == Fact::No {
                    Evidence::ChangedFromMissing
                } else {
                    Evidence::NewlyObserved
                },
                kind: if entry.upgrade { "upgrade" } else { "item" },
            });
        }
        if self.rows.len() > 100 {
            self.rows.drain(..self.rows.len() - 100);
            self.truncated = true;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn progress(facts: &[Fact]) -> Progress {
        Progress {
            game_version: "1.0.30000".into(),
            summary: super::super::model::Summary {
                completion_percentage: None,
                play_time: Some(10.0),
                rosaries: None,
                shell_shards: None,
                permadeath_mode: Some(0),
            },
            items: facts
                .iter()
                .enumerate()
                .map(|(i, acquired)| super::super::model::Item {
                    id: format!("item.test.i{i}"),
                    acquired: acquired.clone(),
                    quantity: Some(1),
                    discovered: Fact::Unknown,
                    active: Fact::Unknown,
                })
                .collect(),
            rooms: vec![],
            visited_scenes_known: false,
            visited_scene_ids: vec![],
            map_reveal: None,
        }
    }
    fn policy(count: usize) -> Vec<Eligible> {
        (0..count)
            .map(|i| Eligible {
                id: format!("item.test.i{i}"),
                upgrade: i == 1,
                upgrades: vec![],
                alternatives: vec![],
            })
            .collect()
    }
    #[test]
    fn baseline_evidence_quantity_gap_and_clock() {
        let mut feed = RecentItems::default();
        let first = progress(&[Fact::Yes, Fact::No, Fact::Unknown]);
        let policy = policy(3);
        feed.apply(Some(&first), &first, 100, &policy);
        assert!(feed.rows.is_empty());
        let second = progress(&[Fact::Yes, Fact::Yes, Fact::Unknown]);
        feed.apply(Some(&first), &second, 90, &policy);
        feed.mark_gap();
        let third = progress(&[Fact::Yes, Fact::Yes, Fact::Yes]);
        feed.apply(Some(&second), &third, 80, &policy);
        assert_eq!(feed.rows.len(), 2);
        assert_eq!(feed.rows[0].evidence, Evidence::ChangedFromMissing);
        assert_eq!(feed.rows[1].evidence, Evidence::NewlyObserved);
        assert!(feed.rows[1].batch > feed.rows[0].batch);
        assert!(feed.gap);
        let mut consumed = third.clone();
        consumed.items[0].quantity = Some(0);
        feed.apply(Some(&third), &consumed, 200, &policy);
        assert_eq!(feed.rows.len(), 2);
        assert!(!feed.reset);
    }
    #[test]
    fn resets_on_eligible_loss_playtime_and_mode_not_unrelated_facts() {
        let policy = policy(1);
        let initial = progress(&[Fact::No, Fact::No]);
        let mut feed = RecentItems::default();
        feed.apply(None, &initial, 1, &policy);
        let changed = progress(&[Fact::Yes, Fact::Unknown]);
        feed.apply(Some(&initial), &changed, 2, &policy);
        assert_eq!(feed.rows.len(), 1);
        for replacement in [progress(&[Fact::No]), progress(&[Fact::Unknown])] {
            feed.apply(Some(&changed), &replacement, 3, &policy);
            assert!(feed.reset);
            assert!(feed.rows.is_empty());
        }
        let mut backwards = changed.clone();
        backwards.summary.play_time = Some(1.0);
        feed.apply(Some(&changed), &backwards, 4, &policy);
        assert!(feed.rows.is_empty());
        let mut mode = changed.clone();
        mode.summary.permadeath_mode = Some(1);
        feed.apply(Some(&changed), &mode, 5, &policy);
        assert!(feed.rows.is_empty());
    }
    #[test]
    fn retention_and_upgrades_are_bounded_without_replaying_evicted_rows() {
        let policy = policy(105);
        let baseline = progress(&vec![Fact::No; 105]);
        let all = progress(&vec![Fact::Yes; 105]);
        let mut feed = RecentItems::default();
        feed.apply(None, &baseline, 1, &policy);
        feed.apply(Some(&baseline), &all, 2, &policy);
        assert_eq!(feed.rows.len(), 100);
        assert!(feed.truncated);
        feed.apply(Some(&all), &all, 3, &policy);
        assert_eq!(feed.rows.len(), 100);
        assert_eq!(feed.seen.len(), 105);
        let mut policy = policy.into_iter().take(2).collect::<Vec<_>>();
        policy[0].upgrades.push("item.test.i1".into());
        let mut feed = RecentItems::default();
        feed.apply(None, &baseline, 1, &policy);
        feed.apply(Some(&baseline), &all, 2, &policy);
        assert_eq!(feed.rows.len(), 1);
        assert_eq!(feed.rows[0].kind, "upgrade");
    }
    #[test]
    fn concrete_alternatives_deduplicate_but_later_upgrades_remain_visible() {
        let mut policy = policy(2);
        let missing = progress(&[Fact::No, Fact::No]);
        let base = progress(&[Fact::Yes, Fact::No]);
        let upgraded = progress(&[Fact::Yes, Fact::Yes]);
        policy[0].upgrades.push("item.test.i1".into());
        let mut feed = RecentItems::default();
        feed.apply(None, &missing, 1, &policy);
        feed.apply(Some(&missing), &base, 2, &policy);
        feed.apply(Some(&base), &upgraded, 3, &policy);
        assert_eq!(feed.rows.len(), 2);
        assert_eq!(feed.rows[1].kind, "upgrade");
        policy[0].upgrades.clear();
        for entry in &mut policy {
            entry.alternatives = vec!["item.test.i0".into(), "item.test.i1".into()];
        }
        let mut feed = RecentItems::default();
        feed.apply(None, &missing, 1, &policy);
        feed.apply(Some(&missing), &upgraded, 2, &policy);
        assert_eq!(feed.rows.len(), 1);
    }
    #[test]
    fn canonical_policy_excludes_non_pickups_and_parent_variants() -> Result<(), &'static str> {
        let policy = super::super::catalog::observation_policy()?;
        let has = |id: &str| policy.iter().any(|entry| entry.id == id);
        assert!(has("item.tools.curveclaw"));
        assert!(has("item.tools.curvesickle"));
        assert!(has("item.mapping-supplies.quill"));
        // Reviewed additions use persistent ability, key or location evidence.
        for id in [
            "item.abilities.beastling-call",
            "item.abilities.elegy-of-the-deep",
            "item.keys.bellhome-key",
            "item.silkeaters.silkeater-underworks",
        ] {
            assert!(has(id), "{id}");
        }
        for id in [
            "item.tools.curveclaw-curvesickle",
            "item.mapping-supplies.quill-white",
            "item.upgrades.base-needle",
            "item.upgrades.tool-pouch-upgrade-3",
            "item.abilities.everbloom",
            "item.abilities.silk-heart-1",
            "item.collectibles.plasmium-gland",
            "item.collectibles.growstone",
            "item.memory-lockets.memory-locket-bone-bottom",
        ] {
            assert!(!has(id), "{id}");
        }
        assert_eq!(
            policy.len(),
            289,
            "Review policy coverage when the catalog changes"
        );
        Ok(())
    }
}
