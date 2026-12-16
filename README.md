# Handoff · [Try Handoff Live](https://harishwaranvijayakumar-code.github.io/handoff/)

[![Spec Conformance](https://img.shields.io/badge/Open_Agentic_Web-MVP_Profile_0.3-ff5a1f)](https://worldwideagenticweb.org)
[![Inference Router](https://img.shields.io/badge/BYOK-Mozilla_Otari-1b0f08)](https://otari.ai)
[![Package](https://img.shields.io/badge/SDK-%40open--agentic%2Fhandoff-176b73)](./packages/handoff)
[![License](https://img.shields.io/badge/license-MIT-333333)](#license)

**One-tap travel and schedule domino re-router for the Open Agentic Web.** When a flight, train, or highway trip is delayed, a single disruption cascades across downstream bookings—an airport pickup misses arrival, a hotel drops a late check-in after desk cutoff, and a next-morning appointment collides with overnight rest. **Handoff** coordinates five independent Open Agentic Websites in the browser via `postMessage` action bridges and `@open-agentic/handoff`, automatically rescues broken hotel cutoffs through a 24/7 partner, and requires explicit user confirmation before committing a Unified Rebooking Pass[cite: 16].

> **Live Demo & Submission Context:** Built for Cognizant's **Open Agentic Web Challenge** (deadline **January 11, 2027**), conforming to the Open Agentic Web MVP specification with browser-native `postMessage` bridging, declarative Neuro SAN agent orchestration, and Mozilla Otari BYOK routing[cite: 16].

---

## 1. Problem Formulation: Cascading Schedule Dominoes

Multi-leg itineraries couple time-sensitive reservations across independent service providers that do not share a central state store:

1. **Broken Downstream Buffers:** A delayed arrival compresses transfer slack, causing missed airport pickups and schedule collisions with subsequent appointments[cite: 16].
2. **After-Hours Cutoff Forfeiture:** Standard properties may forfeit or drop late check-ins once a front-desk cutoff passes without automated re-accommodation[cite: 16].
3. **Unapproved Autonomous Mutations:** Rebooking flights, cabs, lodging, and appointments alters financial and schedule commitments, requiring transparent before/after diffs and explicit human sign-off prior to persistence[cite: 16].

---

## 2. System Architecture & Inter-Site Protocol

```mermaid
flowchart TD
    User["Traveler Browser + Mozilla Otari BYOK"] --> Front["handoff_concierge (agent-manifest.json)"]
    Front --> SDK["@open-agentic/handoff :: propagateCascade() + Bridge RPC"]
    SDK --> P1["Peer 1: SkyLine Domestic Air"]
    SDK --> P2["Peer 2: MetroLink Airport Cabs"]
    SDK --> P3["Peer 3: The Courtyard Residency"]
    SDK --> P4["Peer 4: Dr. Rao's Clinic"]
    P3 -- "Cutoff Breached" --> P5["Peer 5: Harborfront 24/7 Suites (Auto-Swap)"]
    P1 & P2 & P3 & P4 & P5 --> Diff["Before / After Schedule Diff + Fee Savings"]
    Diff --> Gate{"Irreversible Action Gate\nExplicit User Approval"}
    Gate -- "Confirmed" --> Pass["Unified Rebooking Pass (Persisted)"]
```

### Connected Open Agentic Websites & Core Modules

* **`handoff_concierge` (`agent-manifest.json`):** Declarative concierge manifest coordinating browser-side agent orchestration and Mozilla Otari BYOK tool-calling[cite: 16].
* **`@open-agentic/handoff` (`packages/handoff`):** Computes downstream schedule cascades (`propagateCascade()`) and mediates `postMessage` action bridge RPC calls across peer agentic sites[cite: 16].
* **Connected Peer Agentic Websites:**
  * **SkyLine Domestic Air** (flight delay / schedule updates)[cite: 16]
  * **MetroLink Airport Cabs** (ground transfer timing adjustment)[cite: 16]
  * **The Courtyard Residency** (lodging check-in & cutoff evaluation)[cite: 16]
  * **Dr. Rao's Health & Dental Clinic** (next-day appointment buffer check)[cite: 16]
  * **Harborfront 24/7 Suites** (automatic partner swap when a desk cutoff is breached)[cite: 16]
* **Before/After Diff & Approval Gate:** Presents schedule changes and fee savings clearly, holding final commit at an explicit user-approval gate before persisting the **Unified Rebooking Pass**[cite: 16].

---

## 3. Repository Structure

```text
handoff/
├── packages/
│   └── handoff/                 # @open-agentic/handoff cascade & bridge SDK
├── agent-manifest.json          # handoff_concierge Open Agentic Web manifest
├── README.md                    # Project overview, architecture & usage guide
└── LICENSE                      # MIT license
```

---

## 4. Usage & Evaluation Walkthrough

1. **Open the Live App:** Launch [Handoff Live](https://harishwaranvijayakumar-code.github.io/handoff/) in a desktop or mobile browser[cite: 16].
2. **Simulate a Disruption Cascade:** Trigger a delay scenario and observe `propagateCascade()` evaluate downstream buffers across **SkyLine Domestic Air**, **MetroLink Airport Cabs**, **The Courtyard Residency**, and **Dr. Rao's Clinic** via `postMessage` action bridging[cite: 16].
3. **Inspect Automatic Cutoff Rescue:** When a check-in window breaches desk cutoff, verify automatic swap routing to **Harborfront 24/7 Suites** alongside the computed schedule diff and fee savings[cite: 16].
4. **Confirm via Explicit Approval Gate:** Review the proposed changes and approve to persist the **Unified Rebooking Pass**[cite: 16].

---
## License

Released under the **MIT License**[cite: 16]. See `LICENSE` in the repository for full terms.
