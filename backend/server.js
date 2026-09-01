const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const db = require("./database");

// ==========================================================
// CONFIGURATION
// ==========================================================

const app = express();

const PORT = Number(process.env.PORT) || 5000;

const NODE_ENV =
  process.env.NODE_ENV || "development";

const IS_PRODUCTION =
  NODE_ENV === "production";

const FRONTEND_ORIGIN =
  process.env.FRONTEND_URL ||
  (IS_PRODUCTION
    ? "https://life-queue-phi.vercel.app"
    : "http://localhost:5173");

const BCRYPT_ROUNDS =
  Number(process.env.BCRYPT_ROUNDS) || 12;

const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  (IS_PRODUCTION ? null : "lifequeue-development-secret");

if (!AUTH_SECRET) {
  throw new Error("AUTH_SECRET must be set in production");
}

// ==========================================================
// MIDDLEWARE
// ==========================================================

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
  })
);

app.use(
  express.json({
    limit: "1mb",
  })
);

app.disable("x-powered-by");

// ==========================================================
// SECURITY HEADERS
// ==========================================================

app.use((req, res, next) => {
  res.setHeader(
    "X-Content-Type-Options",
    "nosniff"
  );

  res.setHeader(
    "X-Frame-Options",
    "DENY"
  );

  res.setHeader(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );

  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  next();
});

// ==========================================================
// REQUEST LOGGER
// ==========================================================

