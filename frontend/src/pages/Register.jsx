import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ============================================================
  // INPUT CHANGE
  // ============================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // ============================================================
  // CUSTOMER REGISTRATION
  // ============================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!name || !email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    if (name.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/api/register", {
        name,
        email,
        password,
      });

      if (response.data) {
        setSuccess(
          "Customer account created successfully. Redirecting to login..."
        );

        setForm({
          name: "",
          email: "",
          password: "",
        });

        setTimeout(() => {
          navigate("/login");
        }, 1000);
      }
    } catch (errorResponse) {
      console.error(
        "CUSTOMER REGISTRATION ERROR:",
        errorResponse
      );

      if (errorResponse.response) {
        setError(
          errorResponse.response.data?.message ||
            errorResponse.response.data?.error ||
            "Registration failed."
        );
      } else if (errorResponse.request) {
        setError(
          "Unable to connect to the LifeQueue server. Please make sure the backend is running."
        );
      } else {
        setError(
          "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="lifequeue-register-page">

      <div className="lifequeue-register-card">

        {/* ======================================================
            HEADER
           ====================================================== */}

        <div className="register-icon">
          👤
        </div>

        <div className="register-eyebrow">
          LIFEQUEUE
        </div>

        <h1>
          Create an Account
        </h1>

        <p className="register-subtitle">
          Create your LifeQueue account and
          start managing your queue experience.
        </p>

        {/* ======================================================
            REGISTRATION OPTIONS
           ====================================================== */}

        <div className="registration-options">

          {/* CUSTOMER */}

          <div className="registration-option active">

            <div className="option-icon">
              👤
            </div>

            <div className="option-content">
              <strong>
                Customer
              </strong>

              <span>
                Join queues and track your turn
              </span>
            </div>

            <div className="option-check">
              ✓
            </div>

          </div>

          {/* STAFF */}

          <Link
            to="/staff-register"
            className="registration-option staff-option"
          >

            <div className="option-icon">
              👨‍💼
            </div>

            <div className="option-content">
              <strong>
                Staff
              </strong>

              <span>
                Manage queues and serve customers
              </span>
            </div>

            <div className="option-arrow">
              →
            </div>

          </Link>

          {/* ADMIN */}

          <Link
            to="/admin-register"
            className="registration-option admin-option"
          >

            <div className="option-icon">
              🛡️
            </div>

            <div className="option-content">
              <strong>
                Administrator
              </strong>

              <span>
                Manage LifeQueue system
              </span>
            </div>

            <div className="option-arrow">
              →
            </div>

          </Link>

        </div>

        {/* ======================================================
            MESSAGE
           ====================================================== */}

        {error && (
          <div className="register-message register-error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="register-message register-success">
            <span>✅</span>
            <span>{success}</span>
          </div>
        )}

        {/* ======================================================
            CUSTOMER FORM
           ====================================================== */}

        <form onSubmit={handleSubmit}>

          <div className="register-field">

            <label htmlFor="name">
              Full Name
            </label>

            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              disabled={loading}
              required
            />

          </div>

          <div className="register-field">

            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              disabled={loading}
              required
            />

          </div>

          <div className="register-field">

            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              placeholder="Create a password"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              disabled={loading}
              required
            />

          </div>

          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading
              ? "Creating Account..."
              : "Create Customer Account"}
          </button>

        </form>

        {/* ======================================================
            LOGIN LINKS
           ====================================================== */}

        <div className="register-divider">
          <span />
          <b>ALREADY HAVE AN ACCOUNT?</b>
          <span />
        </div>

        <div className="register-login-buttons">

          <Link
            to="/login"
            className="register-login-button customer-login"
          >
            Customer Login
          </Link>

          <Link
            to="/staff-login"
            className="register-login-button staff-login"
          >
            Staff Login
          </Link>

          <Link
            to="/admin-login"
            className="register-login-button admin-login"
          >
            Admin Login
          </Link>

        </div>

      </div>

      {/* ========================================================
          STYLES
         ======================================================== */}

      <style>{`

        .lifequeue-register-page {
          min-height: 100vh;
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 40px 20px;

          box-sizing: border-box;

          background:
            linear-gradient(
              135deg,
              #f8fafc 0%,
              #eef4ff 50%,
              #f8fafc 100%
            );

          font-family:
            Inter,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;

          color: #172033;
        }

        .lifequeue-register-card {
          width: 100%;
          max-width: 600px;

          padding: 42px;

          background: #ffffff;

          border: 1px solid #e2e8f0;

          border-radius: 24px;

          box-shadow:
            0 24px 70px
            rgba(15, 23, 42, 0.10);

          box-sizing: border-box;
        }

        .register-icon {
          width: 64px;
          height: 64px;

          display: grid;
          place-items: center;

          border-radius: 18px;

          background: #e8f0ff;

          font-size: 30px;

          margin-bottom: 22px;
        }

        .register-eyebrow {
          color: #2563eb;

          font-size: 13px;

          font-weight: 900;

          letter-spacing: .15em;

          margin-bottom: 10px;
        }

        .lifequeue-register-card h1 {
          margin: 0;

          color: #172033;

          font-size:
            clamp(34px, 5vw, 48px);

          line-height: 1.08;

          letter-spacing: -.035em;

          font-weight: 900;
        }

        .register-subtitle {
          margin:
            16px
            0
            28px;

          color: #64748b;

          font-size: 16px;

          line-height: 1.65;
        }

        /* ======================================================
           OPTIONS
           ====================================================== */

        .registration-options {
          display: grid;

          gap: 10px;

          margin-bottom: 26px;
        }

        .registration-option {
          width: 100%;

          min-height: 72px;

          display: flex;
          align-items: center;

          gap: 14px;

          padding: 12px 14px;

          box-sizing: border-box;

          border-radius: 14px;

          border:
            1px solid
            #e2e8f0;

          background: #f8fafc;

          text-decoration: none;

          color: #172033;

          transition:
            transform .15s ease,
            border-color .15s ease,
            background .15s ease;
        }

        .registration-option:hover {
          transform: translateY(-1px);

          border-color: #93c5fd;

          background: #f0f6ff;
        }

        .registration-option.active {
          border-color: #93c5fd;

          background: #eff6ff;

          cursor: default;
        }

        .option-icon {
          width: 44px;
          height: 44px;

          flex-shrink: 0;

          display: grid;
          place-items: center;

          border-radius: 12px;

          background: #ffffff;

          font-size: 21px;

          border: 1px solid #e2e8f0;
        }

        .option-content {
          flex: 1;

          display: flex;

          flex-direction: column;

          gap: 4px;
        }

        .option-content strong {
          font-size: 15px;

          font-weight: 900;
        }

        .option-content span {
          color: #64748b;

          font-size: 13px;

          line-height: 1.4;
        }

        .option-check {
          width: 26px;
          height: 26px;

          display: grid;
          place-items: center;

          border-radius: 50%;

          background: #2563eb;

          color: #ffffff;

          font-size: 13px;

          font-weight: 900;
        }

        .option-arrow {
          color: #64748b;

          font-size: 22px;

          font-weight: 700;
        }

        /* ======================================================
           MESSAGES
           ====================================================== */

        .register-message {
          display: flex;

          align-items: flex-start;

          gap: 10px;

          margin-bottom: 20px;

          padding: 13px 15px;

          border-radius: 12px;

          font-size: 14px;

          font-weight: 700;

          line-height: 1.5;
        }

        .register-error {
          background: #fff1f2;

          border: 1px solid #fecdd3;

          color: #be123c;
        }

        .register-success {
          background: #ecfdf5;

          border: 1px solid #a7f3d0;

          color: #047857;
        }

        /* ======================================================
           FORM
           ====================================================== */

        .register-field {
          margin-bottom: 20px;
        }

        .register-field label {
          display: block;

          margin-bottom: 8px;

          color: #172033;

          font-size: 14px;

          font-weight: 800;
        }

        .register-field input {
          width: 100%;

          height: 56px;

          box-sizing: border-box;

          padding:
            0
            16px;

          border:
            1px solid
            #dbe3ef;

          border-radius: 12px;

          background: #ffffff;

          color: #172033;

          font-size: 16px;

          outline: none;

          transition:
            border-color .2s ease,
            box-shadow .2s ease;
        }

        .register-field input::placeholder {
          color: #94a3b8;
        }

        .register-field input:focus {
          border-color: #2563eb;

          box-shadow:
            0 0 0 4px
            rgba(37, 99, 235, .10);
        }

        .register-field input:disabled {
          opacity: .6;
        }

        .register-button {
          width: 100%;

          height: 58px;

          border: none;

          border-radius: 12px;

          background: #2563eb;

          color: #ffffff;

          font-size: 16px;

          font-weight: 900;

          cursor: pointer;

          box-shadow:
            0 10px 24px
            rgba(37, 99, 235, .20);

          transition:
            transform .15s ease,
            opacity .15s ease;
        }

        .register-button:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .register-button:disabled {
          opacity: .65;

          cursor: not-allowed;
        }

        /* ======================================================
           LOGIN SECTION
           ====================================================== */

        .register-divider {
          display: flex;

          align-items: center;

          gap: 12px;

          margin:
            30px
            0
            20px;
        }

        .register-divider span {
          flex: 1;

          height: 1px;

          background: #e2e8f0;
        }

        .register-divider b {
          color: #94a3b8;

          font-size: 10px;

          letter-spacing: .08em;

          white-space: nowrap;
        }

        .register-login-buttons {
          display: grid;

          grid-template-columns:
            repeat(3, 1fr);

          gap: 10px;
        }

        .register-login-button {
          min-height: 48px;

          display: grid;

          place-items: center;

          padding: 8px;

          box-sizing: border-box;

          border-radius: 10px;

          text-decoration: none;

          font-size: 13px;

          font-weight: 800;

          text-align: center;

          border: 1px solid #dbe3ef;

          background: #ffffff;

          color: #172033;

          transition:
            background .15s ease,
            transform .15s ease;
        }

        .register-login-button:hover {
          transform: translateY(-1px);

          background: #f8fafc;
        }

        .staff-login {
          color: #2563eb;
        }

        .admin-login {
          color: #7c3aed;
        }

        /* ======================================================
           DARK MODE
           ====================================================== */

        body.dark .lifequeue-register-page,
        html.dark .lifequeue-register-page,
        [data-theme="dark"] .lifequeue-register-page {
          background:
            linear-gradient(
              135deg,
              #080b10,
              #111827,
              #080b10
            );

          color: #f8fafc;
        }

        body.dark .lifequeue-register-card,
        html.dark .lifequeue-register-card,
        [data-theme="dark"] .lifequeue-register-card {
          background: #151922;

          border-color: #334155;

          box-shadow:
            0 24px 70px
            rgba(0, 0, 0, .35);
        }

        body.dark .lifequeue-register-card h1,
        html.dark .lifequeue-register-card h1,
        [data-theme="dark"] .lifequeue-register-card h1 {
          color: #f8fafc;
        }

        body.dark .register-subtitle,
        html.dark .register-subtitle,
        [data-theme="dark"] .register-subtitle {
          color: #94a3b8;
        }

        body.dark .registration-option,
        html.dark .registration-option,
        [data-theme="dark"] .registration-option {
          background: #202938;

          border-color: #334155;

          color: #f8fafc;
        }

        body.dark .registration-option:hover,
        html.dark .registration-option:hover,
        [data-theme="dark"] .registration-option:hover {
          background: #273449;

          border-color: #3b82f6;
        }

        body.dark .registration-option.active,
        html.dark .registration-option.active,
        [data-theme="dark"] .registration-option.active {
          background: #172d4f;

          border-color: #3b82f6;
        }

        body.dark .option-icon,
        html.dark .option-icon,
        [data-theme="dark"] .option-icon {
          background: #151922;

          border-color: #334155;
        }

        body.dark .option-content span,
        html.dark .option-content span,
        [data-theme="dark"] .option-content span {
          color: #94a3b8;
        }

        body.dark .register-field label,
        html.dark .register-field label,
        [data-theme="dark"] .register-field label {
          color: #f8fafc;
        }

        body.dark .register-field input,
        html.dark .register-field input,
        [data-theme="dark"] .register-field input {
          background: #202938;

          border-color: #334155;

          color: #f8fafc;
        }

        body.dark .register-field input::placeholder,
        html.dark .register-field input::placeholder,
        [data-theme="dark"] .register-field input::placeholder {
          color: #64748b;
        }

        body.dark .register-divider span,
        html.dark .register-divider span,
        [data-theme="dark"] .register-divider span {
          background: #334155;
        }

        body.dark .register-login-button,
        html.dark .register-login-button,
        [data-theme="dark"] .register-login-button {
          background: #202938;

          border-color: #334155;

          color: #e2e8f0;
        }

        /* ======================================================
           MOBILE
           ====================================================== */

        @media (max-width: 600px) {

          .lifequeue-register-page {
            padding: 20px 14px;
          }

          .lifequeue-register-card {
            padding: 28px 20px;
            border-radius: 20px;
          }

          .lifequeue-register-card h1 {
            font-size: 34px;
          }

          .register-login-buttons {
            grid-template-columns: 1fr;
          }

        }

      `}</style>
    </div>
  );
}

export default Register;