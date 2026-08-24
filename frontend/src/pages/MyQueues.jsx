import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import API from "../api";

import {
  getCustomer,
} from "../auth";

function MyQueues() {
  const navigate =
    useNavigate();

  const [user, setUser] =
    useState(getCustomer());

  const [queues, setQueues] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  // ==========================================================
  // LOAD MY QUEUES
  // ==========================================================

  const loadQueues =
    useCallback(
      async (manual = false) => {
        const customer =
          getCustomer();

        if (
          !customer?.id ||
          customer.role !==
            "customer"
        ) {
          navigate(
            "/login",
            {
              replace: true,
            }
          );

          return;
        }

        setUser(customer);

        try {
          if (manual) {
            setRefreshing(
              true
            );
          }

          setError("");

          const response =
            await API.get(
              "/my-queues"
            );

          const data =
            Array.isArray(
              response.data
            )
              ? response.data
              : [];

          setQueues(data);
        } catch (err) {
          console.error(
            "MY QUEUES ERROR:",
            err
          );

          setError(
            err?.message ||
            "Unable to load your queues."
          );
        } finally {
          setLoading(false);

          if (manual) {
            setRefreshing(
              false
            );
          }
        }
      },
      [navigate]
    );

  // ==========================================================
  // LOAD + AUTO REFRESH
  // ==========================================================

  useEffect(() => {
    loadQueues();

    const interval =
      setInterval(
        () => loadQueues(),
        5000
      );

    return () =>
      clearInterval(
        interval
      );
  }, [loadQueues]);

  // ==========================================================
  // LEAVE QUEUE
  // ==========================================================

  const leaveQueue =
    async (queueId) => {
      if (!user?.id) {
        return;
      }

      const confirmed =
        window.confirm(
          "Are you sure you want to leave this queue?"
        );

      if (!confirmed) {
        return;
      }

      try {
        setError("");

        await API.delete(
          `/queues/${queueId}/leave`,
          {
            body:
              JSON.stringify({
                userId:
                  user.id,
              }),
          }
        );

        await loadQueues();
      } catch (err) {
        console.error(
          "LEAVE QUEUE ERROR:",
          err
        );

        setError(
          err?.message ||
          "Unable to leave queue."
        );
      }
    };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <Page>
        <Header />

        <div
          style={loadingCard}
        >
          <div
            style={{
              fontSize: 46,
            }}
          >
            🎟️
          </div>

          <h1>
            My Queues
          </h1>

          <p
            style={muted}
          >
            Loading your queue
            information...
          </p>
        </div>
      </Page>
    );
  }

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <Page>

      <Header />

      <div
        style={topBar}
      >

        <div>

          <div
            style={eyebrow}
          >
            CUSTOMER PORTAL
          </div>

          <h1
            style={title}
          >
            🎟️ My Queues
          </h1>

          <p
            style={muted}
          >
            Track the queues you
            have joined.
          </p>

        </div>

        <button
          onClick={() =>
            loadQueues(true)
          }
          disabled={refreshing}
          style={
            secondaryButton
          }
        >
          {refreshing
            ? "⏳ Updating..."
            : "🔄 Refresh"}
        </button>

      </div>

      {/* ====================================================
          LIVE UPDATE MESSAGE
      ==================================================== */}

      <div
        style={liveMessage}
      >
        <span
          style={greenDot}
        />

        Live updates every
        5 seconds
      </div>

      {/* ====================================================
          ERROR
      ==================================================== */}

      {error && (
        <div
          style={errorBox}
        >
          ⚠️ {error}
        </div>
      )}

      {/* ====================================================
          EMPTY
      ==================================================== */}

      {queues.length === 0 ? (
        <div
          style={empty}
        >

          <div
            style={{
              fontSize: 60,
            }}
          >
            🎟️
          </div>

          <h2>
            You are not in
            any queue
          </h2>

          <p
            style={muted}
          >
            Find a service and
            join a queue to get
            your digital token.
          </p>

          <button
            onClick={() =>
              navigate("/search")
            }
            style={
              primaryButton
            }
          >
            🔎 Find a Queue
          </button>

        </div>
      ) : (
        <div
          style={grid}
        >

          {queues.map(
            (queue) => {
              const waiting =
                queue.status ===
                "waiting";

              const serving =
                queue.status ===
                "serving";

              const completed =
                queue.status ===
                "completed";

              return (
                <div
                  key={
                    queue.entry_id
                  }
                  style={
                    queueCard
                  }
                >

                  <div
                    style={
                      queueHeader
                    }
                  >

                    <div>
                      <h2
                        style={
                          queueName
                        }
                      >
                        {
                          queue.name
                        }
                      </h2>

                      <p
                        style={
                          muted
                        }
                      >
                        🏢{" "}
                        {
                          queue.service
                        }
                      </p>
                    </div>

                    <span
                      style={{
                        ...badge,
                        ...(serving
                          ? servingBadge
                          : completed
                          ? completedBadge
                          : waiting
                          ? waitingBadge
                          : {}),
                      }}
                    >
                      {
                        queue.status
                      }
                    </span>

                  </div>

                  {/* =================================================
                      TOKEN
                  ================================================= */}

                  <div
                    style={
                      tokenBox
                    }
                  >

                    <span>
                      YOUR TOKEN
                    </span>

                    <strong>
                      #
                      {
                        queue.token
                      }
                    </strong>

                  </div>

                  {/* =================================================
                      STATS
                  ================================================= */}

                  <div
                    style={stats}
                  >

                    <Stat
                      label="🎟️ Currently Serving"
                      value={`#${
                        queue.current_token ||
                        0
                      }`}
                    />

                    <Stat
                      label="👥 People Ahead"
                      value={
                        waiting
                          ? queue.peopleAhead ||
                            0
                          : serving
                          ? 0
                          : "-"
                      }
                    />

                    <Stat
                      label="⏱️ Estimated Wait"
                      value={
                        waiting
                          ? `${
                              queue.estimated_wait ||
                              0
                            } min`
                          : serving
                          ? "Your turn"
                          : "Completed"
                      }
                    />

                  </div>

                  {/* =================================================
                      SERVING
                  ================================================= */}

                  {serving && (
                    <div
                      style={
                        turnBanner
                      }
                    >
                      🎉 IT'S YOUR TURN!
                      <br />
                      Please proceed to
                      the counter.
                    </div>
                  )}

                  {/* =================================================
                      COMPLETED
                  ================================================= */}

                  {completed && (
                    <div
                      style={
                        completedBanner
                      }
                    >
                      ✅ This queue
                      visit has been
                      completed.
                    </div>
                  )}

                  {/* =================================================
                      ACTIONS
                  ================================================= */}

                  <div
                    style={actions}
                  >

                    <button
                      onClick={() =>
                        navigate(
                          `/queue/${queue.queue_id}`
                        )
                      }
                      style={
                        primaryButton
                      }
                    >
                      👁️ View Queue
                    </button>

                    {waiting && (
                      <button
                        onClick={() =>
                          leaveQueue(
                            queue.queue_id
                          )
                        }
                        style={
                          leaveButton
                        }
                      >
                        🚪 Leave Queue
                      </button>
                    )}

                  </div>

                </div>
              );
            }
          )}

        </div>
      )}

      {/* ======================================================
          BOTTOM ACTIONS
      ====================================================== */}

      <div
        style={
          bottomActions
        }
      >

        <button
          onClick={() =>
            navigate("/search")
          }
          style={
            secondaryButton
          }
        >
          🔎 Find More Queues
        </button>

        <button
          onClick={() =>
            navigate("/")
          }
          style={
            secondaryButton
          }
        >
          ← Home
        </button>

      </div>

    </Page>
  );
}

