const db = require("./database");

console.log("==========================================");
console.log("       LIFEQUEUE QUEUE ASSIGNMENT");
console.log("==========================================");

try {
  // ==========================================================
  // FIND STAFF
  // ==========================================================

  const staff = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE email = ?
      AND role = 'staff'
      LIMIT 1
    `)
    .get("staff@gmail.com");

  if (!staff) {
    console.error("");
    console.error("ERROR: Staff account not found.");
    console.error("");
    console.error(
      "Please make sure staff@gmail.com exists in the database."
    );
    process.exit(1);
  }

  console.log("");
  console.log("STAFF FOUND:");
  console.log(staff);

  // ==========================================================
  // FIND ALL CUSTOMER QUEUES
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
    console.log("");
    console.log("No queues found in the database.");
    console.log("");
    process.exit(0);
  }

  // ==========================================================
  // ASSIGN ALL EXISTING QUEUES TO STAFF
  // ==========================================================

  const assignQueue = db.prepare(`
    UPDATE queues
    SET staff_id = ?
    WHERE id = ?
  `);

  const transaction = db.transaction(() => {
    for (const queue of queues) {
      assignQueue.run(
        staff.id,
        queue.id
      );
    }
  });

  transaction();

  // ==========================================================
  // SHOW RESULT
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
    .all(staff.id);

  console.log("");
  console.log("==========================================");
  console.log("       QUEUES ASSIGNED SUCCESSFULLY");
  console.log("==========================================");

  console.log("");
  console.log("STAFF:");
  console.log(`ID:    ${staff.id}`);
  console.log(`Name:  ${staff.name}`);
  console.log(`Email: ${staff.email}`);

  console.log("");
  console.log("ASSIGNED QUEUES:");

  assignedQueues.forEach((queue) => {
    console.log("------------------------------------------");
    console.log(`ID:            ${queue.id}`);
    console.log(`Name:          ${queue.name}`);
    console.log(`Service:       ${queue.service}`);
    console.log(`Waiting:       ${queue.people_waiting}`);
    console.log(`Serving Token: ${queue.current_token}`);
    console.log(`Next Token:    ${queue.next_token}`);
  });

  console.log("");
  console.log("==========================================");
  console.log("SUCCESS");
  console.log("==========================================");
  console.log("");
  console.log(
    "Staff Dashboard can now manage these queues."
  );
  console.log("");

} catch (error) {
  console.error("");
  console.error("QUEUE ASSIGNMENT ERROR:");
  console.error(error);
  console.error("");

  process.exit(1);
}