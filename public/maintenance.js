async function api(path, options) {
  const res = await fetch(path, {
    headers: { "content-type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function urgencyClass(urgency) {
  return `urgency-${urgency || "normal"}`;
}

async function refreshTickets() {
  const tickets = await api("/api/maintenance/tickets");
  const list = document.getElementById("ticket-list");
  list.innerHTML = tickets.length
    ? tickets
        .map(
          (t) => `
      <li class="card ticket ${urgencyClass(t.urgency)}">
        <strong>${escapeHtml(t.title)}</strong>
        <span class="meta">${escapeHtml(t.category)} · ${escapeHtml(t.urgency)} · ${escapeHtml(t.status)}</span>
        <p class="meta">${escapeHtml(t.triageSummary || "")}</p>
        ${
          t.suggestedSteps?.length
            ? `<ul class="steps">${t.suggestedSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>`
            : ""
        }
        <label class="meta">Operator notes
          <input data-id="${t.id}" class="notes" value="${escapeHtml(t.operatorNotes || "")}" />
        </label>
        <div class="row" style="margin-top:10px">
          <select data-id="${t.id}" class="status">
            ${["triaged", "assigned", "in_progress", "resolved"]
              .map((s) => `<option value="${s}" ${t.status === s ? "selected" : ""}>${s}</option>`)
              .join("")}
          </select>
          <button type="button" class="btn save" data-id="${t.id}">Save review</button>
        </div>
      </li>`,
        )
        .join("")
    : `<li class="empty">No tickets yet.</li>`;

  list.querySelectorAll(".save").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      const status = list.querySelector(`select.status[data-id="${id}"]`).value;
      const operatorNotes = list.querySelector(`input.notes[data-id="${id}"]`).value;
      try {
        await api(`/api/maintenance/tickets/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status, operatorNotes }),
        });
        await refreshTickets();
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

document.getElementById("intake-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const body = Object.fromEntries(new FormData(form));
  try {
    await api("/api/maintenance/tickets", { method: "POST", body: JSON.stringify(body) });
    form.reset();
    await refreshTickets();
  } catch (err) {
    alert(err.message);
  }
});

refreshTickets().catch((err) => alert(err.message));
