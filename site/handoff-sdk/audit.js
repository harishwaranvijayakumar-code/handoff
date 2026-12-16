export function auditNetworkLinks({ manifest, network, links }) {
  const issues = [];

  if (!manifest || manifest.manifest_version !== "0.3") {
    issues.push("manifest_version must be '0.3'");
  }
  if (!Array.isArray(manifest?.networks) || manifest.networks.length === 0) {
    issues.push("manifest.networks must declare at least one front_man network");
  }
  if (!manifest?.actions?.bridge) {
    issues.push("manifest.actions.bridge is required");
  }
  if (!Array.isArray(network?.tools) || network.tools.length === 0) {
    issues.push("network.tools must contain at least one front agent");
  }
  if (!links || typeof links !== "object" || Object.keys(links).length === 0) {
    issues.push("links.json must map at least one peer network");
  }

  return {
    valid: issues.length === 0,
    peerCount: links ? Object.keys(links).length : 0,
    toolCount: Array.isArray(manifest?.actions?.agentTools) ? manifest.actions.agentTools.length : 0,
    issues
  };
}