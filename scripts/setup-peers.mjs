import fs from "node:fs";
import path from "node:path";

function writeJson(relPath, obj) {
  fs.mkdirSync(path.dirname(relPath), { recursive: true });
  fs.writeFileSync(relPath, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

function writeText(relPath, text) {
  fs.mkdirSync(path.dirname(relPath), { recursive: true });
  fs.writeFileSync(relPath, text, "utf8");
}

writeText(
  "site/_headers",
  "/*\n  Access-Control-Allow-Origin: *\n  Access-Control-Allow-Methods: GET, OPTIONS\n  Access-Control-Allow-Headers: Content-Type\n"
);

writeJson("site/agent-manifest.json", {
  manifest_version: "0.3",
  name: "Handoff",
  description: "One-tap travel and schedule domino re-router across independent Open Agentic Websites.",
  peer_policy: "open",
  networks: [
    {
      name: "handoff_concierge",
      front_man: "handoff_concierge",
      hocon: "./handoff_concierge.network.json"
    }
  ],
  actions: {
    version: 1,
    bridge: "./bridge/index.html",
    agentTools: [
      {
        name: "website_inspect_itinerary",
        description: "Read connected bookings across airline, cab, hotel, clinic, and 24/7 backup sites.",
        kind: "read",
        parameters: { type: "object", properties: {} }
      },
      {
        name: "website_propagate_delay",
        description: "Recalculate downstream times, backup swaps, and rupee fee waivers across peer sites.",
        kind: "write",
        parameters: {
          type: "object",
          properties: {
            delayMinutes: { type: "number" },
            scenarioId: { type: "string" }
          },
          required: ["delayMinutes"]
        }
      },
      {
        name: "website_commit_rebooking",
        description: "Commit confirmed schedule updates across all affected peer sites.",
        kind: "irreversible",
        parameters: {
          type: "object",
          properties: {
            delayMinutes: { type: "number" },
            scenarioId: { type: "string" }
          },
          required: ["delayMinutes"]
        }
      }
    ]
  }
});

writeJson("site/handoff_concierge.network.json", {
  tools: [
    {
      name: "handoff_concierge",
      instructions:
        "You are Handoff Concierge. Re-route connected bookings across airline, cab, hotel, clinic, and 24/7 backup websites in plain English when a delay occurs.",
      tools: ["cascade_planner"],
      max_steps: 12
    },
    {
      name: "cascade_planner",
      instructions:
        "Calculate downstream arrival buffers, grace windows, 24/7 cutoff swaps, and exact rupee fee savings without jargon.",
      tools: [],
      max_steps: 8
    }
  ]
});

writeJson("site/links.json", {
  airline_status: "./peers/airline-status/airline_status",
  airport_cab: "./peers/airport-cab/airport_cab",
  courtyard_hotel: "./peers/courtyard-hotel/courtyard_hotel",
  morning_clinic: "./peers/morning-clinic/morning_clinic",
  harborfront_247: "./peers/harborfront-247/harborfront_247"
});

const rootBridgeActions = `export const sharedActions = [
  { name: "website_inspect_itinerary", kind: "read", description: "Read active user itinerary" },
  { name: "website_propagate_delay", kind: "write", description: "Simulate downstream schedule cascade" },
  { name: "website_commit_rebooking", kind: "irreversible", description: "Commit confirmed schedule shifts" }
];
`;

const rootBridgeJs = `import { sharedActions } from "./bridge-actions.js";
window.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "nsdeploy:bridge:ping" || msg.type === "nsdeploy:bridge:list") {
    event.source?.postMessage(
      { type: "nsdeploy:bridge:actions", requestId: msg.requestId ?? null, actions: sharedActions },
      event.origin || "*"
    );
  }
  if (msg.type === "nsdeploy:bridge:invoke") {
    event.source?.postMessage(
      {
        type: "nsdeploy:bridge:result",
        requestId: msg.requestId ?? null,
        result: { accepted: true, action: msg.action, timestamp: new Date().toISOString() }
      },
      event.origin || "*"
    );
  }
});
if (window.parent && window.parent !== window) {
  window.parent.postMessage({ type: "nsdeploy:bridge:ready", actions: sharedActions }, "*");
}
`;

const bridgeHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>Handoff Bridge</title></head>
<body><script type="module" src="./bridge.js"></script></body>
</html>
`;

writeText("site/bridge/bridge-actions.js", rootBridgeActions);
writeText("site/bridge/bridge.js", rootBridgeJs);
writeText("site/bridge/index.html", bridgeHtml);
writeJson("site/bridge/agent-manifest.json", {
  manifest_version: "0.3",
  networks: [
    {
      name: "handoff_concierge",
      front_man: "handoff_concierge",
      hocon: "../handoff_concierge.network.json"
    }
  ],
  peer_policy: "open",
  actions: { version: 1, bridge: "./index.html", agentTools: [] }
});

const peers = [
  {
    slug: "airline-status",
    net: "airline_status",
    title: "SkyLine Domestic Air",
    policy: "Live arrival feed & zero-fee delay status verification.",
    rules: { freeRebooking: true }
  },
  {
    slug: "airport-cab",
    net: "airport_cab",
    title: "MetroLink Airport Cabs",
    policy: "Free pickup shifts up to 150 minutes after scheduled flight arrival.",
    rules: { freeGraceMinutes: 150, lateRescheduleFeeInr: 250 }
  },
  {
    slug: "courtyard-hotel",
    net: "courtyard_hotel",
    title: "The Courtyard Residency",
    policy: "Standard check-in until 9:00 PM; late hold up to 11:00 PM with ₹500 refundable deposit.",
    rules: { standardCutoffMin: 1260, maxLateHoldMin: 1380, lateHoldDepositInr: 500 }
  },
  {
    slug: "morning-clinic",
    net: "morning_clinic",
    title: "Dr. Rao Health & Dental Clinic",
    policy: "Free same-day shift from 9:00 AM to 11:00 AM when overnight buffer falls under 11.5 hours.",
    rules: { minRestMinutes: 690, fallbackSlotMin: 660, rescheduleFeeInr: 0 }
  },
  {
    slug: "harborfront-247",
    net: "harborfront_247",
    title: "Harborfront 24/7 Suites",
    policy: "24/7 automated night desk check-in with ₹500 refundable deposit when primary hotel cutoff passes.",
    rules: { checkIn247: true, swapDepositInr: 500, refundable: true }
  }
];

for (const p of peers) {
  const dir = `site/peers/${p.slug}`;
  writeJson(`${dir}/agent-manifest.json`, {
    manifest_version: "0.3",
    name: p.title,
    description: p.policy,
    peer_policy: "open",
    networks: [{ name: p.net, front_man: p.net, hocon: `./${p.net}.network.json` }],
    policy: p.rules,
    actions: { version: 1, bridge: "./bridge/index.html", agentTools: [] }
  });
  writeJson(`${dir}/${p.net}.network.json`, {
    tools: [
      {
        name: p.net,
        instructions: `You represent ${p.title}. ${p.policy}`,
        tools: [],
        max_steps: 6
      }
    ]
  });

  const peerBridgeJs = `import { sharedActions } from "./bridge-actions.js";
const PEER_POLICY = ${JSON.stringify(p.rules)};
window.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "nsdeploy:bridge:ping" || msg.type === "nsdeploy:bridge:list") {
    event.source?.postMessage(
      { type: "nsdeploy:bridge:actions", requestId: msg.requestId ?? null, actions: sharedActions },
      event.origin || "*"
    );
  }
  if (msg.type === "nsdeploy:bridge:invoke") {
    event.source?.postMessage(
      {
        type: "nsdeploy:bridge:result",
        requestId: msg.requestId ?? null,
        result: {
          peer: "${p.slug}",
          action: msg.action,
          policy: PEER_POLICY,
          committed: msg.action === "peer_commit_shift",
          confirmedAt: new Date().toISOString()
        }
      },
      event.origin || "*"
    );
  }
});
if (window.parent && window.parent !== window) {
  window.parent.postMessage({ type: "nsdeploy:bridge:ready", actions: sharedActions }, "*");
}
`;

  writeText(`${dir}/bridge/bridge-actions.js`, rootBridgeActions);
  writeText(`${dir}/bridge/bridge.js`, peerBridgeJs);
  writeText(`${dir}/bridge/index.html`, bridgeHtml);
  writeJson(`${dir}/bridge/agent-manifest.json`, {
    manifest_version: "0.3",
    networks: [{ name: p.net, front_man: p.net, hocon: `../${p.net}.network.json` }],
    peer_policy: "open",
    actions: { version: 1, bridge: "./index.html", agentTools: [] }
  });
}

console.log("Generated MVP Profile 0.3 manifests, RPC bridges, and 5 peer sites.");