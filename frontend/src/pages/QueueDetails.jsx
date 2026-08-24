import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import API from "../api";
import { getAuthHeaders, getCustomer } from "../auth";

function QueueDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // ==========================================================
  // STATE
  // ==========================================================

  const [queue, setQueue] = useState(null);

  const [entry, setEntry] = useState(null);

  const [customer, setCustomer] = useState(null);

  const [loading, setLoading] = useState(true);

  const [joining, setJoining] = useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");

  const [ratingValue, setRatingValue] = useState(0);

  const [ratingMessage, setRatingMessage] = useState("");

  const [submittingRating, setSubmittingRating] = useState(false);
  const [bookingAgain, setBookingAgain] = useState(false);

  // ==========================================================
  // GET CUSTOMER SESSION
  // ==========================================================

  const readCustomerSession = useCallback(() => {
    try {
      const customerFromAuth =
        getCustomer();

      if (
        customerFromAuth?.id &&
        customerFromAuth.role === "customer"
      ) {
        const normalized = {
          id: Number(customerFromAuth.id),
          name: customerFromAuth.name || "",
          email: customerFromAuth.email || "",
          role: "customer",
        };

        setCustomer(normalized);

        return normalized;
      }
    } catch (error) {
      console.error(
        "AUTH SESSION READ ERROR:",
        error
      );
    }

    // --------------------------------------------------------
    // Direct fallback
    // --------------------------------------------------------

    try {
      const raw =
        localStorage.getItem(
          "customerUser"
        );

      if (!raw) {
        setCustomer(null);
        return null;
      }

      const parsed =
        JSON.parse(raw);

      if (
        parsed?.id &&
        parsed?.role === "customer"
      ) {
        const normalized = {
          id: Number(parsed.id),
          name: parsed.name || "",
          email: parsed.email || "",
          role: "customer",
        };

        setCustomer(normalized);

        return normalized;
      }
    } catch (error) {
      console.error(
        "CUSTOMER SESSION FALLBACK ERROR:",
        error
      );
    }

    setCustomer(null);

    return null;
  }, []);

  // ==========================================================
  // LOAD MY QUEUE ENTRY
  // ==========================================================

  const loadMyQueueEntry = useCallback(
    async (activeCustomer) => {
      if (
        !activeCustomer?.id ||
        activeCustomer.role !== "customer"
      ) {
        return null;
      }

      try {
        const response =
          await fetch(
            `${API}/api/my-queues?includeCompleted=true`,
            {
              headers: getAuthHeaders("customer"),
            }
          );

        const data =
          await response.json();

        // ----------------------------------------------------
        // IMPORTANT:
        //
        // Do NOT erase an already-known entry just because
        // this request failed.
        // ----------------------------------------------------

        if (!response.ok) {
          console.warn(
            "MY QUEUES REQUEST FAILED:",
            response.status,
            data
          );

          return null;
        }

        if (!Array.isArray(data)) {
          return null;
        }

        const matching =
          data
            .filter(
              (item) =>
                Number(item.queue_id) ===
                Number(id)
            )
            .sort(
              (a, b) =>
                Number(b.entry_id) -
                Number(a.entry_id)
            );

        return (
          matching[0] || null
        );
      } catch (error) {
        console.error(
          "MY QUEUE ENTRY ERROR:",
          error
        );

        return null;
      }
    },
    [id]
  );

  // ==========================================================
  // LOAD QUEUE DATA
  // ==========================================================

  const loadData = useCallback(
    async (manual = false) => {
      try {
        if (manual) {
          setRefreshing(true);
        }

        // ----------------------------------------------------
        // Always re-read the customer session.
        // ----------------------------------------------------

        const activeCustomer =
          readCustomerSession();

        // ----------------------------------------------------
        // LOAD QUEUE
        // ----------------------------------------------------

        const queueResponse =
          await fetch(
            `${API}/api/queues/${id}`
          );

        const queueData =
          await queueResponse.json();

        if (!queueResponse.ok) {
          throw new Error(
            queueData?.message ||
              "Unable to load queue."
          );
        }

        setQueue(queueData);

        // ----------------------------------------------------
        // LOAD CUSTOMER'S EXISTING ENTRY
        // ----------------------------------------------------

        if (
          activeCustomer?.id &&
          activeCustomer.role ===
            "customer"
        ) {
          const existingEntry =
            await loadMyQueueEntry(
              activeCustomer
            );

          // --------------------------------------------------
          // IMPORTANT:
          //
          // Only update entry when the backend successfully
          // returned the customer's queues.
          //
          // Do NOT blindly set entry to null.
          // --------------------------------------------------

          if (
            existingEntry &&
            (!bookingAgain || existingEntry.status !== "completed")
          ) {
            setEntry(existingEntry);
            setRatingValue(
              Number(existingEntry.rating) || 0
            );
          }

        }

        setError("");
      } catch (error) {
        console.error(
          "QUEUE DETAILS ERROR:",
          error
        );

        setError(
          error?.message ||
            "Unable to load queue."
        );
      } finally {
        setLoading(false);

        if (manual) {
          setRefreshing(false);
        }
      }
    },
    [
      id,
      readCustomerSession,
      loadMyQueueEntry,
      bookingAgain,
    ]
  );

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    readCustomerSession();

    loadData();

    // --------------------------------------------------------
    // Refresh queue every 3 seconds
    // --------------------------------------------------------

    const interval =
      setInterval(() => {
        loadData();
      }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, [
    loadData,
    readCustomerSession,
  ]);

  // ==========================================================
  // LISTEN FOR LOGIN / LOGOUT SESSION CHANGES
  // ==========================================================

  useEffect(() => {
    const handleStorage =
      (event) => {
        if (
          event.key ===
            "customerUser" ||
          event.key ===
            "user"
        ) {
          const updated =
            readCustomerSession();

          if (updated) {
            loadData();
          } else {
            setEntry(null);
          }
        }
      };

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, [
    readCustomerSession,
    loadData,
  ]);

  // ==========================================================
  // JOIN QUEUE
  // ==========================================================

  const joinQueue = async () => {
    // --------------------------------------------------------
    // Re-read session immediately before joining.
    // --------------------------------------------------------

    const activeCustomer =
      readCustomerSession();

    if (
      !activeCustomer?.id ||
      activeCustomer.role !==
        "customer"
    ) {
      navigate("/login", {
        state: {
          from: `/queue/${id}`,
        },
      });

      return;
    }

    try {
      setJoining(true);
      setError("");

      const response =
        await fetch(
          `${API}/api/queues/${id}/join`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
              ...getAuthHeaders("customer"),
            },

            body: JSON.stringify({
              userId:
                Number(
                  activeCustomer.id
                ),
            }),
          }
        );

      const data =
        await response.json();

      // ======================================================
      // ALREADY JOINED
      // ======================================================

      if (
        response.status === 409
      ) {
        console.log(
          "CUSTOMER ALREADY IN QUEUE:",
          data
        );

        // ----------------------------------------------------
        // IMPORTANT:
        //
        // Backend already tells us the token and status.
        // Use that immediately instead of asking the customer
        // to login again.
        // ----------------------------------------------------

        if (
          data?.token !==
            undefined &&
          data?.token !== null
        ) {
          setEntry({
            entry_id:
              data.entryId ||
              null,

            queue_id:
              Number(id),

            token:
              Number(
                data.token
              ),

            status:
              data.status ||
              "waiting",
          });
        }

        // ----------------------------------------------------
        // Refresh full queue information.
        // ----------------------------------------------------

        await loadData();

        return;
      }

      // ======================================================
      // NORMAL SUCCESS
      // ======================================================

      if (!response.ok) {
        throw new Error(
          data?.message ||
            "Unable to join queue."
        );
      }

      console.log(
        "JOIN QUEUE SUCCESS:",
        data
      );

      setBookingAgain(false);

      // ------------------------------------------------------
      // Immediately display the token.
      // ------------------------------------------------------

      setEntry({
        entry_id:
          data.entryId ||
          null,

        queue_id:
          Number(id),

        token:
          Number(
            data.token
          ),

        status:
          data.status ||
          "waiting",
      });

      // ------------------------------------------------------
      // Refresh queue and my queue data.
      // ------------------------------------------------------

      await loadData();
    } catch (error) {
      console.error(
        "JOIN QUEUE ERROR:",
        error
      );

      setError(
        error?.message ||
          "Unable to join queue."
      );
    } finally {
      setJoining(false);
    }
  };

  const submitRating = async () => {
    if (!entry?.entry_id || !ratingValue) {
      setRatingMessage("Please select a rating first.");
      return;
    }

    try {
      setSubmittingRating(true);
      setRatingMessage("");

      const response = await fetch(
        `${API}/api/queues/${id}/rating`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders("customer"),
          },
          body: JSON.stringify({
            entryId: entry.entry_id,
            rating: ratingValue,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Unable to save rating.");
      }

      setEntry((current) => ({
        ...current,
        rating: ratingValue,
      }));
      setRatingMessage("Thank you for your feedback!");
    } catch (ratingError) {
      setRatingMessage(ratingError.message || "Unable to save rating.");
    } finally {
      setSubmittingRating(false);
    }
  };
  const bookServiceAgain = () => {
    setBookingAgain(true);
    setEntry(null);
    setRatingValue(0);
    setRatingMessage("");
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <Page>
        <div style={card}>
          <h1>
            Queue Details
          </h1>

          <p style={muted}>
            ⏳ Loading queue
            information...
          </p>
        </div>
      </Page>
    );
  }

  // ==========================================================
  // QUEUE NOT FOUND
  // ==========================================================

  if (!queue) {
    return (
      <Page>
        <div style={card}>
          <h1>
            Queue Not Found
          </h1>

          <p style={muted}>
            {error ||
              "This queue does not exist."}
          </p>

          <button
            onClick={() =>
              navigate("/search")
            }
            style={
              primaryButton
            }
          >
            ← Back to Search
          </button>
        </div>
      </Page>
    );
  }

  // ==========================================================
  // ENTRY STATUS
  // ==========================================================

  const status =
    entry?.status || null;

  const token =
    entry?.token;

  const waiting =
    status === "waiting";

  const serving =
    status === "serving";

  const completed =
    status === "completed";

  const peopleAhead =
    waiting
      ? Math.max(
          Number(token) -
            Number(
              queue.current_token ||
                0
            ) -
            1,
          0
        )
      : 0;

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <Page>

      {/* ====================================================
          TOP BAR
      ==================================================== */}

      <div style={topBar}>

        <button
          onClick={() =>
            navigate("/search")
          }
          style={
            secondaryButton
          }
        >
          ← Back to Search
        </button>

        <span
          style={liveBadge}
        >
          <span
            style={liveDot}
          />

          Live • 3 sec
        </span>

      </div>

      {/* ====================================================
          QUEUE HEADER
      ==================================================== */}

      <div
        style={{
          marginTop: 28,
        }}
      >
        <div
          style={eyebrow}
        >
          QUEUE DETAILS
        </div>

        <h1
          style={title}
        >
          {queue.name}
        </h1>

        <p
          style={service}
        >
          🏢 {queue.service}
        </p>
      </div>

      {/* ====================================================
          ERROR
      ==================================================== */}

      {error && (
        <div
          style={errorBox}
        >
          ❌ {error}
        </div>
      )}

      {/* ====================================================
          NOT JOINED
      ==================================================== */}

      {!entry ? (
        <div
          style={mainCard}
        >
          <h2>
            Current Queue
            Status
          </h2>

          <div
            style={statsGrid}
          >

            <Stat
              label="🎟️ Currently Serving"
              value={`#${
                queue.current_token ||
                0
              }`}
            />

            <Stat
              label="👥 People Waiting"
              value={
                queue.people_waiting ||
                0
              }
            />

            <Stat
              label="⏱️ Estimated Wait"
              value={`${
                queue.estimated_wait ||
                0
              } min`}
            />

          </div>

          {/* ==================================================
              JOIN BUTTON
          ================================================== */}

          <button
            onClick={
              joinQueue
            }
            disabled={
              joining
            }
            style={{
              ...joinButton,
              opacity:
                joining
                  ? 0.65
                  : 1,
              cursor:
                joining
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {joining
              ? "⏳ Joining..."
              : "🎟️ Join Queue"}
          </button>

          {/* ==================================================
              LOGIN HINT
          ================================================== */}

          {!customer?.id && (
            <p
              style={
                loginHint
              }
            >
              You need a customer
              account to receive
              a token.
            </p>
          )}

        </div>
      ) : serving ? (

        // ====================================================
        // SERVING
        // ====================================================

        <div
          style={turnCard}
        >

          <div
            style={{
              fontSize: 64,
            }}
          >
            🎉
          </div>

          <div
            style={eyebrow}
          >
            YOUR TURN
          </div>

          <h1
            style={turnTitle}
          >
            IT'S YOUR TURN!
          </h1>

          <p
            style={muted}
          >
            Your Token
          </p>

          <div
            style={hugeToken}
          >
            #{token}
          </div>

          <p
            style={{
              fontSize: 18,
            }}
          >
            🏢 {queue.name}
          </p>

          <div
            style={
              counterMessage
            }
          >
            📢 Please proceed
            to the counter.
          </div>

        </div>

      ) : completed ? (

        // ====================================================
        // COMPLETED
        // ====================================================

        <div
          style={
            completedCard
          }
        >

          <div
            style={{
              fontSize: 58,
            }}
          >
            ✅
          </div>

          <h1>
            Queue Completed
          </h1>

          <p
            style={muted}
          >
            Your visit for
            this queue has
            been completed.
          </p>

          <div
            style={
              completedToken
            }
          >
            Token #{token}
          </div>

          <p
            style={{
              color:
                "#86efac",
              fontWeight: 800,
            }}
          >
            Thank you for
            using LifeQueue.
          </p>

          <div className="queue-rating">
            <h2>How was your service?</h2>

            {entry.rating ? (
              <>
                <p className="queue-rating-complete">
                  You rated this visit {entry.rating}/5
                </p>
                <button
                  type="button"
                  className="queue-book-again"
                  onClick={bookServiceAgain}
                >
                  Book Service Again
                </button>
              </>
            ) : (
              <>
                <div className="queue-rating-stars">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={
                        value <= ratingValue
                          ? "selected"
                          : ""
                      }
                      onClick={() => setRatingValue(value)}
                      aria-label={`Rate ${value} out of 5`}
                    >
                      {value}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="queue-rating-submit"
                  onClick={submitRating}
                  disabled={submittingRating}
                >
                  {submittingRating ? "Saving..." : "Submit Rating"}
                </button>
              </>
            )}

            {ratingMessage && (
              <p className="queue-rating-message">
                {ratingMessage}
              </p>
            )}
          </div>

        </div>

      ) : (

        // ====================================================
        // WAITING
        // ====================================================

        <div>

          <div
            style={
              waitingCard
            }
          >

            <div
              style={eyebrow}
            >
              YOUR TOKEN
            </div>

            <div
              style={
                hugeToken
              }
            >
              #{token}
            </div>

            <p>
              🔵 Currently
              Serving:{" "}
              <strong>
                #
                {queue.current_token ||
                  0}
              </strong>
            </p>

            <p>
              👥 People Ahead:{" "}
              <strong>
                {peopleAhead}
              </strong>
            </p>

            <p>
              👥 People Waiting:{" "}
              <strong>
                {queue.people_waiting ||
                  0}
              </strong>
            </p>

            <p>
              ⏱️ Estimated
              Wait:{" "}
              <strong>
                {queue.estimated_wait ||
                  0}{" "}
                minutes
              </strong>
            </p>

          </div>

          <div
            style={
              statsGrid
            }
          >

            <Stat
              label="👥 Position"
              value={
                peopleAhead + 1
              }
            />

            <Stat
              label="🎟️ Now Serving"
              value={`#${
                queue.current_token ||
                0
              }`}
            />

            <Stat
              label="⏱️ Estimated Wait"
              value={`${
                queue.estimated_wait ||
                0
              } min`}
            />

          </div>

          <div
            style={
              waitMessage
            }
          >

            <h3>
              ⏳ Please Wait
            </h3>

            <p>
              Your queue status
              will update
              automatically.
            </p>

            <span
              style={muted}
            >
              Live updates every
              3 seconds.
            </span>

          </div>

        </div>
      )}

      {/* ====================================================
          BOTTOM ACTIONS
      ==================================================== */}

      <div
        style={
          bottomActions
        }
      >

        <button
          onClick={() =>
            navigate(
              "/my-queues"
            )
          }
          style={
            secondaryButton
          }
        >
          📋 My Queues
        </button>

        <button
          onClick={() =>
            loadData(true)
          }
          disabled={
            refreshing
          }
          style={
            secondaryButton
          }
        >
          {refreshing
            ? "⏳ Updating..."
            : "🔄 Refresh"}
        </button>

        <button
          onClick={() =>
            navigate(
              "/search"
            )
          }
          style={
            primaryButtonSmall
          }
        >
          🔎 Find More
          Queues
        </button>

      </div>

    </Page>
  );
}

