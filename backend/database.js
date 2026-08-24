const Database = require("better-sqlite3");
const path = require("path");

// ============================================================
// LIFEQUEUE DATABASE
// ============================================================

const db = new Database(
  process.env.DATABASE_PATH ||
  path.join(__dirname, "..", "lifequeue.db")
);

// ============================================================
// SQLITE CONFIGURATION
// ============================================================

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("synchronous = NORMAL");
db.pragma("busy_timeout = 5000");

// ============================================================
// USERS TABLE
// Roles:
//   customer
//   staff
//   admin
// ============================================================

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    name TEXT NOT NULL,

    email TEXT NOT NULL UNIQUE,

    password TEXT NOT NULL,

    role TEXT NOT NULL DEFAULT 'customer',

    created_at DATETIME NOT NULL
      DEFAULT CURRENT_TIMESTAMP
  )
`);

// ============================================================
// USERS MIGRATION
// ============================================================

let userColumns = db
  .prepare("PRAGMA table_info(users)")
  .all();

// Add role if missing
if (
  !userColumns.some(
    (column) => column.name === "role"
  )
) {
  db.exec(`
    ALTER TABLE users
    ADD COLUMN role TEXT DEFAULT 'customer'
  `);

  console.log(
    "Database migration: added role to users"
  );
}

// ============================================================
// NORMALIZE USERS
// ============================================================

db.prepare(`
  UPDATE users
  SET email = LOWER(TRIM(email))
  WHERE email IS NOT NULL
`).run();

db.prepare(`
  UPDATE users
  SET name = TRIM(name)
  WHERE name IS NOT NULL
`).run();

// ============================================================
// NORMALIZE ROLES
//
// IMPORTANT:
// ADMIN MUST NOT BE CONVERTED TO STAFF.
// ============================================================

db.prepare(`
  UPDATE users
  SET role = 'customer'
  WHERE role IS NULL
     OR TRIM(role) = ''
`).run();

db.prepare(`
  UPDATE users
  SET role = LOWER(TRIM(role))
  WHERE role IS NOT NULL
`).run();

// Any invalid role becomes customer.
// Valid roles are customer, staff, admin.
db.prepare(`
  UPDATE users
  SET role = 'customer'
  WHERE role NOT IN (
    'customer',
    'staff',
    'admin'
  )
`).run();

// ============================================================
// USER INDEXES
// ============================================================

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_users_email
  ON users(email)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_users_role
  ON users(role)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_users_created_at
  ON users(created_at)
`);

// ============================================================
// QUEUES TABLE
// ============================================================

db.exec(`
  CREATE TABLE IF NOT EXISTS queues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    name TEXT NOT NULL,

    service TEXT NOT NULL,

    people_waiting INTEGER NOT NULL DEFAULT 0,

    estimated_wait INTEGER NOT NULL DEFAULT 0,

    current_token INTEGER NOT NULL DEFAULT 0,

    next_token INTEGER NOT NULL DEFAULT 1,

    staff_id INTEGER,

    created_at DATETIME NOT NULL
      DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (staff_id)
      REFERENCES users(id)
      ON DELETE SET NULL
  )
`);

// ============================================================
// QUEUE MIGRATION
// ============================================================

let queueColumns = db
  .prepare("PRAGMA table_info(queues)")
  .all();

// ------------------------------------------------------------
// STAFF ID
// ------------------------------------------------------------

if (
  !queueColumns.some(
    (column) => column.name === "staff_id"
  )
) {
  db.exec(`
    ALTER TABLE queues
    ADD COLUMN staff_id INTEGER
  `);

  console.log(
    "Database migration: added staff_id to queues"
  );
}

// ------------------------------------------------------------
// CREATED AT
// ------------------------------------------------------------

queueColumns = db
  .prepare("PRAGMA table_info(queues)")
  .all();

if (
  !queueColumns.some(
    (column) =>
      column.name === "created_at"
  )
) {
  db.exec(`
    ALTER TABLE queues
    ADD COLUMN created_at DATETIME
  `);

  db.exec(`
    UPDATE queues
    SET created_at = CURRENT_TIMESTAMP
    WHERE created_at IS NULL
  `);

  console.log(
    "Database migration: added created_at to queues"
  );
}

// ============================================================
// NORMALIZE QUEUE DATA
// ============================================================

db.prepare(`
  UPDATE queues
  SET name = TRIM(name)
  WHERE name IS NOT NULL
`).run();

db.prepare(`
  UPDATE queues
  SET service = TRIM(service)
  WHERE service IS NOT NULL
`).run();

db.prepare(`
  UPDATE queues
  SET people_waiting = 0
  WHERE people_waiting IS NULL
     OR people_waiting < 0
`).run();

db.prepare(`
  UPDATE queues
  SET estimated_wait = 0
  WHERE estimated_wait IS NULL
     OR estimated_wait < 0
`).run();

