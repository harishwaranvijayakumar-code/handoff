export function minutesToClock(totalMinutes) {
  const n = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(n / 60);
  const mins = n % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${suffix}`;
}

export const SCENARIOS = {
  flight_evening: {
    id: "flight_evening",
    label: "Evening Flight Arrival",
    tagline: "Flight SL-412 → Airport Cab → Hotel → Morning Clinic",
    presets: [
      { delay: 120, label: "+2h Flight Delay", reason: "Flight SL-412 delayed by 2 hours" },
      { delay: 45, label: "+45m Rain Traffic", reason: "Heavy rain traffic (+45 mins)" },
      { delay: 210, label: "+3.5h Storm Delay", reason: "Severe storm diversion (+3.5 hours)" }
    ],
    offsets: { leg2From1: 30, leg3From2: 45 },
    baseline: {
      leg1Min: 18 * 60 + 30, // 6:30 PM
      leg2Min: 19 * 60,      // 7:00 PM
      leg3Min: 20 * 60,      // 8:00 PM
      leg4Min: 9 * 60        // 9:00 AM (Tomorrow)
    },
    peers: {
      leg1: {
        key: "airline",
        slug: "airline-status",
        name: "SkyLine Domestic Air",
        shortLabel: "SKYLINE AIR",
        role: "Flight SL-412 · BLR Arrival",
        refCode: "SL-412R",
        manifestUrl: "./peers/airline-status/agent-manifest.json"
      },
      leg2: {
        key: "cab",
        slug: "airport-cab",
        name: "MetroLink Airport Cabs",
        shortLabel: "METROLINK",
        role: "Terminal Pickup · Sedan",
        refCode: "ML-884",
        manifestUrl: "./peers/airport-cab/agent-manifest.json"
      },
      leg3: {
        key: "hotel",
        slug: "courtyard-hotel",
        name: "The Courtyard Residency",
        shortLabel: "COURTYARD",
        role: "Standard Check-In",
        refCode: "CR-1130",
        manifestUrl: "./peers/courtyard-hotel/agent-manifest.json"
      },
      leg4: {
        key: "clinic",
        slug: "morning-clinic",
        name: "Dr. Rao's Health & Dental Clinic",
        shortLabel: "DR. RAO CLINIC",
        role: "Morning Checkup (Tomorrow)",
        refCode: "DR-1100",
        manifestUrl: "./peers/morning-clinic/agent-manifest.json"
      },
      backup: {
        key: "backup",
        slug: "harborfront-247",
        name: "Harborfront 24/7 Suites",
        shortLabel: "HARBORFRONT 24/7",
        role: "24/7 Automated Night Desk Partner",
        refCode: "HF-2470",
        manifestUrl: "./peers/harborfront-247/agent-manifest.json"
      }
    },
    defaultPolicies: {
      leg2: { freeGraceMinutes: 150, lateRescheduleFeeInr: 250, standardPenaltyInr: 350 },
      leg3: {
        standardCutoffMin: 21 * 60, // 9:00 PM
        maxLateHoldMin: 23 * 60,    // 11:00 PM
        lateHoldDepositInr: 500,
        standardPenaltyInr: 1200
      },
      leg4: {
        nextDay: true,
        minBufferMinutes: 690,
        fallbackSlotMin: 11 * 60,
        rescheduleFeeInr: 0,
        standardPenaltyInr: 400
      },
      backup: {
        name: "Harborfront 24/7 Suites",
        swapDepositInr: 500,
        refundable: true
      }
    }
  },

  train_pitch: {
    id: "train_pitch",
    label: "Intercity Train & Pitch",
    tagline: "Shatabdi 12008 → Executive Shuttle → Co-Working → Client Lunch",
    presets: [
      { delay: 90, label: "+90m Signal Hold", reason: "Shatabdi Express delayed by 90 mins" },
      { delay: 30, label: "+30m Track Delay", reason: "Minor track congestion (+30 mins)" },
      { delay: 220, label: "+3.7h Monsoon Delay", reason: "Monsoon speed restriction (+3.7 hours)" }
    ],
    offsets: { leg2From1: 20, leg3From2: 30 },
    baseline: {
      leg1Min: 10 * 60,      // 10:00 AM
      leg2Min: 10 * 60 + 20, // 10:20 AM
      leg3Min: 11 * 60,      // 11:00 AM
      leg4Min: 13 * 60 + 30  // 1:30 PM (Same Day)
    },
    peers: {
      leg1: {
        key: "airline",
        slug: "airline-status",
        name: "Southern Rail Express Feed",
        shortLabel: "SHATABDI 12008",
        role: "Coach C4 · Central Arrival",
        refCode: "SR-1208",
        manifestUrl: "./peers/airline-status/agent-manifest.json"
      },
      leg2: {
        key: "cab",
        slug: "airport-cab",
        name: "MetroLink Executive Shuttle",
        shortLabel: "METROLINK",
        role: "Station Gate 2 Pickup",
        refCode: "ML-402",
        manifestUrl: "./peers/airport-cab/agent-manifest.json"
      },
      leg3: {
        key: "hotel",
        slug: "courtyard-hotel",
        name: "WorkNest Residency & Day Suites",
        shortLabel: "WORKNEST",
        role: "Private Day Suite & Pitch Room",
        refCode: "WN-905",
        manifestUrl: "./peers/courtyard-hotel/agent-manifest.json"
      },
      leg4: {
        key: "clinic",
        slug: "morning-clinic",
        name: "Bistro Botanica Client Table",
        shortLabel: "BOTANICA",
        role: "Executive Lunch Reservation",
        refCode: "BB-310",
        manifestUrl: "./peers/morning-clinic/agent-manifest.json"
      },
      backup: {
        key: "backup",
        slug: "harborfront-247",
        name: "Harborfront 24/7 Business Lounge",
        shortLabel: "HARBORFRONT 24/7",
        role: "24/7 Instant Day-Suite Partner",
        refCode: "HF-881",
        manifestUrl: "./peers/harborfront-247/agent-manifest.json"
      }
    },
    defaultPolicies: {
      leg2: { freeGraceMinutes: 100, lateRescheduleFeeInr: 200, standardPenaltyInr: 300 },
      leg3: {
        standardCutoffMin: 12 * 60 + 30, // 12:30 PM
        maxLateHoldMin: 14 * 60 + 15,    // 2:15 PM
        lateHoldDepositInr: 400,
        standardPenaltyInr: 1000
      },
      leg4: {
        nextDay: false,
        minBufferMinutes: 90,
        fallbackSlotMin: 15 * 60, // 3:00 PM
        rescheduleFeeInr: 0,
        standardPenaltyInr: 500
      },
      backup: {
        name: "Harborfront 24/7 Business Lounge",
        swapDepositInr: 400,
        refundable: true
      }
    }
  },

  weekend_getaway: {
    id: "weekend_getaway",
    label: "Weekend Coastal Getaway",
    tagline: "Coastal SUV → Fast Ferry → Beach Resort → Scuba Dive",
    presets: [
      { delay: 90, label: "+90m Highway Jam", reason: "ECR highway traffic (+90 mins)" },
      { delay: 35, label: "+35m Toll Queue", reason: "Weekend toll plaza delay (+35 mins)" },
      { delay: 200, label: "+3.3h Roadblock", reason: "Coastal detour (+3.3 hours)" }
    ],
    offsets: { leg2From1: 45, leg3From2: 60 },
    baseline: {
      leg1Min: 7 * 60 + 30,  // 7:30 AM
      leg2Min: 8 * 60 + 30,  // 8:30 AM
      leg3Min: 10 * 60,      // 10:00 AM
      leg4Min: 14 * 60       // 2:00 PM (Same Day)
    },
    peers: {
      leg1: {
        key: "airline",
        slug: "airline-status",
        name: "Coastal Cruiser Dispatch",
        shortLabel: "CRUISER SUV",
        role: "Outstation Chauffeur · TN-09",
        refCode: "CC-701",
        manifestUrl: "./peers/airline-status/agent-manifest.json"
      },
      leg2: {
        key: "cab",
        slug: "airport-cab",
        name: "BlueWave Harbour Ferry",
        shortLabel: "BLUEWAVE",
        role: "Jetty 3 Boarding Pass",
        refCode: "BW-119",
        manifestUrl: "./peers/airport-cab/agent-manifest.json"
      },
      leg3: {
        key: "hotel",
        slug: "courtyard-hotel",
        name: "Palm Cove Beach Resort",
        shortLabel: "PALM COVE",
        role: "Sea-View Villa Check-In",
        refCode: "PC-504",
        manifestUrl: "./peers/courtyard-hotel/agent-manifest.json"
      },
      leg4: {
        key: "clinic",
        slug: "morning-clinic",
        name: "CoralReef Dive Center",
        shortLabel: "CORALREEF",
        role: "Afternoon Reef Dive Slot",
        refCode: "CR-202",
        manifestUrl: "./peers/morning-clinic/agent-manifest.json"
      },
      backup: {
        key: "backup",
        slug: "harborfront-247",
        name: "Harborfront 24/7 Marina Suites",
        shortLabel: "HARBORFRONT 24/7",
        role: "24/7 Flexible Check-In Partner",
        refCode: "HF-612",
        manifestUrl: "./peers/harborfront-247/agent-manifest.json"
      }
    },
    defaultPolicies: {
      leg2: { freeGraceMinutes: 95, lateRescheduleFeeInr: 300, standardPenaltyInr: 450 },
      leg3: {
        standardCutoffMin: 12 * 60,      // 12:00 PM
        maxLateHoldMin: 13 * 60 + 45,    // 1:45 PM
        lateHoldDepositInr: 500,
        standardPenaltyInr: 1500
      },
      leg4: {
        nextDay: false,
        minBufferMinutes: 75,
        fallbackSlotMin: 16 * 60 + 30, // 4:30 PM
        rescheduleFeeInr: 0,
        standardPenaltyInr: 600
      },
      backup: {
        name: "Harborfront 24/7 Marina Suites",
        swapDepositInr: 500,
        refundable: true
      }
    }
  }
};

export function propagateCascade({
  scenarioId = "flight_evening",
  baseline,
  delayMinutes,
  peerPolicies,
  autoSwapBackup = true
}) {
  const scenario = SCENARIOS[scenarioId] || SCENARIOS.flight_evening;
  const base = baseline || scenario.baseline;
  const pol = peerPolicies || scenario.defaultPolicies;

  const leg1New = base.leg1Min + delayMinutes;
  const leg2New = leg1New + scenario.offsets.leg2From1;
  const leg3New = leg2New + scenario.offsets.leg3From2;

  const leg2GraceLimit = base.leg2Min + pol.leg2.freeGraceMinutes;
  const leg2Fee = leg2New <= leg2GraceLimit ? 0 : pol.leg2.lateRescheduleFeeInr;
  const leg2Saved = leg2Fee === 0 ? pol.leg2.standardPenaltyInr : 0;

  const cutoff = pol.leg3.standardCutoffMin;
  const needsLateHold = leg3New > cutoff;
  const withinLateWindow = leg3New <= pol.leg3.maxLateHoldMin;
  const breachedCutoff = needsLateHold && !withinLateWindow;

  let leg3Vendor = scenario.peers.leg3.name;
  let leg3Ref = scenario.peers.leg3.refCode;
  let leg3Status = "UNCHANGED";
  let leg3Fee = 0;
  let leg3Refundable = false;
  let leg3Summary = `Arrival at ${minutesToClock(leg3New)} fits standard check-in window (₹0 fee).`;
  let leg3Saved = 0;
  let swappedToBackup = false;

  if (breachedCutoff && autoSwapBackup && pol.backup) {
    swappedToBackup = true;
    leg3Vendor = `${pol.backup.name} (Auto-Swapped)`;
    leg3Ref = scenario.peers.backup.refCode;
    leg3Status = "AUTO_SWAPPED_247";
    leg3Fee = pol.backup.swapDepositInr;
    leg3Refundable = Boolean(pol.backup.refundable);
    leg3Saved = pol.leg3.standardPenaltyInr;
    leg3Summary = `${scenario.peers.leg3.name} cutoff (${minutesToClock(pol.leg3.maxLateHoldMin)}) exceeded; auto-swapped to ${pol.backup.name} with 24/7 check-in (₹${leg3Fee} refundable deposit, ₹0 penalty).`;
  } else if (breachedCutoff) {
    leg3Status = "MANUAL_CALL_REQUIRED";
    leg3Summary = `Arrival (${minutesToClock(leg3New)}) passes ${minutesToClock(pol.leg3.maxLateHoldMin)} cutoff; desk confirmation needed.`;
  } else if (needsLateHold) {
    leg3Status = "LATE_HOLD_RESERVED";
    leg3Fee = pol.leg3.lateHoldDepositInr;
    leg3Refundable = true;
    leg3Saved = pol.leg3.standardPenaltyInr;
    leg3Summary = `Arriving after ${minutesToClock(cutoff)} standard window; late hold reserved until ${minutesToClock(pol.leg3.maxLateHoldMin)} (₹${leg3Fee} refundable deposit).`;
  }

  const availableGap = pol.leg4.nextDay
    ? base.leg4Min + 1440 - leg3New
    : base.leg4Min - leg3New;
  const needsLeg4Shift = availableGap < pol.leg4.minBufferMinutes;
  const leg4New = needsLeg4Shift ? pol.leg4.fallbackSlotMin : base.leg4Min;
  const leg4Fee = needsLeg4Shift ? pol.leg4.rescheduleFeeInr : 0;
  const leg4Saved = needsLeg4Shift ? pol.leg4.standardPenaltyInr : 0;
  const daySuffix = pol.leg4.nextDay ? " (Tomorrow)" : "";

  return {
    scenarioId: scenario.id,
    delayMinutes,
    swappedToBackup,
    steps: [
      {
        id: "leg1",
        peerKey: scenario.peers.leg1.key,
        vendor: scenario.peers.leg1.name,
        refCode: scenario.peers.leg1.refCode,
        status: "DELAY_CONFIRMED",
        beforeTime: minutesToClock(base.leg1Min),
        afterTime: minutesToClock(leg1New),
        newMin: leg1New,
        feeInr: 0,
        refundable: false,
        plainSummary: `Primary arrival updated by +${delayMinutes} mins to ${minutesToClock(leg1New)}.`
      },
      {
        id: "leg2",
        peerKey: scenario.peers.leg2.key,
        vendor: scenario.peers.leg2.name,
        refCode: scenario.peers.leg2.refCode,
        status: leg2Fee === 0 ? "SHIFTED_FREE" : "STANDBY_FEE",
        beforeTime: minutesToClock(base.leg2Min),
        afterTime: minutesToClock(leg2New),
        newMin: leg2New,
        feeInr: leg2Fee,
        refundable: false,
        plainSummary:
          leg2Fee === 0
            ? `Transfer shifted to ${minutesToClock(leg2New)} with ₹0 reschedule fee (saved ₹${leg2Saved}).`
            : `Transfer shifted to ${minutesToClock(leg2New)} (₹${leg2Fee} extended standby fee).`
      },
      {
        id: "leg3",
        peerKey: swappedToBackup ? scenario.peers.backup.key : scenario.peers.leg3.key,
        vendor: leg3Vendor,
        refCode: leg3Ref,
        status: leg3Status,
        beforeTime: minutesToClock(base.leg3Min),
        afterTime: minutesToClock(leg3New),
        newMin: leg3New,
        feeInr: leg3Fee,
        refundable: leg3Refundable,
        plainSummary: leg3Summary
      },
      {
        id: "leg4",
        peerKey: scenario.peers.leg4.key,
        vendor: scenario.peers.leg4.name,
        refCode: scenario.peers.leg4.refCode,
        status: needsLeg4Shift ? "SLOT_SHIFTED" : "UNCHANGED",
        beforeTime: `${minutesToClock(base.leg4Min)}${daySuffix}`,
        afterTime: `${minutesToClock(leg4New)}${daySuffix}`,
        newMin: leg4New,
        feeInr: leg4Fee,
        refundable: false,
        plainSummary: needsLeg4Shift
          ? `Buffer tightened; shifted appointment to ${minutesToClock(leg4New)}${daySuffix} with ₹0 fee.`
          : `${minutesToClock(leg4New)}${daySuffix} slot still has comfortable buffer (₹0 fee).`
      }
    ],
    totalExtraInr: leg2Fee + leg3Fee + leg4Fee,
    refundableInr: leg3Refundable ? leg3Fee : 0,
    totalSavedInr: leg2Saved + leg3Saved + leg4Saved
  };
}