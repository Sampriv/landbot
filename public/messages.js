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

let activeThreadId = null;

async function loadThreads() {
  const threads = await api("/api/messages/threads");
  const container = document.getElementById("threads");
  container.innerHTML = threads.length
    ? threads
        .map(
          (t) => `
      <button type="button" class="btn thread-btn" data-id="${t.id}">
        <strong>${escapeHtml(t.subject)}</strong>
        <span class="meta">${escapeHtml(t.summary || "No messages")}</span>
      </button>`,
        )
        .join("")
    : `<p class="meta">No threads yet.</p>`;

  container.querySelectorAll(".thread-btn").forEach((btn) => {
    btn.addEventListener("click", () => openThread(btn.dataset.id));
  });

  if (!activeThreadId && threads[0]) openThread(threads[0].id);
}

async function openThread(threadId) {
  activeThreadId = threadId;
  const thread = await api(`/api/messages/threads/${threadId}`);
  const view = document.getElementById("thread-view");

  view.innerHTML = `
    <h2>${escapeHtml(thread.subject)}</h2>
    <p class="meta">${escapeHtml(thread.summary || "")}</p>
    ${
      thread.actionItems?.length
        ? `<ul class="steps">${thread.actionItems.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>`
        : ""
    }
    <div id="messages">
      ${thread.messages
        .map(
          (m) => `
        <div class="bubble ${m.author}${m.draft ? " draft" : ""}">
          <strong>${escapeHtml(m.author)}${m.draft ? " (draft — review required)" : ""}</strong>
          <p>${escapeHtml(m.body)}</p>
          ${
            m.draft
              ? `<button type="button" class="btn primary approve" data-id="${m.id}">Approve &amp; send</button>`
              : ""
          }
        </div>`,
        )
        .join("")}
    </div>
    <form id="reply-form" class="form">
      <label>Tenant message<textarea name="body" rows="3" required placeholder="Type tenant message…"></textarea></label>
      <div class="actions">
        <button type="submit" class="btn">Add tenant message</button>
        <button type="button" class="btn" id="draft-btn">Draft landlord reply</button>
      </div>
    </form>`;

  view.querySelector("#reply-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    await api(`/api/messages/threads/${threadId}/messages`, {
      method: "POST",
      body: JSON.stringify({ author: "tenant", body: body.body }),
    });
    await openThread(threadId);
    await loadThreads();
  });

  view.querySelector("#draft-btn").addEventListener("click", async () => {
    await api(`/api/messages/threads/${threadId}/draft`, { method: "POST", body: "{}" });
    await openThread(threadId);
    await loadThreads();
  });

  view.querySelectorAll(".approve").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await api(`/api/messages/threads/${threadId}/approve`, {
        method: "POST",
        body: JSON.stringify({ messageId: btn.dataset.id }),
      });
      await openThread(threadId);
      await loadThreads();
    });
  });
}

document.getElementById("new-thread").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.currentTarget));
  const thread = await api("/api/messages/threads", { method: "POST", body: JSON.stringify(body) });
  event.currentTarget.reset();
  activeThreadId = thread.id;
  await loadThreads();
  await openThread(thread.id);
});

loadThreads().catch((err) => alert(err.message));
