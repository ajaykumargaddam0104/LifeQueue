const db = require("./database");
const bcrypt = require("bcrypt");

// ==========================================
// STAFF ACCOUNT SETTINGS
// ==========================================

const STAFF_EMAIL = "staff@gmail.com";
const STAFF_PASSWORD = process.env.STAFF_PASSWORD;
const STAFF_NAME = "Staff";

if (!STAFF_PASSWORD) {
  throw new Error("STAFF_PASSWORD must be set");
}

// ==========================================
// START
// ==========================================

console.log("");
console.log("==========================================");
console.log("       LIFEQUEUE STAFF RESET");
console.log("==========================================");
console.log("");

// ==========================================
// CREATE HASHED PASSWORD
// ==========================================

const hashedPassword = bcrypt.hashSync(
  STAFF_PASSWORD,
  10
);

// ==========================================
// RESET / CREATE STAFF
// ==========================================

const resetStaff = db.transaction(() => {
  // ----------------------------------------
  // FIND MAIN STAFF ACCOUNT
  // ----------------------------------------

  let mainStaff = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE LOWER(TRIM(email)) = ?
      LIMIT 1
    `)
    .get(STAFF_EMAIL.toLowerCase());

  // ----------------------------------------
  // DELETE OTHER STAFF ACCOUNTS
  // ----------------------------------------

  const otherStaff = db
    .prepare(`
      SELECT id
      FROM users
      WHERE role = 'staff'
      AND LOWER(TRIM(email)) != ?
    `)
    .all(STAFF_EMAIL.toLowerCase());

  for (const staff of otherStaff) {
    // Unassign queues belonging to deleted staff.
    db.prepare(`
      UPDATE queues
      SET staff_id = NULL
      WHERE staff_id = ?
    `).run(staff.id);

    // Delete staff account.
    db.prepare(`
      DELETE FROM users
      WHERE id = ?
      AND role = 'staff'
    `).run(staff.id);
  }

  console.log(
    `Deleted old staff accounts: ${otherStaff.length}`
  );

  // ----------------------------------------
  // CREATE OR UPDATE MAIN STAFF ACCOUNT
  // ----------------------------------------

  if (mainStaff) {
    // Make sure the account is a staff account.
    db.prepare(`
      UPDATE users
      SET
        name = ?,
        password = ?,
        role = 'staff'
      WHERE id = ?
    `).run(
      STAFF_NAME,
      hashedPassword,
      mainStaff.id
    );

    console.log(
      "Main staff account updated."
    );
  } else {
    const result = db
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
        STAFF_NAME,
        STAFF_EMAIL,
        hashedPassword
      );

    mainStaff = {
      id: Number(result.lastInsertRowid),
      name: STAFF_NAME,
      email: STAFF_EMAIL,
      role: "staff",
    };

    console.log(
      "Main staff account created."
    );
  }

  // ----------------------------------------
  // GET FINAL STAFF ACCOUNT
  // ----------------------------------------

  const finalStaff = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE LOWER(TRIM(email)) = ?
      LIMIT 1
    `)
    .get(STAFF_EMAIL.toLowerCase());

  // ----------------------------------------
  // IMPORTANT:
  // ASSIGN EXISTING QUEUES TO MAIN STAFF
  // ----------------------------------------

  db.prepare(`
    UPDATE queues
    SET staff_id = ?
    WHERE staff_id IS NULL
  `).run(finalStaff.id);

  // ----------------------------------------
  // ALSO REASSIGN QUEUES THAT BELONGED TO
  // DELETED OLD STAFF ACCOUNTS
  // ----------------------------------------
  //
  // Any queue that was unassigned above will
  // now belong to the main staff account.
  //
  // This makes existing queues available in
  // the Staff Dashboard.
  // ----------------------------------------

  return finalStaff;
});

// ==========================================
// RUN
// ==========================================

try {
  const staff = resetStaff();

  // ========================================
  // VERIFY STAFF ACCOUNT
  // ========================================

  const staffAccounts = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE role = 'staff'
      ORDER BY id
    `)
    .all();

  // ========================================
  // VERIFY QUEUE ASSIGNMENTS
  // ========================================

  const queues = db
    .prepare(`
      SELECT
        id,
        name,
        service,
        staff_id,
        people_waiting,
        current_token,
        next_token
      FROM queues
      ORDER BY id
    `)
    .all();

  // ========================================
  // DISPLAY RESULTS
  // ========================================

  console.log("");
  console.log("==========================================");
  console.log("       STAFF RESET COMPLETE");
  console.log("==========================================");

  console.log("");
  console.log("STAFF ACCOUNT:");
  console.log("------------------------------------------");

  console.log({
    id: staff.id,
    name: staff.name,
    email: staff.email,
    role: staff.role,
  });

  console.log("------------------------------------------");

  console.log("");
  console.log("ALL STAFF ACCOUNTS:");
  console.log(staffAccounts);

  console.log("");
  console.log("QUEUE ASSIGNMENTS:");
  console.log("------------------------------------------");

  if (queues.length === 0) {
    console.log("No queues currently exist.");
  } else {
    console.table(queues);
  }

  console.log("------------------------------------------");

  console.log("");
  console.log("LOGIN DETAILS:");
  console.log("------------------------------------------");
  console.log("Email    :", STAFF_EMAIL);
  console.log("Staff ID :", staff.id);
  console.log("Role     : staff");
  console.log("------------------------------------------");

  console.log("");
  console.log(
    "All unassigned queues are now assigned to the main staff account."
  );

  console.log("");
  console.log("IMPORTANT:");
  console.log(
    `Use staff user ID ${staff.id} when testing the staff API.`
  );

  console.log("");
  console.log("==========================================");
  console.log("");
} catch (error) {
  console.error("");
  console.error("==========================================");
  console.error("       STAFF RESET FAILED");
  console.error("==========================================");
  console.error("");
  console.error(error);
} finally {
  db.close();
}