db.prepare(`
  UPDATE queues
  SET current_token = 0
  WHERE current_token IS NULL
     OR current_token < 0
`).run();

db.prepare(`
  UPDATE queues
  SET next_token = 1
  WHERE next_token IS NULL
     OR next_token < 1
`).run();

db.prepare(`
  UPDATE queues
  SET created_at = CURRENT_TIMESTAMP
  WHERE created_at IS NULL
`).run();

// ============================================================
// QUEUE INDEXES
// ============================================================

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queues_staff_id
  ON queues(staff_id)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queues_created_at
  ON queues(created_at)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queues_service
  ON queues(service)
`);

// ============================================================
// QUEUE ENTRIES TABLE
// ============================================================

db.exec(`
  CREATE TABLE IF NOT EXISTS queue_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    queue_id INTEGER NOT NULL,

    token INTEGER NOT NULL,

    user_id INTEGER,

    status TEXT NOT NULL DEFAULT 'waiting',

    created_at DATETIME NOT NULL
      DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (queue_id)
      REFERENCES queues(id)
      ON DELETE CASCADE,

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE SET NULL,

    CHECK (
      status IN (
        'waiting',
        'serving',
        'completed'
      )
    ),

    UNIQUE (
      queue_id,
      token
    )
  )
`);

// ============================================================
// QUEUE ENTRY MIGRATIONS
// ============================================================

let entryColumns = db
  .prepare("PRAGMA table_info(queue_entries)")
  .all();

// USER ID
if (
  !entryColumns.some(
    (column) =>
      column.name === "user_id"
  )
) {
  db.exec(`
    ALTER TABLE queue_entries
    ADD COLUMN user_id INTEGER
  `);

  console.log(
    "Database migration: added user_id to queue_entries"
  );
}

// STATUS
entryColumns = db
  .prepare("PRAGMA table_info(queue_entries)")
  .all();

if (
  !entryColumns.some(
    (column) =>
      column.name === "status"
  )
) {
  db.exec(`
    ALTER TABLE queue_entries
    ADD COLUMN status TEXT DEFAULT 'waiting'
  `);

  console.log(
    "Database migration: added status to queue_entries"
  );
}

// CREATED AT
entryColumns = db
  .prepare("PRAGMA table_info(queue_entries)")
  .all();

if (
  !entryColumns.some(
    (column) =>
      column.name === "created_at"
  )
) {
  db.exec(`
    ALTER TABLE queue_entries
    ADD COLUMN created_at DATETIME
  `);

  db.exec(`
    UPDATE queue_entries
    SET created_at = CURRENT_TIMESTAMP
    WHERE created_at IS NULL
  `);

  console.log(
    "Database migration: added created_at to queue_entries"
  );
}

// ============================================================
// NORMALIZE QUEUE ENTRIES
// ============================================================

db.prepare(`
  UPDATE queue_entries
  SET status = 'waiting'
  WHERE status IS NULL
     OR status NOT IN (
       'waiting',
       'serving',
       'completed'
     )
`).run();

db.prepare(`
  UPDATE queue_entries
  SET created_at = CURRENT_TIMESTAMP
  WHERE created_at IS NULL
`).run();

// ============================================================
// QUEUE ENTRY INDEXES
// ============================================================

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queue_entries_queue_id
  ON queue_entries(queue_id)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queue_entries_user_id
  ON queue_entries(user_id)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queue_entries_status
  ON queue_entries(status)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queue_entries_queue_status
  ON queue_entries(queue_id, status)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queue_entries_queue_token
  ON queue_entries(queue_id, token)
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_queue_entries_created_at
  ON queue_entries(created_at)
`);