// ============================================================
// STAT COMPONENT
// ============================================================

function Stat({
  label,
  value,
}) {
  return (
    <div
      style={stat}
    >
      <span
        style={muted}
      >
        {label}
      </span>

      <strong
        style={{
          fontSize: 25,
        }}
      >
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
      className="queue-details-page"
      style={page}
    >
      <div
        style={container}
      >
        {children}
      </div>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================

const page = {
  minHeight:
    "100vh",

  background:
    "#f4f7fb",

  color:
    "#172033",

  fontFamily:
    'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const container = {
  maxWidth: 1100,

  margin:
    "0 auto",

  padding:
    "35px 20px 65px",
};

const topBar = {
  display:
    "flex",

  justifyContent:
    "space-between",

  alignItems:
    "center",

  gap: 12,

  flexWrap:
    "wrap",
};

const secondaryButton = {
  padding:
    "11px 16px",

  borderRadius:
    10,

  border:
    "1px solid #d9e2ef",

  background:
    "#ffffff",

  color:
    "#172033",

  fontWeight:
    800,

  cursor:
    "pointer",

  fontSize:
    15,
};

const primaryButton = {
  padding:
    "13px 20px",

  borderRadius:
    10,

  border:
    "none",

  background:
    "#2563eb",

  color:
    "#ffffff",

  fontWeight:
    800,

  cursor:
    "pointer",

  fontSize:
    15,
};

const primaryButtonSmall = {
  padding:
    "11px 16px",

  borderRadius:
    10,

  border:
    "none",

  background:
    "#2563eb",

  color:
    "#ffffff",

  fontWeight:
    800,

  cursor:
    "pointer",

  fontSize:
    15,
};

const liveBadge = {
  padding:
    "8px 12px",

  borderRadius:
    999,

  background:
    "#eaf9ef",

  color:
    "#15803d",

  fontWeight:
    800,

  fontSize:
    13,
};

const liveDot = {
  display:
    "inline-block",

  width: 8,

  height: 8,

  borderRadius:
    "50%",

  background:
    "#22c55e",

  marginRight:
    7,
};

const eyebrow = {
  color:
    "#2563eb",

  fontSize:
    12,

  fontWeight:
    900,

  letterSpacing:
    ".1em",
};

const title = {
  fontSize:
    "clamp(34px, 6vw, 50px)",

  margin:
    "8px 0",

  color:
    "#172033",

  fontWeight:
    900,
};

const service = {
  color:
    "#5d7597",

  fontSize:
    18,
};

const muted = {
  color:
    "#5d7597",

  lineHeight:
    1.6,
};

const errorBox = {
  marginTop:
    18,

  padding:
    15,

  borderRadius:
    12,

  background:
    "#fff1f2",

  border:
    "1px solid #fecdd3",

  color:
    "#be123c",

  fontWeight:
    700,
};

const mainCard = {
  marginTop:
    25,

  padding:
    25,

  borderRadius:
    18,

  background:
    "#ffffff",

  border:
    "1px solid #dce5f0",

  boxShadow:
    "0 12px 30px rgba(31, 52, 84, 0.06)",
};

const statsGrid = {
  display:
    "grid",

  gridTemplateColumns:
    "repeat(auto-fit, minmax(180px, 1fr))",

  gap: 14,

  marginTop:
    18,
};

const stat = {
  padding:
    20,

  borderRadius:
    14,

  background:
    "#f7f9fc",

  border:
    "1px solid #dce5f0",

  display:
    "flex",

  flexDirection:
    "column",

  gap: 8,
};

const joinButton = {
  width:
    "100%",

  marginTop:
    22,

  padding:
    17,

  borderRadius:
    12,

  border:
    "none",

  background:
    "#2563eb",

  color:
    "#ffffff",

  fontWeight:
    900,

  fontSize:
    17,

  cursor:
    "pointer",

  boxShadow:
    "0 10px 24px rgba(37,99,235,.20)",
};

const loginHint = {
  textAlign:
    "center",

  color:
    "#64748b",

  fontSize:
    13,

  marginTop:
    12,
};

const waitingCard = {
  marginTop:
    25,

  padding:
    "35px 20px",

  textAlign:
    "center",

  borderRadius:
    18,

  background:
    "#eff6ff",

  border:
    "2px solid #2563eb",
};

const turnCard = {
  marginTop:
    25,

  padding:
    "45px 20px",

  textAlign:
    "center",

  borderRadius:
    18,

  background:
    "#f0fdf4",

  border:
    "3px solid #22c55e",
};

const turnTitle = {
  color:
    "#15803d",

  fontSize:
    "clamp(30px, 7vw, 50px)",

  margin:
    "10px 0",
};

const hugeToken = {
  fontSize:
    "clamp(65px, 14vw, 100px)",

  fontWeight:
    900,

  color:
    "#2563eb",

  lineHeight:
    1,

  margin:
    "15px 0 20px",
};

const counterMessage = {
  marginTop:
    20,

  padding:
    16,

  borderRadius:
    12,

  background:
    "#dcfce7",

  color:
    "#15803d",

  fontWeight:
    900,
};

const completedCard = {
  marginTop:
    25,

  padding:
    45,

  textAlign:
    "center",

  borderRadius:
    18,

  background:
    "#f0fdf4",

  border:
    "2px solid #22c55e",
};

const completedToken = {
  fontSize:
    28,

  fontWeight:
    900,

  marginTop:
    20,
};

const waitMessage = {
  marginTop:
    18,

  padding:
    22,

  textAlign:
    "center",

  borderRadius:
    14,

  background:
    "#ffffff",

  border:
    "1px solid #dce5f0",
};

const bottomActions = {
  display:
    "flex",

  justifyContent:
    "center",

  gap: 10,

  marginTop:
    28,

  flexWrap:
    "wrap",
};

const card = {
  maxWidth:
    650,

  margin:
    "100px auto",

  padding:
    35,

  borderRadius:
    18,

  background:
    "#ffffff",

  border:
    "1px solid #dce5f0",

  boxShadow:
    "0 12px 30px rgba(31,52,84,.06)",
};

export default QueueDetails;