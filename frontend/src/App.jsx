
import { useState, useEffect } from "react";
import {
  LayoutDashboard, Cloud, Server, BrainCircuit, Wallet,
  Settings, Bell, Search, ArrowUpRight, ArrowDownRight,
  AlertTriangle, CheckCircle2, Activity, Zap, ShieldCheck,
  ChevronDown, Menu, X, RefreshCw, TrendingDown,
  CircleDollarSign, Sparkles, TrendingUp, ShieldAlert,
  ClipboardCheck, Info, History
} from "lucide-react";

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, PieChart, Pie, Cell
} from "recharts";

import "./index.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

const chartColors = [
  "#8b5cf6", "#06b6d4", "#22c55e", "#f59e0b", "#64748b"
];

function App() {
  const [active, setActive] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [resources, setResources] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [costAnalytics, setCostAnalytics] = useState(null);
  const [reviewed, setReviewed] = useState([]);
  const [search, setSearch] = useState("");
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(true);
  const [optimizationWorkflows, setOptimizationWorkflows] = useState([]);
  const [workflowSummary, setWorkflowSummary] = useState({});
  const [actionLoading, setActionLoading] = useState("");
  const [workflowError, setWorkflowError] = useState("");
  const [auditHistory, setAuditHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyFilter, setHistoryFilter] = useState("ALL");

  // ------------------------------------------------
  // LOAD BACKEND DATA
  // ------------------------------------------------

  async function loadData() {
    setLoading(true);

    try {
      const [
        dashboardResponse,
        resourcesResponse,
        analysisResponse,
        analyticsResponse,
        optimizationResponse
      ] = await Promise.all([
        fetch(`${API_BASE_URL}/api/dashboard`),
        fetch(`${API_BASE_URL}/api/resources`),
        fetch(`${API_BASE_URL}/api/analyze`),
        fetch(`${API_BASE_URL}/api/cost-analytics`),
        fetch(`${API_BASE_URL}/api/optimization`)
      ]);

      if (
        !dashboardResponse.ok ||
        !resourcesResponse.ok ||
        !analysisResponse.ok ||
        !analyticsResponse.ok ||
        !optimizationResponse.ok
      ) {
        throw new Error("Backend returned an error");
      }

      const dashboardData = await dashboardResponse.json();
      const resourcesData = await resourcesResponse.json();
      const analysisData = await analysisResponse.json();
      const analyticsData = await analyticsResponse.json();
      const optimizationData = await optimizationResponse.json();

      setOptimizationWorkflows(
        Array.isArray(optimizationData)
          ? optimizationData
          : optimizationData.workflows ?? []
      );
      setWorkflowSummary(optimizationData.summary ?? optimizationData.counts ?? {});
      setWorkflowError("");

      setDashboard(dashboardData);

      setCostAnalytics({
        ...analyticsData,
        current_month_cost:
          analyticsData.current_month_cost ??
          analyticsData.total_monthly_cost ??
          0,
        next_month_forecast:
          analyticsData.next_month_forecast ??
          analyticsData.forecast ??
          0,
        spending_trend:
          analyticsData.spending_trend ??
          analyticsData.historical_spending ??
          []
      });

      // Normalize resource fields from the Python backend
      setResources(
        (resourcesData.resources ?? []).map(resource => ({
          ...resource,
          id: resource.resource_id ?? resource.id,
          name: resource.resource_name ?? resource.name,
          type: resource.configuration ??
            `${resource.resource_type} ${resource.instance_type ?? ""}`,
          cpu: resource.cpu_utilization ?? resource.cpu,
          memory: resource.memory_utilization ?? resource.memory,
          network: resource.network_activity ?? resource.network,
          disk: resource.disk_activity ?? resource.disk,
          cost: Number(resource.monthly_cost ?? 0)
        }))
      );

      // Normalize recommendation fields
      setRecommendations(
        (analysisData.recommendations ?? []).map(item => ({
          id: item.resource_id,
          title: item.resource_name ?? item.name,
          detail: item.reason,
          action: item.recommended_action,
          saving: Number(
            item.potential_monthly_savings ?? item.monthly_savings ?? 0
          ),
          annualSaving: Number(
            item.potential_annual_savings ?? item.annual_savings ?? 0
          ),
          cpu: item.cpu_utilization,
          memory: item.memory_utilization,
          network: item.network_activity,
          disk: item.disk_activity,
          usagePattern: item.usage_pattern,
          recommendationType: item.recommendation_type,
          monthlyCost: Number(item.monthly_cost ?? 0),
          tag: item.resource_type ?? "EC2",
          priority: item.priority ?? "Medium",

          // New explainability fields
          confidence: item.confidence_score ?? 0,
          riskLevel: item.risk_level ?? "Unknown",
          evidence: item.evidence ?? [],
          requiresApproval: item.requires_approval ?? true,
          status: item.status ?? "Pending Review"
        }))
      );

      setApiError("");

    } catch (error) {
      console.error("API connection failed:", error);

      setApiError(
        "Unable to connect to backend. Make sure the Python server is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);


  // ------------------------------------------------
  // LOAD OPTIMIZATION AUDIT HISTORY
  // ------------------------------------------------

  async function loadAuditHistory() {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/optimization/history?limit=500`
      );

      if (!response.ok) {
        throw new Error("The audit history API returned an error.");
      }

      const data = await response.json();
      setAuditHistory(Array.isArray(data.history) ? data.history : []);
    } catch (error) {
      console.error("Audit history could not be loaded:", error);
      setHistoryError(
        error.message || "Unable to load optimization audit history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    if (active === "Optimization History") {
      loadAuditHistory();
    }
  }, [active]);

  // ------------------------------------------------
  // CALCULATED VALUES
  // ------------------------------------------------

  const totalCost = dashboard?.total_monthly_cost ?? 0;

  const potentialSavings = recommendations.reduce(
    (sum, item) => sum + item.saving, 0
  );

  const annualSavings = recommendations.reduce(
    (sum, item) => sum + item.annualSaving, 0
  );

  const navItems = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Cost Analytics", icon: Wallet },
    { label: "Resources", icon: Server },
    { label: "AI Recommendations", icon: BrainCircuit },
    { label: "Optimization", icon: Zap },
    { label: "Optimization History", icon: History }
  ];

  const filteredResources = resources.filter(resource =>
    (resource.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (resource.id ?? "").toLowerCase().includes(search.toLowerCase())
  );

  async function runWorkflowAction(resourceId, action) {
    const actionKey = `${resourceId}:${action}`;
    setActionLoading(actionKey);
    setWorkflowError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/optimization/${action}/${encodeURIComponent(resourceId)}`,
        { method: "POST" }
      );

      if (!response.ok) {
        let message = "The optimization action could not be completed.";
        try {
          const errorData = await response.json();
          message = errorData.detail ?? errorData.message ?? message;
        } catch {
          // Keep the fallback message when the response is not JSON.
        }
        throw new Error(message);
      }

      const workflowResponse = await fetch(`${API_BASE_URL}/api/optimization`);
      if (!workflowResponse.ok) {
        throw new Error("Action completed, but workflow status could not be refreshed.");
      }

      const workflowData = await workflowResponse.json();
      setOptimizationWorkflows(
        Array.isArray(workflowData)
          ? workflowData
          : workflowData.workflows ?? []
      );
      setWorkflowSummary(workflowData.summary ?? workflowData.counts ?? {});
      // Keep the audit page current after an approval, simulation or rollback.
      await loadAuditHistory();
    } catch (error) {
      console.error("Optimization workflow action failed:", error);
      setWorkflowError(error.message || "Unable to complete optimization action.");
    } finally {
      setActionLoading("");
    }
  }

  // ------------------------------------------------
  // REUSABLE COMPONENTS
  // ------------------------------------------------

  function MetricValue({ label, value }) {
    return (
      <div className="metric-value">
        <span>{label}</span>
        <strong>{value ?? "N/A"}%</strong>
      </div>
    );
  }

  function RiskBadge({ risk }) {
    const normalized = (risk ?? "Unknown").toLowerCase();

    return (
      <span className={`risk-badge risk-${normalized}`}>
        <ShieldAlert size={13} />
        {risk ?? "Unknown"} risk
      </span>
    );
  }

  function ConfidenceDisplay({ value }) {
    return (
      <div className="confidence-section">
        <div className="confidence-heading">
          <span>
            <BrainCircuit size={15} />
            Rule-based confidence score
          </span>
          <strong>{value}%</strong>
        </div>

        <div className="confidence-track">
          <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
        </div>

        <small>
          Indicative score from predefined rules, not a calibrated ML probability.
        </small>
      </div>
    );
  }

  // ------------------------------------------------
  // RESOURCE TABLE
  // ------------------------------------------------

  function ResourceTable({ items }) {
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>RESOURCE</th>
              <th>CONFIGURATION</th>
              <th>CPU</th>
              <th>MEMORY</th>
              <th>NETWORK</th>
              <th>DISK</th>
              <th>USAGE PATTERN</th>
              <th>MONTHLY COST</th>
              <th>STATUS</th>
            </tr>
          </thead>

          <tbody>
            {items.map(resource => (
              <tr key={resource.id}>
                <td>
                  <div className="resource-name">
                    <div className="resource-icon">
                      <Server size={17} />
                    </div>

                    <div>
                      <strong>{resource.name}</strong>
                      <small>{resource.id}</small>
                    </div>
                  </div>
                </td>

                <td>{resource.type}</td>

                {[
                  resource.cpu,
                  resource.memory,
                  resource.network,
                  resource.disk
                ].map((value, index) => (
                  <td key={index}>
                    <div className="cpu-cell">
                      <span>{value ?? "N/A"}%</span>
                      <div className="cpu-track">
                        <i style={{ width: `${value ?? 0}%` }} />
                      </div>
                    </div>
                  </td>
                ))}

                <td>
                  <span className="usage-pattern">
                    {resource.usage_pattern ?? "Unavailable"}
                  </span>
                </td>

                <td className="cost-cell">
                  ${Number(resource.cost).toFixed(2)}
                </td>

                <td>
                  <span className={`status ${
                    resource.status === "Healthy"
                      ? "healthy"
                      : resource.status === "Idle"
                      ? "idle"
                      : "under"
                  }`}>
                    {resource.status}
                  </span>
                </td>
              </tr>
            ))}

            {items.length === 0 && (
              <tr>
                <td colSpan="9" className="empty-row">
                  {loading
                    ? "Loading resources..."
                    : "No matching resources found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  // ------------------------------------------------
  // EXPLAINABLE RECOMMENDATION CARDS
  // ------------------------------------------------

  function RecommendationList({ items }) {
    return (
      <div className="recommendation-list">
        {items.map(item => {
          return (
            <div className="recommendation" key={item.id}>
              <div className="rec-indicator">
                <Zap size={18} />
              </div>

              <div className="rec-content">
                <div className="rec-title">
                  <strong>{item.title}</strong>

                  <span className={`priority ${
                    item.priority.toLowerCase()
                  }`}>
                    {item.priority} priority
                  </span>
                </div>

                <span className="rec-tag">
                  {item.recommendationType || item.tag}
                </span>

                <p>{item.detail}</p>

                {/* Confidence and risk */}
                <div className="explainability-panel">
                  <div className="explainability-heading">
                    <div>
                      <BrainCircuit size={17} />
                      <strong>Explainable analysis</strong>
                    </div>

                    <RiskBadge risk={item.riskLevel} />
                  </div>

                  <ConfidenceDisplay value={item.confidence} />

                  {/* Evidence */}
                  <div className="evidence-section">
                    <h4>
                      <ClipboardCheck size={16} />
                      Detection evidence
                    </h4>

                    {item.evidence.length > 0 ? (
                      <ul>
                        {item.evidence.map((evidence, index) => (
                          <li key={index}>
                            <CheckCircle2 size={14} />
                            {evidence}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No evidence details available.</p>
                    )}
                  </div>
                </div>

                {/* Resource metrics */}
                <div className="recommendation-metrics">
                  <MetricValue label="CPU" value={item.cpu} />
                  <MetricValue label="Memory" value={item.memory} />
                  <MetricValue label="Network" value={item.network} />
                  <MetricValue label="Disk" value={item.disk} />
                </div>

                <p>
                  <strong>Usage pattern:</strong>{" "}
                  {item.usagePattern || "Unavailable"}
                </p>

                <p>
                  <strong>Monthly resource cost:</strong>{" "}
                  ${Number(item.monthlyCost).toFixed(2)}
                </p>

                <p>
                  <strong>Recommended action:</strong> {item.action}
                </p>

                {/* Approval guardrail */}
                <div className="approval-notice">
                  <ShieldCheck size={17} />

                  <div>
                    <strong>Administrator approval required</strong>
                    <p>
                      This is a recommendation only. No cloud resource
                      will be modified automatically.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rec-saving">
                <strong>${Number(item.saving).toFixed(2)}</strong>
                <span>potential / month</span>

                <strong style={{ marginTop: "10px" }}>
                  ${Number(item.annualSaving).toFixed(2)}
                </strong>
                <span>potential / year</span>

                <button
                  className="approve-button"
                  onClick={() => setActive("Optimization")}
                >
                  Review workflow
                </button>
              </div>
            </div>
          );
        })}

        {items.length === 0 && (
          <div className="empty-row">
            {loading
              ? "Loading recommendations..."
              : "No optimization opportunities found."}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------
  // SPENDING CHART
  // ------------------------------------------------

  function SpendingChart() {
    const trend = costAnalytics?.spending_trend ?? [];

    return (
      <div className="panel spending-panel">
        <div className="panel-heading">
          <div>
            <h3>Cloud spending trends</h3>
            <p>Monthly expenditure from analytics API</p>
          </div>
        </div>

        <div className="chart-legend">
          <span></span> Monthly spending <small>USD</small>
        </div>

        <div className="spending-chart">
          {trend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <defs>
                  <linearGradient
                    id="spendGradient"
                    x1="0" y1="0" x2="0" y2="1"
                  >
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#242b3a"
                  strokeDasharray="3 5"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  stroke="#687386"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  stroke="#687386"
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: "#151b28",
                    border: "1px solid #30394b",
                    borderRadius: 10,
                    color: "#fff"
                  }}
                  formatter={value => [`$${value}`, "Monthly spend"]}
                />

                <Area
                  type="monotone"
                  dataKey="cost"
                  stroke="#9b78ff"
                  strokeWidth={2.5}
                  fill="url(#spendGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="empty-row">Loading spending data...</p>
          )}
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // SERVICE COST CHART
  // ------------------------------------------------

  function ServiceChart() {
    const services = (costAnalytics?.service_breakdown ?? []).map(
      (item, index) => ({
        ...item,
        name: item.service,
        color: chartColors[index % chartColors.length],
        percentage: item.percentage ??
          (totalCost ? (item.cost / totalCost) * 100 : 0)
      })
    );

    const total = costAnalytics?.current_month_cost ?? totalCost;

    return (
      <div className="panel services-panel">
        <div className="panel-heading">
          <div>
            <h3>Cost by service</h3>
            <p>Current monitored resource cost breakdown</p>
          </div>
        </div>

        <div className="donut-wrap">
          {services.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={services}
                  dataKey="cost"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={91}
                  paddingAngle={4}
                  stroke="none"
                >
                  {services.map(item => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: "#151b28",
                    border: "1px solid #30394b",
                    borderRadius: 10,
                    color: "#fff"
                  }}
                  formatter={value => [`$${value}`, "Resource cost"]}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="empty-row">Loading service data...</p>
          )}

          <div className="donut-center">
            <strong>${Number(total).toLocaleString("en-US")}</strong>
            <span>Monthly cost</span>
          </div>
        </div>

        <div className="service-legend">
          {services.map(item => (
            <div key={item.name}>
              <span className="legend-name">
                <i style={{ background: item.color }} />
                {item.name}
              </span>

              <strong>
                ${Number(item.cost).toLocaleString("en-US")}
              </strong>
            </div>
          ))}

          {services.length === 0 && (
            <p>No service data available.</p>
          )}
        </div>
      </div>
    );
  }

  // ------------------------------------------------
  // DASHBOARD STATISTICS
  // ------------------------------------------------

  function StatsCards() {
    return (
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total cloud spend</span>
            <div className="stat-icon purple">
              <CircleDollarSign />
            </div>
          </div>

          <h2>
            {dashboard
              ? `$${totalCost.toLocaleString("en-US")}`
              : "..."}
          </h2>

          <div className="stat-foot">
            <span className="negative">
              <ArrowUpRight size={14} /> Demo data
            </span>
            <span>monthly resource cost</span>
          </div>

          <div className="stat-progress">
            <div style={{ width: "72%" }} />
          </div>

          <small>Illustrative budget progress</small>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Potential savings</span>
            <div className="stat-icon green">
              <TrendingDown />
            </div>
          </div>

          <h2>
            ${potentialSavings.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })}
            <small>/mo</small>
          </h2>

          <div className="stat-foot">
            <span className="positive">
              <ArrowDownRight size={14} /> Estimated
            </span>
            <span>potential reduction</span>
          </div>

          <div className="stat-extra">
            <Sparkles size={14} />
            Based on detected opportunities
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Monitored resources</span>
            <div className="stat-icon blue">
              <Server />
            </div>
          </div>

          <h2>{dashboard?.total_resources ?? "..."}</h2>

          <div className="stat-foot">
            <span className="positive">
              {dashboard?.healthy_resources ?? 0} healthy
            </span>
            <span> · {dashboard?.idle_resources ?? 0} idle</span>
          </div>

          <div className="stat-extra">
            <Activity size={14} />
            Across monitored resources
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Optimization alerts</span>
            <div className="stat-icon orange">
              <AlertTriangle />
            </div>
          </div>

          <h2>{recommendations.length}</h2>

          <div className="stat-foot">
            <span className="negative">Action recommended</span>
          </div>

          <div className="stat-extra">
            <ShieldCheck size={14} />
            Awaiting administrator review
          </div>
        </div>
      </section>
    );
  }

  // ------------------------------------------------
  // OVERVIEW PAGE
  // ------------------------------------------------

  function OverviewPage() {
    return (
      <>
        <StatsCards />

        <section className="charts-grid">
          <SpendingChart />
          <ServiceChart />
        </section>

        <section className="panel resources-panel">
          <div className="panel-heading resource-heading">
            <div>
              <h3>Resource intelligence</h3>
              <p>
                Multi-metric infrastructure utilization and health monitoring
              </p>
            </div>

            <button
              className="subtle-button"
              onClick={() => setActive("Resources")}
            >
              View all <ArrowUpRight size={14} />
            </button>
          </div>

          <ResourceTable items={resources.slice(0, 4)} />
        </section>

        <section className="panel recommendations-panel">
          <div className="panel-heading">
            <div>
              <div className="ai-heading">
                <div className="ai-icon">
                  <BrainCircuit size={19} />
                </div>
                <h3>Explainable intelligence insights</h3>
                <span className="beta-tag">INTELLIGENCE 3.0</span>
              </div>

              <p>
                Recommendations with confidence scores, risk and evidence
              </p>
            </div>

            <button
              className="subtle-button"
              onClick={() => setActive("AI Recommendations")}
            >
              Explore all <ArrowUpRight size={14} />
            </button>
          </div>

          <RecommendationList items={recommendations.slice(0, 3)} />
        </section>
      </>
    );
  }

  // ------------------------------------------------
  // RESOURCES PAGE
  // ------------------------------------------------

  function ResourcesPage() {
    return (
      <section className="panel resources-panel">
        <div className="panel-heading resource-heading">
          <div>
            <h3>Monitored cloud resources</h3>
            <p>
              Multi-metric resource intelligence from the Python backend
            </p>
          </div>

          <div className="resource-actions">
            <div className="search-box">
              <Search size={15} />

              <input
                placeholder="Search resources..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <button className="refresh-button" onClick={loadData}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>
        </div>

        <div className="stat-foot" style={{ padding: "0 20px 18px" }}>
          <span className="positive">
            {resources.length} resources loaded
          </span>
          <span> · Backend data</span>
        </div>

        <div className="demo-notice">
          <Activity size={17} />
          <span>
            Resource Intelligence 3.0 evaluates CPU, memory, network,
            disk activity and usage patterns. Metrics are simulated.
          </span>
        </div>

        <ResourceTable items={filteredResources} />
      </section>
    );
  }

  // ------------------------------------------------
  // RECOMMENDATIONS PAGE
  // ------------------------------------------------

  function RecommendationsPage() {
    return (
      <>
        <StatsCards />

        <section className="panel recommendations-panel">
          <div className="panel-heading">
            <div>
              <div className="ai-heading">
                <div className="ai-icon">
                  <BrainCircuit size={19} />
                </div>
                <h3>Explainable resource recommendations</h3>
              </div>

              <p>
                Understand why resources are flagged and what action is suggested
              </p>
            </div>

            <button className="refresh-button" onClick={loadData}>
              <RefreshCw size={16} /> Re-analyze
            </button>
          </div>

          <div className="demo-notice">
            <Info size={17} />
            <span>
              The engine uses multi-metric rule-based checks. Confidence
              scores are indicative, risk levels are heuristic, and savings
              are estimates rather than verified reductions.
            </span>
          </div>

          <RecommendationList items={recommendations} />
        </section>
      </>
    );
  }

  // ------------------------------------------------
  // COST ANALYTICS PAGE
  // ------------------------------------------------

  function AnalyticsPage() {
    const forecast = costAnalytics?.next_month_forecast;
    const current = costAnalytics?.current_month_cost;

    const change = current !== undefined && forecast !== undefined
      ? forecast - current
      : 0;

    return (
      <>
        <StatsCards />

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Current monthly cost</span>
              <div className="stat-icon purple">
                <Wallet />
              </div>
            </div>

            <h2>
              {current !== undefined
                ? `$${Number(current).toFixed(2)}`
                : "..."}
            </h2>

            <div className="stat-extra">
              Calculated from monitored resources
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Next month forecast</span>
              <div className="stat-icon blue">
                <TrendingUp />
              </div>
            </div>

            <h2>
              {forecast !== undefined
                ? `$${Number(forecast).toFixed(2)}`
                : "..."}
            </h2>

            <div className="stat-extra">
              Based on recent spending changes
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Forecast change</span>
              <div className="stat-icon orange">
                <Activity />
              </div>
            </div>

            <h2>
              {forecast !== undefined
                ? `${change >= 0 ? "+" : "-"}$${Math.abs(change).toFixed(2)}`
                : "..."}
            </h2>

            <div className="stat-extra">
              Estimated change from current month
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Potential annual savings</span>
              <div className="stat-icon green">
                <TrendingDown />
              </div>
            </div>

            <h2>${annualSavings.toFixed(2)}</h2>

            <div className="stat-extra">
              If identified opportunities are realized
            </div>
          </div>
        </section>

        <section className="charts-grid">
          <SpendingChart />
          <ServiceChart />
        </section>

        <section className="panel resources-panel">
          <div className="panel-heading">
            <div>
              <h3>Service cost breakdown</h3>
              <p>Cost contribution by monitored service</p>
            </div>
          </div>

          <div style={{ padding: "20px" }}>
            {(costAnalytics?.service_breakdown ?? []).map(
              (item, index) => {
                const percentage = item.percentage ??
                  (current ? (item.cost / current) * 100 : 0);

                return (
                  <div
                    key={item.service}
                    style={{ marginBottom: "22px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                        gap: "12px"
                      }}
                    >
                      <strong>{item.service}</strong>
                      <strong>
                        ${Number(item.cost).toFixed(2)}
                        {" "}({percentage.toFixed(1)}%)
                      </strong>
                    </div>

                    <div className="cpu-track" style={{ height: "9px" }}>
                      <i
                        style={{
                          width: `${percentage}%`,
                          background: chartColors[index % chartColors.length]
                        }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </section>

        <div className="demo-notice">
          <AlertTriangle size={17} />
          <span>
            Historical spending figures are illustrative demo data.
            Current resource costs are calculated from simulated backend
            resources. Forecasts are estimates, not actual AWS billing.
          </span>
        </div>
      </>
    );
  }

  // ------------------------------------------------
  // OPTIMIZATION PAGE
  // ------------------------------------------------

  function OptimizationPage() {
    const money = value => `$${Number(value ?? 0).toFixed(2)}`;

    const getResourceName = workflow => {
      const id = workflow.resource_id ?? workflow.id;
      const recommendation = recommendations.find(item => item.id === id);
      return workflow.resource_name ?? workflow.name ?? recommendation?.title ?? id ?? "Cloud resource";
    };

    const getStatus = workflow => {
      if (workflow.rolled_back || workflow.status === "Rolled Back") return "Rolled Back";
      if (workflow.simulated || workflow.status === "Simulated") return "Simulated";
      if (workflow.approved || workflow.status === "Approved") return "Approved";
      return workflow.status ?? "Pending Review";
    };

    const pendingCount = optimizationWorkflows.filter(item => getStatus(item) === "Pending Review").length;
    const approvedCount = optimizationWorkflows.filter(item => getStatus(item) === "Approved").length;
    const simulatedCount = optimizationWorkflows.filter(item => getStatus(item) === "Simulated").length;
    const rolledBackCount = optimizationWorkflows.filter(item => getStatus(item) === "Rolled Back").length;
    const simulatedSavings = optimizationWorkflows
      .filter(item => getStatus(item) === "Simulated")
      .reduce((sum, item) => sum + Number(item.estimated_monthly_savings ?? 0), 0);

    const kpis = [
      { label: "Pending review", value: workflowSummary.pending_review ?? pendingCount },
      { label: "Approved", value: workflowSummary.approved ?? approvedCount },
      { label: "Simulated", value: workflowSummary.simulated ?? simulatedCount },
      { label: "Rolled back", value: workflowSummary.rolled_back ?? rolledBackCount }
    ];

    return (
      <>
        <section className="optimization-kpis">
          {kpis.map(item => (
            <div className="optimization-kpi" key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
          <div className="optimization-kpi optimization-kpi-savings">
            <span>Simulated monthly savings</span>
            <strong>{money(workflowSummary.simulated_monthly_savings ?? simulatedSavings)}</strong>
          </div>
        </section>

        <section className="panel recommendations-panel optimization-panel">
          <div className="panel-heading">
            <div>
              <div className="ai-heading">
                <div className="ai-icon"><Zap size={19} /></div>
                <h3>Optimization workflow center</h3>
              </div>
              <p>Approve, simulate and roll back proposed resource optimizations.</p>
            </div>
            <button className="refresh-button" onClick={loadData} disabled={loading || Boolean(actionLoading)}>
              <RefreshCw size={16} /> Refresh workflows
            </button>
          </div>

          <div className="demo-notice">
            <ShieldCheck size={17} />
            <span>
              <strong>Simulation-only safety mode:</strong> approval records your review,
              simulation estimates the possible cost impact, and rollback resets the simulation.
              No AWS resource is changed and no real savings are generated.
            </span>
          </div>

          {workflowError && (
            <div className="workflow-error">
              <AlertTriangle size={16} /> {workflowError}
            </div>
          )}

          <div className="workflow-list">
            {optimizationWorkflows.map(workflow => {
              const resourceId = workflow.resource_id ?? workflow.id;
              const status = getStatus(workflow);
              const isPending = status === "Pending Review";
              const isApproved = status === "Approved";
              const isSimulated = status === "Simulated";
              const isBusy = actionLoading.startsWith(`${resourceId}:`);
              const originalCost = Number(workflow.original_monthly_cost ?? workflow.monthly_cost ?? 0);
              const simulatedCost = Number(workflow.simulated_monthly_cost ?? originalCost);
              const estimatedSavings = Number(workflow.estimated_monthly_savings ?? 0);
              const maxCost = Math.max(originalCost, simulatedCost, 1);
              const rollbackPlan = workflow.rollback_plan;

              return (
                <article className="workflow-card" key={resourceId}>
                  <div className="workflow-card-top">
                    <div>
                      <h4>{getResourceName(workflow)}</h4>
                      <small>{resourceId}</small>
                    </div>
                    <span className={`workflow-status status-${status.toLowerCase().replace(/\s+/g, "-")}`}>
                      {status}
                    </span>
                  </div>

                  <p className="workflow-action">
                    {workflow.recommended_action ??
                      recommendations.find(item => item.id === resourceId)?.action ??
                      "Review the recommended resource optimization."}
                  </p>

                  <div className="workflow-cost-grid">
                    <div>
                      <span>Original monthly cost</span>
                      <strong>{money(originalCost)}</strong>
                    </div>
                    <div>
                      <span>Simulated monthly cost</span>
                      <strong>{isSimulated || status === "Rolled Back" ? money(simulatedCost) : "Not simulated"}</strong>
                    </div>
                    <div>
                      <span>Estimated monthly savings</span>
                      <strong className="workflow-saving">{money(estimatedSavings)}</strong>
                    </div>
                  </div>

                  <div className="workflow-comparison">
                    <div className="workflow-bar-row">
                      <span>Before</span>
                      <div className="workflow-bar-track">
                        <i style={{ width: `${(originalCost / maxCost) * 100}%` }} />
                      </div>
                      <strong>{money(originalCost)}</strong>
                    </div>
                    <div className="workflow-bar-row">
                      <span>After</span>
                      <div className="workflow-bar-track">
                        <i className="after-bar" style={{ width: `${(simulatedCost / maxCost) * 100}%` }} />
                      </div>
                      <strong>{isSimulated || status === "Rolled Back" ? money(simulatedCost) : "—"}</strong>
                    </div>
                  </div>

                  {rollbackPlan && (
                    <div className="workflow-rollback-plan">
                      <strong><ShieldCheck size={15} /> Rollback plan</strong>
                      <p>{typeof rollbackPlan === "string" ? rollbackPlan : JSON.stringify(rollbackPlan)}</p>
                    </div>
                  )}

                  <div className="workflow-actions">
                    {isPending && (
                      <button className="workflow-button primary" onClick={() => runWorkflowAction(resourceId, "approve")} disabled={Boolean(actionLoading)}>
                        {isBusy ? "Approving..." : <><CheckCircle2 size={15} /> Approve recommendation</>}
                      </button>
                    )}
                    {isApproved && (
                      <button className="workflow-button primary" onClick={() => runWorkflowAction(resourceId, "simulate")} disabled={Boolean(actionLoading)}>
                        {isBusy ? "Simulating..." : <><Zap size={15} /> Run cost simulation</>}
                      </button>
                    )}
                    {isSimulated && (
                      <button className="workflow-button danger" onClick={() => runWorkflowAction(resourceId, "rollback")} disabled={Boolean(actionLoading)}>
                        {isBusy ? "Rolling back..." : <><RefreshCw size={15} /> Roll back simulation</>}
                      </button>
                    )}
                    {status === "Rolled Back" && (
                      <span className="workflow-complete"><CheckCircle2 size={15} /> Simulation rolled back</span>
                    )}
                  </div>
                </article>
              );
            })}

            {optimizationWorkflows.length === 0 && (
              <div className="empty-row">
                {loading ? "Loading optimization workflows..." : "No optimization workflows are available. Refresh the data to load recommendations."}
              </div>
            )}
          </div>
        </section>
      </>
    );
  }

  // ------------------------------------------------
  // OPTIMIZATION HISTORY AND AUDIT LOGS PAGE
  // ------------------------------------------------

  function OptimizationHistoryPage() {
    const filteredHistory = auditHistory.filter(item =>
      historyFilter === "ALL" || item.event_type === historyFilter
    );

    const approvalCount = auditHistory.filter(
      item => item.event_type === "APPROVAL"
    ).length;
    const simulationCount = auditHistory.filter(
      item => item.event_type === "SIMULATION"
    ).length;
    const rollbackCount = auditHistory.filter(
      item => item.event_type === "ROLLBACK"
    ).length;

    const formatAuditDate = value => {
      if (!value) return "Date unavailable";
      const date = new Date(value);
      return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString();
    };

    const eventPresentation = {
      APPROVAL: { label: "Approval", icon: CheckCircle2, className: "healthy" },
      SIMULATION: { label: "Simulation", icon: Zap, className: "under" },
      ROLLBACK: { label: "Rollback", icon: RefreshCw, className: "idle" }
    };

    const historyCardStyle = {
      background: "var(--card-bg, #151b28)",
      border: "1px solid var(--border-color, #293244)",
      borderRadius: "12px",
      padding: "18px",
      minWidth: 0
    };

    return (
      <>
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total audit events</span>
              <div className="stat-icon purple"><History /></div>
            </div>
            <h2>{auditHistory.length}</h2>
            <div className="stat-extra">Recorded workflow activities</div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Approvals</span>
              <div className="stat-icon green"><CheckCircle2 /></div>
            </div>
            <h2>{approvalCount}</h2>
            <div className="stat-extra">Administrator approval events</div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Simulations</span>
              <div className="stat-icon blue"><Zap /></div>
            </div>
            <h2>{simulationCount}</h2>
            <div className="stat-extra">Cost impact simulations</div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Rollbacks</span>
              <div className="stat-icon orange"><RefreshCw /></div>
            </div>
            <h2>{rollbackCount}</h2>
            <div className="stat-extra">Simulation rollback events</div>
          </div>
        </section>

        <section className="panel resources-panel">
          <div className="panel-heading resource-heading">
            <div>
              <div className="ai-heading">
                <div className="ai-icon"><History size={19} /></div>
                <h3>Optimization audit trail</h3>
              </div>
              <p>Chronological record of approvals, simulations and rollbacks.</p>
            </div>

            <div className="resource-actions">
              <select
                value={historyFilter}
                onChange={event => setHistoryFilter(event.target.value)}
                aria-label="Filter audit history by event type"
                style={{
                  background: "#151b28",
                  color: "inherit",
                  border: "1px solid #30394b",
                  borderRadius: "8px",
                  padding: "10px 12px"
                }}
              >
                <option value="ALL">All events</option>
                <option value="APPROVAL">Approvals</option>
                <option value="SIMULATION">Simulations</option>
                <option value="ROLLBACK">Rollbacks</option>
              </select>

              <button
                className="refresh-button"
                onClick={loadAuditHistory}
                disabled={historyLoading}
              >
                <RefreshCw size={16} />
                {historyLoading ? "Refreshing..." : "Refresh history"}
              </button>
            </div>
          </div>

          <div className="demo-notice">
            <ShieldCheck size={17} />
            <span>
              Audit events are stored in the local SQLite database. They record
              simulated workflow activity only; no real AWS resources are changed.
            </span>
          </div>

          {historyError && (
            <div className="workflow-error">
              <AlertTriangle size={16} />
              <span>{historyError}</span>
              <button className="refresh-button" onClick={loadAuditHistory}>
                Try again
              </button>
            </div>
          )}

          {historyLoading && auditHistory.length === 0 && !historyError && (
            <div className="empty-row">Loading optimization history...</div>
          )}

          {!historyLoading && !historyError && auditHistory.length === 0 && (
            <div className="empty-row" style={{ padding: "44px 20px" }}>
              <History size={30} />
              <h3>No audit events yet</h3>
              <p>Approve an optimization, run a simulation or roll one back to create the first record.</p>
            </div>
          )}

          {auditHistory.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>RESOURCE</th>
                    <th>EVENT</th>
                    <th>STATUS CHANGE</th>
                    <th>EST. MONTHLY SAVINGS</th>
                    <th>DATE &amp; TIME</th>
                    <th>DETAILS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map(item => {
                    const presentation = eventPresentation[item.event_type] ?? {
                      label: item.event_type ?? "Event",
                      icon: Info,
                      className: "under"
                    };
                    const EventIcon = presentation.icon;

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="resource-name">
                            <div className="resource-icon"><Server size={16} /></div>
                            <div>
                              <strong>{item.resource_name}</strong>
                              <small>{item.resource_id}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`status ${presentation.className}`}>
                            <EventIcon size={13} /> {presentation.label}
                          </span>
                        </td>
                        <td>
                          <span>{item.previous_status || "—"}</span>
                          <br />
                          <strong>{item.new_status}</strong>
                        </td>
                        <td className="cost-cell">
                          ${Number(item.estimated_monthly_savings ?? 0).toFixed(2)}
                        </td>
                        <td>{formatAuditDate(item.created_at)}</td>
                        <td>
                          <details>
                            <summary style={{ cursor: "pointer" }}>View details</summary>
                            <p style={{ minWidth: "180px", whiteSpace: "normal" }}>
                              {item.description}
                            </p>
                            {item.details && Object.keys(item.details).length > 0 && (
                              <pre style={{
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                                fontSize: "11px",
                                color: "#9ba8bd"
                              }}>
                                {JSON.stringify(item.details, null, 2)}
                              </pre>
                            )}
                          </details>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan="6" className="empty-row">
                        No events match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="demo-notice">
          <Info size={17} />
          <span>
            Savings shown here are estimates from the demo analysis rules, not
            verified cost reductions or actual AWS billing results.
          </span>
        </div>
      </>
    );
  }

  // ------------------------------------------------
  // SETTINGS PAGE
  // ------------------------------------------------

  function SettingsPage() {
    return (
      <section className="panel resources-panel">
        <div className="panel-heading">
          <div>
            <h3>Workspace settings</h3>
            <p>CloudSentinel AI demo configuration</p>
          </div>
        </div>

        <div style={{ padding: 22 }}>
          <h3>Backend connection</h3>

          <p>
            {apiError ||
              "Python FastAPI backend connection configured."}
          </p>

          <p>Backend URL: {API_BASE_URL}</p>
          <p>Environment: Simulated AWS demo</p>
          <p>Intelligence engine: Explainable multi-metric rule-based analysis</p>

          <button className="refresh-button" onClick={loadData}>
            <RefreshCw size={16} /> Refresh connection
          </button>
        </div>
      </section>
    );
  }

  // ------------------------------------------------
  // MAIN APPLICATION
  // ------------------------------------------------

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Cloud size={23} />
          </div>

          <div>
            <h2>
              CloudSentinel<span>AI</span>
            </h2>
            <p>CLOUD INTELLIGENCE</p>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-icon">
            <Activity size={18} />
          </div>

          <div>
            <strong>Demo Workspace</strong>
            <small>Simulated AWS environment</small>
          </div>

          <ChevronDown size={15} />
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => {
                setActive(label);
                setMenuOpen(false);
              }}
              className={`nav-item ${
                active === label ? "nav-active" : ""
              }`}
            >
              <Icon size={18} />
              <span>{label}</span>

              {label === "AI Recommendations" && (
                <span className="nav-count">
                  {recommendations.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="nav-label management-label">
          MANAGEMENT
        </div>

        <button
          className={`nav-item ${
            active === "Settings" ? "nav-active" : ""
          }`}
          onClick={() => {
            setActive("Settings");
            setMenuOpen(false);
          }}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">
              <Sparkles size={18} />
            </div>

            <strong>Intelligent cloud savings</strong>

            <p>
              Find hidden costs and make smarter infrastructure decisions.
            </p>

            <span>Powered by CloudSentinel AI</span>
          </div>

          <div className="profile">
            <div className="avatar">CS</div>

            <div>
              <strong>Cloud Admin</strong>
              <small>Administrator</small>
            </div>

            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span> <strong>{active}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="environment">
              <span></span> DEMO ENVIRONMENT
            </div>

            <button className="icon-button" title="Notifications">
              <Bell size={19} />
              <i></i>
            </button>

            <div className="top-avatar">CS</div>
          </div>
        </header>

        <div className="page-container">
          <section className="welcome-section">
            <div>
              <div className="eyebrow">
                <span className="live-dot"></span>
                CLOUD INTELLIGENCE PLATFORM
              </div>

              <h1>
                {active === "Overview" ? "Cloud overview" : active}
              </h1>

              <p>
                {active === "Resources"
                  ? "Inspect your monitored infrastructure and resource utilization."
                  : active === "AI Recommendations"
                  ? "Discover opportunities to reduce cloud infrastructure costs."
                  : active === "Cost Analytics"
                  ? "Explore cloud expenditure, service costs and estimated forecasts."
                  : active === "Optimization"
                  ? "Review recommendations before taking optimization actions."
                  : active === "Optimization History"
                  ? "Review previous approvals, simulations and rollback audit records."
                  : active === "Settings"
                  ? "Manage your CloudSentinel AI demo workspace."
                  : "Monitor infrastructure spending, discover inefficiencies and optimize cloud costs."}
              </p>
            </div>

            <div className="header-actions">
              <button
                className="refresh-button"
                onClick={loadData}
                disabled={loading}
              >
                <RefreshCw size={16} />
                {loading ? "Loading..." : "Refresh data"}
              </button>
            </div>
          </section>

          <div className="demo-notice">
            <AlertTriangle size={17} />
            <span>
              <strong>Demo mode:</strong> All resources use simulated AWS data.
              No live AWS account is connected.
            </span>
          </div>

          {apiError && (
            <div className="demo-notice">
              <AlertTriangle size={17} />
              <span>{apiError}</span>
            </div>
          )}

          {active === "Overview" && <OverviewPage />}
          {active === "Resources" && <ResourcesPage />}
          {active === "AI Recommendations" && <RecommendationsPage />}
          {active === "Cost Analytics" && <AnalyticsPage />}
          {active === "Optimization" && <OptimizationPage />}
          {active === "Optimization History" && <OptimizationHistoryPage />}
          {active === "Settings" && <SettingsPage />}

          <footer className="footer">
            <span>© 2026 CloudSentinel AI</span>
            <span>
              <i /> Backend-connected demo environment
            </span>
            <span>Built for intelligent cloud optimization</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
