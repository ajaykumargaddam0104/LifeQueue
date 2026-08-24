const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const test = require("node:test");

const bcrypt = require("bcrypt");
const Database = require("better-sqlite3");

const databasePath = path.join(
  os.tmpdir(),
  `lifequeue-test-${process.pid}.db`
);
const port = 5127;
const baseUrl = `http://localhost:${port}`;

function request(pathname, options) {
  return fetch(`${baseUrl}${pathname}`, options);
}

test("protects authenticated API routes", async (t) => {
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(`${databasePath}${suffix}`, {
      force: true,
    });
  }

  process.env.DATABASE_PATH = databasePath;
  const db = require("../database");
  const passwordHash = bcrypt.hashSync("customer-password", 4);

  const customer = db
    .prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, 'customer')
    `)
    .run("Customer", "customer@test.local", passwordHash);

  const staffPasswordHash = bcrypt.hashSync("staff-password", 4);
  const staff = db
    .prepare(`
      INSERT INTO users (name, email, password, role)
      VALUES (?, ?, ?, 'staff')
    `)
    .run("Staff", "staff@test.local", staffPasswordHash);

  const queue = db
    .prepare(`
      INSERT INTO queues (name, service, staff_id)
      VALUES (?, ?, ?)
    `)
    .run("Test Queue", "Testing", staff.lastInsertRowid);

  db.prepare(`
    INSERT INTO queue_entries (queue_id, token, user_id, status)
    VALUES (?, 1, ?, 'waiting')
  `).run(queue.lastInsertRowid, customer.lastInsertRowid);

  const serverProcess = spawn(
    process.execPath,
    [path.join(__dirname, "..", "server.js")],
    {
      env: {
        ...process.env,
        DATABASE_PATH: databasePath,
        PORT: String(port),
        AUTH_SECRET: "test-auth-secret",
      },
      stdio: "ignore",
    }
  );

  t.after(async () => {
    serverProcess.kill();
    await once(serverProcess, "exit");
    db.close();
    for (const suffix of ["", "-wal", "-shm"]) {
      fs.rmSync(`${databasePath}${suffix}`, {
        force: true,
      });
    }
  });

  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const health = await request("/api/health");
      if (health.ok) break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  const forged = await request("/api/me", {
    headers: { "x-user-id": String(customer.lastInsertRowid) },
  });
  assert.equal(forged.status, 401);

  const publicEntries = await request(
    `/api/queues/${queue.lastInsertRowid}/entries`
  );
  assert.equal(publicEntries.status, 401);

  const login = await request("/api/staff-login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "staff@test.local",
      password: "staff-password",
    }),
  });
  assert.equal(login.status, 200);

  const loginBody = await login.json();
  assert.ok(loginBody.token);

  const entries = await request(
    `/api/queues/${queue.lastInsertRowid}/entries`,
    {
      headers: {
        Authorization: `Bearer ${loginBody.token}`,
      },
    }
  );
  assert.equal(entries.status, 200);
  const entryBody = await entries.json();
  assert.equal(entryBody[0].name, "Customer");
});