export const sharedActions = [
  { name: "website_inspect_itinerary", kind: "read", description: "Read active user itinerary" },
  { name: "website_propagate_delay", kind: "write", description: "Simulate downstream schedule cascade" },
  { name: "website_commit_rebooking", kind: "irreversible", description: "Commit confirmed schedule shifts" }
];
