// ============================================================
// LIFEQUEUE API CLIENT
// ============================================================

import { getAuthHeaders } from "./auth";

// ============================================================
// BASE URL
// ============================================================
//
// Local development:
//   VITE_API_URL=http://localhost:5000
//
// Production:
//   https://lifequeue.onrender.com
//
// If VITE_API_URL is not configured on Vercel,
// the Render backend will be used automatically.
// ============================================================

const BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://lifequeue.onrender.com"
).replace(/\/+$/, "");

// ============================================================
// BUILD URL
// ============================================================

function buildUrl(path = "") {
  const value = String(path || "").trim();

  if (!value) {
    return BASE_URL;
  }

  // Already a complete URL
  if (
    value.startsWith("http://") ||
    value.startsWith("https://")
  ) {
    return value;
  }

  // Remove leading slashes
  let cleanPath = value.replace(/^\/+/, "");

  // Add /api automatically
  if (!cleanPath.startsWith("api/")) {
    cleanPath = `api/${cleanPath}`;
  }

  return `${BASE_URL}/${cleanPath}`;
}

// ============================================================
// RESPONSE HANDLER
// ============================================================

async function handleResponse(response) {
  let data;

  const contentType =
    response.headers.get("content-type") || "";

  try {
    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();

      data = text
        ? { message: text }
        : null;
    }
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`;

    const error = new Error(message);

    error.status = response.status;

    error.response = {
      status: response.status,
      data,
    };

    throw error;
  }

  return {
    data,
    status: response.status,
    ok: true,
  };
}

// ============================================================
// REQUEST ROLE
// ============================================================

function getRequestRole(path) {
  const value = String(path || "");

  if (value.includes("/admin")) {
    return "admin";
  }

  if (
    value.includes("/staff") ||
    value.includes("/entries")
  ) {
    return "staff";
  }

  return "customer";
}

// ============================================================
// GET
// ============================================================

async function get(path, options = {}) {
  const response = await fetch(buildUrl(path), {
    ...options,
    method: "GET",

    headers: {
      Accept: "application/json",
      ...getAuthHeaders(getRequestRole(path)),
      ...(options.headers || {}),
    },

    credentials: "include",
  });

  return handleResponse(response);
}

// ============================================================
// POST
// ============================================================

async function post(path, body = {}, options = {}) {
  const response = await fetch(buildUrl(path), {
    ...options,
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(getRequestRole(path)),
      ...(options.headers || {}),
    },

    credentials: "include",

    body: JSON.stringify(body),
  });

  return handleResponse(response);
}

// ============================================================
// PUT
// ============================================================

async function put(path, body = {}, options = {}) {
  const response = await fetch(buildUrl(path), {
    ...options,
    method: "PUT",

    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(getRequestRole(path)),
      ...(options.headers || {}),
    },

    credentials: "include",

    body: JSON.stringify(body),
  });

  return handleResponse(response);
}

// ============================================================
// PATCH
// ============================================================

async function patch(path, body = {}, options = {}) {
  const response = await fetch(buildUrl(path), {
    ...options,
    method: "PATCH",

    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(getRequestRole(path)),
      ...(options.headers || {}),
    },

    credentials: "include",

    body: JSON.stringify(body),
  });

  return handleResponse(response);
}

// ============================================================
// DELETE
// ============================================================

async function del(path, options = {}) {
  const response = await fetch(buildUrl(path), {
    ...options,
    method: "DELETE",

    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...getAuthHeaders(getRequestRole(path)),
      ...(options.headers || {}),
    },

    credentials: "include",
  });

  return handleResponse(response);
}

// ============================================================
// COMPATIBLE API OBJECT
// ============================================================

const API = new String(BASE_URL);

API.get = get;
API.post = post;
API.put = put;
API.patch = patch;
API.delete = del;

API.baseURL = BASE_URL;

// ============================================================
// EXPORT
// ============================================================

export { API };

export default API;