app.use((req, res, next) => {
  const startedAt = Date.now();

  res.on("finish", () => {
    const duration =
      Date.now() - startedAt;

    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`
    );
  });

  next();
});

// ==========================================================
// HELPERS
// ==========================================================

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function cleanString(value) {
  return String(value || "").trim();
}

function parsePositiveInteger(value) {
  const number = Number(value);

  if (
    !Number.isInteger(number) ||
    number <= 0
  ) {
    return null;
  }

  return number;
}

function parseNonNegativeInteger(value) {
  const number = Number(value);

  if (
    !Number.isInteger(number) ||
    number < 0
  ) {
    return null;
  }

  return number;
}

function sendError(
  res,
  status,
  message,
  error = null
) {
  const response = {
    message,
  };

  if (
    !IS_PRODUCTION &&
    error
  ) {
    response.error =
      error.message ||
      String(error);
  }

  return res
    .status(status)
    .json(response);
}

// ==========================================================
// DATABASE INITIALIZATION SAFETY
// ==========================================================

function ensureDatabaseTables() {
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS queues (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        service TEXT NOT NULL,
        people_waiting INTEGER NOT NULL DEFAULT 0,
        estimated_wait INTEGER NOT NULL DEFAULT 0,
        current_token INTEGER NOT NULL DEFAULT 0,
        next_token INTEGER NOT NULL DEFAULT 1,
        staff_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS queue_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        queue_id INTEGER NOT NULL,
        token INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'waiting',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // ------------------------------------------------------
    // Add missing columns if an older database exists
    // ------------------------------------------------------

    const userColumns =
      db
        .prepare(
          `PRAGMA table_info(users)`
        )
        .all()
        .map((column) => column.name);

    if (!userColumns.includes("created_at")) {
      db.exec(`
        ALTER TABLE users
        ADD COLUMN created_at DATETIME
        DEFAULT CURRENT_TIMESTAMP
      `);
    }

    const queueColumns =
      db
        .prepare(
          `PRAGMA table_info(queues)`
        )
        .all()
        .map((column) => column.name);

    if (!queueColumns.includes("people_waiting")) {
      db.exec(`
        ALTER TABLE queues
        ADD COLUMN people_waiting INTEGER
        NOT NULL DEFAULT 0
      `);
    }

    if (!queueColumns.includes("estimated_wait")) {
      db.exec(`
        ALTER TABLE queues
        ADD COLUMN estimated_wait INTEGER
        NOT NULL DEFAULT 0
      `);
    }

    if (!queueColumns.includes("current_token")) {
      db.exec(`
        ALTER TABLE queues
        ADD COLUMN current_token INTEGER
        NOT NULL DEFAULT 0
      `);
    }

    if (!queueColumns.includes("next_token")) {
      db.exec(`
        ALTER TABLE queues
        ADD COLUMN next_token INTEGER
        NOT NULL DEFAULT 1
      `);
    }

    if (!queueColumns.includes("staff_id")) {
      db.exec(`
        ALTER TABLE queues
        ADD COLUMN staff_id INTEGER
      `);
    }

    if (!queueColumns.includes("created_at")) {
      db.exec(`
        ALTER TABLE queues
        ADD COLUMN created_at DATETIME
        DEFAULT CURRENT_TIMESTAMP
      `);
    }

    const entryColumns =
      db
        .prepare(
          `PRAGMA table_info(queue_entries)`
        )
        .all()
        .map((column) => column.name);

    if (!entryColumns.includes("created_at")) {
      db.exec(`
        ALTER TABLE queue_entries
        ADD COLUMN created_at DATETIME
        DEFAULT CURRENT_TIMESTAMP
      `);
    }

    // ------------------------------------------------------
    // Useful indexes
    // ------------------------------------------------------

    db.exec(`
      CREATE INDEX IF NOT EXISTS
      idx_users_email
      ON users(email);

      CREATE INDEX IF NOT EXISTS
      idx_users_role
      ON users(role);

      CREATE INDEX IF NOT EXISTS
      idx_queue_entries_queue
      ON queue_entries(queue_id);

      CREATE INDEX IF NOT EXISTS
      idx_queue_entries_user
      ON queue_entries(user_id);

      CREATE INDEX IF NOT EXISTS
      idx_queue_entries_status
      ON queue_entries(status);

      CREATE INDEX IF NOT EXISTS
      idx_queues_staff
      ON queues(staff_id);
    `);

    console.log(
      "Database structure checked successfully."
    );
  } catch (error) {
    console.error(
      "DATABASE INITIALIZATION ERROR:",
      error
    );

    throw error;
  }
}

// ==========================================================
// DATABASE HELPERS
// ==========================================================

function getUser(userId) {
  const parsedId =
    parsePositiveInteger(userId);

  if (!parsedId) {
    return null;
  }

  return db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `)
    .get(parsedId);
}

function getUserWithPasswordByEmail(email) {
  return db
    .prepare(`
      SELECT
        id,
        name,
        email,
        password,
        role,
        created_at
      FROM users
      WHERE LOWER(TRIM(email)) = ?
      LIMIT 1
    `)
    .get(
      normalizeEmail(email)
    );
}

function getQueue(queueId) {
  const parsedId =
    parsePositiveInteger(queueId);

  if (!parsedId) {
    return null;
  }

  return db
    .prepare(`
      SELECT *
      FROM queues
      WHERE id = ?
      LIMIT 1
    `)
    .get(parsedId);
}

function getCustomerCount() {
  const result =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'customer'
      `)
      .get();

  return Number(result.count) || 0;
}

function getStaffCount() {
  const result =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'staff'
      `)
      .get();

  return Number(result.count) || 0;
}

function getAdminCount() {
  const result =
    db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM users
        WHERE role = 'admin'
      `)
      .get();

  return Number(result.count) || 0;
}

// ==========================================================
// REQUEST USER
// ==========================================================

function createAuthToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      userId: user.id,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    })
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function getRequestUserId(req) {
  const authorization =
    req.headers.authorization || "";

  if (!authorization.startsWith("Bearer ")) {
    return null;
  }

  const [payload, signature] =
    authorization.slice(7).split(".");

  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(payload)
    .digest("base64url");

  if (
    signature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    )
  ) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    return decoded.exp > Date.now()
      ? decoded.userId
      : null;
  } catch {
    return null;
  }
}

// ==========================================================
// AUTHORIZATION
// ==========================================================

function requireUser(req, res) {
  const userId =
    getRequestUserId(req);

  if (!userId) {
    sendError(
      res,
      401,
      "Please login first"
    );

    return null;
  }

  const user =
    getUser(userId);

  if (!user) {
    sendError(
      res,
      401,
      "User not found. Please login again."
    );

    return null;
  }

  return user;
}

function requireCustomer(req, res) {
  const user =
    requireUser(req, res);

  if (!user) {
    return null;
  }

  if (
    user.role !== "customer"
  ) {
    sendError(
      res,
      403,
      "Customer access required"
    );

    return null;
  }

  return user;
}

function requireStaff(req, res) {
  const user =
    requireUser(req, res);

  if (!user) {
    return null;
  }

  if (
    user.role !== "staff" &&
    user.role !== "admin"
  ) {
    sendError(
      res,
      403,
      "Staff access required"
    );

    return null;
  }

  return user;
}

function requireAdmin(req, res) {
  const user =
    requireUser(req, res);

  if (!user) {
    return null;
  }

  if (
    user.role !== "admin"
  ) {
    sendError(
      res,
      403,
      "Admin access required"
    );

    return null;
  }

  return user;
}

// ==========================================================
// QUEUE PERMISSION
// ==========================================================

function canManageQueue(
  staff,
  queue
) {
  if (!staff || !queue) {
    return false;
  }

  if (
    staff.role === "admin"
  ) {
    return true;
  }

  return (
    Number(queue.staff_id) ===
    Number(staff.id)
  );
}

// ==========================================================
// HEALTH
// ==========================================================

app.get(
  "/",
  (req, res) => {
    res.json({
      message:
        "LifeQueue backend is working",

      environment:
        NODE_ENV,

      port:
        PORT,

      status:
        "running",
    });
  }
);

app.get(
  "/api/health",
  (req, res) => {
    try {
      db.prepare(
        "SELECT 1"
      ).get();

      res.json({
        status:
          "ok",

        database:
          "connected",

        timestamp:
          new Date().toISOString(),
      });
    } catch (error) {
      console.error(
        "HEALTH CHECK ERROR:",
        error
      );

      sendError(
        res,
        503,
        "Database unavailable",
        error
      );
    }
  }
);

// ==========================================================
// CURRENT USER
// ==========================================================

app.get(
  "/api/me",
  (req, res) => {
    try {
      const user =
        requireUser(req, res);

      if (!user) {
        return;
      }

      res.json({
        user,
      });
    } catch (error) {
      console.error(
        "ME ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load current user",
        error
      );
    }
  }
);

// ==========================================================
// REGISTER CUSTOMER
// ==========================================================

app.post(
  "/api/register",
  async (req, res) => {
    try {
      const name =
        cleanString(
          req.body?.name
        );

      const email =
        normalizeEmail(
          req.body?.email
        );

      const password =
        String(
          req.body?.password || ""
        );

      if (
        !name ||
        !email ||
        !password
      ) {
        return sendError(
          res,
          400,
          "Name, email and password are required"
        );
      }

      if (name.length > 100) {
        return sendError(
          res,
          400,
          "Name is too long"
        );
      }

      if (email.length > 255) {
        return sendError(
          res,
          400,
          "Email is too long"
        );
      }

      if (password.length < 6) {
        return sendError(
          res,
          400,
          "Password must be at least 6 characters"
        );
      }

      if (password.length > 128) {
        return sendError(
          res,
          400,
          "Password is too long"
        );
      }

      const existingUser =
        db
          .prepare(`
            SELECT
              id
            FROM users
            WHERE LOWER(TRIM(email)) = ?
            LIMIT 1
          `)
          .get(email);

      if (existingUser) {
        return sendError(
          res,
          409,
          "Email already registered"
        );
      }

      const hashedPassword =
        await bcrypt.hash(
          password,
          BCRYPT_ROUNDS
        );

      const result =
        db
          .prepare(`
            INSERT INTO users
            (
              name,
              email,
              password,
              role
            )
            VALUES (?, ?, ?, 'customer')
          `)
          .run(
            name,
            email,
            hashedPassword
          );

      const userId =
        Number(
          result.lastInsertRowid
        );

      res
        .status(201)
        .json({
          message:
            "Registration successful",

          userId,

          user: {
            id:
              userId,

            name,

            email,

            role:
              "customer",
          },
        });
    } catch (error) {
      console.error(
        "REGISTER ERROR:",
        error
      );

      if (
        String(
          error.message || ""
        ).includes(
          "UNIQUE constraint failed"
        )
      ) {
        return sendError(
          res,
          409,
          "Email already registered"
        );
      }

      sendError(
        res,
        500,
        "Unable to register user",
        error
      );
    }
  }
);

// ==========================================================
// REGISTER STAFF
// ==========================================================

app.post(
  "/api/staff-register",
  async (req, res) => {
    try {
      const name = cleanString(req.body?.name);
      const email = normalizeEmail(req.body?.email);
      const password = String(req.body?.password || "");

      if (!name || !email || !password) {
        return sendError(res, 400, "Name, email and password are required");
      }

      if (name.length > 100 || email.length > 255) {
        return sendError(res, 400, "Name or email is too long");
      }

      if (password.length < 6 || password.length > 128) {
        return sendError(res, 400, "Password must be 6 to 128 characters");
      }

      const existing = db
        .prepare("SELECT id FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1")
        .get(email);

      if (existing) {
        return sendError(res, 409, "Email already registered");
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const result = db
        .prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'staff')")
        .run(name, email, passwordHash);

      res.status(201).json({
        message: "Staff registration successful",
        user: { id: Number(result.lastInsertRowid), name, email, role: "staff" },
      });
    } catch (error) {
      console.error("STAFF REGISTER ERROR:", error);
      sendError(res, 500, "Unable to register staff account", error);
    }
  }
);

// ==========================================================
// REGISTER ADMIN
// ==========================================================

app.post(
  "/api/admin-register",
  async (req, res) => {
    try {
      const adminCount = getAdminCount();

      if (adminCount > 0 && !requireAdmin(req, res)) {
        return;
      }

      const name = cleanString(req.body?.name);
      const email = normalizeEmail(req.body?.email);
      const password = String(req.body?.password || "");

      if (!name || !email || !password) {
        return sendError(res, 400, "Name, email and password are required");
      }

      if (name.length > 100 || email.length > 255) {
        return sendError(res, 400, "Name or email is too long");
      }

      if (password.length < 6 || password.length > 128) {
        return sendError(res, 400, "Password must be 6 to 128 characters");
      }

      const existing = db
        .prepare("SELECT id FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1")
        .get(email);

      if (existing) {
        return sendError(res, 409, "Email already registered");
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const result = db
        .prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'admin')")
        .run(name, email, passwordHash);

      res.status(201).json({
        message: "Admin registration successful",
        user: { id: Number(result.lastInsertRowid), name, email, role: "admin" },
      });
    } catch (error) {
      console.error("ADMIN REGISTER ERROR:", error);
      sendError(res, 500, "Unable to register admin account", error);
    }
  }
);

// ==========================================================
// CUSTOMER LOGIN
// ==========================================================

app.post(
  "/api/login",
  async (req, res) => {
    try {
      const email =
        normalizeEmail(
          req.body?.email
        );

      const password =
        String(
          req.body?.password || ""
        );

      if (
        !email ||
        !password
      ) {
        return sendError(
          res,
          400,
          "Email and password are required"
        );
      }

      const user =
        getUserWithPasswordByEmail(
          email
        );

      if (!user) {
        return sendError(
          res,
          401,
          "Invalid email or password"
        );
      }

      if (
        user.role !== "customer"
      ) {
        return sendError(
          res,
          403,
          "This account is not a customer account. Please use the correct login page."
        );
      }

      if (!user.password) {
        return sendError(
          res,
          401,
          "Invalid email or password"
        );
      }

      const passwordMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!passwordMatch) {
        return sendError(
          res,
          401,
          "Invalid email or password"
        );
      }

      res.json({
        message:
          "Login successful",

        token:
          createAuthToken(user),

        user: {
          id:
            user.id,

          name:
            user.name,

          email:
            user.email,

          role:
            "customer",
        },
      });
    } catch (error) {
      console.error(
        "CUSTOMER LOGIN ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to login",
        error
      );
    }
  }
);

// ==========================================================
// STAFF LOGIN
// ==========================================================

app.post(
  "/api/staff-login",
  async (req, res) => {
    try {
      const email =
        normalizeEmail(
          req.body?.email
        );

      const password =
        String(
          req.body?.password || ""
        );

      if (
        !email ||
        !password
      ) {
        return sendError(
          res,
          400,
          "Email and password are required"
        );
      }

      const user =
        getUserWithPasswordByEmail(
          email
        );

      if (!user) {
        return sendError(
          res,
          401,
          "Invalid staff email or password"
        );
      }

      if (
        user.role !== "staff" &&
        user.role !== "admin"
      ) {
        return sendError(
          res,
          403,
          "This account is not a staff account"
        );
      }

      if (!user.password) {
        return sendError(
          res,
          401,
          "Invalid staff email or password"
        );
      }

      const passwordMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!passwordMatch) {
        return sendError(
          res,
          401,
          "Invalid staff email or password"
        );
      }

      res.json({
        message:
          "Staff login successful",

        token:
          createAuthToken(user),

        user: {
          id:
            user.id,

          name:
            user.name,

          email:
            user.email,

          role:
            user.role,
        },
      });
    } catch (error) {
      console.error(
        "STAFF LOGIN ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to login staff",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN LOGIN
// ==========================================================

app.post(
  "/api/admin-login",
  async (req, res) => {
    try {
      const email =
        normalizeEmail(
          req.body?.email
        );

      const password =
        String(
          req.body?.password || ""
        );

      if (
        !email ||
        !password
      ) {
        return sendError(
          res,
          400,
          "Email and password are required"
        );
      }

      const user =
        getUserWithPasswordByEmail(
          email
        );

      if (!user) {
        return sendError(
          res,
          401,
          "Invalid admin email or password"
        );
      }

      if (
        user.role !== "admin"
      ) {
        return sendError(
          res,
          403,
          "This account is not an admin account"
        );
      }

      if (!user.password) {
        return sendError(
          res,
          401,
          "Invalid admin email or password"
        );
      }

      const passwordMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!passwordMatch) {
        return sendError(
          res,
          401,
          "Invalid admin email or password"
        );
      }

      res.json({
        message:
          "Admin login successful",

        token:
          createAuthToken(user),

        user: {
          id:
            user.id,

          name:
            user.name,

          email:
            user.email,

          role:
            "admin",
        },
      });
    } catch (error) {
      console.error(
        "ADMIN LOGIN ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to login admin",
        error
      );
    }
  }
);

// ==========================================================
// LOGOUT
// ==========================================================
//
// The current application uses userId-based authentication.
// Therefore logout is handled by the frontend by clearing
// the stored login information.
//
// This endpoint exists so frontend code can safely call it.
// ==========================================================

app.post(
  "/api/logout",
  (req, res) => {
    res.json({
      message:
        "Logged out successfully",
    });
  }
);

// ==========================================================
// GET ALL QUEUES
// ==========================================================

app.get(
  "/api/queues",
  (req, res) => {
    try {
      const userId =
        req.query.userId ||
        req.headers["x-user-id"];

      let queues;

      if (userId) {
        const user =
          getUser(userId);

        if (
          user &&
          user.role === "admin"
        ) {
          queues =
            db
              .prepare(`
                SELECT *
                FROM queues
                ORDER BY name COLLATE NOCASE ASC, id ASC
              `)
              .all();
        } else if (
          user &&
          user.role === "staff"
        ) {
          queues =
            db
              .prepare(`
                SELECT *
                FROM queues
                WHERE staff_id = ?
                ORDER BY name COLLATE NOCASE ASC, id ASC
              `)
              .all(user.id);
        } else {
          queues =
            db
              .prepare(`
                SELECT *
                FROM queues
                  ORDER BY name COLLATE NOCASE ASC, id ASC
              `)
              .all();
        }
      } else {
        queues =
          db
            .prepare(`
              SELECT *
              FROM queues
              ORDER BY name COLLATE NOCASE ASC, id ASC
            `)
            .all();
      }

      res.json(queues);
    } catch (error) {
      console.error(
        "GET QUEUES ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load queues",
        error
      );
    }
  }
);

// ==========================================================
// GET ONE QUEUE
// ==========================================================

app.get(
  "/api/queues/:id",
  (req, res) => {
    try {
      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      res.json(queue);
    } catch (error) {
      console.error(
        "GET QUEUE ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load queue",
        error
      );
    }
  }
);

// ==========================================================
// JOIN QUEUE
// ==========================================================

app.post(
  "/api/queues/:id/join",
  (req, res) => {
    try {
      const user =
        requireCustomer(req, res);

      if (!user) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      const existingEntry =
        db
          .prepare(`
            SELECT
              id,
              token,
              status
            FROM queue_entries
            WHERE queue_id = ?
            AND user_id = ?
            AND status IN (
              'waiting',
              'serving'
            )
            ORDER BY id DESC
            LIMIT 1
          `)
          .get(
            queueId,
            user.id
          );

      if (existingEntry) {
        return res
          .status(409)
          .json({
            message:
              "You are already in this queue",

            token:
              existingEntry.token,

            status:
              existingEntry.status,
          });
      }

      const result =
        db.transaction(() => {
          const currentQueue =
            getQueue(queueId);

          if (!currentQueue) {
            throw new Error(
              "Queue not found"
            );
          }

          const token =
            Number(
              currentQueue.next_token
            ) || 1;

          const peopleWaiting =
            Number(
              currentQueue.people_waiting
            ) || 0;

          const estimatedWait =
            Number(
              currentQueue.estimated_wait
            ) || 0;

          db
            .prepare(`
              INSERT INTO queue_entries
              (
                queue_id,
                token,
                user_id,
                status
              )
              VALUES (?, ?, ?, 'waiting')
            `)
            .run(
              queueId,
              token,
              user.id
            );

          db
            .prepare(`
              UPDATE queues
              SET
                next_token = ?,
                people_waiting = ?
              WHERE id = ?
            `)
            .run(
              token + 1,
              peopleWaiting + 1,
              queueId
            );

          return {
            token,

            peopleAhead:
              peopleWaiting,

            estimatedWait,
          };
        })();

      res
        .status(201)
        .json({
          message:
            "Successfully joined queue",

          queueId,

          token:
            result.token,

          userId:
            user.id,

          userName:
            user.name,

          peopleAhead:
            result.peopleAhead,

          estimatedWait:
            result.estimatedWait,
        });
    } catch (error) {
      console.error(
        "JOIN QUEUE ERROR:",
        error
      );

      if (
        String(
          error.message || ""
        ).includes(
          "UNIQUE constraint failed"
        )
      ) {
        return sendError(
          res,
          409,
          "Unable to assign queue token. Please try again."
        );
      }

      sendError(
        res,
        500,
        "Unable to join queue",
        error
      );
    }
  }
);

// ==========================================================
// MY QUEUES
// ==========================================================

app.get(
  "/api/my-queues",
  (req, res) => {
    try {
      const user = requireCustomer(req, res);

      if (!user) {
        return;
      }

      const includeCompleted =
        req.query.includeCompleted === "true";

      const queues =
        db
          .prepare(`
            SELECT
              queue_entries.id AS entry_id,

              queue_entries.queue_id,

              queue_entries.token,

              queue_entries.status,

              queue_entries.created_at,

              queues.name,

              queues.service,

              queues.current_token,

              queues.people_waiting,

              queues.estimated_wait,

              queue_ratings.rating,

              queue_ratings.feedback

            FROM queue_entries

            JOIN queues
              ON queue_entries.queue_id =
                 queues.id

            LEFT JOIN queue_ratings
              ON queue_ratings.entry_id =
                 queue_entries.id

            WHERE queue_entries.user_id = ?

            AND (
              queue_entries.status != 'completed'
              OR ? = 1
            )

            ORDER BY queue_entries.id DESC
          `)
          .all(user.id, includeCompleted ? 1 : 0);

      const result =
        queues.map((queue) => {
          let peopleAhead = 0;

          if (
            queue.status ===
            "waiting"
          ) {
            peopleAhead =
              Math.max(
                Number(queue.token) -
                  Number(
                    queue.current_token
                  ) -
                  1,
                0
              );
          }

          return {
            ...queue,

            peopleAhead,
          };
        });

      res.json(result);
    } catch (error) {
      console.error(
        "MY QUEUES ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load queues",
        error
      );
    }
  }
);

// ==========================================================
// RATE COMPLETED QUEUE VISIT
// ==========================================================

app.post(
  "/api/queues/:queueId/rating",
  (req, res) => {
    try {
      const user = requireCustomer(req, res);

      if (!user) {
        return;
      }

      const queueId = parsePositiveInteger(req.params.queueId);
      const rating = parsePositiveInteger(req.body?.rating);
      const entryId = parsePositiveInteger(req.body?.entryId);
      const feedback = cleanString(req.body?.feedback || "");

      if (!queueId || !entryId || !rating || rating > 5) {
        return sendError(res, 400, "A rating from 1 to 5 is required");
      }

      if (feedback.length > 500) {
        return sendError(res, 400, "Feedback is too long");
      }

      const entry = db
        .prepare(`
          SELECT id, queue_id, user_id, status
          FROM queue_entries
          WHERE id = ? AND queue_id = ? AND user_id = ? AND status = 'completed'
          LIMIT 1
        `)
        .get(entryId, queueId, user.id);

      if (!entry) {
        return sendError(res, 404, "Completed queue visit not found");
      }

      const result = db
        .prepare(`
          INSERT INTO queue_ratings (entry_id, queue_id, user_id, rating, feedback)
          VALUES (?, ?, ?, ?, ?)
        `)
        .run(entryId, queueId, user.id, rating, feedback || null);

      res.status(201).json({
        message: "Thank you for your rating",
        rating: {
          id: Number(result.lastInsertRowid),
          entryId,
          rating,
          feedback: feedback || null,
        },
      });
    } catch (error) {
      if (String(error.message || "").includes("UNIQUE constraint failed")) {
        return sendError(res, 409, "This visit has already been rated");
      }

      console.error("QUEUE RATING ERROR:", error);
      sendError(res, 500, "Unable to save rating", error);
    }
  }
);

// ==========================================================
// LEAVE QUEUE
// ==========================================================

app.delete(
  "/api/queues/:queueId/leave",
  (req, res) => {
    try {
      const user =
        requireCustomer(req, res);

      if (!user) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.queueId
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      const leaveQueue =
        db.transaction(() => {
          const entry =
            db
              .prepare(`
                SELECT *
                FROM queue_entries
                WHERE queue_id = ?
                AND user_id = ?
                AND status = 'waiting'
                ORDER BY id DESC
                LIMIT 1
              `)
              .get(
                queueId,
                user.id
              );

          if (!entry) {
            return null;
          }

          db
            .prepare(`
              DELETE FROM queue_entries
              WHERE id = ?
            `)
            .run(entry.id);

          db
            .prepare(`
              UPDATE queues
              SET people_waiting =
                (
                  SELECT COUNT(*)
                  FROM queue_entries
                  WHERE
                    queue_entries.queue_id =
                      queues.id
                  AND queue_entries.status =
                      'waiting'
                )
              WHERE id = ?
            `)
            .run(queueId);

          return entry;
        })();

      if (!leaveQueue) {
        return sendError(
          res,
          404,
          "You are not currently in this queue"
        );
      }

      res.json({
        message:
          "Successfully left the queue",

        token:
          leaveQueue.token,
      });
    } catch (error) {
      console.error(
        "LEAVE QUEUE ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to leave queue",
        error
      );
    }
  }
);

// ==========================================================
// GET QUEUE ENTRIES
// ==========================================================
//
// IMPORTANT:
// Staff uses this endpoint to see customers who joined.
// Only WAITING customers are returned here.
// ==========================================================

app.get(
  "/api/queues/:id/entries",
  (req, res) => {
    try {
      const staff = requireStaff(req, res);

      if (!staff) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      if (!canManageQueue(staff, queue)) {
        return sendError(res, 403, "Queue access denied");
      }

      const entries =
        db
          .prepare(`
            SELECT
              queue_entries.id,

              queue_entries.queue_id,

              queue_entries.user_id,

              queue_entries.token,

              queue_entries.status,

              queue_entries.created_at,

              users.name,

              users.email

            FROM queue_entries

            LEFT JOIN users
              ON queue_entries.user_id =
                 users.id

            WHERE queue_entries.queue_id = ?

            AND queue_entries.status = 'waiting'

            ORDER BY queue_entries.token ASC
          `)
          .all(queueId);

      res.json(entries);
    } catch (error) {
      console.error(
        "GET QUEUE ENTRIES ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load queue entries",
        error
      );
    }
  }
);

// ==========================================================
// GET ALL ACTIVE QUEUE ENTRIES
// ==========================================================
//
// Useful for staff dashboard.
// Includes waiting + serving.
// ==========================================================

app.get(
  "/api/queues/:id/active-entries",
  (req, res) => {
    try {
      const staff = requireStaff(req, res);

      if (!staff) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      if (!canManageQueue(staff, queue)) {
        return sendError(res, 403, "Queue access denied");
      }

      const entries =
        db
          .prepare(`
            SELECT
              queue_entries.id,

              queue_entries.queue_id,

              queue_entries.token,

              queue_entries.status,

              queue_entries.created_at

            FROM queue_entries

            WHERE queue_entries.queue_id = ?

            AND queue_entries.status IN (
              'waiting',
              'serving'
            )

            ORDER BY
              CASE
                WHEN queue_entries.status =
                  'serving'
                THEN 0
                ELSE 1
              END,

              queue_entries.token ASC
          `)
          .all(queueId);

      res.json(entries);
    } catch (error) {
      console.error(
        "ACTIVE ENTRIES ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load active queue entries",
        error
      );
    }
  }
);

// ==========================================================
// GET CURRENT SERVING TOKEN
// ==========================================================

app.get(
  "/api/queues/:id/serving",
  (req, res) => {
    try {
      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      const serving =
        db
          .prepare(`
            SELECT
              queue_entries.id,

              queue_entries.queue_id,

              queue_entries.user_id,

              queue_entries.token,

              queue_entries.status,

              queue_entries.created_at,

              users.name,

              users.email

            FROM queue_entries

            LEFT JOIN users
              ON queue_entries.user_id =
                 users.id

            WHERE queue_entries.queue_id = ?

            AND queue_entries.status = 'serving'

            ORDER BY queue_entries.id DESC

            LIMIT 1
          `)
          .get(queueId);

      res.json(
        serving || null
      );
    } catch (error) {
      console.error(
        "GET SERVING ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load serving token",
        error
      );
    }
  }
);

// ==========================================================
// CALL NEXT TOKEN
// ==========================================================

app.post(
  "/api/queues/:id/next",
  (req, res) => {
    try {
      const staff =
        requireStaff(req, res);

      if (!staff) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      if (
        !canManageQueue(
          staff,
          queue
        )
      ) {
        return sendError(
          res,
          403,
          "You are not assigned to this queue"
        );
      }

      const callNext =
        db.transaction(() => {
          const currentQueue =
            getQueue(queueId);

          const currentServing =
            db
              .prepare(`
                SELECT
                  id,
                  token
                FROM queue_entries
                WHERE queue_id = ?
                AND status = 'serving'
                LIMIT 1
              `)
              .get(queueId);

          if (currentServing) {
            throw new Error(
              `Token #${currentServing.token} is currently being served. Complete it first.`
            );
          }

          const nextEntry =
            db
              .prepare(`
                SELECT *
                FROM queue_entries
                WHERE queue_id = ?
                AND status = 'waiting'
                ORDER BY token ASC
                LIMIT 1
              `)
              .get(queueId);

          if (!nextEntry) {
            throw new Error(
              "No people are waiting in this queue"
            );
          }

          db
            .prepare(`
              UPDATE queue_entries
              SET status = 'serving'
              WHERE id = ?
            `)
            .run(nextEntry.id);

          const currentWaiting =
            Number(
              currentQueue.people_waiting
            ) || 0;

          db
            .prepare(`
              UPDATE queues
              SET
                current_token = ?,
                people_waiting = ?
              WHERE id = ?
            `)
            .run(
              nextEntry.token,
              Math.max(
                currentWaiting - 1,
                0
              ),
              queueId
            );

          const updatedQueue =
            getQueue(queueId);

          return {
            token:
              nextEntry.token,

            userId:
              nextEntry.user_id,

            peopleWaiting:
              Number(
                updatedQueue.people_waiting
              ) || 0,
          };
        })();

      res.json({
        message:
          "Queue advanced successfully",

        queueId,

        currentToken:
          callNext.token,

        currentCustomer:
          callNext.userId,

        peopleWaiting:
          callNext.peopleWaiting,

        status:
          "serving",
      });
    } catch (error) {
      console.error(
        "NEXT TOKEN ERROR:",
        error
      );

      if (
        String(error.message || "")
          .includes(
            "currently being served"
          )
      ) {
        return sendError(
          res,
          409,
          error.message
        );
      }

      if (
        String(error.message || "")
          .includes(
            "No people are waiting"
          )
      ) {
        return sendError(
          res,
          400,
          error.message
        );
      }

      sendError(
        res,
        500,
        "Unable to advance queue",
        error
      );
    }
  }
);

