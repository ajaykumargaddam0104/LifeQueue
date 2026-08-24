import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import API from "../api";
import { saveAdmin } from "../auth";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    const cleanEmail =
      email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError(
        "Please enter your email and password."
      );

      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API}/api/admin-login`,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            email: cleanEmail,
            password,
          }),
        }
      );

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(
          data?.message ||
            "Invalid admin email or password."
        );
      }

      if (!data?.user?.id) {
        throw new Error(
          "Admin login succeeded, but administrator information was not returned."
        );
      }

      if (
        data.user.role !== "admin"
      ) {
        throw new Error(
          "This account is not an administrator account."
        );
      }

      saveAdmin(data.user, data.token);

      console.log(
        "ADMIN LOGIN SUCCESS:",
        data.user
      );

      navigate("/admin", {
        replace: true,
      });
    } catch (error) {
      console.error(
        "ADMIN LOGIN ERROR:",
        error
      );

      setError(
        error?.message ||
          "Unable to login as administrator."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={page}>
      <div style={card}>

        <div style={logo}>
          LQ
        </div>

        <div style={eyebrow}>
          LIFEQUEUE ADMINISTRATION
        </div>

        <h1 style={title}>
          Admin Login
        </h1>

        <p style={description}>
          Login to monitor and manage the
          complete LifeQueue system.
        </p>

        {error && (
          <div style={errorBox}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <label style={label}>
            Admin Email
          </label>

          <input
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(
                event.target.value
              );
              setError("");
            }}
            placeholder="admin@gmail.com"
            autoComplete="email"
            disabled={loading}
            required
            style={input}
          />

          <label style={label}>
            Password
          </label>

          <input
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(
                event.target.value
              );
              setError("");
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={loading}
            required
            style={input}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              ...button,
              opacity:
                loading ? 0.65 : 1,
            }}
          >
            {loading
              ? "Logging in..."
              : "Admin Login"}
          </button>
        </form>

        <div style={divider} />

        <p style={footer}>
          Customer?
          {" "}
          <Link
            to="/login"
            style={blueLink}
          >
            Customer Login
          </Link>
        </p>

        <p style={footer}>
          Staff?
          {" "}
          <Link
            to="/staff-login"
            style={blueLink}
          >
            Staff Login
          </Link>
        </p>

        <p style={footer}>
          <Link
            to="/"
            style={mutedLink}
          >
            ← Back to LifeQueue
          </Link>
        </p>

      </div>
    </div>
  );
}

const page = {
  minHeight: "100vh",
  display: "grid",
  placeItems: "center",
  padding: "30px",
  background:
    "linear-gradient(135deg, #f5f3ff, #f8fafc)",
  fontFamily:
    'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const card = {
  width: "100%",
  maxWidth: "480px",
  padding: "42px",
  borderRadius: "24px",
  background: "#ffffff",
  boxShadow:
    "0 25px 70px rgba(15, 23, 42, 0.12)",
};

const logo = {
  width: "58px",
  height: "58px",
  borderRadius: "16px",
  display: "grid",
  placeItems: "center",
  background: "#7c3aed",
  color: "#ffffff",
  fontWeight: 900,
  fontSize: "18px",
  marginBottom: "24px",
};

const eyebrow = {
  color: "#7c3aed",
  fontWeight: 900,
  fontSize: "13px",
  letterSpacing: ".1em",
  marginBottom: "10px",
};

const title = {
  margin: 0,
  fontSize: "42px",
  color: "#172033",
  fontWeight: 900,
};

const description = {
  color: "#64748b",
  lineHeight: 1.6,
  margin:
    "14px 0 30px",
};

const label = {
  display: "block",
  color: "#172033",
  fontWeight: 800,
  marginBottom: "9px",
};

const input = {
  width: "100%",
  height: "56px",
  boxSizing: "border-box",
  border: "1px solid #d6dce8",
  borderRadius: "12px",
  padding: "0 16px",
  fontSize: "16px",
  marginBottom: "22px",
  outline: "none",
  color: "#172033",
  background: "#ffffff",
};

const button = {
  width: "100%",
  height: "56px",
  border: "none",
  borderRadius: "12px",
  background: "#7c3aed",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: 900,
  cursor: "pointer",
};

const errorBox = {
  padding: "13px 15px",
  marginBottom: "22px",
  borderRadius: "10px",
  background: "#fef2f2",
  border: "1px solid #fecaca",
  color: "#b91c1c",
};

const divider = {
  height: "1px",
  background: "#e5e7eb",
  margin: "28px 0 20px",
};

const footer = {
  textAlign: "center",
  color: "#64748b",
  fontSize: "14px",
  margin: "13px 0",
};

const blueLink = {
  color: "#2563eb",
  fontWeight: 800,
  textDecoration: "none",
};

const mutedLink = {
  color: "#64748b",
  fontWeight: 700,
  textDecoration: "none",
};

export default AdminLogin;