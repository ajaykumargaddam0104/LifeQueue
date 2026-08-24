const bcrypt = require("bcrypt");
const db = require("./database");

console.log("==========================================");
console.log("       LIFEQUEUE TEST ACCOUNTS");
console.log("==========================================");

const accounts = [
  {
    name: "Tester",
    email: "tester@gmail.com",
    password: process.env.TEST_CUSTOMER_PASSWORD,
    role: "customer",
  },
  {
    name: "Staff",
    email: "staff@gmail.com",
    password: process.env.TEST_STAFF_PASSWORD,
    role: "staff",
  },
  {
    name: "Admin",
    email: "admin@gmail.com",
    password: process.env.TEST_ADMIN_PASSWORD,
    role: "admin",
  },
];

if (accounts.some((account) => !account.password)) {
  throw new Error(
    "TEST_CUSTOMER_PASSWORD, TEST_STAFF_PASSWORD, and TEST_ADMIN_PASSWORD must be set"
  );
}

const findUser = db.prepare(`
  SELECT id, name, email, role
  FROM users
  WHERE email = ?
`);

const insertUser = db.prepare(`
  INSERT INTO users
  (
    name,
    email,
    password,
    role
  )
  VALUES (?, ?, ?, ?)
`);

const updateUser = db.prepare(`
  UPDATE users
  SET
    name = ?,
    password = ?,
    role = ?
  WHERE email = ?
`);

const createAccounts = db.transaction(() => {
  for (const account of accounts) {
    const email =
      account.email.trim().toLowerCase();

    const passwordHash =
      bcrypt.hashSync(
        account.password,
        10
      );

    const existing =
      findUser.get(email);

    if (existing) {
      updateUser.run(
        account.name,
        passwordHash,
        account.role,
        email
      );

      console.log(
        `UPDATED: ${email} (${account.role})`
      );
    } else {
      insertUser.run(
        account.name,
        email,
        passwordHash,
        account.role
      );

      console.log(
        `CREATED: ${email} (${account.role})`
      );
    }
  }
});

try {
  createAccounts();

  console.log("");
  console.log("==========================================");
  console.log("       TEST ACCOUNTS READY");
  console.log("==========================================");

  console.log("");
  console.log("CUSTOMER LOGIN");
  console.log("------------------------------------------");
  console.log("Email    : tester@gmail.com");
  console.log("Role     : customer");

  console.log("");
  console.log("STAFF LOGIN");
  console.log("------------------------------------------");
  console.log("Email    : staff@gmail.com");
  console.log("Role     : staff");

  console.log("");
  console.log("ADMIN LOGIN");
  console.log("------------------------------------------");
  console.log("Email    : admin@gmail.com");
  console.log("Role     : admin");

  console.log("");
  console.log("==========================================");

} catch (error) {
  console.error("");
  console.error(
    "FAILED TO CREATE TEST ACCOUNTS:"
  );
  console.error(error);
  process.exit(1);
} finally {
  db.close();
}