/* global document, matchMedia */
// Synthetic local-only preview. No IPC, storage, clipboard, fetch or timers.
const byId = id => document.getElementById(id);
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 600px)");
const animations = new Map();
const records = {
  missing: { name: "Mask Shard #18", status: "○ Missing", help: "Complete “The Hidden Hunter” wish." },
  collected: { name: "Mask Shard #19", status: "✓ Collected", help: "Complete “Dark Hearts” wish." },
};
let selection = "missing";
let previewOpener = null;
let dialogOpener = null;

function stop(element) {
  animations.get(element)?.cancel();
  animations.delete(element);
}

function enter(element, duration, offset = 0, fromOpacity = .65) {
  stop(element);
  if (document.documentElement.dataset.motion !== "on" || !element.animate) return;
  const animation = element.animate([
    { opacity: fromOpacity, transform: `translateY(${offset}px)` },
    { opacity: 1, transform: "translateY(0)" },
  ], { duration: duration * Number(byId("speed").value), easing: "ease-out" });
  animations.set(element, animation);
  // Cancellation is expected when users switch choices or motion preferences.
  void animation.finished.catch(() => {}).finally(() => {
    if (animations.get(element) === animation) animations.delete(element);
  });
}

function updateMotion() {
  for (const element of animations.keys()) stop(element);
  const choice = byId("motion").value;
  const enabled = choice === "on" && !motionPreference.matches;
  document.documentElement.dataset.motion = enabled ? "on" : "off";
  document.documentElement.style.setProperty("--quick", `${120 * Number(byId("speed").value)}ms`);
  // This document contains only the demo. Cancel in-flight CSS transitions too,
  // rather than waiting for their next style update after a media-query change.
  if (!enabled) document.getAnimations().forEach(animation => animation.cancel());
  byId("motion-status").textContent = motionPreference.matches
    ? "System reduced motion is active. Decorative motion is disabled."
    : choice === "reduced" ? "Reduced-motion preview: immediate state changes, no decorative motion."
      : enabled ? "Motion on. Close and saved-state changes remain immediate."
        : "Motion off. Compare the same interactions without animation.";
}

function choose(id, animate = true) {
  selection = id;
  const record = records[id];
  document.querySelectorAll(".choice").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.choice === id));
  });
  byId("selection-name").textContent = record.name;
  byId("selection-state").textContent = record.status;
  byId("selection-state").classList.toggle("collected", id === "collected");
  byId("selection-help").textContent = record.help;
  if (animate) enter(byId("summary-content"), 120, 0, .8);
}

function closePreview(restoreFocus = true) {
  const preview = byId("preview");
  const ownsFocus = preview.contains(document.activeElement);
  preview.hidden = true;
  stop(preview.firstElementChild);
  stop(byId("summary-content"));
  if (restoreFocus && ownsFocus && previewOpener?.isConnected && !previewOpener.hidden) previewOpener.focus();
}

function openPreview() {
  if (byId("preview").hidden) previewOpener = document.activeElement;
  byId("preview").hidden = false;
  choose(selection, false);
  byId("preview-title").focus({ preventScroll: true });
  enter(byId("preview").firstElementChild, 160, narrow.matches ? 6 : 4);
}

function openDialog() {
  dialogOpener = document.activeElement;
  const record = records[selection];
  byId("dialog-title").textContent = record.name;
  byId("dialog-state").textContent = record.status;
  byId("dialog-help").textContent = record.help;
  byId("details-dialog").showModal();
  enter(byId("details-dialog").firstElementChild, 140, 4);
}

function closeDialog() {
  stop(byId("details-dialog").firstElementChild);
  byId("details-dialog").close();
  if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
}

function showTab(tab) {
  closePreview(false);
  byId("atlas-view").hidden = tab !== "atlas";
  byId("progress-view").hidden = tab !== "progress";
  byId("workspace-label").textContent = tab === "atlas" ? "Atlas workspace" : "Progress workspace";
  document.querySelectorAll("[data-tab]").forEach(button => {
    if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

function filter() {
  const show = byId("type").checked;
  const collected = byId("show-collected").checked;
  byId("marker").hidden = !show;
  byId("empty-map").hidden = show;
  byId("collected-row").hidden = !collected;
  byId("marker").textContent = collected ? "2" : "1";
  byId("marker").setAttribute("aria-label", collected ? "2 overlapping locations: 1 collected, 1 missing" : "1 location: missing");
  byId("preview-title").textContent = collected ? "Overlapping locations (2)" : "Location preview";
  byId("group-summary").textContent = collected ? "1 collected · 1 missing · 0 unknown" : "0 collected · 1 missing · 0 unknown";
  byId("type-count").textContent = collected ? "2" : "1";
  if (!collected && selection === "collected") choose("missing", false);
  if (!show) closePreview();
}

byId("motion").addEventListener("change", updateMotion);
byId("speed").addEventListener("change", updateMotion);
motionPreference.addEventListener("change", updateMotion);
byId("marker").addEventListener("click", openPreview);
byId("replay").addEventListener("click", () => { showTab("atlas"); openPreview(); });
byId("close-preview").addEventListener("click", () => closePreview());
byId("preview").addEventListener("keydown", event => {
  if (event.key === "Escape") { event.stopPropagation(); closePreview(); }
});
document.querySelectorAll("[data-choice]").forEach(button => button.addEventListener("click", () => {
  choose(button.dataset.choice, !button.classList.contains("progress-card"));
  if (button.classList.contains("progress-card")) openDialog();
}));
byId("full-details").addEventListener("click", openDialog);
byId("close-dialog").addEventListener("click", closeDialog);
byId("done-dialog").addEventListener("click", closeDialog);
byId("details-dialog").addEventListener("cancel", event => { event.preventDefault(); closeDialog(); });
byId("details-dialog").addEventListener("click", event => { if (event.target === event.currentTarget) closeDialog(); });
byId("view-progress").addEventListener("click", () => {
  showTab("progress");
  document.querySelector(`.progress-card[data-choice="${selection}"]`).focus();
});
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));
byId("show-collected").addEventListener("change", filter);
byId("group").addEventListener("change", () => { byId("type").checked = byId("group").checked; filter(); });
byId("type").addEventListener("change", () => { byId("group").checked = byId("type").checked; filter(); });
byId("run-action").addEventListener("click", () => {
  const outcome = byId("outcome").value;
  const result = byId("result");
  result.dataset.result = outcome;
  result.textContent = {
    success: "✓ Demo export succeeded. No file was created.",
    error: "Demo export failed. No data was changed; you can try again.",
    cancelled: "Demo export cancelled. No file was created.",
  }[outcome];
  enter(result, 200, 0, .7);
});
updateMotion();