// ============================================================
// HEADER
// ============================================================

function Header() {
  const navigate =
    useNavigate();

  const customer =
    getCustomer();

  return (
    <header
      style={navbar}
    >

      <button
        onClick={() =>
          navigate("/")
        }
        style={brandButton}
      >

        <span
          style={brandIcon}
        >
          LQ
        </span>

        LifeQueue

      </button>

      <nav
        style={nav}
      >

        <button
          onClick={() =>
            navigate("/")
          }
          style={navButton}
        >
          Home
        </button>

        <button
          onClick={() =>
            navigate("/search")
          }
          style={navButton}
        >
          Find a Queue
        </button>

        <button
          onClick={() =>
            navigate("/my-queues")
          }
          style={navButton}
        >
          My Queues
        </button>

        <span
          style={userPill}
        >
          👤{" "}
          {customer?.name ||
            "Customer"}
        </span>

        <button
          onClick={() =>
            navigate("/login")
          }
          style={logoutButton}
        >
          Logout
        </button>

      </nav>

    </header>
  );
}

// ============================================================
// STAT
// ============================================================

function Stat({
  label,
  value,
}) {
  return (
    <div
      style={stat}
    >
      <span>
        {label}
      </span>

      <strong>
        {value}
      </strong>
    </div>
  );
}

