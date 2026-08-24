import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import API from "../api";

import {
  getCustomer,
  logoutCustomer,
} from "../auth";

function Home() {
  const navigate = useNavigate();

  const [user, setUser] =
    useState(getCustomer());

  const [allQueues, setAllQueues] =
    useState([]);

  const [myQueues, setMyQueues] =
    useState([]);

  const [stats, setStats] =
    useState({
      users: 0,
      queues: 0,
      activeQueues: 0,
    });

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ==========================================================
  // LOAD HOME DATA
  // ==========================================================

  const loadData =
    useCallback(async () => {
      try {
        setError("");

        const customer =
          getCustomer();

        setUser(customer);

        // ------------------------------------------------------
        // LOAD PUBLIC QUEUES
        // ------------------------------------------------------

        const queueResponse =
          await API.get(
            "/queues"
          );

        const queues =
          Array.isArray(
            queueResponse.data
          )
            ? queueResponse.data
            : [];

        setAllQueues(queues);

        // ------------------------------------------------------
        // LOAD STATS
        // ------------------------------------------------------

        try {
          const statsResponse =
            await API.get(
              "/stats"
            );

          const statsData =
            statsResponse.data ||
            {};

          setStats({
            users:
              Number(
                statsData.users
              ) || 0,

            queues:
              Number(
                statsData.queues
              ) || queues.length,

            activeQueues:
              Number(
                statsData.activeQueues
              ) || 0,
          });
        } catch (statsError) {
          console.error(
            "HOME STATS ERROR:",
            statsError
          );

          setStats({
            users: 0,
            queues: queues.length,
            activeQueues:
              queues.filter(
                (queue) =>
                  Number(
                    queue.people_waiting
                  ) > 0 ||
                  Number(
                    queue.current_token
                  ) > 0
              ).length,
          });
        }

        // ------------------------------------------------------
        // LOAD CUSTOMER'S QUEUES
        // ------------------------------------------------------

        if (customer?.id) {
          try {
            const myResponse =
              await API.get(
                `/my-queues?userId=${encodeURIComponent(
                  customer.id
                )}`
              );

            const customerQueues =
              Array.isArray(
                myResponse.data
              )
                ? myResponse.data
                : [];

            setMyQueues(
              customerQueues
            );
          } catch (myQueueError) {
            console.error(
              "HOME MY QUEUES ERROR:",
              myQueueError
            );

            // Do NOT destroy the whole Home page
            // just because My Queues failed.
            setMyQueues([]);
          }
        } else {
          setMyQueues([]);
        }
      } catch (err) {
        console.error(
          "HOME LOAD ERROR:",
          err
        );

        setError(
          err?.message ||
          "Unable to load LifeQueue data."
        );
      } finally {
        setLoading(false);
      }
    }, []);

  // ==========================================================
  // INITIAL LOAD + AUTO REFRESH
  // ==========================================================

  useEffect(() => {
    loadData();

    const interval =
      setInterval(
        loadData,
        5000
      );

    return () =>
      clearInterval(
        interval
      );
  }, [loadData]);

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = () => {
    logoutCustomer();

    setUser(null);

    setMyQueues([]);

    navigate(
      "/login",
      {
        replace: true,
      }
    );
  };

  // ==========================================================
  // FIND LIVE QUEUE
  // ==========================================================

  const liveQueue =
    allQueues.find(
      (queue) =>
        Number(
          queue.people_waiting
        ) > 0 ||
        Number(
          queue.current_token
        ) > 0
    ) || null;

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="home-page" style={page}>

      {/* ====================================================
          NAVBAR
      ==================================================== */}

      <header style={navbar}>

        <Link
          to="/"
          style={brand}
        >
          <span style={brandIcon}>
            LQ
          </span>

          <span>
            LifeQueue
          </span>
        </Link>

        <nav style={navLinks}>

          <Link
            to="/"
            style={navLink}
          >
            Home
          </Link>

          <Link
            to="/search"
            style={navLink}
          >
            Find a Queue
          </Link>

          {user ? (
            <>
              <Link
                to="/my-queues"
                style={navLink}
              >
                My Queues
              </Link>

              <span
                style={userPill}
              >
                👤 {user.name}
              </span>

              <button
                onClick={
                  handleLogout
                }
                style={
                  logoutButton
                }
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                style={navLink}
              >
                Login
              </Link>

              <Link
                to="/register"
                style={
                  registerButton
                }
              >
                Register
              </Link>
            </>
          )}

        </nav>
      </header>

      {/* ====================================================
          ERROR
      ==================================================== */}

      {error && (
        <div style={errorBox}>
          ⚠️ {error}
        </div>
      )}

      {/* ====================================================
          HERO
      ==================================================== */}

      <main style={container}>

        <section
          style={hero}
        >

          <div
            style={heroText}
          >

            <div
              style={eyebrow}
            >
              SMART QUEUE MANAGEMENT
            </div>

            <h1
              style={heroTitle}
            >
              Don't Wait in Line.
              <br />

              <span
                style={
                  blueText
                }
              >
                Know Your Turn.
              </span>
            </h1>

            <p
              style={
                heroDescription
              }
            >
              Find a service, join a
              digital queue, get your
              token, and track your
              turn without standing
              in line.
            </p>

            <div
              style={
                heroButtons
              }
            >

              <Link
                to="/search"
                style={
                  primaryButton
                }
              >
                🔎 Find a Queue
              </Link>

              <Link
                to={
                  user
                    ? "/my-queues"
                    : "/register"
                }
                style={
                  secondaryButton
                }
              >
                🎟️{" "}
                {user
                  ? "My Queues"
                  : "Get Started"}
              </Link>

            </div>

            <div
              style={
                statsGrid
              }
            >
              <Stat
                value={
                  stats.users
                }
                label="Customers"
              />

              <Stat
                value={
                  stats.queues
                }
                label="Queues"
              />

              <Stat
                value={
                  stats.activeQueues
                }
                label="Live Now"
              />
            </div>

          </div>

          {/* =================================================
              LIVE QUEUE
          ================================================= */}

          <div
            style={liveCard}
          >

            <div
              style={
                liveHeader
              }
            >
              <span
                style={liveDot}
              />

              LIVE QUEUE
            </div>

            {liveQueue ? (
              <>

                <h2
                  style={{
                    margin:
                      "22px 0 8px",
                    color:
                      "#18243b",
                  }}
                >
                  {liveQueue.name}
                </h2>

                <p
                  style={muted}
                >
                  🏢{" "}
                  {liveQueue.service}
                </p>

                <div
                  style={
                    liveTokenBox
                  }
                >
                  <span>
                    Currently Serving
                  </span>

                  <strong>
                    #
                    {Number(
                      liveQueue.current_token
                    ) || 0}
                  </strong>
                </div>

                <div
                  style={
                    liveStats
                  }
                >

                  <div>
                    <span
                      style={
                        smallMuted
                      }
                    >
                      People Waiting
                    </span>

                    <strong>
                      {
                        liveQueue.people_waiting ||
                        0
                      }
                    </strong>
                  </div>

                  <div>
                    <span
                      style={
                        smallMuted
                      }
                    >
                      Estimated Wait
                    </span>

                    <strong>
                      {
                        liveQueue.estimated_wait ||
                        0
                      }{" "}
                      min
                    </strong>
                  </div>

                </div>

                <Link
                  to={`/queue/${liveQueue.id}`}
                  style={
                    fullButton
                  }
                >
                  View Queue →
                </Link>

              </>
            ) : (
              <div
                style={
                  noQueueBox
                }
              >
                <div
                  style={{
                    fontSize: 46,
                  }}
                >
                  🎟️
                </div>

                <h2>
                  No active queues
                </h2>

                <p
                  style={muted}
                >
                  There are currently
                  no customers waiting
                  or being served.
                </p>

                <Link
                  to="/search"
                  style={
                    fullButton
                  }
                >
                  Find a Queue →
                </Link>
              </div>
            )}

          </div>

        </section>

        {/* ==================================================
            CUSTOMER ACTIVITY
        ================================================== */}

        {user && (
          <section
            style={section}
          >

            <div
              style={
                sectionHeader
              }
            >

              <div>
                <div
                  style={eyebrow}
                >
                  YOUR ACTIVITY
                </div>

                <h2
                  style={
                    sectionTitle
                  }
                >
                  Welcome back,
                  {" "}
                  {user.name} 👋
                </h2>
              </div>

              <Link
                to="/my-queues"
                style={
                  viewAllLink
                }
              >
                View all →
              </Link>

            </div>

            {loading ? (
              <div
                style={emptyCard}
              >
                ⏳ Loading your
                queues...
              </div>
            ) : myQueues.length ===
              0 ? (
              <div
                style={emptyCard}
              >

                <div
                  style={{
                    fontSize: 50,
                  }}
                >
                  🎟️
                </div>

                <h3>
                  No active queues
                </h3>

                <p
                  style={muted}
                >
                  You haven't joined
                  a queue yet.
                </p>

                <Link
                  to="/search"
                  style={
                    primaryButton
                  }
                >
                  Find a Queue →
                </Link>

              </div>
            ) : (
              <div
                style={
                  queueGrid
                }
              >

                {myQueues
                  .slice(0, 3)
                  .map(
                    (queue) => (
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
                            queueTop
                          }
                        >

                          <div>
                            <h3
                              style={{
                                margin:
                                  0,
                                color:
                                  "#18243b",
                              }}
                            >
                              {
                                queue.name
                              }
                            </h3>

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
                            style={
                              statusBadge
                            }
                          >
                            {
                              queue.status
                            }
                          </span>

                        </div>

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

                        <div
                          style={
                            threeStats
                          }
                        >

                          <div>
                            <span>
                              Serving
                            </span>

                            <strong>
                              #
                              {
                                queue.current_token ||
                                0
                              }
                            </strong>
                          </div>

                          <div>
                            <span>
                              Ahead
                            </span>

                            <strong>
                              {
                                queue.peopleAhead ||
                                0
                              }
                            </strong>
                          </div>

                          <div>
                            <span>
                              Wait
                            </span>

                            <strong>
                              {
                                queue.estimated_wait ||
                                0
                              }
                              m
                            </strong>
                          </div>

                        </div>

                        <Link
                          to={`/queue/${queue.queue_id}`}
                          style={
                            fullButton
                          }
                        >
                          View Queue →
                        </Link>

                      </div>
                    )
                  )}

              </div>
            )}

          </section>
        )}

        {/* ==================================================
            ALL QUEUES
        ================================================== */}

        <section
          style={section}
        >

          <div
            style={
              sectionHeader
            }
          >

            <div>
              <div
                style={eyebrow}
              >
                FIND SERVICES
              </div>

              <h2
                style={
                  sectionTitle
                }
              >
                Available Queues
              </h2>
            </div>

            <Link
              to="/search"
              style={
                viewAllLink
              }
            >
              See all →
            </Link>

          </div>

          {allQueues.length ===
          0 ? (
            <div
              style={emptyCard}
            >
              {loading
                ? "⏳ Loading queues..."
                : "No queues are available right now."}
            </div>
          ) : (
            <div
              style={
                queueGrid
              }
            >

              {allQueues
                .slice(0, 6)
                .map(
                  (queue) => (
                    <div
                      key={
                        queue.id
                      }
                      style={
                        queueCard
                      }
                    >

                      <h3
                        style={{
                          margin:
                            "0 0 8px",
                          color:
                            "#18243b",
                        }}
                      >
                        {
                          queue.name
                        }
                      </h3>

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

                      <div
                        style={
                          threeStats
                        }
                      >

                        <div>
                          <span>
                            Serving
                          </span>

                          <strong>
                            #
                            {
                              queue.current_token ||
                              0
                            }
                          </strong>
                        </div>

                        <div>
                          <span>
                            Waiting
                          </span>

                          <strong>
                            {
                              queue.people_waiting ||
                              0
                            }
                          </strong>
                        </div>

                        <div>
                          <span>
                            Wait
                          </span>

                          <strong>
                            {
                              queue.estimated_wait ||
                              0
                            }
                            m
                          </strong>
                        </div>

                      </div>

                      <Link
                        to={`/queue/${queue.id}`}
                        style={
                          fullButton
                        }
                      >
                        View Queue →
                      </Link>

                    </div>
                  )
                )}

            </div>
          )}

        </section>

      </main>

    </div>
  );
}

