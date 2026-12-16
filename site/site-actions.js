import {
  SCENARIOS,
  propagateCascade,
  createPeerBridgeClient,
  auditNetworkLinks
} from "./handoff-sdk/index.js";

const bridgeClient = createPeerBridgeClient({ timeoutMs: 900 });

export { SCENARIOS };

export function getScenarioList() {
  return Object.values(SCENARIOS);
}

export async function fetchAllPeerManifests(scenarioId = "flight_evening") {
  const scenario = SCENARIOS[scenarioId] || SCENARIOS.flight_evening;
  const entries = Object.values(scenario.peers);

  return Promise.all(
    entries.map(async (peer) => {
      const res = await fetch(peer.manifestUrl);
      const manifest = await res.json();
      const bridgeUrl = `./peers/${peer.slug}/bridge/index.html`;
      const rpcPing = await bridgeClient.invoke(peer.key, bridgeUrl, "peer_inspect_policy", {
        scenarioId
      });
      return {
        ...peer,
        bridgeUrl,
        manifest,
        rpcTransport: rpcPing.transport
      };
    })
  );
}

export async function runCascadeAcrossPeers({
  scenarioId = "flight_evening",
  delayMinutes,
  baselineOverride = null
}) {
  const scenario = SCENARIOS[scenarioId] || SCENARIOS.flight_evening;
  const peers = await fetchAllPeerManifests(scenarioId);

  const plan = propagateCascade({
    scenarioId,
    baseline: baselineOverride || scenario.baseline,
    delayMinutes,
    peerPolicies: scenario.defaultPolicies,
    autoSwapBackup: true
  });

  const rpcLog = await Promise.all(
    plan.steps.map(async (step) => {
      const peerObj =
        Object.values(scenario.peers).find((p) => p.key === step.peerKey) ||
        scenario.peers.leg1;
      const bridgeUrl = `./peers/${peerObj.slug}/bridge/index.html`;
      const res = await bridgeClient.invoke(peerObj.key, bridgeUrl, "peer_quote_shift", {
        afterTime: step.afterTime,
        feeInr: step.feeInr
      });
      return {
        vendor: step.vendor,
        transport: res.transport,
        status: step.status
      };
    })
  );

  return { scenario, peers, plan, rpcLog };
}

export async function commitPlanAcrossBridges(scenarioId, plan) {
  const scenario = SCENARIOS[scenarioId] || SCENARIOS.flight_evening;
  const receipts = await Promise.all(
    plan.steps.map(async (step) => {
      const peerObj =
        Object.values(scenario.peers).find((p) => p.key === step.peerKey) ||
        scenario.peers.leg1;
      const bridgeUrl = `./peers/${peerObj.slug}/bridge/index.html`;
      const rpc = await bridgeClient.invoke(peerObj.key, bridgeUrl, "peer_commit_shift", {
        refCode: step.refCode,
        newTime: step.afterTime
      });
      return {
        vendor: step.vendor,
        refCode: step.refCode,
        afterTime: step.afterTime,
        feeInr: step.feeInr,
        transport: rpc.transport
      };
    })
  );

  const [manifest, network, links] = await Promise.all([
    fetch("./agent-manifest.json").then((r) => r.json()),
    fetch("./handoff_concierge.network.json").then((r) => r.json()),
    fetch("./links.json").then((r) => r.json())
  ]);
  const audit = auditNetworkLinks({ manifest, network, links });

  return {
    committedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    receipts,
    audit
  };
}