import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// ============================================================
// CUSTOMER PAGES
// ============================================================

import Home from "./pages/Home";
import Register from "./pages/Register";
import RoleRegister from "./pages/RoleRegister";
import Login from "./pages/Login";
import Search from "./pages/Search";
import QueueDetails from "./pages/QueueDetails";
import MyQueues from "./pages/MyQueues";

// ============================================================
// STAFF PAGES
// ============================================================

import StaffLogin from "./pages/StaffLogin";
import StaffDashboard from "./pages/StaffDashboard";

// ============================================================
// ADMIN PAGES
// ============================================================

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

// ============================================================
// AUTH
// ============================================================

import {
  getCustomer,
  getStaff,
  getAdmin,
} from "./auth";

// ============================================================
// APP
// ============================================================

function App() {
  const [sessionsReady, setSessionsReady] =
    useState(false);

  // ==========================================================
  // INITIAL AUTH SESSION CLEANUP
  // ==========================================================

  useEffect(() => {
    try {
      // --------------------------------------------------------
      // OLD SHARED USER SESSION
      // --------------------------------------------------------

      const oldUser =
        localStorage.getItem("user");

      if (oldUser) {
        try {
          const parsedUser =
            JSON.parse(oldUser);

          if (parsedUser?.id) {
            const role =
              String(
                parsedUser.role || ""
              ).toLowerCase();

            // ----------------------------------------------
            // OLD STAFF SESSION
            // ----------------------------------------------

            if (role === "staff") {
              localStorage.setItem(
                "staffUser",
                JSON.stringify({
                  id: Number(parsedUser.id),
                  name:
                    parsedUser.name || "",
                  email:
                    parsedUser.email || "",
                  role: "staff",
                })
              );
            }

            // ----------------------------------------------
            // OLD ADMIN SESSION
            // ----------------------------------------------

            else if (role === "admin") {
              localStorage.setItem(
                "adminUser",
                JSON.stringify({
                  id: Number(parsedUser.id),
                  name:
                    parsedUser.name || "",
                  email:
                    parsedUser.email || "",
                  role: "admin",
                })
              );
            }

            // ----------------------------------------------
            // OLD CUSTOMER SESSION
            // ----------------------------------------------

            else {
              localStorage.setItem(
                "customerUser",
                JSON.stringify({
                  id: Number(parsedUser.id),
                  name:
                    parsedUser.name || "",
                  email:
                    parsedUser.email || "",
                  role: "customer",
                })
              );
            }
          }
        } catch {
          console.warn(
            "Invalid old user session removed."
          );
        }

        localStorage.removeItem("user");
      }

      // ======================================================
      // REMOVE OLD CUSTOMER SESSION FORMATS
      // ======================================================

      localStorage.removeItem(
        "lifequeue_user"
      );

      localStorage.removeItem(
        "userId"
      );

      localStorage.removeItem(
        "userEmail"
      );

      localStorage.removeItem(
        "userName"
      );

      // ======================================================
      // DO NOT REMOVE:
      //
      // customerUser
      // staffUser
      // adminUser
      //
      // These are the current valid sessions.
      // ======================================================
    } catch (error) {
      console.error(
        "AUTH SESSION INITIALIZATION ERROR:",
        error
      );
    } finally {
      setSessionsReady(true);
    }
  }, []);

  // ==========================================================
  // SESSION LOADING
  // ==========================================================

  if (!sessionsReady) {
    return (
      <div style={loadingPage}>
        <div style={loadingCard}>
          <div style={loadingSpinner}>
            ⏳
          </div>

          <h2>
            Loading LifeQueue
          </h2>

          <p>
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================================
  // ROUTES
  // ==========================================================

  return (
    <BrowserRouter>
      <Routes>

        {/* ====================================================
            CUSTOMER
        ==================================================== */}

        <Route
          path="/"
          element={
            <Home />
          }
        />

        <Route
          path="/register"
          element={
            <Register />
          }
        />

        <Route
          path="/staff-register"
          element={<RoleRegister role="staff" />}
        />

        <Route
          path="/admin-register"
          element={<RoleRegister role="admin" />}
        />

        <Route
          path="/login"
          element={
            <Login />
          }
        />

        <Route
          path="/search"
          element={
            <Search />
          }
        />

        <Route
          path="/queue/:id"
          element={
            <QueueDetails />
          }
        />

        <Route
          path="/my-queues"
          element={
            <CustomerGuard>
              <MyQueues />
            </CustomerGuard>
          }
        />

        {/* ====================================================
            STAFF
        ==================================================== */}

        <Route
          path="/staff-login"
          element={
            <StaffLogin />
          }
        />

        <Route
          path="/staff"
          element={
            <StaffGuard>
              <StaffDashboard />
            </StaffGuard>
          }
        />

        {/* ====================================================
            ADMIN
        ==================================================== */}

        <Route
          path="/admin-login"
          element={
            <AdminLogin />
          }
        />

        <Route
          path="/admin"
          element={
            <AdminGuard>
              <AdminDashboard />
            </AdminGuard>
          }
        />

        {/* ====================================================
            FALLBACK
        ==================================================== */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

// ============================================================
// CUSTOMER GUARD
// ============================================================

function CustomerGuard({ children }) {
  const customer =
    getCustomer();

  // ----------------------------------------------------------
  // CUSTOMER MUST HAVE:
  // id
  // role = customer
  // ----------------------------------------------------------

  if (
    !customer?.id ||
    customer.role !== "customer"
  ) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  return children;
}

// ============================================================
// STAFF GUARD
// ============================================================

function StaffGuard({ children }) {
  const staff =
    getStaff();

  // ----------------------------------------------------------
  // STAFF MUST HAVE:
  // id
  // role = staff
  // ----------------------------------------------------------

  if (
    !staff?.id ||
    staff.role !== "staff"
  ) {
    return (
      <Navigate
        to="/staff-login"
        replace
      />
    );
  }

  return children;
}

// ============================================================
// ADMIN GUARD
// ============================================================

function AdminGuard({ children }) {
  const admin =
    getAdmin();

  // ----------------------------------------------------------
  // ADMIN MUST HAVE:
  // id
  // role = admin
  // ----------------------------------------------------------

  if (
    !admin?.id ||
    admin.role !== "admin"
  ) {
    return (
      <Navigate
        to="/admin-login"
        replace
      />
    );
  }

  return children;
}

// ============================================================
// LOADING PAGE
// ============================================================

const loadingPage = {
  minHeight: "100vh",

  display: "grid",

  placeItems: "center",

  background:
    "#f7f9fc",

  color:
    "#172033",

  fontFamily:
    'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const loadingCard = {
  textAlign: "center",

  padding: "40px",
};

const loadingSpinner = {
  fontSize: "42px",

  marginBottom: "16px",
};

export default App;