// ==========================================================
// COMPLETE CURRENT TOKEN
// ==========================================================

app.post(
  "/api/queues/:id/complete",
  (req, res) => {
    try {
      const staff =
        requireStaff(req, res);

      if (!staff) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      if (
        !canManageQueue(
          staff,
          queue
        )
      ) {
        return sendError(
          res,
          403,
          "You are not assigned to this queue"
        );
      }

      const currentToken =
        Number(
          queue.current_token
        ) || 0;

      if (currentToken === 0) {
        return sendError(
          res,
          400,
          "No token is currently being served"
        );
      }

      const result =
        db.transaction(() => {
          const servingEntry =
            db
              .prepare(`
                SELECT *
                FROM queue_entries
                WHERE queue_id = ?
                AND token = ?
                AND status = 'serving'
                LIMIT 1
              `)
              .get(
                queueId,
                currentToken
              );

          if (!servingEntry) {
            throw new Error(
              "Current serving token not found"
            );
          }

          db
            .prepare(`
              UPDATE queue_entries
              SET status = 'completed'
              WHERE id = ?
            `)
            .run(
              servingEntry.id
            );

          const nextEntry =
            db
              .prepare(`
                SELECT *
                FROM queue_entries
                WHERE queue_id = ?
                AND status = 'waiting'
                ORDER BY token ASC
                LIMIT 1
              `)
              .get(queueId);

          if (!nextEntry) {
            db
              .prepare(`
                UPDATE queues
                SET
                  current_token = 0,
                  people_waiting = 0
                WHERE id = ?
              `)
              .run(queueId);

            return {
              completedToken:
                currentToken,

              nextToken:
                null,

              nextCustomer:
                null,

              peopleWaiting:
                0,

              status:
                "completed",
            };
          }

          db
            .prepare(`
              UPDATE queue_entries
              SET status = 'serving'
              WHERE id = ?
            `)
            .run(
              nextEntry.id
            );

          const remainingWaiting =
            db
              .prepare(`
                SELECT COUNT(*) AS count
                FROM queue_entries
                WHERE queue_id = ?
                AND status = 'waiting'
              `)
              .get(queueId);

          const peopleWaiting =
            Number(
              remainingWaiting.count
            ) || 0;

          db
            .prepare(`
              UPDATE queues
              SET
                current_token = ?,
                people_waiting = ?
              WHERE id = ?
            `)
            .run(
              nextEntry.token,
              peopleWaiting,
              queueId
            );

          return {
            completedToken:
              currentToken,

            nextToken:
              nextEntry.token,

            nextCustomer:
              nextEntry.user_id,

            peopleWaiting,

            status:
              "serving",
          };
        })();

      res.json({
        message:
          result.nextToken
            ? "Token completed and next customer called"
            : "Token completed. No one is waiting.",

        queueId,

        completedToken:
          result.completedToken,

        nextToken:
          result.nextToken,

        nextCustomer:
          result.nextCustomer ||
          null,

        currentToken:
          result.nextToken ||
          0,

        peopleWaiting:
          result.peopleWaiting,

        status:
          result.status,
      });
    } catch (error) {
      console.error(
        "COMPLETE TOKEN ERROR:",
        error
      );

      if (
        error.message ===
        "Current serving token not found"
      ) {
        return sendError(
          res,
          404,
          error.message
        );
      }

      sendError(
        res,
        500,
        "Unable to complete token",
        error
      );
    }
  }
);

