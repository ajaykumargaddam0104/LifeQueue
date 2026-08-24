import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  getCustomer,
  logoutCustomer,
} from "../auth";

// ============================================================
// API
// ============================================================

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

// ============================================================
// HELPERS
// ============================================================

function getQueueName(queue) {
  const name = String(
    queue?.name || ""
  ).trim();

  if (
    name.toLowerCase() ===
    "xyz bank"
  ) {
    return "SBI Bank";
  }

  return (
    name ||
    "Unknown Queue"
  );
}

function getQueueService(queue) {
  const name = String(
    queue?.name || ""
  )
    .trim()
    .toLowerCase();

  if (
    name === "xyz bank"
  ) {
    return "Banking Services";
  }

  return (
    queue?.service ||
    "General Service"
  );
}

// ============================================================
// JSON RESPONSE
// ============================================================

async function getJsonResponse(response) {
  const contentType =
    response.headers.get(
      "content-type"
    ) || "";

  const text =
    await response.text();

  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        "Server returned invalid JSON."
      );
    }
  }

  if (
    !contentType.includes(
      "application/json"
    )
  ) {
    throw new Error(
      "LifeQueue server returned an invalid response. Please make sure the backend is running on port 5000."
    );
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        `Request failed with status ${response.status}`
    );
  }

  return data;
}

// ============================================================
// SEARCH PAGE
// ============================================================

