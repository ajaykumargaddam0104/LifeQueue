import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import API from "../api";

import {
  getStaff,
  getAuthHeaders,
  logoutStaff,
} from "../auth";

function StaffDashboard() {
  const navigate = useNavigate();

  const [staff, setStaff] = useState(
    getStaff()
  );

  const [queues, setQueues] = useState([]);
  const [selectedQueue, setSelectedQueue] =
    useState(null);

  const [entries, setEntries] = useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [callingNext, setCallingNext] =
    useState(false);

  const [completing, setCompleting] =
    useState(false);

  const [newQueueName, setNewQueueName] =
    useState("");

  const [queueService, setQueueService] =
    useState("");

  const [estimatedWait, setEstimatedWait] =
    useState("0");

  const [creatingQueue, setCreatingQueue] =
    useState(false);

  // ==========================================================
  // SESSION
  // ==========================================================

  useEffect(() => {
    const currentStaff = getStaff();

    if (
      !currentStaff?.id ||
      currentStaff.role !== "staff"
    ) {
      navigate("/staff-login", {
        replace: true,
      });

      return;
    }

    setStaff(currentStaff);

    loadQueues(currentStaff);
  }, []);

  // ==========================================================
  // HEADERS
  // ==========================================================

  const getHeaders = () => {
    const currentStaff = getStaff();

    if (!currentStaff?.id) {
      throw new Error(
        "Staff session expired. Please login again."
      );
    }

    return {
      ...getAuthHeaders("staff"),
    };
  };

  // ==========================================================
  // JSON HELPER
  // ==========================================================

  const readResponse = async (
    response
  ) => {
    let data;

    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      throw new Error(
        data?.message ||
          `Request failed (${response.status})`
      );
    }

    return data;
  };

  // ==========================================================
  // LOAD QUEUES
  // ==========================================================

  const loadQueues = async (
    currentStaff = getStaff()
  ) => {
    try {
      setError("");

      if (!currentStaff?.id) {
        navigate("/staff-login", {
          replace: true,
        });

        return;
      }

      const response = await fetch(
        `${API}/api/staff/queues`,
        {
          headers: {
            ...getAuthHeaders("staff"),
          },
        }
      );

      const data =
        await readResponse(response);

      const list =
        Array.isArray(data)
          ? data
          : [];

      setQueues(list);

      setSelectedQueue(
        (previous) => {
          if (!previous) {
            return list[0] || null;
          }

          return (
            list.find(
              (queue) =>
                Number(queue.id) ===
                Number(previous.id)
            ) ||
            list[0] ||
            null
          );
        }
      );
    } catch (error) {
      console.error(
        "STAFF QUEUES ERROR:",
        error
      );

      setError(
        error.message ||
          "Unable to load staff queues."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // LOAD ENTRIES
  // ==========================================================

  const loadEntries = async (
    queueId
  ) => {
    if (!queueId) {
      setEntries([]);
      return;
    }

    try {
      const response = await fetch(
        `${API}/api/queues/${queueId}/entries`
        , {
          headers: getHeaders(),
        }
      );

      const data =
        await readResponse(response);

      setEntries(
        Array.isArray(data)
          ? data
          : []
      );
    } catch (error) {
      console.error(
        "STAFF ENTRIES ERROR:",
        error
      );

      setError(
        error.message ||
          "Unable to load queue entries."
      );
    }
  };

  // ==========================================================
  // SELECTED QUEUE
  // ==========================================================

  useEffect(() => {
    if (selectedQueue?.id) {
      loadEntries(
        selectedQueue.id
      );
    } else {
      setEntries([]);
    }
  }, [selectedQueue?.id]);

  // ==========================================================
  // AUTO REFRESH
  // ==========================================================

  useEffect(() => {
    const interval =
      setInterval(() => {
        const currentStaff =
          getStaff();

        if (!currentStaff?.id) {
          logoutStaff();

          navigate(
            "/staff-login",
            {
              replace: true,
            }
          );

          return;
        }

        loadQueues(currentStaff);

        if (selectedQueue?.id) {
          loadEntries(
            selectedQueue.id
          );
        }
      }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [
    selectedQueue?.id,
  ]);

  // ==========================================================
  // CALL NEXT
  // ==========================================================

  const callNext = async () => {
    if (!selectedQueue) {
      return;
    }

    try {
      setCallingNext(true);
      setError("");

      const response = await fetch(
        `${API}/api/queues/${selectedQueue.id}/next`,
        {
          method: "POST",
          headers: getHeaders(),
        }
      );

      await readResponse(response);

      await loadQueues();

      await loadEntries(
        selectedQueue.id
      );
    } catch (error) {
      console.error(
        "CALL NEXT ERROR:",
        error
      );

      setError(
        error.message ||
          "Unable to call next token."
      );
    } finally {
      setCallingNext(false);
    }
  };

  // ==========================================================
  // COMPLETE
  // ==========================================================

  const completeCurrentToken =
    async () => {
      if (!selectedQueue) {
        return;
      }

      try {
        setCompleting(true);
        setError("");

        const response = await fetch(
          `${API}/api/queues/${selectedQueue.id}/complete`,
          {
            method: "POST",
            headers: getHeaders(),
          }
        );

        await readResponse(response);

        await loadQueues();

        await loadEntries(
          selectedQueue.id
        );
      } catch (error) {
        console.error(
          "COMPLETE ERROR:",
          error
        );

        setError(
          error.message ||
            "Unable to complete token."
        );
      } finally {
        setCompleting(false);
      }
    };

  const createQueue = async (event) => {
    event.preventDefault();

    if (!newQueueName.trim() || !queueService.trim()) {
      setError("Queue name and service are required.");
      return;
    }

    try {
      setCreatingQueue(true);
      setError("");

      const response = await fetch(
        `${API}/api/queues`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getHeaders(),
          },
          body: JSON.stringify({
            name: newQueueName.trim(),
            service: queueService.trim(),
            estimatedWait: Number(estimatedWait) || 0,
          }),
        }
      );

      const data = await readResponse(response);
      await loadQueues();

      if (data.queue) {
        setSelectedQueue(data.queue);
      }

      setNewQueueName("");
      setQueueService("");
      setEstimatedWait("0");
    } catch (error) {
      console.error("CREATE QUEUE ERROR:", error);
      setError(error.message || "Unable to create queue.");
    } finally {
      setCreatingQueue(false);
    }
  };

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = () => {
    logoutStaff();

    setStaff(null);
    setQueues([]);
    setEntries([]);
    setSelectedQueue(null);

    navigate("/staff-login", {
      replace: true,
    });
  };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div style={page}>
        <div style={centerCard}>
          <div style={bigIcon}>
            👨‍💼
          </div>

          <h2>
            Loading Staff Dashboard
          </h2>

          <p>
            Loading your assigned queues...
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

        <div style={header}>
          <div>
            <div style={badge}>
              STAFF DASHBOARD
            </div>

            <h1 style={heading}>
              Welcome, {staff?.name}
            </h1>

            <p style={subheading}>
              {staff?.email}
            </p>
          </div>

          <button
            onClick={handleLogout}
            style={logoutButton}
          >
            Logout
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div style={errorBox}>
            ⚠️ {error}
          </div>
        )}

        {/* QUEUES */}

        <div style={section}>
          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>
                My Assigned Queues
              </h2>

              <p style={sectionDescription}>
                Select a queue to manage customers.
              </p>
            </div>

            <button
              onClick={() =>
                loadQueues()
              }
              style={refreshButton}
            >
              ↻ Refresh
            </button>
          </div>

          <form
            onSubmit={createQueue}
            style={createQueueForm}
          >
            <input
              value={newQueueName}
              onChange={(event) =>
                setNewQueueName(event.target.value)
              }
              placeholder="Queue name"
              maxLength={150}
              style={queueInput}
            />

            <input
              value={queueService}
              onChange={(event) =>
                setQueueService(event.target.value)
              }
              placeholder="Service name"
              maxLength={150}
              style={queueInput}
            />

            <input
              type="number"
              min="0"
              value={estimatedWait}
              onChange={(event) =>
                setEstimatedWait(event.target.value)
              }
              placeholder="Wait (minutes)"
              style={queueInputSmall}
            />

            <button
              type="submit"
              disabled={creatingQueue}
              style={createQueueButton}
            >
              {creatingQueue ? "Creating..." : "+ Create Queue"}
            </button>
          </form>

          {queues.length === 0 ? (
            <div style={empty}>
              <div style={emptyIcon}>
                🏥
              </div>

              <h3>
                No Queue Assigned
              </h3>

              <p>
                You don't have a queue assigned
                yet. Ask the administrator to
                assign one.
              </p>
            </div>
          ) : (
            <div style={queueGrid}>
              {queues.map((queue) => {
                const active =
                  Number(
                    selectedQueue?.id
                  ) ===
                  Number(queue.id);

                return (
                  <button
                    key={queue.id}
                    onClick={() =>
                      setSelectedQueue(queue)
                    }
                    style={{
                      ...queueCard,
                      ...(active
                        ? selectedQueueCard
                        : {}),
                    }}
                  >
                    <div style={queueIcon}>
                      🏥
                    </div>

                    <div>
                      <h3 style={queueName}>
                        {queue.name}
                      </h3>

                      <p style={service}>
                        {queue.service}
                      </p>

                      <div style={queueStats}>
                        <span>
                          Waiting:{" "}
                          <strong>
                            {
                              queue.people_waiting
                            }
                          </strong>
                        </span>

                        <span>
                          Serving:{" "}
                          <strong>
                            {
                              queue.current_token ||
                              0
                            }
                          </strong>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* SELECTED QUEUE */}

        {selectedQueue && (
          <div style={section}>

            <div style={selectedHeader}>
              <div>
                <div style={badge}>
                  ACTIVE QUEUE
                </div>

                <h2 style={selectedTitle}>
                  {selectedQueue.name}
                </h2>

                <p style={sectionDescription}>
                  {selectedQueue.service}
                </p>
              </div>

              <div style={tokenBox}>
                <span>
                  NOW SERVING
                </span>

                <strong>
                  {selectedQueue.current_token ||
                    0}
                </strong>
              </div>
            </div>

            {/* ENTRIES */}

            <div style={entriesBox}>
              <h3>
                Customer Queue
              </h3>

              {entries.length === 0 ? (
                <div style={emptySmall}>
                  No customers are currently
                  waiting.
                </div>
              ) : (
                <div>
                  {entries.map(
                    (entry, index) => (
                      <div
                        key={entry.id}
                        style={{
                          ...entryRow,
                          background:
                            entry.status ===
                            "serving"
                              ? "#eff6ff"
                              : "#ffffff",
                        }}
                      >
                        <div
                          style={
                            tokenCircle
                          }
                        >
                          {entry.token}
                        </div>

                        <div
                          style={{
                            flex: 1,
                          }}
                        >
                          <strong>
                            {entry.name ||
                              "Customer"}
                          </strong>

                          <p
                            style={{
                              margin:
                                "4px 0 0",
                              color:
                                "#64748b",
                              fontSize:
                                "13px",
                            }}
                          >
                            {entry.email ||
                              "Customer"}
                          </p>
                        </div>

                        <span
                          style={{
                            ...statusBadge,
                            background:
                              entry.status ===
                              "serving"
                                ? "#dbeafe"
                                : "#fef3c7",
                            color:
                              entry.status ===
                              "serving"
                                ? "#1d4ed8"
                                : "#92400e",
                          }}
                        >
                          {entry.status ===
                          "serving"
                            ? "SERVING"
                            : index === 0
                            ? "NEXT"
                            : "WAITING"}
                        </span>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* ACTIONS */}

            <div style={actions}>
              <button
                onClick={callNext}
                disabled={
                  callingNext ||
                  entries.length === 0 ||
                  Number(
                    selectedQueue.current_token
                  ) > 0
                }
                style={{
                  ...primaryButton,
                  opacity:
                    callingNext ||
                    entries.length === 0 ||
                    Number(
                      selectedQueue.current_token
                    ) > 0
                      ? 0.5
                      : 1,
                }}
              >
                {callingNext
                  ? "Calling..."
                  : Number(
                      selectedQueue.current_token
                    ) > 0
                  ? "Token Serving"
                  : "▶ Call Next Token"}
              </button>

              <button
                onClick={
                  completeCurrentToken
                }
                disabled={
                  completing ||
                  Number(
                    selectedQueue.current_token
                  ) === 0
                }
                style={{
                  ...completeButton,
                  opacity:
                    completing ||
                    Number(
                      selectedQueue.current_token
                    ) === 0
                      ? 0.5
                      : 1,
                }}
              >
                {completing
                  ? "Completing..."
                  : "✓ Complete Current Token"}
              </button>
            </div>

          </div>
        )}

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
  maxWidth: "1200px",
  margin: "0 auto",
  padding: "35px 22px 60px",
};

const createQueueForm = {
  display: "flex",
  gap: "10px",
  flexWrap: "wrap",
  margin: "20px 0",
  padding: "16px",
  background: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
};

const queueInput = {
  flex: "1 1 200px",
  minWidth: "180px",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  fontSize: "14px",
  boxSizing: "border-box",
};

const queueInputSmall = {
  width: "140px",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  fontSize: "14px",
  boxSizing: "border-box",
};

const createQueueButton = {
  padding: "11px 16px",
  border: "none",
  borderRadius: "7px",
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: "700",
  cursor: "pointer",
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
  background: "#dbeafe",
  color: "#1d4ed8",
  fontSize: "12px",
  fontWeight: 900,
  letterSpacing: ".08em",
};

const heading = {
  margin: "12px 0 5px",
  fontSize: "34px",
  fontWeight: 900,
};

const subheading = {
  margin: 0,
  color: "#64748b",
};

const logoutButton = {
  border: "none",
  borderRadius: "10px",
  padding: "12px 20px",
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

const section = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "20px",
  padding: "25px",
  marginBottom: "24px",
  boxShadow:
    "0 10px 30px rgba(15,23,42,.05)",
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  flexWrap: "wrap",
  marginBottom: "22px",
};

const sectionTitle = {
  margin: 0,
  fontSize: "22px",
};

const sectionDescription = {
  color: "#64748b",
  margin: "6px 0 0",
};

const refreshButton = {
  border: "1px solid #dbe3ef",
  borderRadius: "10px",
  padding: "10px 15px",
  background: "#ffffff",
  color: "#2563eb",
  fontWeight: 800,
  cursor: "pointer",
};

const queueGrid = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(250px, 1fr))",
  gap: "15px",
};

const queueCard = {
  display: "flex",
  alignItems: "flex-start",
  gap: "15px",
  textAlign: "left",
  width: "100%",
  padding: "18px",
  borderRadius: "15px",
  border: "1px solid #e2e8f0",
  background: "#ffffff",
  cursor: "pointer",
};

const selectedQueueCard = {
  border: "2px solid #2563eb",
  background: "#eff6ff",
};

const queueIcon = {
  width: "44px",
  height: "44px",
  display: "grid",
  placeItems: "center",
  borderRadius: "12px",
  background: "#dbeafe",
  fontSize: "21px",
};

const queueName = {
  margin: "0 0 5px",
  fontSize: "17px",
};

const service = {
  margin: "0 0 12px",
  color: "#64748b",
  fontSize: "14px",
};

const queueStats = {
  display: "flex",
  gap: "14px",
  color: "#475569",
  fontSize: "13px",
};

const selectedHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "20px",
  flexWrap: "wrap",
  marginBottom: "25px",
};

const selectedTitle = {
  margin: "10px 0 0",
  fontSize: "28px",
};

const tokenBox = {
  minWidth: "150px",
  textAlign: "center",
  padding: "18px",
  borderRadius: "15px",
  background: "#eff6ff",
  color: "#1d4ed8",
};

const entriesBox = {
  border: "1px solid #e5e7eb",
  borderRadius: "15px",
  overflow: "hidden",
};

const entryRow = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  padding: "15px",
  borderBottom: "1px solid #edf0f4",
};

const tokenCircle = {
  width: "45px",
  height: "45px",
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: 900,
};

const statusBadge = {
  padding: "6px 10px",
  borderRadius: "7px",
  fontSize: "11px",
  fontWeight: 900,
};

const actions = {
  display: "flex",
  justifyContent: "center",
  gap: "15px",
  flexWrap: "wrap",
  marginTop: "25px",
};

const primaryButton = {
  border: "none",
  borderRadius: "11px",
  padding: "14px 24px",
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: 900,
  cursor: "pointer",
};

const completeButton = {
  border: "none",
  borderRadius: "11px",
  padding: "14px 24px",
  background: "#16a34a",
  color: "#ffffff",
  fontWeight: 900,
  cursor: "pointer",
};

const empty = {
  textAlign: "center",
  padding: "45px 20px",
  color: "#64748b",
};

const emptyIcon = {
  fontSize: "40px",
};

const emptySmall = {
  padding: "30px",
  textAlign: "center",
  color: "#64748b",
};

const centerCard = {
  textAlign: "center",
  padding: "50px",
};

const bigIcon = {
  fontSize: "45px",
  marginBottom: "15px",
};

export default StaffDashboard;