// ==========================================================
// CREATE QUEUE
// ==========================================================

app.post(
  "/api/queues",
  (req, res) => {
    try {
      const staff =
        requireStaff(req, res);

      if (!staff) {
        return;
      }

      const name =
        cleanString(
          req.body?.name
        );

      const service =
        cleanString(
          req.body?.service
        );

      const estimatedWait =
        parseNonNegativeInteger(
          req.body?.estimatedWait ?? 0
        );

      if (
        !name ||
        !service
      ) {
        return sendError(
          res,
          400,
          "Queue name and service are required"
        );
      }

      if (name.length > 150) {
        return sendError(
          res,
          400,
          "Queue name is too long"
        );
      }

      if (service.length > 150) {
        return sendError(
          res,
          400,
          "Service name is too long"
        );
      }

      if (
        estimatedWait === null
      ) {
        return sendError(
          res,
          400,
          "Estimated wait must be a non-negative number"
        );
      }

      const requestedStaffId =
        parsePositiveInteger(
          req.body?.staffId
        );

      let assignedStaffId =
        staff.id;

      // Admin can assign queue to another staff member.
      if (
        staff.role === "admin" &&
        requestedStaffId
      ) {
        const assignedStaff =
          db
            .prepare(`
              SELECT id
              FROM users
              WHERE id = ?
              AND role = 'staff'
              LIMIT 1
            `)
            .get(
              requestedStaffId
            );

        if (!assignedStaff) {
          return sendError(
            res,
            400,
            "Selected staff member does not exist"
          );
        }

        assignedStaffId =
          assignedStaff.id;
      }

      const result =
        db
          .prepare(`
            INSERT INTO queues
            (
              name,
              service,
              people_waiting,
              estimated_wait,
              current_token,
              next_token,
              staff_id
            )
            VALUES (?, ?, 0, ?, 0, 1, ?)
          `)
          .run(
            name,
            service,
            estimatedWait,
            assignedStaffId
          );

      const queue =
        getQueue(
          result.lastInsertRowid
        );

      res
        .status(201)
        .json({
          message:
            "Queue created successfully",

          queue,
        });
    } catch (error) {
      console.error(
        "CREATE QUEUE ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to create queue",
        error
      );
    }
  }
);

