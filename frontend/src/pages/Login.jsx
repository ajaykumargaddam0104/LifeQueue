import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import API from "../api";
import { saveCustomer } from "../auth";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/login", {
        email: cleanEmail,
        password,
      });

      const user = response.data?.user;

      if (!user?.id) {
        throw new Error(
          "Login succeeded, but customer information was not returned."
        );
      }

      if (user.role !== "customer") {
        throw new Error(
          "This account is not a customer account."
        );
      }

      // Save the complete customer session.
      saveCustomer({
        id: Number(user.id),
        name: user.name,
        email: user.email,
        role: "customer",
      }, response.data?.token);

      console.log("CUSTOMER LOGIN SUCCESS:", user);

      navigate("/", {
        replace: true,
      });
    } catch (err) {
      console.error("CUSTOMER LOGIN ERROR:", err);

      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Invalid customer email or password.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lifequeue-login-page">
      {/* LEFT BRAND SECTION */}
      <section className="lifequeue-login-brand">
        <div className="lifequeue-login-glow glow-one" />
        <div className="lifequeue-login-glow glow-two" />

        <div className="lifequeue-brand-content">
          <div className="brand-logo">
            LQ
          </div>

          <div className="brand-small">
            LIFEQUEUE
          </div>

          <h2>
            Smart queues.
            <br />
            Less waiting.
          </h2>

          <p>
            Join queues digitally, track your
            position and know exactly when
            your turn is coming.
          </p>

          <div className="brand-features">
            <div>
              <span>✓</span>
              Join queues online
            </div>

            <div>
              <span>✓</span>
              Track your position
            </div>

            <div>
              <span>✓</span>
              Save your time
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT LOGIN SECTION */}
      <section className="lifequeue-login-panel">
        <div className="lifequeue-login-card">

          <div className="login-icon">
            🔐
          </div>

          <div className="login-eyebrow">
            WELCOME BACK
          </div>

          <h1>
            Login to LifeQueue
          </h1>

          <p className="login-description">
            Login to manage your queues,
            appointments and track your turn.
          </p>

          {error && (
            <div className="login-error">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="Enter your email"
              autoComplete="email"
              disabled={loading}
              required
            />

            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={loading}
              required
            />

            <button
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Logging in..."
                : "Login"}
            </button>
          </form>

          <p className="login-footer">
            Don't have an account?{" "}
            <Link to="/register">
              Create an account
            </Link>
          </p>

          <div className="login-divider">
            <span />
            <b>OR</b>
            <span />
          </div>

          <p className="login-footer staff-footer">
            Are you staff?{" "}
            <Link
              to="/staff-login"
              className="staff-link"
            >
              Staff Login
            </Link>
          </p>

        </div>
      </section>

      <style>{`
        /* =====================================================
           LIFEQUEUE LOGIN PAGE
           ===================================================== */

        .lifequeue-login-page {
          min-height: 100vh;
          width: 100%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: var(--bg, #f7f9fc);
          color: var(--text, #172033);
          font-family:
            Inter,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }

        /* =====================================================
           LEFT SIDE
           ===================================================== */

        .lifequeue-login-brand {
          position: relative;
          min-height: 100vh;
          overflow: hidden;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 60px;

          background:
            linear-gradient(
              135deg,
              #0f172a 0%,
              #172554 48%,
              #1e3a8a 100%
            );

          color: white;
        }

        .lifequeue-login-glow {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(80px);
        }

        .glow-one {
          width: 380px;
          height: 380px;
          top: 10%;
          left: 10%;
          background: rgba(96, 165, 250, 0.16);
        }

        .glow-two {
          width: 320px;
          height: 320px;
          right: 5%;
          bottom: 5%;
          background: rgba(168, 85, 247, 0.14);
        }

        .lifequeue-brand-content {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 540px;
        }

        .brand-logo {
          width: 70px;
          height: 70px;

          display: grid;
          place-items: center;

          border-radius: 20px;

          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.18);

          font-size: 24px;
          font-weight: 900;

          margin-bottom: 28px;

          backdrop-filter: blur(12px);
        }

        .brand-small {
          font-size: 14px;
          font-weight: 900;
          letter-spacing: 0.18em;
          color: #93c5fd;
          margin-bottom: 18px;
        }

        .lifequeue-brand-content h2 {
          margin: 0;
          font-size: clamp(42px, 5vw, 68px);
          line-height: 1.03;
          letter-spacing: -0.04em;
          font-weight: 900;
        }

        .lifequeue-brand-content > p {
          margin: 28px 0 34px;
          max-width: 500px;

          color: #cbd5e1;

          font-size: 18px;
          line-height: 1.7;
        }

        .brand-features {
          display: grid;
          gap: 14px;

          color: #e2e8f0;
          font-size: 16px;
          font-weight: 700;
        }

        .brand-features div {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .brand-features span {
          width: 26px;
          height: 26px;

          display: grid;
          place-items: center;

          border-radius: 50%;

          background: rgba(96, 165, 250, 0.18);
          color: #93c5fd;

          font-size: 14px;
        }

        /* =====================================================
           RIGHT SIDE
           ===================================================== */

        .lifequeue-login-panel {
          min-height: 100vh;

          display: flex;
          align-items: center;
          justify-content: center;

          padding:
            50px
            clamp(24px, 6vw, 80px);

          background: var(--surface, #ffffff);
        }

        .lifequeue-login-card {
          width: 100%;
          max-width: 540px;
        }

        .login-icon {
          width: 70px;
          height: 70px;

          display: grid;
          place-items: center;

          border-radius: 20px;

          background: var(--primary-soft, #e8f0ff);

          font-size: 32px;

          margin-bottom: 28px;
        }

        .login-eyebrow {
          color: var(--primary, #2563eb);

          font-size: 14px;
          font-weight: 900;

          letter-spacing: 0.14em;

          margin-bottom: 12px;
        }

        .lifequeue-login-card h1 {
          margin: 0;

          color: var(--text, #172033);

          font-size: clamp(36px, 4vw, 52px);
          line-height: 1.08;

          font-weight: 900;
          letter-spacing: -0.035em;
        }

        .login-description {
          margin:
            18px
            0
            34px;

          color: var(--muted, #64748b);

          font-size: 17px;
          line-height: 1.65;
        }

        /* =====================================================
           ERROR
           ===================================================== */

        .login-error {
          display: flex;
          align-items: flex-start;
          gap: 10px;

          margin-bottom: 22px;
          padding: 14px 16px;

          border-radius: 12px;

          background: var(
            --danger-soft,
            #fff1f2
          );

          border: 1px solid var(
            --danger-border,
            #fecdd3
          );

          color: var(
            --danger-text,
            #be123c
          );

          font-size: 14px;
          font-weight: 700;

          line-height: 1.5;
        }

        /* =====================================================
           FORM
           ===================================================== */

        .lifequeue-login-card form {
          width: 100%;
        }

        .lifequeue-login-card label {
          display: block;

          margin-bottom: 9px;

          color: var(--text, #172033);

          font-size: 15px;
          font-weight: 800;
        }

        .lifequeue-login-card input {
          width: 100%;
          height: 58px;

          box-sizing: border-box;

          margin-bottom: 22px;

          padding:
            0
            16px;

          border:
            1px solid
            var(--border, #dbe3ef);

          border-radius: 12px;

          background:
            var(--input-bg, #ffffff);

          color:
            var(--text, #172033);

          font-size: 16px;

          outline: none;

          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }

        .lifequeue-login-card input::placeholder {
          color:
            var(--placeholder, #94a3b8);
        }

        .lifequeue-login-card input:focus {
          border-color:
            var(--primary, #2563eb);

          box-shadow:
            0 0 0 4px
            var(--primary-ring, rgba(37, 99, 235, 0.12));
        }

        .lifequeue-login-card input:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .lifequeue-login-card button {
          width: 100%;
          height: 58px;

          border: none;
          border-radius: 12px;

          background:
            var(--primary, #2563eb);

          color: white;

          font-size: 16px;
          font-weight: 900;

          cursor: pointer;

          box-shadow:
            0 10px 24px
            rgba(37, 99, 235, 0.20);

          transition:
            transform 0.15s ease,
            opacity 0.15s ease,
            box-shadow 0.15s ease;
        }

        .lifequeue-login-card button:hover:not(:disabled) {
          transform: translateY(-1px);

          box-shadow:
            0 14px 28px
            rgba(37, 99, 235, 0.25);
        }

        .lifequeue-login-card button:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        /* =====================================================
           FOOTER
           ===================================================== */

        .login-footer {
          margin:
            22px
            0
            0;

          text-align: center;

          color:
            var(--muted, #64748b);

          font-size: 15px;
        }

        .login-footer a {
          color:
            var(--primary, #2563eb);

          font-weight: 800;

          text-decoration: none;
        }

        .login-footer a:hover {
          text-decoration: underline;
        }

        .login-divider {
          display: flex;
          align-items: center;
          gap: 14px;

          margin:
            24px
            0
            18px;
        }

        .login-divider span {
          flex: 1;
          height: 1px;

          background:
            var(--border, #dbe3ef);
        }

        .login-divider b {
          color:
            var(--muted, #64748b);

          font-size: 11px;
          letter-spacing: 0.1em;
        }

        .staff-footer {
          margin-top: 0;
        }

        .staff-link {
          color:
            var(--staff-link, #7c3aed) !important;
        }

        /* =====================================================
           DARK MODE
           Works with common LifeQueue theme variables/classes.
           ===================================================== */

        body.dark .lifequeue-login-panel,
        html.dark .lifequeue-login-panel,
        [data-theme="dark"] .lifequeue-login-panel {
          --surface: #151922;
          --text: #f8fafc;
          --muted: #94a3b8;
          --border: #334155;
          --input-bg: #202938;
          --placeholder: #64748b;
          --primary: #3b82f6;
          --primary-soft: #172d78;
          --primary-ring: rgba(59, 130, 246, 0.18);
          --danger-soft: #3b1d24;
          --danger-border: #8b3948;
          --danger-text: #fecaca;
          --staff-link: #c084fc;
        }

        body.dark .lifequeue-login-card h1,
        html.dark .lifequeue-login-card h1,
        [data-theme="dark"] .lifequeue-login-card h1 {
          color: #f8fafc;
        }

        /* =====================================================
           RESPONSIVE
           ===================================================== */

        @media (max-width: 850px) {
          .lifequeue-login-page {
            grid-template-columns: 1fr;
          }

          .lifequeue-login-brand {
            min-height: auto;
            padding: 48px 28px;
          }

          .lifequeue-brand-content h2 {
            font-size: 46px;
          }

          .lifequeue-login-panel {
            min-height: auto;
            padding: 48px 28px 60px;
          }
        }

        @media (max-width: 500px) {
          .lifequeue-login-brand {
            padding: 36px 22px;
          }

          .lifequeue-brand-content h2 {
            font-size: 38px;
          }

          .lifequeue-brand-content > p {
            font-size: 16px;
          }

          .lifequeue-login-panel {
            padding:
              36px
              20px
              50px;
          }

          .lifequeue-login-card h1 {
            font-size: 36px;
          }

          .login-icon {
            width: 60px;
            height: 60px;
            font-size: 28px;
          }
        }
      `}</style>
    </div>
  );
}

export default Login;