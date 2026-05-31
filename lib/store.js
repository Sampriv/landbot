const fs = require("fs");
const path = require("path");
const {
  createProperty,
  createUnit,
  createTenant,
  createLedgerEntry,
  tenantBalances,
  portfolioSummary,
} = require("./models");

const defaultData = () => ({
  properties: [],
  units: [],
  tenants: [],
  ledgerEntries: [],
});

class Store {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = defaultData();
    this.loaded = false;
  }

  load() {
    if (this.loaded) return this.data;

    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.filePath)) {
      const raw = fs.readFileSync(this.filePath, "utf8");
      this.data = { ...defaultData(), ...JSON.parse(raw) };
    } else {
      this.save();
    }

    this.loaded = true;
    return this.data;
  }

  save() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  listProperties() {
    return this.load().properties;
  }

  getProperty(propertyId) {
    return this.load().properties.find((p) => p.id === propertyId) || null;
  }

  addProperty(input) {
    const property = createProperty(input);
    this.load().properties.push(property);
    this.save();
    return property;
  }

  listUnits(filters = {}) {
    let units = this.load().units;
    if (filters.propertyId) {
      units = units.filter((u) => u.propertyId === filters.propertyId);
    }
    return units;
  }

  getUnit(unitId) {
    return this.load().units.find((u) => u.id === unitId) || null;
  }

  addUnit(input) {
    const property = this.getProperty(input.propertyId);
    if (!property) {
      throw new Error("property not found");
    }
    const unit = createUnit(input);
    this.load().units.push(unit);
    this.save();
    return unit;
  }

  listTenants(filters = {}) {
    let tenants = this.load().tenants;
    if (filters.unitId) {
      tenants = tenants.filter((t) => t.unitId === filters.unitId);
    }
    return tenants;
  }

  getTenant(tenantId) {
    return this.load().tenants.find((t) => t.id === tenantId) || null;
  }

  addTenant(input) {
    const unit = this.getUnit(input.unitId);
    if (!unit) {
      throw new Error("unit not found");
    }
    const tenant = createTenant(input);
    this.load().tenants.push(tenant);
    unit.status = "occupied";
    this.save();
    return tenant;
  }

  listLedgerEntries(filters = {}) {
    let entries = [...this.load().ledgerEntries].sort((a, b) =>
      b.effectiveDate.localeCompare(a.effectiveDate),
    );
    if (filters.tenantId) {
      entries = entries.filter((entry) => entry.tenantId === filters.tenantId);
    }
    return entries;
  }

  addLedgerEntry(input) {
    const tenant = this.getTenant(input.tenantId);
    if (!tenant) {
      throw new Error("tenant not found");
    }
    const entry = createLedgerEntry(input);
    this.load().ledgerEntries.push(entry);
    this.save();
    return entry;
  }

  tenantBalances() {
    return tenantBalances(this.load());
  }

  summary() {
    return portfolioSummary(this.load());
  }
}

module.exports = { Store, defaultData };
