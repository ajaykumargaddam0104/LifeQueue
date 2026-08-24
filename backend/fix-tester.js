const bcrypt = require("bcrypt");
const db = require("./database");

async function fixTester() {
  const email = "tester@gmail.com";

  // ==========================================
  // SET THE PASSWORD YOU WANT
  // ==========================================

  const password = "tester123";

  // ==========================================
  // CHECK EXISTING ACCOUNT
  // ==========================================

  const existingUser = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE LOWER(TRIM(email)) = ?
    `)
    .get(email);

  // ==========================================
  // HASH PASSWORD
  // ==========================================

  const hashedPassword =
    await bcrypt.hash(password, 12);

  // ==========================================
  // CREATE OR UPDATE CUSTOMER
  // ==========================================

  if (existingUser) {
    db.prepare(`
      UPDATE users
      SET
        name = ?,
        email = ?,
        password = ?,
        role = 'customer'
      WHERE id = ?
    `).run(
      "Tester",
      email,
      hashedPassword,
      existingUser.id
    );

    console.log("");
    console.log("==========================================");
    console.log("   TESTER ACCOUNT UPDATED");
    console.log("==========================================");
    console.log(`ID       : ${existingUser.id}`);
    console.log("Name     : Tester");
    console.log(`Email    : ${email}`);
    console.log("Role     : customer");
    console.log(`Password : ${password}`);
    console.log("==========================================");
  } else {
    const result = db.prepare(`
      INSERT INTO users
      (
        name,
        email,
        password,
        role
      )
      VALUES (?, ?, ?, 'customer')
    `).run(
      "Tester",
      email,
      hashedPassword
    );

    console.log("");
    console.log("==========================================");
    console.log("   TESTER ACCOUNT CREATED");
    console.log("==========================================");
    console.log(
      `ID       : ${Number(result.lastInsertRowid)}`
    );
    console.log("Name     : Tester");
    console.log(`Email    : ${email}`);
    console.log("Role     : customer");
    console.log(`Password : ${password}`);
    console.log("==========================================");
  }

  // ==========================================
  // VERIFY ACCOUNT
  // ==========================================

  const verifyUser = db
    .prepare(`
      SELECT
        id,
        name,
        email,
        password,
        role
      FROM users
      WHERE LOWER(TRIM(email)) = ?
    `)
    .get(email);

  const passwordWorks =
    await bcrypt.compare(
      password,
      verifyUser.password
    );

  console.log("");
  console.log("DATABASE VERIFICATION");
  console.log("------------------------------------------");
  console.log("User found :", !!verifyUser);
  console.log(
    "Password OK:",
    passwordWorks
  );
  console.log(
    "Role       :",
    verifyUser.role
  );
  console.log("------------------------------------------");

  db.close();
}

fixTester().catch((error) => {
  console.error("");
  console.error("FIX TESTER ERROR:");
  console.error(error);
  process.exit(1);
});