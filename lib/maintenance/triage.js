const RULES = [
  {
    category: "safety",
    vendorCategory: "emergency-services",
    urgency: "emergency",
    keywords: ["gas leak", "carbon monoxide", "fire", "smoke", "sparks", "flooding", "electrical shock"],
    steps: [
      "Ensure occupants are safe and evacuate if needed",
      "Shut off relevant utilities if safe to do so",
      "Contact emergency services for life-safety issues",
      "Dispatch on-call vendor immediately",
    ],
  },
  {
    category: "lockout",
    vendorCategory: "locksmith",
    urgency: "high",
    keywords: ["locked out", "lockout", "key broke", "cannot get in", "stuck outside"],
    steps: [
      "Verify tenant identity before granting access",
      "Dispatch locksmith or provide lockbox code if authorized",
      "Log access event for audit trail",
    ],
  },
  {
    category: "plumbing",
    vendorCategory: "plumber",
    urgency: "high",
    keywords: ["leak", "pipe", "toilet", "clog", "drain", "water heater", "faucet", "sewage"],
    steps: [
      "Ask tenant to shut off local water valve if leaking",
      "Capture photos and location of leak",
      "Schedule plumber based on urgency",
    ],
  },
  {
    category: "hvac",
    vendorCategory: "hvac",
    urgency: "normal",
    keywords: ["heat", "heating", "ac", "air conditioning", "furnace", "thermostat", "cold", "hot apartment"],
    steps: [
      "Confirm thermostat settings and filter status",
      "Check for extreme weather exposure",
      "Schedule HVAC technician if equipment failure suspected",
    ],
  },
  {
    category: "appliance",
    vendorCategory: "appliance-repair",
    urgency: "normal",
    keywords: ["refrigerator", "fridge", "stove", "oven", "dishwasher", "washer", "dryer", "microwave"],
    steps: [
      "Confirm appliance model and error codes",
      "Check warranty or landlord-supplied appliance policy",
      "Schedule appliance repair vendor",
    ],
  },
];

function scoreRule(text, rule) {
  const hits = rule.keywords.filter((word) => text.includes(word));
  return hits.length;
}

function triageRequest({ title = "", description = "" }) {
  const text = `${title} ${description}`.toLowerCase();

  let best = null;
  let bestScore = 0;

  for (const rule of RULES) {
    const score = scoreRule(text, rule);
    if (score > bestScore) {
      best = rule;
      bestScore = score;
    }
  }

  if (!best) {
    return {
      category: "general",
      urgency: "normal",
      vendorCategory: "handyman",
      suggestedSteps: [
        "Review tenant details and unit history",
        "Request photos or video from tenant",
        "Assign appropriate vendor after operator review",
      ],
      triageSummary:
        "General maintenance request — no high-confidence category match. Operator review recommended before dispatch.",
    };
  }

  const matched = best.keywords.filter((word) => text.includes(word));
  return {
    category: best.category,
    urgency: best.urgency,
    vendorCategory: best.vendorCategory,
    suggestedSteps: best.steps,
    triageSummary: `Classified as ${best.category} (${best.urgency} urgency) based on: ${matched.join(", ")}.`,
  };
}

module.exports = { triageRequest, RULES };
