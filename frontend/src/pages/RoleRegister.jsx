import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import API from "../api";
import { getAuthHeaders, saveAdmin, saveStaff } from "../auth";

function RoleRegister({ role: routeRole }) {
  const { role: parameterRole } = useParams();
  const isAdmin = (routeRole || parameterRole) === "admin";
  const roleName = isAdmin ? "Administrator" : "Staff";
  const endpoint = isAdmin ? "/admin-register" : "/staff-register";
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !password) {
      setError("Name, email and password are required.");
      return;
    }

    try {
      setLoading(true);
      const response = await API.post(
        endpoint,
        { name: name.trim(), email: email.trim().toLowerCase(), password },
        { headers: getAuthHeaders(isAdmin ? "admin" : "customer") }
      );
      const user = response.data?.user;

      if (!user?.id) {
        throw new Error("Registration completed without account details.");
      }

      if (isAdmin) {
        saveAdmin(user, response.data?.token);
        navigate("/admin-login", { replace: true });
      } else {
        saveStaff(user, response.data?.token);
        navigate("/staff-login", { replace: true });
      }
    } catch (requestError) {
      setError(requestError.message || `Unable to register ${roleName.toLowerCase()} account.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="role-register-page">
      <section className="role-register-card">
        <div className="role-register-icon">{isAdmin ? "🛡️" : "👨‍💼"}</div>
        <div className="role-register-label">LIFEQUEUE</div>
        <h1>Create {roleName} Account</h1>
        <p>Register a {roleName.toLowerCase()} account for LifeQueue.</p>

        {error && <div className="role-register-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          <label>
            Full Name
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required />
          </label>
          <label>
            Email Address
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={255} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} maxLength={128} required />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Creating account..." : `Create ${roleName} Account`}
          </button>
        </form>

        <p className="role-register-footer">
          <Link to={isAdmin ? "/admin-login" : "/staff-login"}>Already have an account? Login</Link>
          <span> | </span>
          <Link to="/register">Back to registration options</Link>
        </p>
      </section>
    </main>
  );
}

export default RoleRegister;
