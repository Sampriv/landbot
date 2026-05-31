const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

async function api(path, options) {
  const res = await fetch(path, {
    headers: { "content-type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

function formatMoney(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function showToast(message, isError = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 3200);
}

function setActivePanel(name) {
  $$(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.panel === name));
  $$(".panel").forEach((panel) => panel.classList.toggle("active", panel.id === `panel-${name}`));
}

async function refreshSummary() {
  const summary = await api("/api/summary");
  $$("#summary [data-key]").forEach((el) => {
    const key = el.dataset.key;
    el.textContent = key.endsWith("Cents") ? formatMoney(summary[key]) : String(summary[key]);
  });
}

function propertyLabel(properties, id) {
  return properties.find((p) => p.id === id)?.name || id;
}

function unitLabel(units, id) {
  const unit = units.find((u) => u.id === id);
  return unit ? `${unit.label} (${formatMoney(unit.rentCents)}/mo)` : id;
}

function tenantLabel(tenants, units, id) {
  const tenant = tenants.find((t) => t.id === id);
  return tenant ? `${tenant.name} · ${unitLabel(units, tenant.unitId)}` : id;
}

async function refreshProperties() {
  const properties = await api("/api/properties");
  const list = $("#property-list");
  list.innerHTML = properties.length
    ? properties
        .map(
          (p) => `
        <li class="card item">
          <div>
            <strong>${escapeHtml(p.name)}</strong>
            <span class="meta">${escapeHtml(p.address)} · ${escapeHtml(p.type)}</span>
          </div>
        </li>`,
        )
        .join("")
    : `<li class="empty">No properties yet — add your first building.</li>`;

  const select = $("#unit-property-select");
  select.innerHTML = properties.length
    ? properties.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("")
    : `<option value="">Add a property first</option>`;
  select.disabled = !properties.length;

  return properties;
}

async function refreshUnits(properties) {
  const units = await api("/api/units");
  const list = $("#unit-list");
  list.innerHTML = units.length
    ? units
        .map(
          (u) => `
        <li class="card item">
          <div>
            <strong>${escapeHtml(u.label)}</strong>
            <span class="meta">${escapeHtml(propertyLabel(properties, u.propertyId))}</span>
          </div>
          <span class="badge ${u.status}">${u.status}</span>
          <span class="rent">${formatMoney(u.rentCents)}/mo</span>
        </li>`,
        )
        .join("")
    : `<li class="empty">No units yet.</li>`;

  const select = $("#tenant-unit-select");
  select.innerHTML = units.length
    ? units.map((u) => `<option value="${u.id}">${escapeHtml(unitLabel(units, u.id))}</option>`).join("")
    : `<option value="">Add a unit first</option>`;
  select.disabled = !units.length;

  return units;
}

async function refreshTenants(units) {
  const tenants = await api("/api/tenants");
  const list = $("#tenant-list");
  list.innerHTML = tenants.length
    ? tenants
        .map(
          (t) => `
        <li class="card item">
          <div>
            <strong>${escapeHtml(t.name)}</strong>
            <span class="meta">${escapeHtml(t.email)} · ${escapeHtml(unitLabel(units, t.unitId))}</span>
          </div>
          <span class="meta">${escapeHtml(t.leaseStart)} → ${escapeHtml(t.leaseEnd)}</span>
        </li>`,
        )
        .join("")
    : `<li class="empty">No tenants yet.</li>`;

  const select = $("#ledger-tenant-select");
  select.innerHTML = tenants.length
    ? tenants
        .map((t) => `<option value="${t.id}">${escapeHtml(tenantLabel(tenants, units, t.id))}</option>`)
        .join("")
    : `<option value="">Add a tenant first</option>`;
  select.disabled = !tenants.length;

  return tenants;
}

async function refreshLedger(tenants, units) {
  const ledger = await api("/api/ledger");
  const balances = Object.entries(ledger.balances).sort((a, b) => b[1] - a[1]);
  const balanceList = $("#balance-list");
  balanceList.innerHTML = balances.length
    ? balances
        .map(
          ([tenantId, balance]) => `
        <li class="item compact-row">
          <div>
            <strong>${escapeHtml(tenantLabel(tenants, units, tenantId))}</strong>
            <span class="meta">${balance > 0 ? "Amount due" : "Paid up"}</span>
          </div>
          <span class="rent ${balance > 0 ? "due" : "paid"}">${formatMoney(balance)}</span>
        </li>`,
        )
        .join("")
    : `<li class="empty">No tenant balances yet.</li>`;

  const ledgerList = $("#ledger-list");
  ledgerList.innerHTML = ledger.entries.length
    ? ledger.entries
        .map(
          (entry) => `
        <li class="item compact-row">
          <div>
            <strong>${escapeHtml(entry.description)}</strong>
            <span class="meta">${escapeHtml(tenantLabel(tenants, units, entry.tenantId))} · ${escapeHtml(entry.effectiveDate)}</span>
          </div>
          <span class="ledger-amount ${entry.type}">${entry.type === "payment" ? "-" : "+"}${formatMoney(entry.amountCents)}</span>
        </li>`,
        )
        .join("")
    : `<li class="empty">No ledger activity yet.</li>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function refreshAll() {
  await refreshSummary();
  const properties = await refreshProperties();
  const units = await refreshUnits(properties);
  const tenants = await refreshTenants(units);
  await refreshLedger(tenants, units);
}

function wireTabs() {
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => setActivePanel(tab.dataset.panel));
  });
}

function wireToggles() {
  $("#toggle-property-form").addEventListener("click", () => {
    $("#property-form").classList.toggle("hidden");
  });
  $("#toggle-unit-form").addEventListener("click", () => {
    $("#unit-form").classList.toggle("hidden");
  });
  $("#toggle-tenant-form").addEventListener("click", () => {
    $("#tenant-form").classList.toggle("hidden");
  });
  $("#toggle-ledger-form").addEventListener("click", () => {
    $("#ledger-form").classList.toggle("hidden");
  });
}

function wireForms() {
  $("#property-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    try {
      await api("/api/properties", { method: "POST", body: JSON.stringify(body) });
      form.reset();
      form.classList.add("hidden");
      showToast("Property saved");
      await refreshAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("#unit-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const body = {
      propertyId: data.propertyId,
      label: data.label,
      bedrooms: Number(data.bedrooms),
      bathrooms: Number(data.bathrooms),
      rentCents: Math.round(Number(data.rentDollars) * 100),
      status: data.status,
    };
    try {
      await api("/api/units", { method: "POST", body: JSON.stringify(body) });
      form.reset();
      form.classList.add("hidden");
      showToast("Unit saved");
      await refreshAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("#tenant-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    try {
      await api("/api/tenants", { method: "POST", body: JSON.stringify(body) });
      form.reset();
      form.classList.add("hidden");
      showToast("Tenant saved");
      await refreshAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  $("#ledger-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const body = {
      tenantId: data.tenantId,
      type: data.type,
      amountCents: Math.round(Number(data.amountDollars) * 100),
      description: data.description,
      effectiveDate: data.effectiveDate,
    };
    try {
      await api("/api/ledger", { method: "POST", body: JSON.stringify(body) });
      form.reset();
      form.classList.add("hidden");
      showToast("Ledger entry saved");
      await refreshAll();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

wireTabs();
wireToggles();
wireForms();
refreshAll().catch((err) => showToast(err.message, true));
