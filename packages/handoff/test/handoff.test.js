import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  SCENARIOS,
  propagateCascade,
  createPeerBridgeClient,
  auditNetworkLinks
} from "../src/index.js";

test("2-hour flight delay shifts cab, reserves hotel late hold, and moves morning clinic", () => {
  const plan = propagateCascade({ scenarioId: "flight_evening", delayMinutes: 120 });
  assert.equal(plan.steps[0].afterTime, "8:30 PM");
  assert.equal(plan.steps[1].afterTime, "9:00 PM");
  assert.equal(plan.steps[2].status, "LATE_HOLD_RESERVED");
  assert.equal(plan.steps[3].afterTime, "11:00 AM (Tomorrow)");
  assert.equal(plan.totalExtraInr, 500);
  assert.equal(plan.totalSavedInr, 1950);
});

test("45-minute rain traffic keeps hotel within 9:00 PM cutoff with zero fees", () => {
  const plan = propagateCascade({ scenarioId: "flight_evening", delayMinutes: 45 });
  assert.equal(plan.steps[2].status, "UNCHANGED");
  assert.equal(plan.steps[3].status, "UNCHANGED");
  assert.equal(plan.totalExtraInr, 0);
});

test("3.5-hour storm delay breaches 11:00 PM cutoff and auto-swaps to Harborfront 24/7", () => {
  const plan = propagateCascade({ scenarioId: "flight_evening", delayMinutes: 210 });
  assert.equal(plan.swappedToBackup, true);
  assert.equal(plan.steps[2].status, "AUTO_SWAPPED_247");
  assert.equal(plan.steps[2].refCode, "HF-2470");
  assert.equal(plan.refundableInr, 500);
});

test("Intercity train delay shifts shuttle, holds co-working suite, and moves same-day lunch", () => {
  const plan = propagateCascade({ scenarioId: "train_pitch", delayMinutes: 90 });
  assert.equal(plan.steps[0].afterTime, "11:30 AM");
  assert.equal(plan.steps[1].afterTime, "11:50 AM");
  assert.equal(plan.steps[3].afterTime, "3:00 PM");
});

test("auditNetworkLinks validates MVP Profile 0.3 manifest and 5-peer links.json", () => {
  const manifest = JSON.parse(fs.readFileSync("site/agent-manifest.json", "utf8"));
  const network = JSON.parse(fs.readFileSync("site/handoff_concierge.network.json", "utf8"));
  const links = JSON.parse(fs.readFileSync("site/links.json", "utf8"));
  const report = auditNetworkLinks({ manifest, network, links });
  assert.equal(report.valid, true);
  assert.equal(report.peerCount, 5);
});

test("createPeerBridgeClient executes headless RPC fallback cleanly", async () => {
  const client = createPeerBridgeClient();
  const res = await client.invoke("airline", "./peers/airline-status/bridge/index.html", "peer_get_policy");
  assert.equal(res.ok, true);
  assert.equal(res.peerKey, "airline");
});