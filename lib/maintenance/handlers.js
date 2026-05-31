function createMaintenanceHandlers(store) {
  async function handle(req, res, urlPath, readBody, sendJson, parseQuery) {
    try {
      if (urlPath === "/api/maintenance/tickets") {
        const query = parseQuery(req.url);
        if (req.method === "GET") {
          sendJson(res, 200, store.listTickets(query));
          return true;
        }
        if (req.method === "POST") {
          const body = await readBody(req);
          const ticket = store.addTicket(body);
          sendJson(res, 201, ticket);
          return true;
        }
      }

      const match = urlPath.match(/^\/api\/maintenance\/tickets\/([^/]+)(\/triage)?$/);
      if (match) {
        const ticketId = match[1];
        const isTriage = Boolean(match[2]);

        if (isTriage && req.method === "POST") {
          const ticket = store.retriage(ticketId);
          sendJson(res, 200, ticket);
          return true;
        }

        if (req.method === "GET") {
          const ticket = store.getTicket(ticketId);
          if (!ticket) {
            sendJson(res, 404, { error: "ticket not found" });
            return true;
          }
          sendJson(res, 200, ticket);
          return true;
        }

        if (req.method === "PATCH") {
          const body = await readBody(req);
          const ticket = store.updateTicket(ticketId, body);
          sendJson(res, 200, ticket);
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

module.exports = { createMaintenanceHandlers };
