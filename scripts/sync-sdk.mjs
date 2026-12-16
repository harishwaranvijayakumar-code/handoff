import fs from "node:fs";
import path from "node:path";

fs.mkdirSync("site/handoff-sdk", { recursive: true });
for (const file of fs.readdirSync("packages/handoff/src")) {
  fs.copyFileSync(
    path.join("packages/handoff/src", file),
    path.join("site/handoff-sdk", file)
  );
}
console.log("Synced @open-agentic/handoff -> site/handoff-sdk");