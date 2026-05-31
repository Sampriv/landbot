const TICKET_STATUSES = ["new", "triaged", "assigned", "in_progress", "resolved"];
const URGENCY_LEVELS = ["low", "normal", "high", "emergency"];
const CATEGORIES = ["plumbing", "hvac", "lockout", "appliance", "safety", "general"];

function id(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function requireString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function createTicket(input = {}) {
  return {
    id: id("mnt"),
    unitId: requireString(input.unitId, "unitId"),
    tenantId: typeof input.tenantId === "string" ? input.tenantId.trim() : null,
    title: requireString(input.title, "title"),
    description: requireString(input.description, "description"),
    status: "new",
    urgency: "normal",
    category: "general",
    suggestedSteps: [],
    vendorCategory: null,
    triageSummary: null,
    operatorNotes: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

module.exports = {
  TICKET_STATUSES,
  URGENCY_LEVELS,
  CATEGORIES,
  createTicket,
};
