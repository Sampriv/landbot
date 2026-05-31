function id(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function requireString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function createThread(input = {}) {
  return {
    id: id("thr"),
    tenantId: input.tenantId ? String(input.tenantId).trim() : null,
    unitId: input.unitId ? String(input.unitId).trim() : null,
    subject: requireString(input.subject, "subject"),
    messages: [],
    actionItems: [],
    summary: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function createMessage(input = {}) {
  return {
    id: id("msg"),
    author: input.author === "landlord" ? "landlord" : "tenant",
    body: requireString(input.body, "body"),
    draft: Boolean(input.draft),
    sentAt: input.draft ? null : new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
}

module.exports = { createThread, createMessage };
