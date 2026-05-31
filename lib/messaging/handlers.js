function createMessagingHandlers(store) {
  async function handle(req, res, urlPath, readBody, sendJson) {
    try {
      if (urlPath === "/api/messages/threads" && req.method === "GET") {
        sendJson(res, 200, store.listThreads());
        return true;
      }
      if (urlPath === "/api/messages/threads" && req.method === "POST") {
        const body = await readBody(req);
        const thread = store.createThread(body);
        sendJson(res, 201, thread);
        return true;
      }

      const threadMatch = urlPath.match(/^\/api\/messages\/threads\/([^/]+)(\/messages|\/draft|\/approve)?$/);
      if (threadMatch) {
        const threadId = threadMatch[1];
        const action = threadMatch[2];

        if (!action && req.method === "GET") {
          const thread = store.getThread(threadId);
          if (!thread) {
            sendJson(res, 404, { error: "thread not found" });
            return true;
          }
          sendJson(res, 200, thread);
          return true;
        }

        if (action === "/messages" && req.method === "POST") {
          const body = await readBody(req);
          const message = store.addMessage(threadId, body);
          sendJson(res, 201, message);
          return true;
        }

        if (action === "/draft" && req.method === "POST") {
          const result = store.createDraftReply(threadId);
          sendJson(res, 201, result);
          return true;
        }

        if (action === "/approve" && req.method === "POST") {
          const body = await readBody(req);
          const message = store.approveDraft(threadId, body.messageId);
          sendJson(res, 200, message);
          return true;
        }
      }
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return true;
    }

    return false;
  }

  return { handle };
}

module.exports = { createMessagingHandlers };
