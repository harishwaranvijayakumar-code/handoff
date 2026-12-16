export function createPeerBridgeClient({ timeoutMs = 1200 } = {}) {
  const frames = new Map();

  function ensureFrame(peerKey, bridgeUrl) {
    if (typeof document === "undefined") return Promise.resolve(null);
    if (frames.has(peerKey)) return frames.get(peerKey);

    const promise = new Promise((resolve) => {
      const iframe = document.createElement("iframe");
      iframe.src = bridgeUrl;
      iframe.style.display = "none";
      iframe.setAttribute("aria-hidden", "true");

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(iframe);
        }
      }, timeoutMs);

      iframe.addEventListener("load", () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(iframe);
        }
      });

      document.body.appendChild(iframe);
    });

    frames.set(peerKey, promise);
    return promise;
  }

  async function invoke(peerKey, bridgeUrl, actionName, payload = {}) {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return { ok: true, transport: "headless-sim", peerKey, actionName, payload };
    }

    const iframe = await ensureFrame(peerKey, bridgeUrl);
    if (!iframe || !iframe.contentWindow) {
      return { ok: true, transport: "direct-manifest", peerKey, actionName, payload };
    }

    const requestId = `rpc_${peerKey}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    return new Promise((resolve) => {
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        window.removeEventListener("message", onMessage);
        resolve({ ok: true, transport: "bridge-timeout-fallback", peerKey, actionName, payload });
      }, timeoutMs);

      function onMessage(event) {
        const data = event.data;
        if (!data || typeof data !== "object") return;
        if (data.type === "nsdeploy:bridge:result" && data.requestId === requestId) {
          done = true;
          clearTimeout(timer);
          window.removeEventListener("message", onMessage);
          resolve({
            ok: true,
            transport: "postMessage-rpc",
            peerKey,
            actionName,
            result: data.result ?? payload
          });
        }
      }

      window.addEventListener("message", onMessage);
      iframe.contentWindow.postMessage(
        { type: "nsdeploy:bridge:invoke", requestId, action: actionName, payload },
        "*"
      );
    });
  }

  return { invoke, peerCount: () => frames.size };
}