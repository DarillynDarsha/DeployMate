// ==========================================
// DEPLOYMATE - PROJECT ACTIVITY HISTORY
// MongoDB Integration
// ==========================================

import React, { useState, useEffect } from "react";

import {
  getProjectActivity,
  clearProjectHistory,
} from "../utils/projectHistory";

import {
  Activity,
  Hammer,
  Rocket,
  ShieldCheck,
  Trash2,
  X,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
} from "lucide-react";

import "./ProjectActivityHistory.css";

// ==========================================
// PROJECT ACTIVITY HISTORY COMPONENT
// ==========================================

const ProjectActivityHistory = ({ project, onClose }) => {

  // ==========================================
  // STATE MANAGEMENT
  // ==========================================

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD PROJECT ACTIVITIES FROM MONGODB
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    const loadActivities = async () => {
      if (!project?.id) {
        setActivities([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const history = await getProjectActivity(project.id);

        if (isMounted) {
          setActivities(history);
        }

      } catch (err) {
        console.error(
          "Unable to load project history:",
          err
        );

        if (isMounted) {
          setActivities([]);

          setError(
            err.message ||
            "Unable to load project activity history."
          );
        }

      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadActivities();

    return () => {
      isMounted = false;
    };

  }, [project?.id]);

  // ==========================================
  // FORMAT DATE AND TIME
  // ==========================================

  const formatDate = (timestamp) => {

    if (!timestamp) {
      return "Date unavailable";
    }

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return "Invalid date";
    }

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  };

  // ==========================================
  // ACTIVITY TYPE LABEL
  // ==========================================

  const getActivityLabel = (type) => {

    const labels = {
      SCAN: "Project Scan",
      ANALYSIS: "Error Analysis",
      CONFIGURATION: "Configuration Check",
      BUILD: "Build Verification",
      DEPLOYMENT: "Deployment Readiness",
      POST_DEPLOYMENT: "Post-Deployment Verification",
      FIX: "Code Fix",
    };

    return labels[type] || type || "Project Activity";

  };

  // ==========================================
  // ACTIVITY ICON
  // ==========================================

  const getActivityIcon = (type) => {

    switch (type) {

      case "SCAN":
        return <Activity size={20} />;

      case "ANALYSIS":
        return <Activity size={20} />;

      case "CONFIGURATION":
        return <ShieldCheck size={20} />;

      case "FIX":
        return <Hammer size={20} />;

      case "BUILD":
        return <Hammer size={20} />;

      case "DEPLOYMENT":
        return <Rocket size={20} />;

      case "POST_DEPLOYMENT":
        return <ShieldCheck size={20} />;

      default:
        return <Clock size={20} />;

    }

  };

  // ==========================================
  // STATUS ICON
  // ==========================================

  const getStatusIcon = (status) => {

    const normalizedStatus = String(status || "").toLowerCase();

    if (
      normalizedStatus.includes("passed") ||
      normalizedStatus.includes("ready") ||
      normalizedStatus.includes("success") ||
      normalizedStatus.includes("completed")
    ) {
      return <CheckCircle size={15} />;
    }

    if (
      normalizedStatus.includes("warning") ||
      normalizedStatus.includes("review")
    ) {
      return <AlertTriangle size={15} />;
    }

    if (
      normalizedStatus.includes("failed") ||
      normalizedStatus.includes("cannot") ||
      normalizedStatus.includes("attention")
    ) {
      return <XCircle size={15} />;
    }

    return <Activity size={15} />;

  };

  // ==========================================
  // STATUS CSS CLASS
  // ==========================================

  const getStatusClass = (status) => {

    const normalizedStatus = String(status || "").toLowerCase();

    if (
      normalizedStatus.includes("passed") ||
      normalizedStatus.includes("ready") ||
      normalizedStatus.includes("success") ||
      normalizedStatus.includes("completed")
    ) {
      return "success";
    }

    if (
      normalizedStatus.includes("warning") ||
      normalizedStatus.includes("review")
    ) {
      return "warning";
    }

    return "danger";

  };

  // ==========================================
  // CLEAR PROJECT HISTORY
  // ==========================================

  const handleClearHistory = async () => {

    if (!activities.length) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to clear this project's activity history?"
    );

    if (!confirmed) {
      return;
    }

    try {

      setError("");

      const cleared = await clearProjectHistory(project.id);

      if (cleared) {
        setActivities([]);
      } else {
        alert("Unable to clear activity history.");
      }

    } catch (err) {

      console.error(
        "Unable to clear project history:",
        err
      );

      alert("Unable to clear activity history.");

    }

  };

  // ==========================================
  // RENDER ACTIVITY SUMMARY
  // ==========================================

  const renderActivitySummary = (summary) => {

    if (!summary) {
      return null;
    }

    // Handle normal string summaries.

    if (typeof summary === "string") {

      return (
        <p className="activity-summary-text">
          {summary}
        </p>
      );

    }

    // Handle object summaries.

    if (typeof summary === "object" && !Array.isArray(summary)) {

      return (

        <div className="activity-details">

          {Object.entries(summary).map(([key, value]) => (

            <div key={key}>

              <span>
                {key
                  .replace(/([A-Z])/g, " $1")
                  .replace(/^./, (letter) => letter.toUpperCase())}
              </span>

              <strong>
                {value !== null && value !== undefined
                  ? String(value)
                  : "N/A"}
              </strong>

            </div>

          ))}

        </div>

      );

    }

    return null;

  };

  // ==========================================
  // EMPTY PROJECT VALIDATION
  // ==========================================

  if (!project) {
    return null;
  }

  // ==========================================
  // MAIN COMPONENT
  // ==========================================

  return (

    <div className="activity-history-overlay">

      <div className="activity-history-modal">

        {/* ======================================
            HEADER
        ====================================== */}

        <div className="activity-history-header">

          <div>

            <span>PROJECT MANAGEMENT</span>

            <h2>Activity History</h2>

            <p>{project.name}</p>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity history"
          >
            <X size={22} />
          </button>

        </div>

        {/* ======================================
            ACTIVITY SUMMARY
        ====================================== */}

        <div className="activity-history-summary">

          <div>

            <Activity size={22} />

            <span>Total Activities</span>

          </div>

          <strong>
            {loading ? "..." : activities.length}
          </strong>

        </div>

        {/* ======================================
            ACTIVITY LIST
        ====================================== */}

        {loading ? (

          <div className="activity-history-empty">

            <Activity size={42} />

            <h3>Loading Activity History</h3>

            <p>
              Fetching your project activities...
            </p>

          </div>

        ) : error ? (

          <div className="activity-history-empty">

            <AlertTriangle size={42} />

            <h3>Unable to Load Activities</h3>

            <p>{error}</p>

          </div>

        ) : activities.length > 0 ? (

          <div className="activity-history-list">

            {activities.map((activity, index) => (

              <div
                className="activity-history-card"
                key={activity.id || activity._id || index}
              >

                {/* ACTIVITY HEADER */}

                <div className="activity-history-card-header">

                  <div className="activity-heading">

                    <div className="activity-icon">
                      {getActivityIcon(activity.type)}
                    </div>

                    <div>

                      <span className="activity-type">
                        {getActivityLabel(activity.type)}
                      </span>

                      <h3>
                        {activity.title || "Activity Completed"}
                      </h3>

                    </div>

                  </div>

                  {/* STATUS */}

                  <span
                    className={`activity-status ${getStatusClass(activity.status)}`}
                  >

                    {getStatusIcon(activity.status)}

                    {activity.status || "Completed"}

                  </span>

                </div>

                {/* ACTIVITY DATE */}

                <p className="activity-date">

                  <Clock size={14} />

                  {formatDate(
                    activity.timestamp || activity.createdAt
                  )}

                </p>

                {/* ACTIVITY SUMMARY */}

                {renderActivitySummary(activity.summary)}

                {/* DEPLOYMENT URL */}

                {activity.report?.deploymentUrl && (

                  <div className="activity-deployment-url">

                    <span>Deployment URL</span>

                    <a
                      href={activity.report.deploymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {activity.report.deploymentUrl}
                    </a>

                  </div>

                )}

              </div>

            ))}

          </div>

        ) : (

          // EMPTY STATE

          <div className="activity-history-empty">

            <Activity size={42} />

            <h3>No Activity Yet</h3>

            <p>
              Scan or verify this project to start building
              its activity history.
            </p>

          </div>

        )}

        {/* ======================================
            FOOTER
        ====================================== */}

        <div className="activity-history-footer">

          <p>
            Activity records are securely stored in your account.
          </p>

          <div>

            {activities.length > 0 && (

              <button
                type="button"
                className="activity-clear-btn"
                onClick={handleClearHistory}
                disabled={loading}
              >

                <Trash2 size={15} />

                Clear History

              </button>

            )}

            <button
              type="button"
              className="activity-close-btn"
              onClick={onClose}
            >
              Close
            </button>

          </div>

        </div>

      </div>

    </div>

  );

};

// ==========================================
// EXPORT COMPONENT
// ==========================================

export default ProjectActivityHistory;