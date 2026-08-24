const db = require("./database");

const result = db
  .prepare(
    "UPDATE users SET role = ? WHERE email = ?"
  )
  .run(
    "admin",
    "admin@lifequeue.com"
  );

console.log("Rows updated:", result.changes);

const admin = db
  .prepare(
    "SELECT id, name, email, role FROM users WHERE email = ?"
  )
  .get("admin@lifequeue.com");

console.log("Admin account:");
console.log(admin);