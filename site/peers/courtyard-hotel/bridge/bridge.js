import { sharedActions } from "./bridge-actions.js";
const PEER_POLICY = {"standardCutoffMin":1260,"maxLateHoldMin":1380,"lateHoldDepositInr":500};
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
          peer: "courtyard-hotel",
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
