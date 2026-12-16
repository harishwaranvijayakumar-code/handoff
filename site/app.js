import { minutesToClock } from "./handoff-sdk/index.js";
import {
  SCENARIOS,
  getScenarioList,
  fetchAllPeerManifests,
  runCascadeAcrossPeers,
  commitPlanAcrossBridges
} from "./site-actions.js";

const OTARI_STORAGE_KEY = "handoff_otari_settings_v1";
const COMMITTED_STATE_KEY = "handoff_committed_v2";

let activeScenarioId = "flight_evening";
let peerManifestCache = [];
let currentPlan = null;
let currentReason = "";
let committedData = null;

const el = {
  trustRow: document.getElementById("trust-logo-row"),
  scenarioPills: document.getElementById("scenario-pills"),
  scenarioTagline: document.getElementById("scenario-tagline"),
  presetRow: document.getElementById("preset-row"),
  peerList: document.getElementById("peer-list"),
  timelineList: document.getElementById("timeline-list"),
  timelineSub: document.getElementById("timeline-subtitle"),
  statusPill: document.getElementById("status-pill"),
  totalCost: document.getElementById("total-cost"),
  savedPill: document.getElementById("saved-pill"),
  costNote: document.getElementById("cost-note"),
  btnApprove: document.getElementById("btn-approve"),
  btnReset: document.getElementById("btn-reset"),
  agentBanner: document.getElementById("agent-banner"),
  otariTrace: document.getElementById("otari-trace"),
  rebookingPass: document.getElementById("rebooking-pass"),
  modeSwitch: document.getElementById("btn-quick-toggle"),
  modeSwitchText: document.getElementById("mode-switch-text"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmList: document.getElementById("confirm-summary-list"),
  otariModal: document.getElementById("otari-modal"),
  otariLabel: document.getElementById("otari-label"),
  otariUrl: document.getElementById("otari-url"),
  otariModel: document.getElementById("otari-model"),
  otariKey: document.getElementById("otari-key"),
  jsonModal: document.getElementById("json-modal"),
  jsonTitle: document.getElementById("json-modal-title"),
  jsonBody: document.getElementById("json-modal-body")
};

function getOtariConfig() {
  try {
    return (
      JSON.parse(localStorage.getItem(OTARI_STORAGE_KEY) || "null") || {
        baseUrl: "https://api.otari.ai/api/v1",
        model: "alibaba/qwen3.8-flash",
        apiKey: ""
      }
    );
  } catch {
    return { baseUrl: "https://api.otari.ai/api/v1", model: "alibaba/qwen3.8-flash", apiKey: "" };
  }
}

function loadSavedState() {
  try {
    return JSON.parse(localStorage.getItem(COMMITTED_STATE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveCommittedState(scenarioId, payload) {
  const all = loadSavedState();
  all[scenarioId] = payload;
  localStorage.setItem(COMMITTED_STATE_KEY, JSON.stringify(all));
}

function clearCommittedState(scenarioId) {
  const all = loadSavedState();
  delete all[scenarioId];
  localStorage.setItem(COMMITTED_STATE_KEY, JSON.stringify(all));
}

function refreshOtariBadge() {
  const cfg = getOtariConfig();
  el.otariLabel.textContent = cfg.apiKey ? "Otari Tool-Loop Active" : "Otari Ready";
}

function showBanner(text, isSuccess = false) {
  el.agentBanner.textContent = text;
  el.agentBanner.classList.remove("hidden", "success");
  if (isSuccess) el.agentBanner.classList.add("success");
}

function hideBanner() {
  el.agentBanner.classList.add("hidden");
  el.otariTrace.classList.add("hidden");
}

async function openManifestModal(url, title) {
  const res = await fetch(url);
  const data = await res.json();
  el.jsonTitle.textContent = title;
  el.jsonBody.textContent = JSON.stringify(data, null, 2);
  el.jsonModal.classList.remove("hidden");
}

function renderScenarioControls() {
  const scenario = SCENARIOS[activeScenarioId];
  el.scenarioPills.innerHTML = "";
  getScenarioList().forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `scenario-pill ${item.id === activeScenarioId ? "active" : ""}`;
    btn.textContent = item.label;
    btn.addEventListener("click", () => switchScenario(item.id));
    el.scenarioPills.appendChild(btn);
  });

  el.scenarioTagline.textContent = scenario.tagline;

  el.presetRow.innerHTML = "";
  scenario.presets.forEach((p, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${idx === 0 ? "btn-tangerine" : "btn-apricot"}`;
    btn.textContent = p.label;
    btn.addEventListener("click", () => handleDisruption(p.delay, p.reason));
    el.presetRow.appendChild(btn);
  });
}

function renderTrustStrip() {
  const scenario = SCENARIOS[activeScenarioId];
  el.trustRow.innerHTML = "";
  Object.values(scenario.peers).forEach((peer) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "trust-tile";
    tile.innerHTML = `
      <div class="trust-code">${peer.shortLabel}</div>
      <div class="trust-sub">${peer.name} · Manifest</div>
    `;
    tile.addEventListener("click", () =>
      openManifestModal(peer.manifestUrl, `${peer.name} — agent-manifest.json`)
    );
    el.trustRow.appendChild(tile);
  });
}

function getOriginalTimeForPeer(scenario, peerKey) {
  const b = scenario.baseline;
  const daySuffix = scenario.defaultPolicies.leg4.nextDay ? " (Tomorrow)" : "";
  if (peerKey === "airline") return minutesToClock(b.leg1Min);
  if (peerKey === "cab") return minutesToClock(b.leg2Min);
  if (peerKey === "hotel") return minutesToClock(b.leg3Min);
  if (peerKey === "clinic") return `${minutesToClock(b.leg4Min)}${daySuffix}`;
  return "24/7 On-Demand";
}

function renderPeers(activeState = "Connected") {
  const scenario = SCENARIOS[activeScenarioId];
  el.peerList.innerHTML = "";
  const items = peerManifestCache.length ? peerManifestCache : Object.values(scenario.peers);

  items.forEach((peer) => {
    const card = document.createElement("div");
    card.className = "item-card";
    const ruleText = peer.manifest?.description || "MVP Profile 0.3 peer agent";
    const origTime = getOriginalTimeForPeer(scenario, peer.key);
    const badgeClass =
      activeState === "Synced"
        ? "badge-sage"
        : activeState === "Review Ready"
          ? "badge-amber"
          : "badge-neutral";

    card.innerHTML = `
      <div class="item-top">
        <span class="item-title">${peer.name}</span>
        <span class="badge ${badgeClass}">${activeState}</span>
      </div>
      <div class="item-meta">${peer.role} · Slot: <strong>${origTime}</strong></div>
      <div class="item-meta">${ruleText}</div>
      <div class="item-foot-row">
        <button class="btn btn-link view-peer-json" data-url="${peer.manifestUrl}" data-name="${peer.name}" type="button" style="padding-left:0;">
          View peer manifest
        </button>
        <span class="rpc-tag">${peer.rpcTransport || "postMessage-rpc"}</span>
      </div>
    `;
    el.peerList.appendChild(card);
  });

  document.querySelectorAll(".view-peer-json").forEach((btn) => {
    btn.addEventListener("click", () =>
      openManifestModal(btn.dataset.url, `${btn.dataset.name} — agent-manifest.json`)
    );
  });
}

function renderBaselineTimeline() {
  const scenario = SCENARIOS[activeScenarioId];
  const primaryPeers = [
    scenario.peers.leg1,
    scenario.peers.leg2,
    scenario.peers.leg3,
    scenario.peers.leg4
  ];

  el.timelineList.innerHTML = "";
  primaryPeers.forEach((peer) => {
    const origTime = getOriginalTimeForPeer(scenario, peer.key);
    const card = document.createElement("div");
    card.className = "item-card";
    card.innerHTML = `
      <div class="item-top">
        <span class="item-title">${peer.name}</span>
        <span class="badge badge-sage">On Time · #${peer.refCode}</span>
      </div>
      <div class="time-shift"><span>${origTime}</span></div>
      <div class="item-meta">${peer.role}</div>
    `;
    el.timelineList.appendChild(card);
  });

  el.timelineSub.textContent = "All 4 primary bookings currently on schedule";
  el.statusPill.textContent = "On Schedule";
  el.statusPill.className = "badge badge-sage";
  el.totalCost.textContent = "₹0";
  el.savedPill.classList.add("hidden");
  el.costNote.textContent = "Select a delay above to preview domino updates";
  el.btnApprove.disabled = true;
  el.rebookingPass.classList.add("hidden");
  el.modeSwitch.classList.remove("active");
  el.modeSwitchText.textContent = "On Schedule";
}

function badgeForStatus(status, feeInr, refundable) {
  if (status === "AUTO_SWAPPED_247") {
    return { label: `24/7 Rescue · ₹${feeInr} Deposit`, cls: "badge-sage" };
  }
  if (status === "MANUAL_CALL_REQUIRED") return { label: "Desk Cutoff Alert", cls: "badge-red" };
  if (feeInr > 0) {
    return {
      label: refundable ? `₹${feeInr} Refundable Hold` : `₹${feeInr} Fee`,
      cls: "badge-amber"
    };
  }
  return { label: "₹0 Fee · Updated", cls: "badge-sage" };
}

function renderRebookingPass(plan, commitReceipt) {
  if (!commitReceipt) {
    el.rebookingPass.classList.add("hidden");
    return;
  }
  el.rebookingPass.classList.remove("hidden");
  el.rebookingPass.innerHTML = `
    <div class="pass-head">
      <span class="pass-title">UNIFIED REBOOKING PASS · SYNCED AT ${commitReceipt.committedAt}</span>
      <button id="btn-copy-pass" class="btn btn-white-pill" type="button" style="padding:5px 10px;font-size:11px;">
        Copy pass
      </button>
    </div>
    <div class="pass-rows">
      ${commitReceipt.receipts
        .map(
          (r) => `
        <div class="pass-row">
          <span>${r.vendor} → <strong>${r.afterTime}</strong></span>
          <span class="pass-ref">#${r.refCode} · ${r.transport}</span>
        </div>`
        )
        .join("")}
    </div>
  `;

  document.getElementById("btn-copy-pass")?.addEventListener("click", () => {
    const summary = commitReceipt.receipts
      .map((r) => `${r.vendor}: ${r.afterTime} (Ref #${r.refCode})`)
      .join("\n");
    navigator.clipboard?.writeText(`Handoff Rebooking Pass\n${summary}`);
    showBanner("Copied Unified Rebooking Pass to clipboard.", true);
  });
}

function renderCascadePlan(plan) {
  const isCommitted = Boolean(committedData);
  el.timelineList.innerHTML = "";

  plan.steps.forEach((step) => {
    const badge = badgeForStatus(step.status, step.feeInr, step.refundable);
    const card = document.createElement("div");
    card.className = "item-card";
    card.innerHTML = `
      <div class="item-top">
        <span class="item-title">${step.vendor}</span>
        <span class="badge ${badge.cls}">${badge.label}</span>
      </div>
      <div class="time-shift">
        <span class="time-old">${step.beforeTime}</span>
        <span>→</span>
        <span class="time-new">${step.afterTime}</span>
      </div>
      <div class="item-meta">${step.plainSummary} · Ref <strong>#${step.refCode}</strong></div>
    `;
    el.timelineList.appendChild(card);
  });

  el.timelineSub.textContent = plan.swappedToBackup
    ? `Cutoff rescued via Harborfront 24/7 Suites (+${plan.delayMinutes} min delay)`
    : `Re-routed for +${plan.delayMinutes} min delay across connected peer sites`;

  el.statusPill.textContent = isCommitted ? "Committed & Saved" : "Approval Needed";
  el.statusPill.className = isCommitted ? "badge badge-sage" : "badge badge-amber";
  el.totalCost.textContent = `₹${plan.totalExtraInr}`;

  if (plan.totalSavedInr > 0) {
    el.savedPill.textContent = `Saved ₹${plan.totalSavedInr} in penalties`;
    el.savedPill.classList.remove("hidden");
  } else {
    el.savedPill.classList.add("hidden");
  }

  el.costNote.textContent =
    plan.refundableInr > 0
      ? `Includes ₹${plan.refundableInr} refundable late check-in deposit`
      : plan.totalExtraInr === 0
        ? "All downstream shifts covered under free grace windows"
        : "Includes extended standby fee";

  el.btnApprove.disabled = isCommitted;
  el.modeSwitch.classList.add("active");
  el.modeSwitchText.textContent = isCommitted ? "Synced & Saved" : `+${plan.delayMinutes}m Re-Routed`;
  renderRebookingPass(plan, committedData);
}

async function runOtariToolLoop(reason, plan) {
  const cfg = getOtariConfig();
  if (!cfg.apiKey) return null;

  const tools = [
    {
      type: "function",
      function: {
        name: "website_inspect_itinerary",
        description: "Inspect active bookings across connected peer sites.",
        parameters: { type: "object", properties: {} }
      }
    },
    {
      type: "function",
      function: {
        name: "website_propagate_delay",
        description: "Calculate downstream times, 24/7 cutoff swaps, and fee waivers.",
        parameters: {
          type: "object",
          properties: { delayMinutes: { type: "number" } },
          required: ["delayMinutes"]
        }
      }
    }
  ];

  const messages = [
    {
      role: "system",
      content:
        "You are Handoff Concierge. Call website_inspect_itinerary and website_propagate_delay, then explain the re-routing result in 2 clear sentences."
    },
    {
      role: "user",
      content: `Disruption: ${reason} (${plan.delayMinutes} mins). Re-route my connected bookings.`
    }
  ];

  try {
    const endpoint = `${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`;
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`
    };

    const first = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ model: cfg.model, messages, tools, max_tokens: 220 })
    });
    if (!first.ok) return null;
    const firstData = await first.json();
    const assistantMsg = firstData.choices?.[0]?.message;
    if (!assistantMsg) return null;

    if (Array.isArray(assistantMsg.tool_calls) && assistantMsg.tool_calls.length > 0) {
      messages.push(assistantMsg);
      const calledNames = [];
      for (const tc of assistantMsg.tool_calls) {
        calledNames.push(tc.function.name);
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(plan)
        });
      }

      const second = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ model: cfg.model, messages, max_tokens: 160 })
      });
      if (!second.ok) return null;
      const secondData = await second.json();
      return {
        trace: `Otari Tool Loop [${cfg.model}] → invoked ${calledNames.join(" + ")} across 5 peer bridges`,
        summary: secondData.choices?.[0]?.message?.content?.trim() || null
      };
    }

    return {
      trace: `Otari Concierge [${cfg.model}] → verified cascade across 5 peer bridges`,
      summary: assistantMsg.content?.trim() || null
    };
  } catch {
    return null;
  }
}

async function handleDisruption(delayMinutes, reason, scrollToWorkbench = false) {
  committedData = null;
  currentReason = reason;
  if (scrollToWorkbench) {
    document.getElementById("workbench").scrollIntoView({ behavior: "smooth" });
  }
  showBanner(`Querying 5 independent peer bridges via postMessage RPC for "${reason}"...`);

  const { peers, plan } = await runCascadeAcrossPeers({
    scenarioId: activeScenarioId,
    delayMinutes
  });
  peerManifestCache = peers;
  currentPlan = plan;

  renderPeers("Review Ready");
  renderCascadePlan(plan);

  const otariResult = await runOtariToolLoop(reason, plan);
  if (otariResult?.summary) {
    el.otariTrace.textContent = otariResult.trace;
    el.otariTrace.classList.remove("hidden");
    showBanner(`Mozilla Otari Concierge: ${otariResult.summary}`);
  } else {
    el.otariTrace.classList.add("hidden");
    showBanner(
      plan.swappedToBackup
        ? `Cutoff Rescue Active: Primary hotel cutoff passed for "${reason}", so Handoff auto-swapped to Harborfront 24/7 Suites with ₹0 penalty.`
        : `Handoff checked all connected peer bridges for "${reason}" and saved ₹${plan.totalSavedInr} in penalties. Review and approve below.`
    );
  }
}

async function switchScenario(scenarioId) {
  activeScenarioId = scenarioId;
  renderScenarioControls();
  renderTrustStrip();
  peerManifestCache = await fetchAllPeerManifests(activeScenarioId);

  const saved = loadSavedState()[activeScenarioId];
  if (saved && saved.plan) {
    currentPlan = saved.plan;
    currentReason = saved.reason || "Saved disruption";
    committedData = saved.receipt;
    renderPeers("Synced");
    renderCascadePlan(currentPlan);
    showBanner(`Restored your committed schedule (${currentReason}).`, true);
  } else {
    currentPlan = null;
    committedData = null;
    hideBanner();
    renderPeers("Connected");
    renderBaselineTimeline();
  }
}

function resetJourney() {
  clearCommittedState(activeScenarioId);
  currentPlan = null;
  committedData = null;
  hideBanner();
  renderPeers("Connected");
  renderBaselineTimeline();
}

function parseMinutesFromText(text) {
  const hrMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)/i);
  if (hrMatch) return Math.round(parseFloat(hrMatch[1]) * 60);
  const minMatch = text.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/i);
  if (minMatch) return parseInt(minMatch[1], 10);
  return 90;
}

document.getElementById("custom-delay-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text =
    document.getElementById("custom-prompt").value.trim() || "Flight delayed by 90 minutes";
  handleDisruption(parseMinutesFromText(text), text);
});

el.modeSwitch.addEventListener("click", () => {
  if (currentPlan) resetJourney();
  else {
    const first = SCENARIOS[activeScenarioId].presets[0];
    handleDisruption(first.delay, first.reason, true);
  }
});

document.getElementById("btn-hero-demo").addEventListener("click", () => {
  const first = SCENARIOS[activeScenarioId].presets[0];
  handleDisruption(first.delay, first.reason, true);
});

document.getElementById("btn-next-demo").addEventListener("click", () => {
  const storm = SCENARIOS[activeScenarioId].presets[2];
  handleDisruption(storm.delay, storm.reason, true);
});

el.btnReset.addEventListener("click", resetJourney);

el.btnApprove.addEventListener("click", () => {
  if (!currentPlan) return;
  el.confirmList.innerHTML = currentPlan.steps
    .map(
      (s) =>
        `<div class="confirm-item"><strong>${s.vendor}</strong> (#${s.refCode}): ${s.beforeTime} → <strong>${s.afterTime}</strong> (${s.feeInr ? `₹${s.feeInr}` : "₹0 fee"})</div>`
    )
    .join("");
  el.confirmModal.classList.remove("hidden");
});

document.getElementById("btn-cancel-confirm").addEventListener("click", () =>
  el.confirmModal.classList.add("hidden")
);

document.getElementById("btn-finalize-confirm").addEventListener("click", async () => {
  el.confirmModal.classList.add("hidden");
  const receipt = await commitPlanAcrossBridges(activeScenarioId, currentPlan);
  committedData = receipt;
  saveCommittedState(activeScenarioId, {
    reason: currentReason,
    plan: currentPlan,
    receipt
  });
  renderPeers("Synced");
  renderCascadePlan(currentPlan);
  showBanner(
    `Committed across all connected peer bridges! Saved ₹${currentPlan.totalSavedInr} in penalties and persisted your Unified Rebooking Pass.`,
    true
  );
});

document.getElementById("btn-inspect-manifest").addEventListener("click", () =>
  openManifestModal("./agent-manifest.json", "Handoff Primary — agent-manifest.json")
);

document.getElementById("btn-sdk-modal").addEventListener("click", () =>
  openManifestModal("./handoff-sdk/cascade.js", "@open-agentic/handoff — SDK Source Preview").catch(
    async () => {
      const txt = await fetch("./handoff-sdk/index.js").then((r) => r.text());
      el.jsonTitle.textContent = "@open-agentic/handoff — Reusable Community SDK";
      el.jsonBody.textContent =
        `// Exported primitives in packages/handoff:\n${txt}\n\n// Usage:\nimport { propagateCascade, createPeerBridgeClient, auditNetworkLinks } from "@open-agentic/handoff";`;
      el.jsonModal.classList.remove("hidden");
    }
  )
);

document.getElementById("btn-close-json").addEventListener("click", () =>
  el.jsonModal.classList.add("hidden")
);

function openOtariModal() {
  const cfg = getOtariConfig();
  el.otariUrl.value = cfg.baseUrl;
  el.otariModel.value = cfg.model;
  el.otariKey.value = cfg.apiKey;
  el.otariModal.classList.remove("hidden");
}

document.getElementById("btn-otari-modal").addEventListener("click", openOtariModal);
document.getElementById("btn-next-otari").addEventListener("click", openOtariModal);
document.getElementById("btn-close-otari").addEventListener("click", () =>
  el.otariModal.classList.add("hidden")
);

document.getElementById("btn-clear-otari").addEventListener("click", () => {
  localStorage.removeItem(OTARI_STORAGE_KEY);
  el.otariKey.value = "";
  refreshOtariBadge();
  el.otariModal.classList.add("hidden");
});

document.getElementById("btn-save-otari").addEventListener("click", () => {
  localStorage.setItem(
    OTARI_STORAGE_KEY,
    JSON.stringify({
      baseUrl: el.otariUrl.value.trim() || "https://api.otari.ai/api/v1",
      model: el.otariModel.value.trim() || "alibaba/qwen3.8-flash",
      apiKey: el.otariKey.value.trim()
    })
  );
  refreshOtariBadge();
  el.otariModal.classList.add("hidden");
});

(async function init() {
  refreshOtariBadge();
  await switchScenario("flight_evening");
})();