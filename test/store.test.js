const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { Store } = require("../lib/store");

function tempStorePath() {
  return path.join(os.tmpdir(), `landbot-test-${Date.now()}-${Math.random()}.json`);
}

test("creates property, unit, and tenant with summary", () => {
  const filePath = tempStorePath();
  const store = new Store(filePath);

  const property = store.addProperty({
    name: "Oak Street Duplex",
    address: "12 Oak St",
    type: "multi-family",
  });

  const unit = store.addUnit({
    propertyId: property.id,
    label: "Unit A",
    bedrooms: 2,
    bathrooms: 1,
    rentCents: 180000,
    status: "vacant",
  });

  const tenant = store.addTenant({
    unitId: unit.id,
    name: "Alex Rivera",
    email: "alex@example.com",
    leaseStart: "2025-01-01",
    leaseEnd: "2026-01-01",
  });

  assert.equal(store.listProperties().length, 1);
  assert.equal(store.listUnits({ propertyId: property.id }).length, 1);
  assert.equal(store.listTenants({ unitId: unit.id }).length, 1);
  assert.equal(store.getUnit(unit.id).status, "occupied");

  const summary = store.summary();
  assert.equal(summary.properties, 1);
  assert.equal(summary.units, 1);
  assert.equal(summary.tenants, 1);
  assert.equal(summary.vacantUnits, 0);
  assert.equal(summary.monthlyRentCents, 180000);
  assert.equal(tenant.name, "Alex Rivera");

  fs.unlinkSync(filePath);
});

test("rejects unit for missing property", () => {
  const filePath = tempStorePath();
  const store = new Store(filePath);

  assert.throws(
    () => store.addUnit({ propertyId: "prop_missing", label: "1", rentCents: 1000 }),
    /property not found/,
  );

  fs.unlinkSync(filePath);
});

test("persists data to disk", () => {
  const filePath = tempStorePath();
  const store = new Store(filePath);
  store.addProperty({ name: "Park View", address: "99 Park Ave" });

  const reloaded = new Store(filePath);
  assert.equal(reloaded.listProperties().length, 1);
  assert.equal(reloaded.listProperties()[0].name, "Park View");

  fs.unlinkSync(filePath);
});