// ============================================================
// SMALL STAT
// ============================================================

function Stat({
  value,
  label,
}) {
  return (
    <div
      style={statBox}
    >
      <strong>
        {value}
      </strong>

      <span>
        {label}
      </span>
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

const navbar = {
  maxWidth: 1120,

  margin:
    "0 auto",

  padding:
    "28px 20px",

  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "center",

  gap: 20,

  flexWrap: "wrap",
};

const brand = {
  display: "flex",

  alignItems: "center",

  gap: 12,

  color: "#18243b",

  textDecoration:
    "none",

  fontSize: 28,

  fontWeight: 900,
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

  fontWeight: 900,

  fontSize: 20,
};

const navLinks = {
  display: "flex",

  alignItems:
    "center",

  gap: 18,

  flexWrap: "wrap",
};

const navLink = {
  color: "#4d6384",

  textDecoration:
    "none",

  fontSize: 16,

  fontWeight: 700,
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

const registerButton = {
  padding:
    "11px 17px",

  borderRadius: 10,

  background:
    "#2864e8",

  color: "#ffffff",

  textDecoration:
    "none",

  fontWeight: 800,
};

const container = {
  maxWidth: 1120,

  margin:
    "0 auto",

  padding:
    "30px 20px 80px",
};

const hero = {
  display: "grid",

  gridTemplateColumns:
    "1.15fr .85fr",

  gap: 35,

  alignItems:
    "center",

  padding:
    "45px 0 55px",
};

const heroText = {
  maxWidth: 650,
};

const eyebrow = {
  color: "#2864e8",

  fontSize: 13,

  fontWeight: 900,

  letterSpacing:
    ".12em",
};

const heroTitle = {
  fontSize:
    "clamp(42px, 6vw, 68px)",

  lineHeight: 1.05,

  margin:
    "15px 0 20px",

  color:
    "#18243b",

  fontWeight: 900,
};

const blueText = {
  color: "#2864e8",
};

const heroDescription = {
  color: "#5d7291",

  fontSize: 19,

  lineHeight: 1.7,

  maxWidth: 610,
};

const heroButtons = {
  display: "flex",

  gap: 12,

  flexWrap: "wrap",

  marginTop: 28,
};

const primaryButton = {
  display: "inline-flex",

  justifyContent:
    "center",

  alignItems:
    "center",

  padding:
    "13px 19px",

  borderRadius: 11,

  background:
    "#2864e8",

  color: "#ffffff",

  textDecoration:
    "none",

  border: "none",

  fontWeight: 900,

  cursor: "pointer",

  boxShadow:
    "0 10px 22px rgba(40,100,232,.18)",
};

const secondaryButton = {
  display: "inline-flex",

  justifyContent:
    "center",

  alignItems:
    "center",

  padding:
    "13px 19px",

  borderRadius: 11,

  background:
    "#ffffff",

  color: "#18243b",

  textDecoration:
    "none",

  border:
    "1px solid #dce4ef",

  fontWeight: 800,

  cursor: "pointer",
};

const statsGrid = {
  display: "grid",

  gridTemplateColumns:
    "repeat(3, 1fr)",

  gap: 12,

  marginTop: 35,
};

const statBox = {
  padding:
    "17px 16px",

  borderRadius: 14,

  background:
    "#ffffff",

  border:
    "1px solid #e0e7f0",

  display: "flex",

  flexDirection:
    "column",

  gap: 5,

  boxShadow:
    "0 8px 25px rgba(30,50,80,.04)",
};

const liveCard = {
  padding: 28,

  borderRadius: 22,

  background:
    "#ffffff",

  border:
    "1px solid #dfe7f1",

  boxShadow:
    "0 20px 50px rgba(30,50,80,.09)",
};

const liveHeader = {
  color: "#197a48",

  fontWeight: 900,

  display: "flex",

  alignItems:
    "center",

  gap: 8,
};

const liveDot = {
  width: 10,
  height: 10,

  borderRadius:
    "50%",

  background:
    "#22c55e",
};

const liveTokenBox = {
  marginTop: 20,

  padding:
    "22px",

  borderRadius: 15,

  background:
    "#edf4ff",

  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "center",

  gap: 20,
};

const liveStats = {
  display: "grid",

  gridTemplateColumns:
    "1fr 1fr",

  gap: 12,

  marginTop: 12,
};

const smallMuted = {
  display: "block",

  color: "#66809f",

  fontSize: 13,

  marginBottom: 6,
};

const fullButton = {
  display: "flex",

  justifyContent:
    "center",

  alignItems:
    "center",

  width: "100%",

  boxSizing: "border-box",

  padding:
    "13px 16px",

  marginTop: 18,

  borderRadius: 11,

  background:
    "#2864e8",

  color: "#ffffff",

  textDecoration:
    "none",

  fontWeight: 900,
};

const noQueueBox = {
  textAlign:
    "center",

  padding:
    "30px 10px 10px",
};

const section = {
  marginTop: 45,
};

const sectionHeader = {
  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "flex-end",

  gap: 20,

  marginBottom: 20,
};

const sectionTitle = {
  margin:
    "8px 0 0",

  fontSize: 30,

  color:
    "#18243b",
};

const viewAllLink = {
  color:
    "#2864e8",

  textDecoration:
    "none",

  fontWeight: 800,
};

const queueGrid = {
  display: "grid",

  gridTemplateColumns:
    "repeat(auto-fit, minmax(290px, 1fr))",

  gap: 18,
};

const queueCard = {
  padding: 22,

  borderRadius: 18,

  background:
    "#ffffff",

  border:
    "1px solid #dfe7f1",

  boxShadow:
    "0 10px 30px rgba(30,50,80,.05)",
};

const queueTop = {
  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "flex-start",

  gap: 15,
};

const statusBadge = {
  padding:
    "7px 10px",

  borderRadius:
    999,

  background:
    "#edf4ff",

  color:
    "#2864e8",

  fontSize: 11,

  fontWeight: 900,

  textTransform:
    "uppercase",
};

const tokenBox = {
  marginTop: 18,

  padding:
    "22px",

  borderRadius: 15,

  background:
    "#edf4ff",

  display: "flex",

  justifyContent:
    "space-between",

  alignItems:
    "center",
};

const threeStats = {
  display: "grid",

  gridTemplateColumns:
    "repeat(3, 1fr)",

  gap: 10,

  marginTop: 12,
};

const muted = {
  color: "#5d7291",

  lineHeight: 1.55,

  margin:
    "6px 0",
};

const emptyCard = {
  padding:
    "45px 25px",

  textAlign:
    "center",

  borderRadius: 18,

  background:
    "#ffffff",

  border:
    "1px solid #dfe7f1",
};

const errorBox = {
  maxWidth: 1120,

  margin:
    "0 auto",

  padding:
    "13px 20px",

  borderRadius: 10,

  background:
    "#fff4e5",

  border:
    "1px solid #ffd19a",

  color:
    "#a65300",
};

// ============================================================
// RESPONSIVE
// ============================================================

if (
  typeof document !==
  "undefined"
) {
  const styleId =
    "lifequeue-home-responsive";

  if (
    !document.getElementById(
      styleId
    )
  ) {
    const style =
      document.createElement(
        "style"
      );

    style.id =
      styleId;

    style.textContent = `
      @media (max-width: 850px) {
        .lifequeue-home-grid {
          grid-template-columns: 1fr !important;
        }
      }
    `;

    document.head.appendChild(
      style
    );
  }
}

export default Home;