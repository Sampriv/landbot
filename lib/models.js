const UNIT_STATUSES = ["vacant", "occupied", "maintenance"];
const PROPERTY_TYPES = ["single-family", "multi-family", "condo", "commercial"];
const LEDGER_ENTRY_TYPES = ["charge", "payment"];

function id(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function requireString(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function requirePositiveInt(value, field) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new Error(`${field} must be a non-negative integer`);
  }
  return num;
}

function createProperty(input = {}) {
  return {
    id: id("prop"),
    name: requireString(input.name, "name"),
    address: requireString(input.address, "address"),
    type: PROPERTY_TYPES.includes(input.type) ? input.type : "multi-family",
    createdAt: new Date().toISOString(),
  };
}

function createUnit(input = {}) {
  const status = UNIT_STATUSES.includes(input.status) ? input.status : "vacant";
  return {
    id: id("unit"),
    propertyId: requireString(input.propertyId, "propertyId"),
    label: requireString(input.label, "label"),
    bedrooms: requirePositiveInt(input.bedrooms ?? 1, "bedrooms"),
    bathrooms: requirePositiveInt(input.bathrooms ?? 1, "bathrooms"),
    rentCents: requirePositiveInt(input.rentCents ?? 0, "rentCents"),
    status,
    createdAt: new Date().toISOString(),
  };
}

function createTenant(input = {}) {
  return {
    id: id("ten"),
    unitId: requireString(input.unitId, "unitId"),
    name: requireString(input.name, "name"),
    email: requireString(input.email, "email"),
    phone: typeof input.phone === "string" ? input.phone.trim() : "",
    leaseStart: requireString(input.leaseStart, "leaseStart"),
    leaseEnd: requireString(input.leaseEnd, "leaseEnd"),
    createdAt: new Date().toISOString(),
  };
}

function createLedgerEntry(input = {}) {
  const type = LEDGER_ENTRY_TYPES.includes(input.type) ? input.type : "charge";
  const amountCents = requirePositiveInt(input.amountCents, "amountCents");
  if (amountCents === 0) {
    throw new Error("amountCents must be greater than zero");
  }

  return {
    id: id("led"),
    tenantId: requireString(input.tenantId, "tenantId"),
    type,
    amountCents,
    description: requireString(input.description, "description"),
    effectiveDate: requireString(input.effectiveDate, "effectiveDate"),
    createdAt: new Date().toISOString(),
  };
}

function tenantBalances(data) {
  const balances = new Map(data.tenants.map((tenant) => [tenant.id, 0]));

  for (const entry of data.ledgerEntries) {
    const current = balances.get(entry.tenantId) || 0;
    const signed = entry.type === "payment" ? -entry.amountCents : entry.amountCents;
    balances.set(entry.tenantId, current + signed);
  }

  return Object.fromEntries(balances.entries());
}

function portfolioSummary(data) {
  const properties = data.properties.length;
  const units = data.units.length;
  const tenants = data.tenants.length;
  const vacantUnits = data.units.filter((u) => u.status === "vacant").length;
  const monthlyRentCents = data.units.reduce((sum, u) => sum + u.rentCents, 0);
  const ledgerBalances = tenantBalances(data);
  const outstandingBalanceCents = Object.values(ledgerBalances).reduce(
    (sum, balance) => sum + Math.max(balance, 0),
    0,
  );
  const collectedCents = data.ledgerEntries
    .filter((entry) => entry.type === "payment")
    .reduce((sum, entry) => sum + entry.amountCents, 0);

  return {
    properties,
    units,
    tenants,
    vacantUnits,
    monthlyRentCents,
    outstandingBalanceCents,
    collectedCents,
  };
}

module.exports = {
  UNIT_STATUSES,
  PROPERTY_TYPES,
  LEDGER_ENTRY_TYPES,
  createProperty,
  createUnit,
  createTenant,
  createLedgerEntry,
  tenantBalances,
  portfolioSummary,
};
