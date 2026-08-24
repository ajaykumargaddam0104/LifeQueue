import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../api";

import {
  getAdmin,
  getAuthHeaders,
  logoutAdmin,
} from "../auth";

function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(
    getAdmin()
  );

  const [queues, setQueues] = useState([]);
  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ==========================================================
  // SESSION
  // ==========================================================

  useEffect(() => {
    const currentAdmin =
      getAdmin();

    if (
      !currentAdmin?.id ||
      currentAdmin.role !== "admin"
    ) {
      navigate("/admin-login", {
        replace: true,
      });

      return;
    }

    setAdmin(currentAdmin);

    loadDashboard(
      currentAdmin
    );
  }, []);

  // ==========================================================
  // RESPONSE
  // ==========================================================

  const readResponse = async (
    response
  ) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data?.message ||
          `Request failed (${response.status})`
      );
    }

    return data;
  };

  // ==========================================================
  // LOAD DASHBOARD
  // ==========================================================

  const loadDashboard = async (
    currentAdmin = getAdmin()
  ) => {
    try {
      setLoading(true);
      setError("");

      if (!currentAdmin?.id) {
        navigate(
          "/admin-login",
          {
            replace: true,
          }
        );

        return;
      }

      // ------------------------------------------------------
      // LOAD ALL QUEUES
      // ------------------------------------------------------

      const queueResponse =
        await fetch(
          `${API}/api/queues`,
          {
            headers: {
              ...getAuthHeaders("admin"),
            },
          }
        );

      const queueData =
        await readResponse(
          queueResponse
        );

      setQueues(
        Array.isArray(queueData)
          ? queueData
          : []
      );

    } catch (error) {
      console.error(
        "ADMIN DASHBOARD ERROR:",
        error
      );

      setError(
        error.message ||
          "Unable to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = () => {
    logoutAdmin();

    setAdmin(null);
    setQueues([]);

    navigate(
      "/admin-login",
      {
        replace: true,
      }
    );
  };

  // ==========================================================
  // STATS
  // ==========================================================

  const totalQueues =
    queues.length;

  const activeQueues =
    queues.filter(
      (queue) =>
        Number(
          queue.people_waiting
        ) > 0 ||
        Number(
          queue.current_token
        ) > 0
    ).length;

  const waitingCustomers =
    queues.reduce(
      (total, queue) =>
        total +
        Number(
          queue.people_waiting || 0
        ),
      0
    );

  const servingCustomers =
    queues.filter(
      (queue) =>
        Number(
          queue.current_token || 0
        ) > 0
    ).length;

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div style={page}>
        <div style={loadingCard}>
          <div style={loadingIcon}>
            👑
          </div>

          <h2>
            Loading Admin Dashboard
          </h2>

          <p>
            Loading LifeQueue system data...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <div style={page}>
      <div style={container}>

        {/* HEADER */}

        <header style={header}>
          <div>
            <div style={badge}>
              ADMIN PANEL
            </div>

            <h1 style={heading}>
              LifeQueue Dashboard
            </h1>

            <p style={subheading}>
              Welcome,{" "}
              <strong>
                {admin?.name ||
                  "Administrator"}
              </strong>
            </p>
          </div>

          <div style={headerActions}>
            <button
              onClick={() =>
                loadDashboard()
              }
              style={refreshButton}
            >
              ↻ Refresh
            </button>

            <button
              onClick={handleLogout}
              style={logoutButton}
            >
              Logout
            </button>
          </div>
        </header>

        {/* ERROR */}

        {error && (
          <div style={errorBox}>
            ⚠️ {error}
          </div>
        )}

        {/* STATS */}

        <div style={statsGrid}>

          <StatCard
            icon="🏥"
            label="Total Queues"
            value={totalQueues}
          />

          <StatCard
            icon="🟢"
            label="Active Queues"
            value={activeQueues}
          />

          <StatCard
            icon="👥"
            label="Waiting Customers"
            value={waitingCustomers}
          />

          <StatCard
            icon="📢"
            label="Currently Serving"
            value={servingCustomers}
          />

        </div>

        {/* QUEUES */}

        <section style={section}>

          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>
                All Queues
              </h2>

              <p style={sectionDescription}>
                Monitor every LifeQueue service.
              </p>
            </div>
          </div>

          {queues.length === 0 ? (
            <div style={empty}>
              <div style={emptyIcon}>
                🏥
              </div>

              <h3>
                No queues found
              </h3>

              <p>
                There are currently no
                queues in the system.
              </p>
            </div>
          ) : (
            <div style={tableWrapper}>
              <table style={table}>

                <thead>
                  <tr>
                    <th style={th}>
                      Queue
                    </th>

                    <th style={th}>
                      Service
                    </th>

                    <th style={th}>
                      Current
                    </th>

                    <th style={th}>
                      Waiting
                    </th>

                    <th style={th}>
                      Next
                    </th>

                    <th style={th}>
                      Staff
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {queues.map(
                    (queue) => (
                      <tr
                        key={queue.id}
                      >
                        <td style={td}>
                          <strong>
                            {queue.name}
                          </strong>
                        </td>

                        <td style={td}>
                          {queue.service}
                        </td>

                        <td style={td}>
                          <span
                            style={
                              currentBadge
                            }
                          >
                            {queue.current_token ||
                              0}
                          </span>
                        </td>

                        <td style={td}>
                          {queue.people_waiting ||
                            0}
                        </td>

                        <td style={td}>
                          {queue.next_token ||
                            1}
                        </td>

                        <td style={td}>
                          {queue.staff_id
                            ? `Staff #${queue.staff_id}`
                            : "Unassigned"}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>

              </table>
            </div>
          )}

        </section>

        {/* ACCOUNT */}

        <section style={section}>

          <h2 style={sectionTitle}>
            Administrator Account
          </h2>

          <div style={accountCard}>
            <div style={avatar}>
              {(admin?.name ||
                "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>
                {admin?.name}
              </strong>

              <p style={accountText}>
                {admin?.email}
              </p>

              <span style={adminBadge}>
                Administrator
              </span>
            </div>
          </div>

        </section>

      </div>
    </div>
  );
}

// ============================================================
// STAT CARD
// ============================================================

function StatCard({
  icon,
  label,
  value,
}) {
  return (
    <div style={statCard}>
      <div style={statIcon}>
        {icon}
      </div>

      <div>
        <p style={statLabel}>
          {label}
        </p>

        <strong style={statValue}>
          {value}
        </strong>
      </div>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================

const page = {
  minHeight: "100vh",
  background: "#f7f9fc",
  color: "#172033",
  fontFamily:
    'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const container = {
  maxWidth: "1250px",
  margin: "0 auto",
  padding: "35px 22px 60px",
};

const header = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "20px",
  flexWrap: "wrap",
  marginBottom: "30px",
};

const badge = {
  display: "inline-block",
  padding: "7px 11px",
  borderRadius: "8px",
  background: "#ede9fe",
  color: "#6d28d9",
  fontSize: "12px",
  fontWeight: 900,
  letterSpacing: ".08em",
};

const heading = {
  margin: "12px 0 5px",
  fontSize: "36px",
  fontWeight: 900,
};

const subheading = {
  margin: 0,
  color: "#64748b",
};

const headerActions = {
  display: "flex",
  gap: "10px",
};

const refreshButton = {
  border: "1px solid #dbe3ef",
  borderRadius: "10px",
  padding: "12px 18px",
  background: "#ffffff",
  color: "#6d28d9",
  fontWeight: 800,
  cursor: "pointer",
};

const logoutButton = {
  border: "none",
  borderRadius: "10px",
  padding: "12px 18px",
  background: "#dc2626",
  color: "#ffffff",
  fontWeight: 800,
  cursor: "pointer",
};

const errorBox = {
  padding: "15px 18px",
  borderRadius: "12px",
  background: "#fef2f2",
  border: "1px solid #fecaca",
  color: "#b91c1c",
  marginBottom: "24px",
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "18px",
  marginBottom: "24px",
};

const statCard = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "18px",
  padding: "22px",
  display: "flex",
  alignItems: "center",
  gap: "15px",
};

const statIcon = {
  width: "50px",
  height: "50px",
  display: "grid",
  placeItems: "center",
  borderRadius: "14px",
  background: "#f3f4f6",
  fontSize: "24px",
};

const statLabel = {
  margin: 0,
  color: "#64748b",
  fontSize: "13px",
};

const statValue = {
  display: "block",
  marginTop: "4px",
  fontSize: "27px",
};

const section = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "20px",
  padding: "25px",
  marginBottom: "24px",
};

const sectionHeader = {
  marginBottom: "20px",
};

const sectionTitle = {
  margin: 0,
  fontSize: "22px",
};

const sectionDescription = {
  color: "#64748b",
  margin: "6px 0 0",
};

const tableWrapper = {
  width: "100%",
  overflowX: "auto",
};

const table = {
  width: "100%",
  borderCollapse: "collapse",
  minWidth: "750px",
};

const th = {
  textAlign: "left",
  padding: "14px",
  background: "#f8fafc",
  color: "#475569",
  fontSize: "13px",
};

const td = {
  padding: "16px 14px",
  borderTop: "1px solid #edf0f4",
  fontSize: "14px",
};

const currentBadge = {
  display: "inline-block",
  padding: "6px 10px",
  borderRadius: "8px",
  background: "#dbeafe",
  color: "#1d4ed8",
  fontWeight: 900,
};

const empty = {
  textAlign: "center",
  padding: "45px 20px",
  color: "#64748b",
};

const emptyIcon = {
  fontSize: "40px",
};

const accountCard = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  marginTop: "20px",
  padding: "18px",
  borderRadius: "15px",
  background: "#f8fafc",
};

const avatar = {
  width: "50px",
  height: "50px",
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  background: "#7c3aed",
  color: "#ffffff",
  fontWeight: 900,
  fontSize: "20px",
};

const accountText = {
  margin: "4px 0 8px",
  color: "#64748b",
};

const adminBadge = {
  display: "inline-block",
  padding: "5px 9px",
  borderRadius: "6px",
  background: "#ede9fe",
  color: "#6d28d9",
  fontSize: "11px",
  fontWeight: 900,
};

const loadingCard = {
  textAlign: "center",
  padding: "60px",
};

const loadingIcon = {
  fontSize: "45px",
  marginBottom: "15px",
};

export default AdminDashboard;