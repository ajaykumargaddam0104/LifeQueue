const db = require("./database");

console.log("");
console.log("==========================================");
console.log("       LIFEQUEUE STAFF QUEUE FIX");
console.log("==========================================");
console.log("");

try {
  // ==========================================================
  // FIND STAFF ACCOUNT
  // ==========================================================

  const staff = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE LOWER(TRIM(email)) = ?
      AND role = 'staff'
      LIMIT 1
    `)
    .get("staff@gmail.com");

  if (!staff) {
    console.log("❌ STAFF ACCOUNT NOT FOUND");
    console.log("");
    console.log("Available staff accounts:");

    const staffList = db
      .prepare(`
        SELECT
          id,
          name,
          email,
          role
        FROM users
        WHERE role = 'staff'
        ORDER BY id ASC
      `)
      .all();

    console.table(staffList);

    process.exit(1);
  }

  console.log("STAFF ACCOUNT FOUND:");
  console.log("------------------------------------------");
  console.log(`ID:    ${staff.id}`);
  console.log(`Name:  ${staff.name}`);
  console.log(`Email: ${staff.email}`);
  console.log(`Role:  ${staff.role}`);
  console.log("");

  // ==========================================================
  // GET ALL QUEUES
  // ==========================================================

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
      ORDER BY id ASC
    `)
    .all();

  if (queues.length === 0) {
    console.log("❌ NO QUEUES FOUND");
    console.log("");
    console.log("Create Yashoda Hospital / SBI Bank first.");
    process.exit(1);
  }

  console.log("QUEUES BEFORE FIX:");
  console.log("------------------------------------------");

  console.table(queues);

  // ==========================================================
  // ASSIGN EVERY EXISTING QUEUE TO STAFF
  // ==========================================================

  const updateQueue = db.prepare(`
    UPDATE queues
    SET staff_id = ?
    WHERE id = ?
  `);

  const transaction = db.transaction(() => {
    for (const queue of queues) {
      updateQueue.run(
        Number(staff.id),
        Number(queue.id)
      );
    }
  });

  transaction();

  // ==========================================================
  // VERIFY
  // ==========================================================

  const assignedQueues = db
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
      WHERE staff_id = ?
      ORDER BY id ASC
    `)
    .all(Number(staff.id));

  console.log("");
  console.log("QUEUES AFTER FIX:");
  console.log("------------------------------------------");

  console.table(assignedQueues);

  // ==========================================================
  // FINAL CHECK
  // ==========================================================

  if (assignedQueues.length === 0) {
    console.log("");
    console.log("❌ FIX FAILED");
    console.log("");
    process.exit(1);
  }

  console.log("");
  console.log("==========================================");
  console.log("       STAFF QUEUES FIXED SUCCESSFULLY");
  console.log("==========================================");
  console.log("");

  assignedQueues.forEach((queue) => {
    console.log(
      `✅ ${queue.name} → staff_id ${queue.staff_id}`
    );
  });

  console.log("");
  console.log(
    `Total assigned queues: ${assignedQueues.length}`
  );

  console.log("");
  console.log("Now restart the backend:");
  console.log("node server.js");
  console.log("");

} catch (error) {
  console.error("");
  console.error("❌ STAFF QUEUE FIX ERROR");
  console.error("------------------------------------------");
  console.error(error);
  console.error("");
  process.exit(1);
}