// ==========================================================
// UPDATE QUEUE ASSIGNMENT
// ==========================================================

app.put(
  "/api/queues/:id/assign",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const queueId =
        parsePositiveInteger(
          req.params.id
        );

      if (!queueId) {
        return sendError(
          res,
          400,
          "Invalid queue ID"
        );
      }

      const queue =
        getQueue(queueId);

      if (!queue) {
        return sendError(
          res,
          404,
          "Queue not found"
        );
      }

      const staffId =
        parsePositiveInteger(
          req.body?.staffId
        );

      if (!staffId) {
        return sendError(
          res,
          400,
          "Valid staff ID is required"
        );
      }

      const staff =
        db
          .prepare(`
            SELECT
              id,
              name,
              email,
              role
            FROM users
            WHERE id = ?
            AND role = 'staff'
            LIMIT 1
          `)
          .get(staffId);

      if (!staff) {
        return sendError(
          res,
          404,
          "Staff member not found"
        );
      }

      db
        .prepare(`
          UPDATE queues
          SET staff_id = ?
          WHERE id = ?
        `)
        .run(
          staffId,
          queueId
        );

      res.json({
        message:
          "Queue assigned successfully",

        queue:
          getQueue(queueId),
      });
    } catch (error) {
      console.error(
        "ASSIGN QUEUE ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to assign queue",
        error
      );
    }
  }
);

