// ============================================================
// LIFEQUEUE AUTHENTICATION STORAGE
// ============================================================
//
// Separate sessions:
//
// customerUser
// staffUser
// adminUser
//
// NEVER use one shared "user" key for all three roles.
// ============================================================

export const CUSTOMER_KEY = "customerUser";
export const STAFF_KEY = "staffUser";
export const ADMIN_KEY = "adminUser";
export const TOKEN_KEY = "lifequeue_token";

export function getAuthHeaders(role) {
  const sessionKey =
    role === "admin"
      ? ADMIN_KEY
      : role === "staff"
        ? STAFF_KEY
        : CUSTOMER_KEY;

  let token;

  try {
    const session = JSON.parse(
      localStorage.getItem(sessionKey) || "null"
    );
    token = session?.token || null;
  } catch {
    return {};
  }

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
}

// ============================================================
// SAFE JSON PARSER
// ============================================================

function readSession(key) {
  try {
    const value = localStorage.getItem(key);

    if (!value) {
      return null;
    }

    const parsed = JSON.parse(value);

    if (!parsed || !parsed.id) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

// ============================================================
// REMOVE OLD CUSTOMER KEYS
// ============================================================

function clearOldCustomerKeys() {
  localStorage.removeItem("lifequeue_user");
  localStorage.removeItem("userId");
  localStorage.removeItem("userEmail");
  localStorage.removeItem("userName");
}

// ============================================================
// LEGACY SHARED USER MIGRATION
// ============================================================

export function clearLegacyUser() {
  localStorage.removeItem("user");
}

function migrateLegacyCustomer() {
  const oldLifeQueueUser =
    localStorage.getItem("lifequeue_user");

  if (oldLifeQueueUser) {
    try {
      const user = JSON.parse(oldLifeQueueUser);

      if (
        user?.id &&
        user?.role !== "staff" &&
        user?.role !== "admin"
      ) {
        const customer = {
          ...user,
          role: "customer",
        };

        localStorage.setItem(
          CUSTOMER_KEY,
          JSON.stringify(customer)
        );

        clearOldCustomerKeys();

        return customer;
      }
    } catch {
      clearOldCustomerKeys();
    }
  }

  const legacyUser =
    localStorage.getItem("user");

  if (legacyUser) {
    try {
      const user = JSON.parse(legacyUser);

      if (
        user?.id &&
        user?.role !== "staff" &&
        user?.role !== "admin"
      ) {
        const customer = {
          ...user,
          role: "customer",
        };

        localStorage.setItem(
          CUSTOMER_KEY,
          JSON.stringify(customer)
        );

        localStorage.removeItem("user");

        return customer;
      }
    } catch {
      localStorage.removeItem("user");
    }
  }

  return null;
}

// ============================================================
// GET CUSTOMER
// ============================================================

export function getCustomer() {
  const customer = readSession(
    CUSTOMER_KEY
  );

  if (
    customer &&
    customer.role === "customer"
  ) {
    return customer;
  }

  return migrateLegacyCustomer();
}

// ============================================================
// GET STAFF
// ============================================================

export function getStaff() {
  const staff = readSession(
    STAFF_KEY
  );

  if (
    staff &&
    staff.role === "staff"
  ) {
    return staff;
  }

  return null;
}

// ============================================================
// GET ADMIN
// ============================================================

export function getAdmin() {
  const admin = readSession(
    ADMIN_KEY
  );

  if (
    admin &&
    admin.role === "admin"
  ) {
    return admin;
  }

  return null;
}

// ============================================================
// SAVE CUSTOMER
// ============================================================

export function saveCustomer(user, token) {
  if (!user?.id) {
    throw new Error(
      "Cannot save customer session without user ID."
    );
  }

  const customer = {
    id: Number(user.id),
    name: user.name || "",
    email: user.email || "",
    role: "customer",
    ...(token ? { token } : {}),
  };

  // Remove old broken customer session format.
  clearOldCustomerKeys();

  // Remove old shared key.
  clearLegacyUser();

  // Save correct customer session.
  localStorage.setItem(
    CUSTOMER_KEY,
    JSON.stringify(customer)
  );

  localStorage.removeItem(TOKEN_KEY);

  return customer;
}

// ============================================================
// SAVE STAFF
// ============================================================

export function saveStaff(user, token) {
  if (!user?.id) {
    throw new Error(
      "Cannot save staff session without user ID."
    );
  }

  const staff = {
    id: Number(user.id),
    name: user.name || "",
    email: user.email || "",
    role: "staff",
    ...(token ? { token } : {}),
  };

  clearLegacyUser();

  localStorage.setItem(
    STAFF_KEY,
    JSON.stringify(staff)
  );

  localStorage.removeItem(TOKEN_KEY);

  return staff;
}

// ============================================================
// SAVE ADMIN
// ============================================================

export function saveAdmin(user, token) {
  if (!user?.id) {
    throw new Error(
      "Cannot save admin session without user ID."
    );
  }

  const admin = {
    id: Number(user.id),
    name: user.name || "",
    email: user.email || "",
    role: "admin",
    ...(token ? { token } : {}),
  };

  clearLegacyUser();

  localStorage.setItem(
    ADMIN_KEY,
    JSON.stringify(admin)
  );

  localStorage.removeItem(TOKEN_KEY);

  return admin;
}

// ============================================================
// LOGOUT CUSTOMER
// ============================================================

export function logoutCustomer() {
  localStorage.removeItem(
    CUSTOMER_KEY
  );

  clearOldCustomerKeys();
  localStorage.removeItem(TOKEN_KEY);
}

// ============================================================
// LOGOUT STAFF
// ============================================================

export function logoutStaff() {
  localStorage.removeItem(
    STAFF_KEY
  );
  localStorage.removeItem(TOKEN_KEY);
}

// ============================================================
// LOGOUT ADMIN
// ============================================================

export function logoutAdmin() {
  localStorage.removeItem(
    ADMIN_KEY
  );
  localStorage.removeItem(TOKEN_KEY);
}