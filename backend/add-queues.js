const db = require("./database");

console.log("==========================================");
console.log("       ADDING LIFEQUEUE QUEUES");
console.log("==========================================");

// ============================================================
// QUEUES TO ADD
// ============================================================

const queues = [
  {
    name: "Yashoda Hospital",
    service: "General Consultation",
    estimated_wait: 20,
  },
  {
    name: "SBI Bank",
    service: "General Banking",
    estimated_wait: 15,
  },
];

// ============================================================
// INSERT QUEUE
// ============================================================

const insertQueue = db.prepare(`
  INSERT INTO queues (
    name,
    service,
    people_waiting,
    estimated_wait,
    current_token,
    next_token,
    staff_id
  )
  VALUES (?, ?, 0, ?, 0, 1, NULL)
`);

// ============================================================
// ADD QUEUES SAFELY
// ============================================================

const addQueues = db.transaction(() => {
  for (const queue of queues) {
    const existing = db
      .prepare(`
        SELECT id
        FROM queues
        WHERE LOWER(TRIM(name)) = LOWER(TRIM(?))
      `)
      .get(queue.name);

    if (existing) {
      console.log(
        `Already exists: ${queue.name} (ID: ${existing.id})`
      );

      continue;
    }

    const result = insertQueue.run(
      queue.name,
      queue.service,
      queue.estimated_wait
    );

    console.log(
      `Added: ${queue.name} (ID: ${result.lastInsertRowid})`
    );
  }
});

try {
  addQueues();

  console.log("------------------------------------------");

  const allQueues = db
    .prepare(`
      SELECT
        id,
        name,
        service,
        people_waiting,
        estimated_wait,
        current_token,
        next_token,
        staff_id
      FROM queues
      ORDER BY id ASC
    `)
    .all();

  console.log("CURRENT QUEUES:");

  for (const queue of allQueues) {
    console.log(
      `ID: ${queue.id} | ${queue.name} | ${queue.service}`
    );
  }

  console.log("------------------------------------------");
  console.log("Queues added successfully.");
  console.log("==========================================");
} catch (error) {
  console.error(
    "ERROR ADDING QUEUES:",
    error
  );

  process.exit(1);
}