db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_queue_entries_active_user
  ON queue_entries(queue_id, user_id)
  WHERE user_id IS NOT NULL
    AND status IN ('waiting', 'serving')
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS queue_ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id INTEGER NOT NULL UNIQUE,
    queue_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    feedback TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (entry_id) REFERENCES queue_entries(id) ON DELETE CASCADE,
    FOREIGN KEY (queue_id) REFERENCES queues(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

// ============================================================
// REPAIR REAL WAITING COUNTS
//
// people_waiting is always based on actual queue_entries.
// ============================================================

db.prepare(`
  UPDATE queues
  SET people_waiting = (
    SELECT COUNT(*)
    FROM queue_entries
    WHERE queue_entries.queue_id = queues.id
      AND queue_entries.status = 'waiting'
  )
`).run();

// ============================================================
// REPAIR MULTIPLE SERVING TOKENS
//
// Only one customer can be serving in a queue.
// Keep the oldest serving entry.
// ============================================================

const servingQueues = db
  .prepare(`
    SELECT
      queue_id,
      COUNT(*) AS count
    FROM queue_entries
    WHERE status = 'serving'
    GROUP BY queue_id
  `)
  .all();

for (
  const row of servingQueues
) {
  if (
    Number(row.count) > 1
  ) {
    const servingEntries =
      db
        .prepare(`
          SELECT id
          FROM queue_entries
          WHERE queue_id = ?
            AND status = 'serving'
          ORDER BY id ASC
        `)
        .all(
          row.queue_id
        );

    const keepId =
      servingEntries[0]?.id;

    if (keepId) {
      db.prepare(`
        UPDATE queue_entries
        SET status = 'completed'
        WHERE queue_id = ?
          AND status = 'serving'
          AND id != ?
      `).run(
        row.queue_id,
        keepId
      );
    }
  }
}

// ============================================================
// REPAIR CURRENT SERVING TOKEN
// ============================================================

const servingEntries =
  db
    .prepare(`
      SELECT
        queue_id,
        token
      FROM queue_entries
      WHERE status = 'serving'
    `)
    .all();

for (
  const entry of servingEntries
) {
  db.prepare(`
    UPDATE queues
    SET current_token = ?
    WHERE id = ?
  `).run(
    Number(entry.token),
    Number(entry.queue_id)
  );
}

// Queues with nobody serving have current_token = 0.
db.prepare(`
  UPDATE queues
  SET current_token = 0
  WHERE id NOT IN (
    SELECT DISTINCT queue_id
    FROM queue_entries
    WHERE status = 'serving'
  )
`).run();

// ============================================================
// REPAIR NEXT TOKEN
//
// Always keep next_token greater than every token already used.
// ============================================================

const queueTokenData =
  db
    .prepare(`
      SELECT
        queues.id,

        COALESCE(
          MAX(queue_entries.token),
          0
        ) AS max_token,

        queues.next_token

      FROM queues

      LEFT JOIN queue_entries
        ON queue_entries.queue_id =
           queues.id

      GROUP BY queues.id
    `)
    .all();

for (
  const queue of queueTokenData
) {
  const minimumNextToken =
    Number(queue.max_token) + 1;

  if (
    Number(queue.next_token) <
    minimumNextToken
  ) {
    db.prepare(`
      UPDATE queues
      SET next_token = ?
      WHERE id = ?
    `).run(
      minimumNextToken,
      queue.id
    );
  }
}

// ============================================================
// IMPORTANT:
// NO SAMPLE USERS
// NO SAMPLE STAFF
// NO SAMPLE ADMIN
// NO SAMPLE QUEUES
//
// A fresh database must remain completely empty.
// ============================================================

// ============================================================
// DATABASE STATISTICS
// ============================================================

function getDatabaseSummary() {
  const users =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
      `)
      .get();

  const customers =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'customer'
      `)
      .get();

  const staff =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'staff'
      `)
      .get();

  const admins =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'admin'
      `)
      .get();

  const queues =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM queues
      `)
      .get();

  const waiting =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM queue_entries
        WHERE status = 'waiting'
      `)
      .get();

  const serving =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM queue_entries
        WHERE status = 'serving'
      `)
      .get();

  const completed =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM queue_entries
        WHERE status = 'completed'
      `)
      .get();

  return {
    users:
      Number(users.count) || 0,

    customers:
      Number(customers.count) || 0,

    staff:
      Number(staff.count) || 0,

    admins:
      Number(admins.count) || 0,

    queues:
      Number(queues.count) || 0,

    waiting:
      Number(waiting.count) || 0,

    serving:
      Number(serving.count) || 0,

    completed:
      Number(completed.count) || 0,
  };
}

// ============================================================
// DATABASE HEALTH CHECK
// ============================================================

try {
  db.prepare(
    "SELECT 1"
  ).get();

  const summary =
    getDatabaseSummary();

  console.log(
    "=========================================="
  );

  console.log(
    "       LIFEQUEUE DATABASE"
  );

  console.log(
    "=========================================="
  );

  console.log(
    "Database : SQLite / better-sqlite3"
  );

  console.log(
    `Users    : ${summary.users}`
  );

  console.log(
    `Customers: ${summary.customers}`
  );

  console.log(
    `Staff    : ${summary.staff}`
  );

  console.log(
    `Admins   : ${summary.admins}`
  );

  console.log(
    `Queues   : ${summary.queues}`
  );

  console.log(
    `Waiting  : ${summary.waiting}`
  );

  console.log(
    `Serving  : ${summary.serving}`
  );

  console.log(
    `Completed: ${summary.completed}`
  );

  console.log(
    "Status   : Connected"
  );

  console.log(
    "=========================================="
  );

  console.log(
    "Database structure checked successfully."
  );

  console.log();
} catch (error) {
  console.error(
    "DATABASE CONNECTION ERROR:",
    error
  );

  process.exit(1);
}

// ============================================================
// EXPORT
// ============================================================

module.exports = db;