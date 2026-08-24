import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      navigate("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
    } catch (error) {
      console.error("PROFILE USER ERROR:", error);

      localStorage.removeItem("user");
      navigate("/login");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <h2>Loading profile...</h2>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "40px 20px",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          maxWidth: "700px",
          margin: "0 auto",
        }}
      >
        {/* HEADER */}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "30px",
            flexWrap: "wrap",
            gap: "15px",
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                color: "#0f172a",
              }}
            >
              👤 My Profile
            </h1>

            <p
              style={{
                color: "#64748b",
                marginTop: "8px",
              }}
            >
              Manage your LifeQueue account.
            </p>
          </div>

          <button
            onClick={handleLogout}
            style={{
              padding: "10px 18px",
              border: "none",
              borderRadius: "8px",
              background: "#dc2626",
              color: "white",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>

        {/* PROFILE CARD */}

        <div
          style={{
            background: "white",
            borderRadius: "16px",
            padding: "30px",
            boxShadow:
              "0 4px 15px rgba(0,0,0,0.08)",
          }}
        >
          {/* PROFILE ICON */}

          <div
            style={{
              textAlign: "center",
              marginBottom: "30px",
            }}
          >
            <div
              style={{
                width: "90px",
                height: "90px",
                borderRadius: "50%",
                background: "#dbeafe",
                color: "#2563eb",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                margin: "0 auto 15px",
                fontSize: "40px",
              }}
            >
              👤
            </div>

            <h2
              style={{
                margin: "5px 0",
                color: "#0f172a",
              }}
            >
              {user.name}
            </h2>

            <span
              style={{
                display: "inline-block",
                marginTop: "8px",
                padding: "5px 12px",
                borderRadius: "20px",
                background:
                  user.role === "staff" ||
                  user.role === "admin"
                    ? "#dcfce7"
                    : "#dbeafe",
                color:
                  user.role === "staff" ||
                  user.role === "admin"
                    ? "#166534"
                    : "#1d4ed8",
                fontSize: "13px",
                fontWeight: "bold",
              }}
            >
              {(user.role || "customer").toUpperCase()}
            </span>
          </div>

          <hr
            style={{
              border: "none",
              borderTop:
                "1px solid #e2e8f0",
              marginBottom: "25px",
            }}
          />

          {/* USER INFORMATION */}

          <div
            style={{
              display: "grid",
              gap: "18px",
            }}
          >
            <div
              style={{
                padding: "18px",
                background: "#f8fafc",
                borderRadius: "10px",
              }}
            >
              <p
                style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                User ID
              </p>

              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "18px",
                  fontWeight: "bold",
                }}
              >
                #{user.id}
              </p>
            </div>

            <div
              style={{
                padding: "18px",
                background: "#f8fafc",
                borderRadius: "10px",
              }}
            >
              <p
                style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                Full Name
              </p>

              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "18px",
                  fontWeight: "bold",
                }}
              >
                {user.name}
              </p>
            </div>

            <div
              style={{
                padding: "18px",
                background: "#f8fafc",
                borderRadius: "10px",
              }}
            >
              <p
                style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                Email Address
              </p>

              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "18px",
                  fontWeight: "bold",
                  wordBreak: "break-word",
                }}
              >
                {user.email}
              </p>
            </div>

            <div
              style={{
                padding: "18px",
                background: "#f8fafc",
                borderRadius: "10px",
              }}
            >
              <p
                style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                Account Type
              </p>

              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: "18px",
                  fontWeight: "bold",
                }}
              >
                {user.role === "staff"
                  ? "Staff"
                  : user.role === "admin"
                  ? "Administrator"
                  : "Customer"}
              </p>
            </div>
          </div>

          {/* ACTIONS */}

          <div
            style={{
              display: "flex",
              gap: "12px",
              marginTop: "30px",
              flexWrap: "wrap",
            }}
          >
            <Link
              to="/my-queues"
              style={{
                flex: 1,
                minWidth: "180px",
                textAlign: "center",
                padding: "12px",
                background: "#2563eb",
                color: "white",
                textDecoration: "none",
                borderRadius: "8px",
                fontWeight: "bold",
                boxSizing: "border-box",
              }}
            >
              🎫 My Queues
            </Link>

            <Link
              to="/search"
              style={{
                flex: 1,
                minWidth: "180px",
                textAlign: "center",
                padding: "12px",
                background: "#e2e8f0",
                color: "#0f172a",
                textDecoration: "none",
                borderRadius: "8px",
                fontWeight: "bold",
                boxSizing: "border-box",
              }}
            >
              🔎 Find a Queue
            </Link>
          </div>

          <div
            style={{
              textAlign: "center",
              marginTop: "25px",
            }}
          >
            <Link to="/">
              ← Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;