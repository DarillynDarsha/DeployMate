// ==========================================
// DEPLOYMATE - ACTIVITY HISTORY
// Account-Based Project Activity Tracking
// ==========================================

import React, {
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";

import {
  Activity,
  Search,
  RefreshCw,
  Trash2,
  ScanSearch,
  Settings,
  Hammer,
  Rocket,
  Wrench,
  ExternalLink,
  Clock,
} from "lucide-react";

import {
  getAllProjectActivities,
  clearAllProjectHistory,
} from "../utils/projectHistory";

import "./ActivityHistory.css";

// ==========================================
// ACTIVITY TYPE CONFIGURATION
// ==========================================

const ACTIVITY_TYPES = {
  SCAN: {
    label: "Project Scan",
    icon: ScanSearch,
    className: "scan",
  },

  CONFIGURATION: {
    label: "Configuration Check",
    icon: Settings,
    className: "configuration",
  },

  BUILD: {
    label: "Build Verification",
    icon: Hammer,
    className: "build",
  },

  DEPLOYMENT: {
    label: "Deployment Check",
    icon: Rocket,
    className: "deployment",
  },

  POST_DEPLOYMENT: {
    label: "Post-Deployment",
    icon: ExternalLink,
    className: "post-deployment",
  },

  FIX: {
    label: "Code Fix",
    icon: Wrench,
    className: "fix",
  },
};

// ==========================================
// ACTIVITY HISTORY COMPONENT
// ==========================================

function ActivityHistory() {
  const [activities, setActivities] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("ALL");

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD ACCOUNT PROJECTS AND ACTIVITIES
  // ==========================================

  const loadActivities = useCallback(async () => {
  try {
    setError("");

    const token = localStorage.getItem("deploymate_token");

    if (!token) {
      throw new Error(
        "Your session has expired. Please login again."
      );
    }

    // Fetch logged-in user's activities from MongoDB
    const allActivities = await getAllProjectActivities();

    // Normalize and sort activities
    const normalizedActivities = allActivities.map(
      (activity) => ({
        ...activity,
        type: String(activity.type || "SCAN").toUpperCase(),
        projectId: String(activity.projectId || ""),
        projectName: activity.projectName || "Unknown Project",
      })
    );

    normalizedActivities.sort(
      (a, b) =>
        new Date(b.timestamp || b.createdAt || 0) -
        new Date(a.timestamp || a.createdAt || 0)
    );

    setActivities(normalizedActivities);

  } catch (err) {
    console.error("Unable to load activity history:", err);

    setActivities([]);
    setError(err.message || "Unable to load activity history.");

  } finally {
    setLoading(false);
    setRefreshing(false);
  }
}, []);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  // ==========================================
  // REFRESH HISTORY
  // ==========================================

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadActivities();
  };

  // ==========================================
  // CLEAR HISTORY
  // ==========================================

  const handleClearHistory = async () => {
  if (activities.length === 0) return;

  const confirmed = window.confirm(
    "Are you sure you want to clear all project activity history? This action cannot be undone."
  );

  if (!confirmed) return;

  try {
    setError("");

    const cleared = await clearAllProjectHistory();

    if (!cleared) {
      throw new Error("Unable to clear activity history.");
    }

    setActivities([]);

  } catch (err) {
    console.error("Unable to clear activity history:", err);

    setError(err.message || "Unable to clear activity history.");
  }
};

  // ==========================================
  // FILTER ACTIVITIES
  // ==========================================

  const filteredActivities = useMemo(() => {
    return activities.filter((activity) => {
      const type = String(activity.type || "").toUpperCase();

      const matchesFilter =
        selectedFilter === "ALL" ||
        type === selectedFilter;

      const searchableText = [
        activity.title,
        activity.projectName,
        activity.type,
        activity.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(
        searchTerm.toLowerCase()
      );

      return matchesFilter && matchesSearch;
    });
  }, [activities, selectedFilter, searchTerm]);

  // ==========================================
  // ACTIVITY COUNTS
  // ==========================================

  const totalActivities = activities.length;

  const totalScans = activities.filter(
    (item) => item.type === "SCAN"
  ).length;

  const totalConfigurations = activities.filter(
    (item) => item.type === "CONFIGURATION"
  ).length;

  const totalFixes = activities.filter(
    (item) => item.type === "FIX"
  ).length;

  const totalDeployments = activities.filter((item) =>
    ["BUILD", "DEPLOYMENT", "POST_DEPLOYMENT"].includes(
      item.type
    )
  ).length;

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (timestamp) => {
    if (!timestamp) return "Date unavailable";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ==========================================
  // ACTIVITY SUMMARY
  // ==========================================

  const renderSummary = (summary) => {
    if (!summary) return null;

    if (typeof summary === "string") {
      return (
        <p className="activity-summary-text">
          {summary}
        </p>
      );
    }

    if (typeof summary !== "object") return null;

    const entries = Object.entries(summary).filter(
      ([, value]) =>
        value !== null &&
        value !== undefined &&
        typeof value !== "object"
    );

    if (entries.length === 0) return null;

    return (
      <div className="activity-summary-details">
        {entries.slice(0, 4).map(([key, value]) => (
          <span key={key}>
            {key.replace(/([A-Z])/g, " $1")}: {String(value)}
          </span>
        ))}
      </div>
    );
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="activity-history-page">

      {/* PAGE HEADER */}

      <div className="activity-history-header">
        <div>
          <span className="activity-eyebrow">
            PROJECT MONITORING
          </span>

          <h1>Activity History</h1>

          <p>
            Track scans, configuration checks, fixes and
            deployment activities across your projects.
          </p>
        </div>

        <div className="activity-header-actions">

          <button
            type="button"
            className="activity-refresh-btn"
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "activity-spinning" : ""
              }
            />

            Refresh
          </button>

          <button
            type="button"
            className="activity-clear-btn"
            onClick={handleClearHistory}
            disabled={activities.length === 0 || loading}
          >
            <Trash2 size={16} />
            Clear History
          </button>

        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="activity-error-message">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="activity-summary-grid">

        <div className="activity-summary-card">
          <div className="activity-summary-icon">
            <Activity size={21} />
          </div>

          <span>Total Activities</span>
          <strong>{totalActivities}</strong>
        </div>

        <div className="activity-summary-card">
          <div className="activity-summary-icon">
            <ScanSearch size={21} />
          </div>

          <span>Project Scans</span>
          <strong>{totalScans}</strong>
        </div>

        <div className="activity-summary-card">
          <div className="activity-summary-icon">
            <Settings size={21} />
          </div>

          <span>Configuration Checks</span>
          <strong>{totalConfigurations}</strong>
        </div>

        <div className="activity-summary-card">
          <div className="activity-summary-icon">
            <Wrench size={21} />
          </div>

          <span>Code Fixes</span>
          <strong>{totalFixes}</strong>
        </div>

        <div className="activity-summary-card">
          <div className="activity-summary-icon">
            <Rocket size={21} />
          </div>

          <span>Deployment Activities</span>
          <strong>{totalDeployments}</strong>
        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <section className="activity-filter-section">

        <div className="activity-search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search activities or projects..."
            value={searchTerm}
            onChange={(event) =>
              setSearchTerm(event.target.value)
            }
          />
        </div>

        <select
          value={selectedFilter}
          onChange={(event) =>
            setSelectedFilter(event.target.value)
          }
          className="activity-filter-select"
        >
          <option value="ALL">All Activities</option>

          <option value="SCAN">Project Scans</option>

          <option value="CONFIGURATION">
            Configuration Checks
          </option>

          <option value="FIX">Code Fixes</option>

          <option value="BUILD">Build Verification</option>

          <option value="DEPLOYMENT">
            Deployment Checks
          </option>

          <option value="POST_DEPLOYMENT">
            Post-Deployment
          </option>

        </select>

      </section>

      {/* ACTIVITY LIST */}

      <section className="activity-list-section">

        <div className="activity-list-heading">
          <div>
            <h2>Recent Activities</h2>

            <p>
              {loading
                ? "Loading activities..."
                : `${filteredActivities.length} activities found`}
            </p>
          </div>
        </div>

        {loading ? (

          <div className="activity-empty-state">
            <div className="activity-empty-icon">
              <RefreshCw size={30} className="activity-spinning" />
            </div>

            <h3>Loading Activity History</h3>

            <p>
              Fetching your project activities...
            </p>
          </div>

        ) : filteredActivities.length > 0 ? (

          <div className="activity-list">

            {filteredActivities.map((activity, index) => {

              const type =
                ACTIVITY_TYPES[activity.type] ||
                ACTIVITY_TYPES.SCAN;

              const Icon = type.icon;

              const timestamp =
                activity.timestamp || activity.createdAt;

              return (
                <article
                  className="activity-item"
                  key={activity.id || `${activity.projectId}-${index}`}
                >

                  <div
                    className={`activity-type-icon ${type.className}`}
                  >
                    <Icon size={19} />
                  </div>

                  <div className="activity-item-content">

                    <div className="activity-item-heading">

                      <div>
                        <h3>
                          {activity.title || type.label}
                        </h3>

                        <span className="activity-project-name">
                          {activity.projectName}
                        </span>
                      </div>

                      <span
                        className={`activity-status ${String(
                          activity.status || "Completed"
                        )
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {activity.status || "Completed"}
                      </span>

                    </div>

                    {renderSummary(activity.summary)}

                    <div className="activity-item-footer">

                      <span>
                        <Activity size={14} />
                        {type.label}
                      </span>

                      <span>
                        <Clock size={14} />
                        {formatDate(timestamp)}
                      </span>

                    </div>

                  </div>

                </article>
              );
            })}

          </div>

        ) : (

          <div className="activity-empty-state">

            <div className="activity-empty-icon">
              <Activity size={30} />
            </div>

            <h3>
              {activities.length === 0
                ? "No Activities Yet"
                : "No Matching Activities"}
            </h3>

            <p>
              {activities.length === 0
                ? "Project scans, configuration checks and deployment activities will appear here."
                : "Try changing your search term or activity filter."}
            </p>

          </div>

        )}

      </section>

    </div>
  );
}

export default ActivityHistory;