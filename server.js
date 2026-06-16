// ============================================================
//  Todo API — Node.js core modules only (no Express)
//  Routes :
//    GET    /tasks        → liste toutes les tâches
//    GET    /tasks/:id    → une tâche par id
//    POST   /tasks        → créer une tâche  { title }
//    PUT    /tasks/:id    → modifier          { title?, completed? }
//    DELETE /tasks/:id    → supprimer
// ============================================================
const http = require("http");
const { URL } = require("url");

const PORT = 3000;

// ── Stockage en mémoire ───────────────────────────────────────
let tasks   = [];
let nextId  = 1;

// ── Helpers ──────────────────────────────────────────────────

function sendJSON(res, status, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(status, {
    "Content-Type":  "application/json",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJSON(res, status, { error: message });
}

// Lit et parse le body JSON de la requête
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => { raw += chunk; });
    req.on("end", () => {
      if (!raw) return resolve({});
      try   { resolve(JSON.parse(raw)); }
      catch { reject(new Error("Corps JSON invalide")); }
    });
    req.on("error", reject);
  });
}

// ── Handlers CRUD ─────────────────────────────────────────────

// GET /tasks
function getAllTasks(req, res) {
  sendJSON(res, 200, tasks);
}

// GET /tasks/:id
function getTask(req, res, id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return sendError(res, 404, `Tâche #${id} introuvable`);
  sendJSON(res, 200, task);
}

// POST /tasks
async function createTask(req, res) {
  let body;
  try   { body = await readBody(req); }
  catch { return sendError(res, 400, "Corps JSON invalide"); }

  const title = body.title?.toString().trim();
  if (!title) return sendError(res, 400, "Le champ 'title' est obligatoire");

  const task = { id: nextId++, title, completed: false };
  tasks.push(task);
  sendJSON(res, 201, task);
}

// PUT /tasks/:id
async function updateTask(req, res, id) {
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return sendError(res, 404, `Tâche #${id} introuvable`);

  let body;
  try   { body = await readBody(req); }
  catch { return sendError(res, 400, "Corps JSON invalide"); }

  const { title, completed } = body;
  if (title !== undefined)     tasks[index].title     = title.toString().trim() || tasks[index].title;
  if (completed !== undefined) tasks[index].completed = Boolean(completed);

  sendJSON(res, 200, tasks[index]);
}

// DELETE /tasks/:id
function deleteTask(req, res, id) {
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return sendError(res, 404, `Tâche #${id} introuvable`);

  tasks.splice(index, 1);
  res.writeHead(204);
  res.end();
}

// ── Routeur principal ─────────────────────────────────────────

const server = http.createServer(async (req, res) => {
  // CORS pour faciliter les tests depuis un navigateur
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  const base    = `http://localhost:${PORT}`;
  const url     = new URL(req.url, base);
  const parts   = url.pathname.split("/").filter(Boolean); // ["tasks"] ou ["tasks","3"]
  const method  = req.method;

  console.log(`${method} ${url.pathname}`);

  // Route : /tasks
  if (parts[0] === "tasks" && parts.length === 1) {
    if (method === "GET")  return getAllTasks(req, res);
    if (method === "POST") return createTask(req, res);
    return sendError(res, 405, "Méthode non autorisée");
  }

  // Route : /tasks/:id
  if (parts[0] === "tasks" && parts.length === 2) {
    const id = parseInt(parts[1], 10);
    if (isNaN(id)) return sendError(res, 400, "L'id doit être un entier");

    if (method === "GET")    return getTask(req, res, id);
    if (method === "PUT")    return updateTask(req, res, id);
    if (method === "DELETE") return deleteTask(req, res, id);
    return sendError(res, 405, "Méthode non autorisée");
  }

  // Route inconnue
  sendError(res, 404, "Route introuvable");
});

server.listen(PORT, () => {
  console.log(`\n🚀 Todo API démarrée sur http://localhost:${PORT}`);
  console.log("Routes disponibles :");
  console.log("  GET    /tasks");
  console.log("  GET    /tasks/:id");
  console.log("  POST   /tasks      { title }");
  console.log("  PUT    /tasks/:id  { title?, completed? }");
  console.log("  DELETE /tasks/:id\n");
});
