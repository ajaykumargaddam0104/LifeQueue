import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "./config";

function Analytics() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = async () => {
    try {
      setError("");

      const response = await fetch(
        `${API}/api/stats`
      );

      const contentType =
        response.headers.get("content-type") || "";

      const text = await response.text();

      if (!contentType.includes("application/json")) {
        throw new Error(
          "Server returned a non-JSON response. Check your API URL."
        );
      }

      let data;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          "Server returned invalid JSON."
        );
      }

      if (!response.ok) {
        throw new Error(
          data?.message ||
            "Unable to load statistics"
        );
      }

      setStats(data);
    } catch (error) {
      console.error(
        "ANALYTICS ERROR:",
        error
      );

      setError(
        error.message ||
          "Unable to load analytics"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();

    const interval = setInterval(
      loadStats,
      10000
    );

    return () =>
      clearInterval(interval);
  }, []);

  const cards = stats
    ? [
        {
          title: "Total Users",
          value: Number(stats.users) || 0,
          icon: "👥",
          description: "Registered customers",
        },
        {
          title: "Total Queues",
          value: Number(stats.queues) || 0,
          icon: "📋",
          description: "Queues created",
        },
        {
          title: "Active Queues",
          value:
            Number(stats.activeQueues) || 0,
          icon: "🟢",
          description: "Currently active",
        },
        {
          title: "Waiting",
          value: Number(stats.waiting) || 0,
          icon: "⏳",
          description: "Customers waiting",
        },
        {
          title: "Serving",
          value: Number(stats.serving) || 0,
          icon: "🎫",
          description: "Currently serving",
        },
        {
          title: "Completed",
          value:
            Number(stats.completed) || 0,
          icon: "✅",
          description: "Completed tokens",
        },
      ]
    : [];

  const totalActivity = stats
    ? (Number(stats.waiting) || 0) +
      (Number(stats.serving) || 0) +
      (Number(stats.completed) || 0)
    : 0;

  const getPercentage = (value) => {
    if (!totalActivity) {
      return 0;
    }

    return Math.round(
      ((Number(value) || 0) /
        totalActivity) *
        100
    );
  };

  return (
    <div className="analytics-page">

      {/* ==========================================
          HEADER
      ========================================== */}

      <header className="analytics-header">
        <div>
          <Link
            to="/"
            className="analytics-logo"
          >
            <span className="analytics-logo-icon">
              LQ
            </span>

            LifeQueue
          </Link>
        </div>

        <Link
          to="/"
          className="analytics-back"
        >
          ← Back to Home
        </Link>
      </header>

      {/* ==========================================
          MAIN
      ========================================== */}

      <main className="analytics-container">

        <section className="analytics-intro">
          <div>

            <div className="analytics-label">
              LIFEQUEUE ANALYTICS
            </div>

            <h1>
              Queue Overview
            </h1>

            <p>
              Monitor customers, queues and
              real-time queue activity.
            </p>

          </div>

          <button
            className="analytics-refresh"
            onClick={loadStats}
            disabled={loading}
          >
            {loading
              ? "Loading..."
              : "↻ Refresh"}
          </button>
        </section>

        {/* ==========================================
            ERROR
        ========================================== */}

        {error && (
          <div className="analytics-error">
            ⚠️ {error}
          </div>
        )}

        {/* ==========================================
            LOADING
        ========================================== */}

        {loading && !stats ? (
          <div className="analytics-loading">

            <div className="analytics-spinner"></div>

            <p>
              Loading analytics...
            </p>

          </div>
        ) : (
          <>

            {/* ==========================================
                STAT CARDS
            ========================================== */}

            <section className="analytics-grid">

              {cards.map((card) => (
                <div
                  className="analytics-card"
                  key={card.title}
                >

                  <div className="analytics-card-top">

                    <div className="analytics-card-icon">
                      {card.icon}
                    </div>

                  </div>

                  <div className="analytics-card-title">
                    {card.title}
                  </div>

                  <div className="analytics-card-value">
                    {card.value}
                  </div>

                  <div className="analytics-card-description">
                    {card.description}
                  </div>

                </div>
              ))}

            </section>

            {/* ==========================================
                ACTIVITY
            ========================================== */}

            <section className="analytics-panel">

              <div className="analytics-panel-heading">

                <div>

                  <h2>
                    Queue Activity
                  </h2>

                  <p>
                    Current overall queue activity
                  </p>

                </div>

                <span className="analytics-live">
                  ● LIVE
                </span>

              </div>

              <div className="activity-list">

                {/* WAITING */}

                <div className="activity-row">

                  <div className="activity-info">

                    <span className="activity-icon">
                      ⏳
                    </span>

                    <div>

                      <strong>
                        Waiting
                      </strong>

                      <small>
                        Customers waiting
                      </small>

                    </div>

                  </div>

                  <div className="activity-number">
                    {Number(stats.waiting) || 0}
                  </div>

                  <div className="activity-bar-wrapper">

                    <div
                      className="activity-bar"
                      style={{
                        width: `${getPercentage(
                          stats.waiting
                        )}%`,
                      }}
                    ></div>

                  </div>

                </div>

                {/* SERVING */}

                <div className="activity-row">

                  <div className="activity-info">

                    <span className="activity-icon">
                      🎫
                    </span>

                    <div>

                      <strong>
                        Serving
                      </strong>

                      <small>
                        Customers being served
                      </small>

                    </div>

                  </div>

                  <div className="activity-number">
                    {Number(stats.serving) || 0}
                  </div>

                  <div className="activity-bar-wrapper">

                    <div
                      className="activity-bar"
                      style={{
                        width: `${getPercentage(
                          stats.serving
                        )}%`,
                      }}
                    ></div>

                  </div>

                </div>

                {/* COMPLETED */}

                <div className="activity-row">

                  <div className="activity-info">

                    <span className="activity-icon">
                      ✅
                    </span>

                    <div>

                      <strong>
                        Completed
                      </strong>

                      <small>
                        Completed customers
                      </small>

                    </div>

                  </div>

                  <div className="activity-number">
                    {Number(stats.completed) || 0}
                  </div>

                  <div className="activity-bar-wrapper">

                    <div
                      className="activity-bar"
                      style={{
                        width: `${getPercentage(
                          stats.completed
                        )}%`,
                      }}
                    ></div>

                  </div>

                </div>

              </div>

            </section>

            {/* ==========================================
                SYSTEM STATUS
            ========================================== */}

            <section className="analytics-status">

              <div className="status-icon">
                ✓
              </div>

              <div>

                <strong>
                  LifeQueue system is operational
                </strong>

                <p>
                  Analytics are connected to the
                  live LifeQueue backend.
                </p>

              </div>

            </section>

          </>
        )}

      </main>

    </div>
  );
}

export default Analytics;