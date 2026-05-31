const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { triageRequest } = require("../lib/maintenance/triage");
const { MaintenanceStore } = require("../lib/maintenance/store");

function tempPath() {
  return path.join(os.tmpdir(), `maint-test-${Date.now()}-${Math.random()}.json`);
}

test("classifies plumbing leak as high urgency", () => {
  const result = triageRequest({
    title: "Kitchen leak",
    description: "Water dripping under the sink, pipe looks wet",
  });
  assert.equal(result.category, "plumbing");
  assert.equal(result.urgency, "high");
  assert.equal(result.vendorCategory, "plumber");
});

test("classifies lockout correctly", () => {
  const result = triageRequest({
    title: "Locked out",
    description: "I am locked out and cannot get in",
  });
  assert.equal(result.category, "lockout");
  assert.equal(result.urgency, "high");
});

test("classifies safety emergency", () => {
  const result = triageRequest({
    title: "Smell gas",
    description: "Strong gas leak smell in the hallway",
  });
  assert.equal(result.category, "safety");
  assert.equal(result.urgency, "emergency");
});

test("creates ticket with auto-triage", () => {
  const filePath = tempPath();
  const store = new MaintenanceStore(filePath);
  const ticket = store.addTicket({
    unitId: "unit_test",
    title: "No heat",
    description: "Apartment is cold and furnace not working",
  });
  assert.equal(ticket.status, "triaged");
  assert.equal(ticket.category, "hvac");
  assert.ok(ticket.suggestedSteps.length > 0);
  fs.unlinkSync(filePath);
});

test("operator can update ticket status and notes", () => {
  const filePath = tempPath();
  const store = new MaintenanceStore(filePath);
  const ticket = store.addTicket({
    unitId: "unit_test",
    title: "Dishwasher",
    description: "Dishwasher not draining",
  });
  const updated = store.updateTicket(ticket.id, {
    status: "assigned",
    operatorNotes: "Vendor scheduled for Tuesday",
    urgency: "normal",
  });
  assert.equal(updated.status, "assigned");
  assert.match(updated.operatorNotes, /Tuesday/);
  fs.unlinkSync(filePath);
});
