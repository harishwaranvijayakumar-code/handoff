# Handoff

[![Spec Conformance](https://img.shields.io/badge/Open_Agentic_Web-MVP_Profile_0.3-ff5a1f)](https://worldwideagenticweb.org)
[![Inference Router](https://img.shields.io/badge/BYOK-Mozilla_Otari-1b0f08)](https://otari.ai)
[![Package](https://img.shields.io/badge/SDK-%40open--agentic%2Fhandoff-176b73)](./packages/handoff)
[![License](https://img.shields.io/badge/license-MIT-333333)](#license)

One-Tap Travel & Schedule Domino Re-Router for the Open Agentic Web. Built with declarative Neuro SAN networks, browser-native `postMessage` action bridging, autonomous 24/7 cutoff rescue, and Mozilla Otari BYOK tool-calling.

[Try Handoff Live](https://harishwaranvijayakumar-code.github.io/handoff/)

## Overview

When a flight, train, or highway trip gets delayed, one disruption breaks several downstream bookings at once—an airport pickup misses arrival, a hotel drops a late check-in after desk cutoff, and a next-morning appointment collides with overnight rest.

**Handoff** connects directly from your browser to **five independent Open Agentic Websites** (**SkyLine Domestic Air**, **MetroLink Airport Cabs**, **The Courtyard Residency**, **Dr. Rao's Health & Dental Clinic**, and **Harborfront 24/7 Suites**) via `postMessage` action bridges, recalculates every downstream buffer using `@open-agentic/handoff`, automatically rescues broken cutoffs via our 24/7 partner, and waits for your explicit one-tap approval before persisting a Unified Rebooking Pass.

## Architecture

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