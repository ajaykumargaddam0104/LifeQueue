const bcrypt = require("bcrypt");
const db = require("./database");

const NAME = "Admin";
const EMAIL =
  process.env.ADMIN_EMAIL || "admin@lifequeue.com";
const PASSWORD = process.env.ADMIN_PASSWORD;

if (!PASSWORD) {
  throw new Error("ADMIN_PASSWORD must be set");
}

async function createAdmin() {
  try {
    const existingUser = db
      .prepare(
        "SELECT id, name, email, role FROM users WHERE email = ?"
      )
      .get(EMAIL);

    const hashedPassword = await bcrypt.hash(
      PASSWORD,
      12
    );

    if (existingUser) {
      db.prepare(
        `
        UPDATE users
        SET name = ?,
            password = ?,
            role = ?
        WHERE email = ?
        `
      ).run(
        NAME,
        hashedPassword,
        "admin",
        EMAIL
      );

      console.log("=================================");
      console.log("ADMIN ACCOUNT UPDATED");
      console.log("=================================");
    } else {
      const result = db
        .prepare(
          `
          INSERT INTO users
          (name, email, password, role)
          VALUES (?, ?, ?, ?)
          `
        )
        .run(
          NAME,
          EMAIL,
          hashedPassword,
          "admin"
        );

      console.log("=================================");
      console.log("ADMIN ACCOUNT CREATED");
      console.log("=================================");
      console.log("ID:", result.lastInsertRowid);
    }

    console.log("");
    console.log("ADMIN LOGIN:");
    console.log("Email:", EMAIL);
    console.log("Role: admin");
    console.log("=================================");
  } catch (error) {
    console.error(
      "ADMIN CREATION ERROR:",
      error
    );
  }
}

createAdmin();