const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { draftLandlordReply, extractActionItems } = require("../lib/messaging/assistant");
const { MessagingStore } = require("../lib/messaging/store");

function tempPath() {
  return path.join(os.tmpdir(), `msg-test-${Date.now()}-${Math.random()}.json`);
}

test("drafts maintenance-toned landlord reply", () => {
  const draft = draftLandlordReply([
    { author: "tenant", body: "The kitchen sink is leaking badly", draft: false },
  ]);
  assert.match(draft.body, /maintenance/i);
  assert.equal(draft.requiresReview, true);
});

test("extracts action items from rent thread", () => {
  const items = extractActionItems([
    { body: "My rent payment is late and I need the balance" },
  ]);
  assert.ok(items.some((item) => /ledger|payment/i.test(item)));
});

test("creates thread, tenant message, and AI draft", () => {
  const filePath = tempPath();
  const store = new MessagingStore(filePath);
  const thread = store.createThread({ subject: "Heat issue", unitId: "unit_1" });
  store.addMessage(thread.id, { author: "tenant", body: "No heat in the apartment" });
  const { message, thread: updated } = store.createDraftReply(thread.id);

  assert.equal(message.draft, true);
  assert.equal(message.author, "landlord");
  assert.ok(updated.summary);
  assert.ok(updated.actionItems.length > 0);
  fs.unlinkSync(filePath);
});

test("approving draft marks message sent", () => {
  const filePath = tempPath();
  const store = new MessagingStore(filePath);
  const thread = store.createThread({ subject: "General", tenantId: "ten_1" });
  store.addMessage(thread.id, { author: "tenant", body: "Hello" });
  const { message } = store.createDraftReply(thread.id);
  const sent = store.approveDraft(thread.id, message.id);

  assert.equal(sent.draft, false);
  assert.ok(sent.sentAt);
  fs.unlinkSync(filePath);
});
