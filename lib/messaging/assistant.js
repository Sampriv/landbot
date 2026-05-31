const OPENERS = {
  maintenance: "Thank you for reporting this — we want to get it resolved quickly.",
  payment: "Thanks for reaching out about your rent account.",
  general: "Thank you for your message.",
  complaint: "I'm sorry to hear about this frustration — we take your concerns seriously.",
};

const CLOSERS = {
  maintenance: "We'll follow up with next steps shortly. Please reply if anything changes.",
  payment: "If you have questions about your balance, reply here and we'll clarify.",
  general: "Please let us know if you need anything else.",
  complaint: "A team member will review this and respond within one business day.",
};

function detectTone(text) {
  const lower = text.toLowerCase();
  if (/leak|repair|broken|heat|maintenance|fix/.test(lower)) return "maintenance";
  if (/rent|payment|balance|late|due/.test(lower)) return "payment";
  if (/upset|angry|unacceptable|complaint|frustrated/.test(lower)) return "complaint";
  return "general";
}

function extractActionItems(messages) {
  const items = [];
  const text = messages.map((m) => m.body).join(" ").toLowerCase();

  if (/leak|repair|broken|maintenance/.test(text)) {
    items.push("Review maintenance request and assign vendor");
  }
  if (/rent|payment|balance|late/.test(text)) {
    items.push("Check rent ledger and payment status");
  }
  if (/lease|renew|move out/.test(text)) {
    items.push("Review lease terms and renewal timeline");
  }
  if (items.length === 0) {
    items.push("Review thread and respond to tenant");
  }
  return [...new Set(items)];
}

function summarizeThread(messages) {
  if (!messages.length) return "No messages yet.";
  const tenantMsgs = messages.filter((m) => m.author === "tenant");
  const last = tenantMsgs[tenantMsgs.length - 1] || messages[messages.length - 1];
  const preview = last.body.length > 120 ? `${last.body.slice(0, 117)}…` : last.body;
  return `Thread has ${messages.length} message(s). Latest from ${last.author}: "${preview}"`;
}

function draftLandlordReply(messages) {
  const tenantMessages = messages.filter((m) => m.author === "tenant" && !m.draft);
  const latest = tenantMessages[tenantMessages.length - 1];
  if (!latest) {
    return {
      body: "Hello — thank you for contacting us. How can we help today?",
      tone: "general",
      requiresReview: true,
    };
  }

  const tone = detectTone(latest.body);
  const opener = OPENERS[tone];
  const closer = CLOSERS[tone];

  let middle = "We've noted your message and will review the details.";
  if (tone === "maintenance") {
    middle = "We've logged this as a maintenance item and will triage urgency shortly.";
  } else if (tone === "payment") {
    middle = "We'll review your account and confirm the current balance and due date.";
  } else if (tone === "complaint") {
    middle = "We want to understand what happened and work toward a fair resolution.";
  }

  return {
    body: `${opener} ${middle} ${closer}`,
    tone,
    requiresReview: true,
  };
}

module.exports = {
  draftLandlordReply,
  summarizeThread,
  extractActionItems,
  detectTone,
};
