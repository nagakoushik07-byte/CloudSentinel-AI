
import { useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  CheckCircle2,
  Zap,
  RotateCcw,
  AlertTriangle,
  Database
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

function money(value) {
  return `$${Number(value ?? 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

const eventConfig = {
  APPROVAL: {
    label: "Approval",
    icon: CheckCircle2,
    color: "#22c55e"
  },
  SIMULATION: {
    label: "Simulation",
    icon: Zap,
    color: "#8b5cf6"
  },
  ROLLBACK: {
    label: "Rollback",
    icon: RotateCcw,
    color: "#f59e0b"
  }
};

export default function OptimizationHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/optimization/history?limit=100`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve optimization history.");
      }

      const data = await response.json();

      setHistory(data.history ?? []);
    } catch (err) {
      setError(
        err.message || "Could not connect to the audit history API."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  const approvalCount = history.filter(
    item => item.event_type === "APPROVAL"
  ).length;

  const simulationCount = history.filter(
    item => item.event_type === "SIMULATION"
  ).length;

  const rollbackCount = history.filter(
    item => item.event_type === "ROLLBACK"
  ).length;

  const styles = {
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
      gap: "16px",
      marginBottom: "22px"
    },
    card: {
      background: "#151b28",
      border: "1px solid #293244",
      borderRadius: "12px",
      padding: "20px"
    },
    number: {
      fontSize: "27px",
      fontWeight: 700,
      marginTop: "12px",
      color: "#f8fafc"
    },
    panel: {
      background: "#151b28",
      border: "1px solid #293244",
      borderRadius: "12px",
      overflow: "hidden"
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "14px",
      padding: "20px",
      borderBottom: "1px solid #293244"
    },
    button: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "10px 14px",
      background: "#252d40",
      border: "1px solid #3b465d",
      borderRadius: "8px",
      color: "#f8fafc",
      cursor: "pointer"
    },
    row: {
      display: "grid",
      gridTemplateColumns: "minmax(160px, 1fr) minmax(120px, 1fr) minmax(130px, 1fr) minmax(150px, 1.2fr)",
      gap: "14px",
      padding: "17px 20px",
      borderBottom: "1px solid #252d3b",
      alignItems: "center"
    },
    muted: {
      color: "#8994a8",
      fontSize: "13px"
    },
    badge: {
      display: "inline-flex",
      alignItems: "center",
      gap: "7px",
      fontSize: "12px",
      fontWeight: 600
    }
  };

  return (
    <div>
      <section style={styles.grid}>
        <div style={styles.card}>
          <span style={styles.muted}>Total audit events</span>
          <div style={styles.number}>{history.length}</div>
        </div>

        <div style={styles.card}>
          <span style={styles.muted}>Approvals</span>
          <div style={styles.number}>{approvalCount}</div>
        </div>

        <div style={styles.card}>
          <span style={styles.muted}>Simulations</span>
          <div style={styles.number}>{simulationCount}</div>
        </div>

        <div style={styles.card}>
          <span style={styles.muted}>Rollbacks</span>
          <div style={styles.number}>{rollbackCount}</div>
        </div>
      </section>

      <section style={styles.panel}>
        <div style={styles.header}>
          <div>
            <h3 style={{ margin: 0 }}>Optimization audit history</h3>
            <p style={{ ...styles.muted, marginBottom: 0 }}>
              A persistent record of optimization workflow activities
            </p>
          </div>

          <button
            style={styles.button}
            onClick={loadHistory}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "Refreshing..." : "Refresh history"}
          </button>
        </div>

        <div
          style={{
            ...styles.row,
            background: "#1a2231",
            color: "#9ba8bd",
            fontSize: "11px",
            fontWeight: 700
          }}
        >
          <span>RESOURCE</span>
          <span>EVENT</span>
          <span>MONTHLY SAVINGS</span>
          <span>DATE & TIME</span>
        </div>

        {error && (
          <div style={{ padding: 22, color: "#f87171" }}>
            <AlertTriangle size={17} />
            <p>{error}</p>
            <button style={styles.button} onClick={loadHistory}>
              Try again
            </button>
          </div>
        )}

        {!error && loading && (
          <div style={{ padding: 30, textAlign: "center", color: "#9ba8bd" }}>
            Loading audit history...
          </div>
        )}

        {!error && !loading && history.length === 0 && (
          <div style={{ padding: 40, textAlign: "center" }}>
            <Database size={30} color="#8b5cf6" />
            <h3>No audit events yet</h3>
            <p style={styles.muted}>
              Approve an optimization or run a simulation to create your first record.
            </p>
          </div>
        )}

        {!error && !loading && history.map(item => {
          const config =
            eventConfig[item.event_type] ?? eventConfig.APPROVAL;

          const EventIcon = config.icon;

          return (
            <div key={item.id} style={styles.row}>
              <div>
                <strong>{item.resource_name}</strong>
                <div style={styles.muted}>{item.resource_id}</div>
              </div>

              <div>
                <span style={{ ...styles.badge, color: config.color }}>
                  <EventIcon size={15} />
                  {config.label}
                </span>
                <div style={styles.muted}>
                  {item.previous_status} → {item.new_status}
                </div>
              </div>

              <div>
                <strong>{money(item.estimated_monthly_savings)}</strong>
                <div style={styles.muted}>Estimated / month</div>
              </div>

              <div>
                <strong style={{ fontSize: "12px" }}>
                  {formatDate(item.created_at)}
                </strong>
                <div style={styles.muted}>
                  {item.description}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <div
        style={{
          marginTop: 16,
          padding: 15,
          border: "1px solid #344052",
          borderRadius: 10,
          color: "#aab5c7",
          fontSize: 13
        }}
      >
        <Database size={15} style={{ verticalAlign: "middle", marginRight: 8 }} />
        Records are stored in SQLite. All recorded optimization actions are
        simulations and do not modify real AWS resources.
      </div>
    </div>
  );
}
