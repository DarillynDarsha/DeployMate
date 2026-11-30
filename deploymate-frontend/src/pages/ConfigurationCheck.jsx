// ==========================================
// DEPLOYMATE - CONFIGURATION CHECK
// Account-Based Project Loading
// Persistent Project Folder Access
// Fresh File Cache Support
// ==========================================

import React, { useEffect, useState } from "react";
import {
  Settings,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  CircleHelp,
} from "lucide-react";

import {
  getProjectFiles,
  clearProjectFileCache,
} from "../utils/projectFileStore";

import { scanProjectConfiguration } from "../utils/configurationScanner";
import { saveProjectActivity } from "../utils/projectHistory";

import "./ConfigurationCheck.css";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

// ==========================================
// CONFIGURATION CHECK COMPONENT
// ==========================================

function ConfigurationCheck() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");

  const [projectsLoading, setProjectsLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [results, setResults] = useState(null);

  // ==========================================
  // LOAD LOGGED-IN USER PROJECTS FROM BACKEND
  // ==========================================

  useEffect(() => {
    const fetchProjects = async () => {
      setProjectsLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("deploymate_token");

        if (!token) {
          throw new Error(
            "Your session has expired. Please log in again."
          );
        }

        const response = await fetch(`${API_BASE_URL}/api/projects`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const payload = await response.json();

        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "Your session has expired. Please log in again."
          );
        }

        if (!response.ok) {
          throw new Error(
            payload.message || "Unable to load your projects."
          );
        }

        const accountProjects = Array.isArray(payload.projects)
          ? payload.projects
          : [];

        // Normalize MongoDB project IDs
        const normalizedProjects = accountProjects.map((project) => ({
          ...project,
          id: String(project._id || project.id),
          stack: Array.isArray(project.stack)
            ? project.stack
            : [],
        }));

        setProjects(normalizedProjects);

        // Keep selection only if the project belongs to this account
        setSelectedProjectId((previousId) => {
          const stillExists = normalizedProjects.some(
            (project) => String(project.id) === String(previousId)
          );

          return stillExists ? previousId : "";
        });

      } catch (err) {
        console.error("Unable to load account projects:", err);

        setProjects([]);
        setSelectedProjectId("");

        setError(
          err.message || "Unable to connect to the DeployMate server."
        );
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // ==========================================
  // RUN CONFIGURATION CHECK
  // ==========================================

  const handleRunCheck = async () => {
    if (!selectedProjectId) {
      setError("Please select a project first.");
      return;
    }

    const project = projects.find(
      (item) => String(item.id) === String(selectedProjectId)
    );

    if (!project) {
      setError("Selected project could not be found.");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      // ------------------------------------------
      // CLEAR OLD CACHE AND READ LATEST PROJECT FILES
      // ------------------------------------------

      clearProjectFileCache(project.id);

      const files = await getProjectFiles(project.id, true);

      if (!files || files.length === 0) {
        throw new Error(
          "No project files could be read. Please reconnect the project folder."
        );
      }

      console.log(
        `Configuration Check: ${files.length} fresh files loaded.`
      );

      console.log(
        "PROJECT FILE PATHS:",
        files.slice(0, 100).map(
          (file) =>
            file.webkitRelativePath ||
            file.relativePath ||
            file.name
        )
      );

      // ------------------------------------------
      // RUN CONFIGURATION SCANNER
      // ------------------------------------------

      const result = await scanProjectConfiguration(
        files,
        project.stack || []
      );

      const completedAt = new Date().toISOString();

      const configurationResult = {
        ...result,
        projectId: project.id,
        projectName: project.name,
        stack: project.stack || [],
        completedAt,
      };

      setResults(configurationResult);

      // ------------------------------------------
      // SAVE LATEST CONFIGURATION RESULT
      // ------------------------------------------

      try {
        localStorage.setItem(
          `deploymate_config_${project.id}`,
          JSON.stringify(configurationResult)
        );
      } catch (storageError) {
        console.warn(
          "Unable to cache configuration result:",
          storageError
        );
      }

      // ------------------------------------------
      // RECORD PROJECT ACTIVITY
      // ------------------------------------------

      await saveProjectActivity(project.id, {
        type: "CONFIGURATION",
        title: "Configuration Check Completed",
        status:
          result.summary?.warnings > 0
            ? "Warning"
            : "Completed",
        projectName: project.name,
        summary: {
          totalChecks: result.summary?.totalChecks || 0,
          passed: result.summary?.passed || 0,
          warnings: result.summary?.warnings || 0,
          notChecked: result.summary?.notChecked || 0,
        },
      });

    } catch (err) {
      console.error("Configuration check failed:", err);

      setError(
        err.message ||
          "Unable to access project files. Please reconnect the project folder."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // FORMAT CHECK STATUS
  // ==========================================

  const getStatusClass = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "passed" || normalized === "success") {
      return "passed";
    }

    if (normalized === "warning" || normalized === "failed") {
      return "warning";
    }

    return "not-checked";
  };

  const getStatusIcon = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "passed" || normalized === "success") {
      return <CheckCircle2 size={18} />;
    }

    if (normalized === "warning" || normalized === "failed") {
      return <AlertTriangle size={18} />;
    }

    return <CircleHelp size={18} />;
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="configuration-page">

      {/* PAGE HEADER */}

      <header className="configuration-header">
        <div>
          <span className="configuration-eyebrow">
            PROJECT DIAGNOSTICS
          </span>

          <h1>Configuration Check</h1>

          <p>
            Validate environment variables, backend configuration,
            database settings and API connections.
          </p>
        </div>

        <div className="configuration-header-icon">
          <Settings size={26} />
        </div>
      </header>

      {/* PROJECT SELECTION */}

      <section className="configuration-selector">
        <div className="configuration-section-heading">
          <h2>Select Project</h2>

          <p>
            Choose a registered project to inspect its configuration.
          </p>
        </div>

        <div className="configuration-selector-row">
          <select
            value={selectedProjectId}
            onChange={(event) => {
              setSelectedProjectId(event.target.value);
              setResults(null);
              setError("");
            }}
            disabled={loading || projectsLoading}
          >
            <option value="">
              {projectsLoading
                ? "Loading your projects..."
                : projects.length === 0
                ? "No registered projects"
                : "Choose a project"}
            </option>

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="configuration-run-btn"
            onClick={handleRunCheck}
            disabled={
              !selectedProjectId ||
              loading ||
              projectsLoading
            }
          >
            <RefreshCw
              size={16}
              className={loading ? "configuration-spinning" : ""}
            />

            {loading ? "Checking..." : "Run Configuration Check"}
          </button>
        </div>

        {selectedProjectId && (
          <p className="configuration-folder-note">
            The saved project folder will be accessed automatically.
            You may need to approve browser folder permission.
          </p>
        )}

        {!projectsLoading && projects.length === 0 && !error && (
          <p className="configuration-folder-note">
            You haven't registered any projects yet.
            Add a project in My Projects to get started.
          </p>
        )}
      </section>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="configuration-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="configuration-loading">
          <RefreshCw
            size={22}
            className="configuration-spinning"
          />

          <h3>Analyzing Project Configuration</h3>

          <p>
            Please wait while DeployMate checks your project files.
          </p>
        </div>
      )}

      {/* RESULTS */}

      {results && (
        <section className="configuration-results">

          {/* RESULT HEADER */}

          <div className="configuration-results-header">
            <div>
              <span className="configuration-eyebrow">
                LATEST ANALYSIS
              </span>

              <h2>{results.projectName}</h2>

              <p>
                Completed{" "}
                {new Date(results.completedAt).toLocaleString("en-IN")}
              </p>
            </div>

            <span className="configuration-completed-badge">
              <CheckCircle2 size={15} />
              Analysis Completed
            </span>
          </div>

          {/* SUMMARY CARDS */}

          <div className="configuration-summary">

            <div className="configuration-summary-card">
              <span>Total Checks</span>

              <strong>
                {results.summary?.totalChecks ??
                  results.summary?.total ??
                  0}
              </strong>
            </div>

            <div className="configuration-summary-card">
              <span>Passed</span>

              <strong className="configuration-passed-count">
                {results.summary?.passed ?? 0}
              </strong>
            </div>

            <div className="configuration-summary-card">
              <span>Warnings</span>

              <strong className="configuration-warning-count">
                {results.summary?.warnings ?? 0}
              </strong>
            </div>

            <div className="configuration-summary-card">
              <span>Not Checked</span>

              <strong className="configuration-notchecked-count">
                {results.summary?.notChecked ?? 0}
              </strong>
            </div>

          </div>

          {/* DECLARED TECH STACK */}

          <div className="configuration-stack-section">
            <h3>Project Technology Stack</h3>

            <div className="configuration-stack-list">
              {results.stack?.length ? (
                results.stack.map((technology, index) => (
                  <span key={index}>{technology}</span>
                ))
              ) : (
                <span>Not specified</span>
              )}
            </div>
          </div>

          {/* INDIVIDUAL CHECKS */}

          <div className="configuration-checks-section">
            <div className="configuration-section-heading">
              <h2>Configuration Results</h2>

              <p>
                Review each configuration validation result.
              </p>
            </div>

            <div className="configuration-checks-list">

              {(results.checks || []).map((check, index) => (
                <article
                  className={`configuration-check-card ${getStatusClass(
                    check.status
                  )}`}
                  key={check.id || `${check.title}-${index}`}
                >
                  <div className="configuration-check-icon">
                    {getStatusIcon(check.status)}
                  </div>

                  <div className="configuration-check-content">
                    <div className="configuration-check-heading">
                      <h3>
                        {check.title ||
                          check.name ||
                          "Configuration Check"}
                      </h3>

                      <span
                        className={`configuration-status ${getStatusClass(
                          check.status
                        )}`}
                      >
                        {check.status || "Not Checked"}
                      </span>
                    </div>

                    <p>
                      {check.message ||
                        check.description ||
                        "No additional information available."}
                    </p>

                    {check.file && (
                      <small>
                        File: {check.file}
                        {check.line ? ` · Line ${check.line}` : ""}
                      </small>
                    )}

                    {check.suggestion && (
                      <div className="configuration-suggestion">
                        <strong>Recommendation</strong>

                        <p>{check.suggestion}</p>
                      </div>
                    )}
                  </div>
                </article>
              ))}

              {(!results.checks || results.checks.length === 0) && (
                <div className="configuration-empty">
                  No configuration checks were returned.
                </div>
              )}

            </div>
          </div>

        </section>
      )}

      {/* EMPTY STATE */}

      {!results &&
        !loading &&
        !projectsLoading &&
        !error && (
          <div className="configuration-empty-state">
            <div className="configuration-empty-icon">
              <Settings size={28} />
            </div>

            <h3>Ready to Check Configuration</h3>

            <p>
              Select a registered project and run the configuration
              check to identify potential setup problems.
            </p>
          </div>
        )}

    </div>
  );
}

export default ConfigurationCheck;