function Search() {
  const navigate = useNavigate();

  // ==========================================================
  // STATE
  // ==========================================================

  const [queues, setQueues] =
    useState([]);

  const [searchTerm, setSearchTerm] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [user, setUser] =
    useState(null);

  // ==========================================================
  // CUSTOMER SESSION
  // ==========================================================

  useEffect(() => {
    const customer =
      getCustomer();

    if (
      customer?.id &&
      customer.role ===
        "customer"
    ) {
      setUser(customer);
    } else {
      setUser(null);
    }
  }, []);

  // ==========================================================
  // LOAD QUEUES
  // ==========================================================

  const loadQueues =
    async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await fetch(
            `${API_BASE}/api/queues`
          );

        const data =
          await getJsonResponse(
            response
          );

        const queueList =
          Array.isArray(data)
            ? data
            : [];

        setQueues(
          queueList
        );
      } catch (err) {
        console.error(
          "SEARCH QUEUES ERROR:",
          err
        );

        setError(
          err?.message ||
            "Unable to load queues."
        );

        setQueues([]);
      } finally {
        setLoading(false);
      }
    };

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    loadQueues();
  }, []);

  // ==========================================================
  // LIVE QUEUE REFRESH
  // ==========================================================

  useEffect(() => {
    const interval =
      setInterval(() => {
        loadQueues();
      }, 5000);

    return () => {
      clearInterval(
        interval
      );
    };
  }, []);

  // ==========================================================
  // SEARCH FILTER
  // ==========================================================

  const filteredQueues =
    useMemo(() => {
      const query =
        searchTerm
          .trim()
          .toLowerCase();

      if (!query) {
        return queues;
      }

      return queues.filter(
        (queue) => {
          const name =
            getQueueName(
              queue
            ).toLowerCase();

          const service =
            getQueueService(
              queue
            ).toLowerCase();

          return (
            name.includes(
              query
            ) ||
            service.includes(
              query
            )
          );
        }
      );
    }, [
      queues,
      searchTerm,
    ]);

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout =
    () => {
      logoutCustomer();

      setUser(null);

      navigate(
        "/login",
        {
          replace: true,
        }
      );
    };

  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <div
      style={{
        minHeight:
          "100vh",
        background:
          "#f7f9fc",
        color:
          "#172033",
        fontFamily:
          'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >

      {/* ======================================================
          NAVBAR
      ====================================================== */}

      <header
        style={{
          position:
            "sticky",
          top: 0,
          zIndex: 100,

          background:
            "#ffffff",

          borderBottom:
            "1px solid #e5eaf2",

          boxShadow:
            "0 4px 18px rgba(15,23,42,0.04)",
        }}
      >
        <div
          style={{
            maxWidth:
              "1180px",

            margin:
              "0 auto",

            padding:
              "16px 20px",

            display:
              "flex",

            alignItems:
              "center",

            justifyContent:
              "space-between",

            gap:
              "20px",
          }}
        >

          {/* LOGO */}

          <Link
            to="/"
            style={{
              display:
                "flex",

              alignItems:
                "center",

              gap:
                "12px",

              color:
                "#172033",

              textDecoration:
                "none",

              fontSize:
                "25px",

              fontWeight:
                "900",

              flexShrink: 0,
            }}
          >
            <span
              style={{
                width:
                  "46px",

                height:
                  "46px",

                borderRadius:
                  "13px",

                display:
                  "inline-flex",

                alignItems:
                  "center",

                justifyContent:
                  "center",

                background:
                  "#2563eb",

                color:
                  "#ffffff",

                fontSize:
                  "19px",

                fontWeight:
                  "900",

                boxShadow:
                  "0 8px 20px rgba(37,99,235,0.22)",
              }}
            >
              LQ
            </span>

            LifeQueue
          </Link>

          {/* NAVIGATION */}

          <nav
            style={{
              display:
                "flex",

              alignItems:
                "center",

              justifyContent:
                "flex-end",

              gap:
                "22px",

              flexWrap:
                "wrap",
            }}
          >

            <Link
              to="/"
              style={{
                color:
                  "#64748b",

                textDecoration:
                  "none",

                fontWeight:
                  "600",
              }}
            >
              Home
            </Link>

            <Link
              to="/search"
              style={{
                color:
                  "#172033",

                textDecoration:
                  "none",

                fontWeight:
                  "800",
              }}
            >
              Find a Queue
            </Link>

            <Link
              to="/my-queues"
              style={{
                color:
                  "#64748b",

                textDecoration:
                  "none",

                fontWeight:
                  "600",
              }}
            >
              My Queues
            </Link>

            {/* =================================================
                LOGGED-IN CUSTOMER
            ================================================= */}

            {user ? (
              <>
                <span
                  style={{
                    display:
                      "inline-flex",

                    alignItems:
                      "center",

                    gap:
                      "7px",

                    padding:
                      "10px 15px",

                    borderRadius:
                      "999px",

                    background:
                      "#f8fafc",

                    border:
                      "1px solid #e2e8f0",

                    color:
                      "#172033",

                    fontWeight:
                      "800",

                    whiteSpace:
                      "nowrap",
                  }}
                >
                  👤 {user.name}
                </span>

                <button
                  type="button"
                  onClick={
                    handleLogout
                  }
                  style={{
                    padding:
                      "10px 17px",

                    borderRadius:
                      "10px",

                    border:
                      "1px solid #dbe3ef",

                    background:
                      "#ffffff",

                    color:
                      "#172033",

                    cursor:
                      "pointer",

                    fontWeight:
                      "800",

                    fontSize:
                      "14px",
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  style={{
                    color:
                      "#64748b",

                    textDecoration:
                      "none",

                    fontWeight:
                      "700",
                  }}
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  style={{
                    padding:
                      "10px 17px",

                    borderRadius:
                      "10px",

                    background:
                      "#2563eb",

                    color:
                      "#ffffff",

                    textDecoration:
                      "none",

                    fontWeight:
                      "800",
                  }}
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* ======================================================
          MAIN
      ====================================================== */}

      <main
        style={{
          maxWidth:
            "1180px",

          margin:
            "0 auto",

          padding:
            "55px 20px 80px",
        }}
      >

        {/* ====================================================
            PAGE HEADER
        ==================================================== */}

        <section
          style={{
            marginBottom:
              "32px",
          }}
        >
          <div
            style={{
              color:
                "#2563eb",

              fontSize:
                "14px",

              fontWeight:
                "900",

              letterSpacing:
                "1.5px",

              textTransform:
                "uppercase",

              marginBottom:
                "14px",
            }}
          >
            LIFEQUEUE
          </div>

          <h1
            style={{
              margin:
                "0 0 14px",

              color:
                "#172033",

              fontSize:
                "clamp(38px, 5vw, 56px)",

              lineHeight:
                "1.05",

              fontWeight:
                "900",
            }}
          >
            Find a Queue
          </h1>

          <p
            style={{
              margin:
                "0",

              color:
                "#64748b",

              fontSize:
                "18px",

              lineHeight:
                "1.65",

              maxWidth:
                "720px",
            }}
          >
            Find a service, check
            the live queue, and
            join without standing
            in line.
          </p>
        </section>

        {/* ====================================================
            SEARCH BOX
        ==================================================== */}

        <section
          style={{
            background:
              "#ffffff",

            border:
              "1px solid #e2e8f0",

            borderRadius:
              "18px",

            padding:
              "16px",

            boxShadow:
              "0 12px 35px rgba(15,23,42,0.06)",

            marginBottom:
              "42px",
          }}
        >
          <div
            style={{
              display:
                "flex",

              alignItems:
                "center",

              gap:
                "12px",
            }}
          >
            <span
              style={{
                fontSize:
                  "28px",

                flexShrink:
                  0,
              }}
            >
              🔎
            </span>

            <input
              type="text"
              value={
                searchTerm
              }
              onChange={(
                event
              ) =>
                setSearchTerm(
                  event.target.value
                )
              }
              placeholder="Search hospitals, banks, offices, services..."
              style={{
                width:
                  "100%",

                padding:
                  "17px 18px",

                borderRadius:
                  "12px",

                border:
                  "1px solid #dbe3ef",

                outline:
                  "none",

                background:
                  "#ffffff",

                color:
                  "#172033",

                fontSize:
                  "16px",

                boxSizing:
                  "border-box",
              }}
            />
          </div>
        </section>

        {/* ====================================================
            ERROR
        ==================================================== */}

        {error && (
          <div
            style={{
              marginBottom:
                "25px",

              padding:
                "15px 18px",

              borderRadius:
                "12px",

              background:
                "#fff1f2",

              color:
                "#b42318",

              border:
                "1px solid #fecdd3",

              fontWeight:
                "600",

              lineHeight:
                "1.5",
            }}
          >
            ❌ {error}
          </div>
        )}

        {/* ====================================================
            QUEUE HEADER
        ==================================================== */}

        <div
          style={{
            display:
              "flex",

            justifyContent:
              "space-between",

            alignItems:
              "center",

            gap:
              "15px",

            marginBottom:
              "20px",

            flexWrap:
              "wrap",
          }}
        >
          <h2
            style={{
              margin:
                "0",

              color:
                "#172033",

              fontSize:
                "28px",

              fontWeight:
                "900",
            }}
          >
            Available Queues
          </h2>

          <span
            style={{
              color:
                "#64748b",

              fontSize:
                "14px",

              fontWeight:
                "700",
            }}
          >
            {filteredQueues.length}{" "}
            {filteredQueues.length ===
            1
              ? "queue"
              : "queues"}{" "}
            found
          </span>
        </div>

        {/* ====================================================
            LOADING
        ==================================================== */}

        {loading ? (
          <div
            style={{
              background:
                "#ffffff",

              border:
                "1px solid #e2e8f0",

              borderRadius:
                "18px",

              padding:
                "55px 25px",

              textAlign:
                "center",

              boxShadow:
                "0 12px 35px rgba(15,23,42,0.05)",
            }}
          >
            <div
              style={{
                fontSize:
                  "45px",

                marginBottom:
                  "15px",
              }}
            >
              ⏳
            </div>

            <h3
              style={{
                margin:
                  "0 0 8px",

                color:
                  "#172033",
              }}
            >
              Loading queues...
            </h3>

            <p
              style={{
                margin:
                  "0",

                color:
                  "#64748b",
              }}
            >
              Getting the latest
              queue information.
            </p>
          </div>
        ) : filteredQueues.length ===
          0 ? (
          <div
            style={{
              background:
                "#ffffff",

              border:
                "1px solid #e2e8f0",

              borderRadius:
                "18px",

              padding:
                "65px 25px",

              textAlign:
                "center",

              boxShadow:
                "0 12px 35px rgba(15,23,42,0.05)",
            }}
          >
            <div
              style={{
                fontSize:
                  "55px",

                marginBottom:
                  "15px",
              }}
            >
              🔎
            </div>

            <h3
              style={{
                margin:
                  "0 0 10px",

                color:
                  "#172033",

                fontSize:
                  "23px",
              }}
            >
              No queues found
            </h3>

            <p
              style={{
                margin:
                  "0",

                color:
                  "#64748b",

                fontSize:
                  "16px",
              }}
            >
              {searchTerm.trim()
                ? "Try another search term."
                : "There are currently no queues available."}
            </p>

            {!searchTerm.trim() && (
              <button
                type="button"
                onClick={
                  loadQueues
                }
                style={{
                  marginTop:
                    "22px",

                  padding:
                    "12px 20px",

                  border:
                    "none",

                  borderRadius:
                    "10px",

                  background:
                    "#2563eb",

                  color:
                    "#ffffff",

                  fontWeight:
                    "800",

                  cursor:
                    "pointer",
                }}
              >
                Refresh Queues
              </button>
            )}
          </div>
        ) : (
          /* ==================================================
             QUEUE GRID
          ================================================== */

          <div
            style={{
              display:
                "grid",

              gridTemplateColumns:
                "repeat(auto-fit, minmax(280px, 1fr))",

              gap:
                "22px",
            }}
          >
            {filteredQueues.map(
              (
                queue,
                index
              ) => {
                const queueId =
                  queue.id;

                const currentToken =
                  Number(
                    queue.current_token
                  ) || 0;

                const peopleWaiting =
                  Number(
                    queue.people_waiting
                  ) || 0;

                const estimatedWait =
                  Number(
                    queue.estimated_wait
                  ) || 0;

                return (
                  <div
                    key={
                      queueId ||
                      index
                    }
                    style={{
                      background:
                        "#ffffff",

                      border:
                        "1px solid #e2e8f0",

                      borderRadius:
                        "18px",

                      padding:
                        "26px",

                      boxShadow:
                        "0 12px 35px rgba(15,23,42,0.06)",
                    }}
                  >

                    {/* CARD TOP */}

                    <div
                      style={{
                        display:
                          "flex",

                        justifyContent:
                          "space-between",

                        alignItems:
                          "flex-start",

                        gap:
                          "12px",

                        marginBottom:
                          "20px",
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            margin:
                              "0 0 7px",

                            color:
                              "#172033",

                            fontSize:
                              "22px",

                            fontWeight:
                              "900",
                          }}
                        >
                          {getQueueName(
                            queue
                          )}
                        </h3>

                        <p
                          style={{
                            margin:
                              "0",

                            color:
                              "#64748b",

                            fontSize:
                              "15px",

                            lineHeight:
                              "1.5",
                          }}
                        >
                          🏢{" "}
                          {getQueueService(
                            queue
                          )}
                        </p>
                      </div>

                      <span
                        style={{
                          flexShrink:
                            0,

                          padding:
                            "7px 11px",

                          borderRadius:
                            "999px",

                          background:
                            "#dcfce7",

                          color:
                            "#166534",

                          fontSize:
                            "12px",

                          fontWeight:
                            "900",
                        }}
                      >
                        LIVE
                      </span>
                    </div>

                    {/* QUEUE DETAILS */}

                    <div
                      style={{
                        display:
                          "grid",

                        gridTemplateColumns:
                          "repeat(3, 1fr)",

                        gap:
                          "10px",

                        marginBottom:
                          "20px",
                      }}
                    >

                      {/* SERVING */}

                      <div
                        style={{
                          padding:
                            "15px 10px",

                          borderRadius:
                            "11px",

                          background:
                            "#f8fafc",

                          border:
                            "1px solid #eef2f7",

                          textAlign:
                            "center",
                        }}
                      >
                        <span
                          style={{
                            display:
                              "block",

                            color:
                              "#64748b",

                            fontSize:
                              "12px",

                            marginBottom:
                              "5px",
                          }}
                        >
                          Serving
                        </span>

                        <strong
                          style={{
                            color:
                              "#172033",

                            fontSize:
                              "20px",
                          }}
                        >
                          #
                          {
                            currentToken
                          }
                        </strong>
                      </div>

                      {/* WAITING */}

                      <div
                        style={{
                          padding:
                            "15px 10px",

                          borderRadius:
                            "11px",

                          background:
                            "#f8fafc",

                          border:
                            "1px solid #eef2f7",

                          textAlign:
                            "center",
                        }}
                      >
                        <span
                          style={{
                            display:
                              "block",

                            color:
                              "#64748b",

                            fontSize:
                              "12px",

                            marginBottom:
                              "5px",
                          }}
                        >
                          Waiting
                        </span>

                        <strong
                          style={{
                            color:
                              "#172033",

                            fontSize:
                              "20px",
                          }}
                        >
                          {
                            peopleWaiting
                          }
                        </strong>
                      </div>

                      {/* WAIT */}

                      <div
                        style={{
                          padding:
                            "15px 10px",

                          borderRadius:
                            "11px",

                          background:
                            "#f8fafc",

                          border:
                            "1px solid #eef2f7",

                          textAlign:
                            "center",
                        }}
                      >
                        <span
                          style={{
                            display:
                              "block",

                            color:
                              "#64748b",

                            fontSize:
                              "12px",

                            marginBottom:
                              "5px",
                          }}
                        >
                          Wait
                        </span>

                        <strong
                          style={{
                            color:
                              "#172033",

                            fontSize:
                              "20px",
                          }}
                        >
                          {
                            estimatedWait
                          }
                          m
                        </strong>
                      </div>
                    </div>

                    {/* VIEW QUEUE */}

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/queue/${queueId}`
                        )
                      }
                      style={{
                        width:
                          "100%",

                        padding:
                          "14px",

                        border:
                          "none",

                        borderRadius:
                          "10px",

                        background:
                          "#2563eb",

                        color:
                          "#ffffff",

                        fontWeight:
                          "900",

                        fontSize:
                          "15px",

                        cursor:
                          "pointer",

                        boxShadow:
                          "0 8px 18px rgba(37,99,235,0.18)",
                      }}
                    >
                      View Queue →
                    </button>
                  </div>
                );
              }
            )}
          </div>
        )}

        {/* ====================================================
            BACK HOME
        ==================================================== */}

        <div
          style={{
            display:
              "flex",

            justifyContent:
              "center",

            marginTop:
              "40px",
          }}
        >
          <Link
            to="/"
            style={{
              padding:
                "12px 20px",

              borderRadius:
                "10px",

              border:
                "1px solid #dbe3ef",

              background:
                "#ffffff",

              color:
                "#172033",

              textDecoration:
                "none",

              fontWeight:
                "800",
            }}
          >
            ← Back to Home
          </Link>
        </div>
      </main>

      {/* ======================================================
          RESPONSIVE
      ====================================================== */}

      <style>
        {`
          @media (max-width: 800px) {
            header nav {
              gap: 12px !important;
            }
          }

          @media (max-width: 600px) {
            header > div {
              flex-direction: column !important;
              align-items: flex-start !important;
            }

            header nav {
              width: 100%;
              justify-content: flex-start !important;
            }

            main {
              padding-top: 35px !important;
            }
          }

          @media (max-width: 420px) {
            header nav {
              font-size: 14px;
            }

            main {
              padding-left: 14px !important;
              padding-right: 14px !important;
            }
          }
        `}
      </style>
    </div>
  );
}

export default Search;