// ============================================================
// PAGE
// ============================================================

function Page({
  children,
}) {
  return (
    <div
      className="my-queues-page"
      style={page}
    >
      <main
        style={container}
      >
        {children}
      </main>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================

const page = {
  minHeight: "100vh",

  background:
    "#f7f9fc",

  color:
    "#18243b",

  fontFamily:
    'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const container = {
  maxWidth: 1050,

  margin:
    "0 auto",

  padding:
    "28px 20px 70px",
};

const navbar = {
  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "center",

  gap: 20,

  flexWrap: "wrap",

  marginBottom: 55,
};

const brandButton = {
  display: "flex",

  alignItems:
    "center",

  gap: 12,

  border: "none",

  background:
    "transparent",

  color: "#18243b",

  fontSize: 28,

  fontWeight: 900,

  cursor: "pointer",

  padding: 0,
};

const brandIcon = {
  width: 52,
  height: 52,

  borderRadius: 15,

  display: "grid",

  placeItems: "center",

  background:
    "#2864e8",

  color: "#ffffff",

  fontSize: 20,

  fontWeight: 900,
};

const nav = {
  display: "flex",

  alignItems:
    "center",

  gap: 12,

  flexWrap: "wrap",
};

const navButton = {
  border: "none",

  background:
    "transparent",

  color: "#5d7291",

  fontSize: 16,

  fontWeight: 700,

  cursor: "pointer",

  padding:
    "10px 4px",
};

const userPill = {
  padding:
    "10px 15px",

  border:
    "1px solid #dce4ef",

  borderRadius: 999,

  background:
    "#ffffff",

  fontWeight: 800,
};

const logoutButton = {
  padding:
    "11px 17px",

  border:
    "1px solid #dce4ef",

  borderRadius: 10,

  background:
    "#ffffff",

  color: "#18243b",

  fontWeight: 800,

  cursor: "pointer",
};

const topBar = {
  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "flex-start",

  gap: 20,

  flexWrap: "wrap",
};

const eyebrow = {
  color: "#2864e8",

  fontSize: 13,

  fontWeight: 900,

  letterSpacing:
    ".12em",
};

const title = {
  margin:
    "8px 0 5px",

  fontSize:
    "clamp(38px, 6vw, 55px)",

  lineHeight: 1.05,

  color:
    "#18243b",
};

const muted = {
  color: "#5d7291",

  lineHeight: 1.6,
};

const secondaryButton = {
  padding:
    "12px 17px",

  borderRadius: 10,

  border:
    "1px solid #dce4ef",

  background:
    "#ffffff",

  color: "#18243b",

  fontWeight: 800,

  cursor: "pointer",
};

const primaryButton = {
  flex: 1,

  minWidth: 160,

  padding:
    "13px 16px",

  borderRadius: 11,

  border: "none",

  background:
    "#2864e8",

  color: "#ffffff",

  fontWeight: 900,

  cursor: "pointer",

  boxShadow:
    "0 10px 22px rgba(40,100,232,.16)",
};

const leaveButton = {
  flex: 1,

  minWidth: 160,

  padding:
    "13px 16px",

  borderRadius: 11,

  border: "none",

  background:
    "#ef476f",

  color: "#ffffff",

  fontWeight: 900,

  cursor: "pointer",
};

const liveMessage = {
  marginTop: 30,

  padding:
    "17px 22px",

  borderRadius: 12,

  background:
    "#ecfbf3",

  color:
    "#11643a",

  fontWeight: 900,

  display: "flex",

  alignItems:
    "center",

  gap: 10,
};

const greenDot = {
  width: 12,
  height: 12,

  borderRadius:
    "50%",

  background:
    "#31c779",
};

const errorBox = {
  marginTop: 18,

  padding:
    "14px 18px",

  borderRadius: 11,

  background:
    "#fff4e5",

  border:
    "1px solid #ffd19a",

  color:
    "#a65300",
};

const grid = {
  display: "grid",

  gridTemplateColumns:
    "repeat(auto-fit, minmax(330px, 1fr))",

  gap: 18,

  marginTop: 28,
};

const queueCard = {
  padding: 24,

  borderRadius: 19,

  background:
    "#ffffff",

  border:
    "1px solid #dfe7f1",

  boxShadow:
    "0 15px 40px rgba(30,50,80,.07)",
};

const queueHeader = {
  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "flex-start",

  gap: 15,
};

const queueName = {
  margin: 0,

  color:
    "#18243b",

  fontSize: 28,
};

const badge = {
  padding:
    "8px 12px",

  borderRadius:
    999,

  fontSize: 11,

  fontWeight: 900,

  textTransform:
    "uppercase",
};

const waitingBadge = {
  background:
    "#edf4ff",

  color:
    "#2864e8",
};

const servingBadge = {
  background:
    "#eafaf1",

  color:
    "#14743e",
};

const completedBadge = {
  background:
    "#ecfdf3",

  color:
    "#15803d",
};

const tokenBox = {
  marginTop: 20,

  padding:
    "28px 22px",

  borderRadius: 16,

  background:
    "#edf4ff",

  display: "flex",

  flexDirection:
    "column",

  alignItems:
    "center",

  gap: 7,

  color:
    "#5d7291",

  fontWeight: 800,
};

const stats = {
  display: "grid",

  gridTemplateColumns:
    "repeat(3, 1fr)",

  gap: 12,

  marginTop: 18,
};

const stat = {
  padding:
    "17px 15px",

  borderRadius: 13,

  background:
    "#f8fafc",

  display: "flex",

  flexDirection:
    "column",

  gap: 8,

  color:
    "#5d7291",
};

const turnBanner = {
  marginTop: 17,

  padding: 16,

  borderRadius: 12,

  background:
    "#eafaf1",

  color:
    "#14743e",

  fontWeight: 900,

  textAlign:
    "center",

  lineHeight: 1.5,
};

const completedBanner = {
  marginTop: 17,

  padding: 16,

  borderRadius: 12,

  background:
    "#ecfdf3",

  color:
    "#15803d",

  fontWeight: 800,

  textAlign:
    "center",
};

const actions = {
  display: "flex",

  gap: 10,

  marginTop: 18,

  flexWrap: "wrap",
};

const empty = {
  marginTop: 30,

  padding:
    "70px 25px",

  textAlign:
    "center",

  borderRadius: 19,

  background:
    "#ffffff",

  border:
    "1px solid #dfe7f1",
};

const loadingCard = {
  marginTop: 80,

  padding:
    "70px 25px",

  textAlign:
    "center",

  borderRadius: 19,

  background:
    "#ffffff",

  border:
    "1px solid #dfe7f1",
};

const bottomActions = {
  display: "flex",

  justifyContent:
    "center",

  gap: 12,

  flexWrap: "wrap",

  marginTop: 30,
};
    
export default MyQueues;