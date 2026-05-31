const http = require("http");
const fs = require("fs");
const path = require("path");
const { Store } = require("./lib/store");
const { MaintenanceStore } = require("./lib/maintenance/store");
const { createMaintenanceHandlers } = require("./lib/maintenance/handlers");
const { MessagingStore } = require("./lib/messaging/store");
const { createMessagingHandlers } = require("./lib/messaging/handlers");

const port = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, "public");
const dataPath = path.join(__dirname, "data", "landlord.json");
const maintenancePath = path.join(__dirname, "data", "maintenance.json");
const messagesPath = path.join(__dirname, "data", "messages.json");
const store = new Store(dataPath);
const maintenanceStore = new MaintenanceStore(maintenancePath);
const messagingStore = new MessagingStore(messagesPath);
const maintenanceApi = createMaintenanceHandlers(maintenanceStore);
const messagingApi = createMessagingHandlers(messagingStore);

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function parseQuery(url) {
  const query = new URL(url, "http://localhost").searchParams;
  return Object.fromEntries(query.entries());
}

async function handleApi(req, res, urlPath) {
  try {
    if (req.method === "GET" && urlPath === "/api/summary") {
      sendJson(res, 200, store.summary());
      return true;
    }

    if (urlPath === "/api/properties") {
      if (req.method === "GET") {
        sendJson(res, 200, store.listProperties());
        return true;
      }
      if (req.method === "POST") {
        const body = await readBody(req);
        const property = store.addProperty(body);
        sendJson(res, 201, property);
        return true;
      }
    }

    if (urlPath === "/api/units") {
      const query = parseQuery(req.url);
      if (req.method === "GET") {
        sendJson(res, 200, store.listUnits(query));
        return true;
      }
      if (req.method === "POST") {
        const body = await readBody(req);
        const unit = store.addUnit(body);
        sendJson(res, 201, unit);
        return true;
      }
    }

    if (urlPath === "/api/tenants") {
      const query = parseQuery(req.url);
      if (req.method === "GET") {
        sendJson(res, 200, store.listTenants(query));
        return true;
      }
      if (req.method === "POST") {
        const body = await readBody(req);
        const tenant = store.addTenant(body);
        sendJson(res, 201, tenant);
        return true;
      }
    }
    if (urlPath.startsWith("/api/maintenance/")) {
      const handled = await maintenanceApi.handle(
        req,
        res,
        urlPath,
        readBody,
        sendJson,
        parseQuery,
      );
      if (handled) return;
    }
    if (urlPath.startsWith("/api/messages/")) {
      const handled = await messagingApi.handle(req, res, urlPath, readBody, sendJson);
      if (handled) return;
    }
  } catch (err) {
    sendJson(res, 400, { error: err.message });
    return true;
  }

  return false;
}

function serveStatic(req, res) {
  const urlPath = req.url === "/" ? "/index.html" : req.url.split("?")[0];
  const filePath = path.join(publicDir, path.normalize(urlPath));

  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "content-type": types[path.extname(filePath)] || "application/octet-stream",
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = req.url.split("?")[0];

  if (urlPath.startsWith("/api/")) {
    const handled = await handleApi(req, res, urlPath);
    if (handled) return;
    sendJson(res, 404, { error: "not found" });
    return;
  }

  serveStatic(req, res);
});

server.listen(port, () => {
  console.log(`landbot listening on http://localhost:${port}`);
});