// ==========================================================
// STAFF ASSIGNED QUEUES
// ==========================================================

app.get(
  "/api/staff/queues",
  (req, res) => {
    try {
      const staff =
        requireStaff(req, res);

      if (!staff) {
        return;
      }

      let queues;

      if (
        staff.role === "admin"
      ) {
        queues =
          db
            .prepare(`
              SELECT *
              FROM queues
              ORDER BY name COLLATE NOCASE ASC, id ASC
            `)
            .all();
      } else {
        queues =
          db
            .prepare(`
              SELECT *
              FROM queues
              WHERE staff_id = ?
              ORDER BY name COLLATE NOCASE ASC, id ASC
            `)
            .all(
              staff.id
            );
      }

      res.json(queues);
    } catch (error) {
      console.error(
        "STAFF QUEUES ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load staff queues",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - ALL USERS
// ==========================================================

app.get(
  "/api/admin/users",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const users =
        db
          .prepare(`
            SELECT
              id,
              name,
              email,
              role,
              created_at
            FROM users
            ORDER BY id ASC
          `)
          .all();

      res.json(users);
    } catch (error) {
      console.error(
        "ADMIN USERS ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load users",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - STAFF LIST
// ==========================================================

app.get(
  "/api/admin/staff",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const staff =
        db
          .prepare(`
            SELECT
              id,
              name,
              email,
              role,
              created_at
            FROM users
            WHERE role = 'staff'
            ORDER BY id ASC
          `)
          .all();

      res.json(staff);
    } catch (error) {
      console.error(
        "ADMIN STAFF ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load staff",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - CREATE STAFF
// ==========================================================

app.post(
  "/api/admin/staff",
  async (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const name =
        cleanString(
          req.body?.name
        );

      const email =
        normalizeEmail(
          req.body?.email
        );

      const password =
        String(
          req.body?.password || ""
        );

      if (
        !name ||
        !email ||
        !password
      ) {
        return sendError(
          res,
          400,
          "Name, email and password are required"
        );
      }

      if (password.length < 6) {
        return sendError(
          res,
          400,
          "Password must be at least 6 characters"
        );
      }

      const existing =
        db
          .prepare(`
            SELECT id
            FROM users
            WHERE LOWER(TRIM(email)) = ?
            LIMIT 1
          `)
          .get(email);

      if (existing) {
        return sendError(
          res,
          409,
          "Email already registered"
        );
      }

      const hashedPassword =
        await bcrypt.hash(
          password,
          BCRYPT_ROUNDS
        );

      const result =
        db
          .prepare(`
            INSERT INTO users
            (
              name,
              email,
              password,
              role
            )
            VALUES (?, ?, ?, 'staff')
          `)
          .run(
            name,
            email,
            hashedPassword
          );

      const user =
        getUser(
          result.lastInsertRowid
        );

      res
        .status(201)
        .json({
          message:
            "Staff account created successfully",

          user,
        });
    } catch (error) {
      console.error(
        "CREATE STAFF ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to create staff account",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - DELETE USER
// ==========================================================

app.delete(
  "/api/admin/users/:id",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const userId =
        parsePositiveInteger(
          req.params.id
        );

      if (!userId) {
        return sendError(
          res,
          400,
          "Invalid user ID"
        );
      }

      if (
        Number(admin.id) ===
        Number(userId)
      ) {
        return sendError(
          res,
          400,
          "You cannot delete your own admin account"
        );
      }

      const user =
        getUser(userId);

      if (!user) {
        return sendError(
          res,
          404,
          "User not found"
        );
      }

      db.transaction(() => {
        // Remove queue entries.
        db
          .prepare(`
            DELETE FROM queue_entries
            WHERE user_id = ?
          `)
          .run(userId);

        // Unassign queues from deleted staff.
        db
          .prepare(`
            UPDATE queues
            SET staff_id = NULL
            WHERE staff_id = ?
          `)
          .run(userId);

        // Delete user.
        db
          .prepare(`
            DELETE FROM users
            WHERE id = ?
          `)
          .run(userId);
      })();

      // Recalculate all real queue counts.
      recalculateAllQueueCounts();

      res.json({
        message:
          "User deleted successfully",
      });
    } catch (error) {
      console.error(
        "ADMIN DELETE USER ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to delete user",
        error
      );
    }
  }
);

// ==========================================================
// RECALCULATE QUEUE COUNTS
// ==========================================================

function recalculateAllQueueCounts() {
  db
    .prepare(`
      UPDATE queues
      SET people_waiting =
        (
          SELECT COUNT(*)
          FROM queue_entries
          WHERE
            queue_entries.queue_id =
              queues.id

          AND queue_entries.status =
              'waiting'
        )
    `)
    .run();
}

// ==========================================================
// STATISTICS
// ==========================================================

app.get(
  "/api/stats",
  (req, res) => {
    try {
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

      const activeQueues =
        db
          .prepare(`
            SELECT COUNT(*) AS count
            FROM queues
            WHERE
              people_waiting > 0
              OR current_token > 0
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

      res.json({
        users:
          Number(customers.count) || 0,

        customers:
          Number(customers.count) || 0,

        staff:
          Number(staff.count) || 0,

        admins:
          Number(admins.count) || 0,

        queues:
          Number(queues.count) || 0,

        activeQueues:
          Number(activeQueues.count) || 0,

        waiting:
          Number(waiting.count) || 0,

        serving:
          Number(serving.count) || 0,

        completed:
          Number(completed.count) || 0,
      });
    } catch (error) {
      console.error(
        "STATS ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to load statistics",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - DELETE ALL CUSTOMERS
// ==========================================================
//
// Does NOT run automatically.
// Admin must explicitly request it.
// ==========================================================

app.delete(
  "/api/admin/customers",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const result =
        db.transaction(() => {
          const customers =
            db
              .prepare(`
                SELECT id
                FROM users
                WHERE role = 'customer'
              `)
              .all();

          let deletedUsers = 0;
          let deletedEntries = 0;

          for (
            const customer of customers
          ) {
            const entries =
              db
                .prepare(`
                  DELETE FROM queue_entries
                  WHERE user_id = ?
                `)
                .run(
                  customer.id
                );

            deletedEntries +=
              Number(
                entries.changes
              ) || 0;

            const user =
              db
                .prepare(`
                  DELETE FROM users
                  WHERE id = ?
                  AND role = 'customer'
                `)
                .run(
                  customer.id
                );

            deletedUsers +=
              Number(
                user.changes
              ) || 0;
          }

          return {
            deletedUsers,

            deletedEntries,
          };
        })();

      recalculateAllQueueCounts();

      res.json({
        message:
          "All customer data deleted successfully",

        deletedUsers:
          result.deletedUsers,

        deletedEntries:
          result.deletedEntries,
      });
    } catch (error) {
      console.error(
        "DELETE CUSTOMERS ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to delete customer data",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - DELETE ALL STAFF
// ==========================================================
//
// Does NOT delete admins.
// ==========================================================

app.delete(
  "/api/admin/staff",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const result =
        db.transaction(() => {
          const staff =
            db
              .prepare(`
                SELECT id
                FROM users
                WHERE role = 'staff'
              `)
              .all();

          let deletedUsers = 0;

          for (
            const member of staff
          ) {
            db
              .prepare(`
                UPDATE queues
                SET staff_id = NULL
                WHERE staff_id = ?
              `)
              .run(
                member.id
              );

            const deleted =
              db
                .prepare(`
                  DELETE FROM users
                  WHERE id = ?
                  AND role = 'staff'
                `)
                .run(
                  member.id
                );

            deletedUsers +=
              Number(
                deleted.changes
              ) || 0;
          }

          return {
            deletedUsers,
          };
        })();

      res.json({
        message:
          "All staff data deleted successfully",

        deletedUsers:
          result.deletedUsers,
      });
    } catch (error) {
      console.error(
        "DELETE STAFF ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to delete staff data",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - DELETE ALL QUEUE DATA
// ==========================================================
//
// Deletes queue entries and queues.
// Does NOT delete users.
// ==========================================================

app.delete(
  "/api/admin/queues",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const result =
        db.transaction(() => {
          const entries =
            db
              .prepare(`
                DELETE FROM queue_entries
              `)
              .run();

          const queues =
            db
              .prepare(`
                DELETE FROM queues
              `)
              .run();

          return {
            deletedEntries:
              Number(
                entries.changes
              ) || 0,

            deletedQueues:
              Number(
                queues.changes
              ) || 0,
          };
        })();

      res.json({
        message:
          "All queue data deleted successfully",

        deletedEntries:
          result.deletedEntries,

        deletedQueues:
          result.deletedQueues,
      });
    } catch (error) {
      console.error(
        "DELETE QUEUES ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to delete queue data",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - DELETE ALL USERS EXCEPT CURRENT ADMIN
// ==========================================================
//
// This is useful for starting fresh.
// It keeps the currently logged-in admin.
// ==========================================================

app.delete(
  "/api/admin/reset-users",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      const result =
        db.transaction(() => {
          const entries =
            db
              .prepare(`
                DELETE FROM queue_entries
                WHERE user_id != ?
              `)
              .run(admin.id);

          const users =
            db
              .prepare(`
                DELETE FROM users
                WHERE id != ?
              `)
              .run(admin.id);

          // Remove assignments to deleted staff.
          db
            .prepare(`
              UPDATE queues
              SET staff_id = NULL
              WHERE staff_id != ?
            `)
            .run(admin.id);

          return {
            deletedUsers:
              Number(
                users.changes
              ) || 0,

            deletedEntries:
              Number(
                entries.changes
              ) || 0,
          };
        })();

      recalculateAllQueueCounts();

      res.json({
        message:
          "All users except current admin were deleted",

        deletedUsers:
          result.deletedUsers,

        deletedEntries:
          result.deletedEntries,
      });
    } catch (error) {
      console.error(
        "RESET USERS ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to reset users",
        error
      );
    }
  }
);

// ==========================================================
// ADMIN - RESET ALL QUEUE COUNTS
// ==========================================================
//
// Does not delete users.
// ==========================================================

app.post(
  "/api/admin/recalculate",
  (req, res) => {
    try {
      const admin =
        requireAdmin(req, res);

      if (!admin) {
        return;
      }

      recalculateAllQueueCounts();

      res.json({
        message:
          "Queue counts recalculated successfully",
      });
    } catch (error) {
      console.error(
        "RECALCULATE ERROR:",
        error
      );

      sendError(
        res,
        500,
        "Unable to recalculate queue counts",
        error
      );
    }
  }
);

// ==========================================================
// 404 HANDLER
// ==========================================================

app.use(
  (req, res) => {
    sendError(
      res,
      404,
      "API endpoint not found"
    );
  }
);

// ==========================================================
// GLOBAL ERROR HANDLER
// ==========================================================

app.use(
  (
    error,
    req,
    res,
    next
  ) => {
    console.error(
      "UNHANDLED SERVER ERROR:",
      error
    );

    if (
      res.headersSent
    ) {
      return next(error);
    }

    sendError(
      res,
      500,
      "Internal server error",
      error
    );
  }
);

// ==========================================================
// INITIALIZE DATABASE
// ==========================================================

try {
  ensureDatabaseTables();
} catch (error) {
  console.error(
    "LifeQueue cannot start because database initialization failed."
  );

  process.exit(1);
}

// ==========================================================
// START SERVER
// ==========================================================

const server =
  app.listen(
    PORT,
    () => {
      console.log("");
      console.log(
        "=========================================="
      );
      console.log(
        "        LIFEQUEUE BACKEND SERVER"
      );
      console.log(
        "=========================================="
      );
      console.log(
        `Environment : ${NODE_ENV}`
      );
      console.log(
        `Port        : ${PORT}`
      );
      console.log(
        `URL         : http://localhost:${PORT}`
      );
      console.log(
        "Database    : SQLite / better-sqlite3"
      );
      console.log(
        `Customers   : ${getCustomerCount()}`
      );
      console.log(
        `Staff       : ${getStaffCount()}`
      );
      console.log(
        `Admins      : ${getAdminCount()}`
      );
      console.log(
        "Status      : Running"
      );
      console.log(
        "=========================================="
      );
      console.log("");
    }
  );

// ==========================================================
// GRACEFUL SHUTDOWN
// ==========================================================

function shutdown(signal) {
  console.log(
    `\n${signal} received. Shutting down...`
  );

  server.close(() => {
    try {
      db.close();

      console.log(
        "Database connection closed."
      );

      console.log(
        "LifeQueue backend stopped."
      );

      process.exit(0);
    } catch (error) {
      console.error(
        "SHUTDOWN ERROR:",
        error
      );

      process.exit(1);
    }
  });

  setTimeout(() => {
    console.error(
      "Forced shutdown."
    );

    process.exit(1);
  }, 10000).unref();
}

process.on(
  "SIGINT",
  () => shutdown("SIGINT")
);

process.on(
  "SIGTERM",
  () => shutdown("SIGTERM")
);

// ==========================================================
// UNHANDLED PROMISE REJECTION
// ==========================================================

process.on(
  "unhandledRejection",
  (reason) => {
    console.error(
      "UNHANDLED PROMISE REJECTION:",
      reason
    );
  }
);

// ==========================================================
// UNCAUGHT EXCEPTION
// ==========================================================

process.on(
  "uncaughtException",
  (error) => {
    console.error(
      "UNCAUGHT EXCEPTION:",
      error
    );

    shutdown(
      "UNCAUGHT_EXCEPTION"
    );
  }
);