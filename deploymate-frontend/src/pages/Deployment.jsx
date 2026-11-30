// ==========================================
// DEPLOYMATE - DEPLOYMENT CENTER
// Build Verification, Readiness & Deployment
// ==========================================

import React, { useEffect, useState } from "react";

import {
  Rocket,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  CircleHelp,
  PackageCheck,
  ShieldCheck,
  ExternalLink,
  ChevronDown,
} from "lucide-react";

import { getProjectFiles } from "../utils/projectFileStore";
import { verifyBuildSetup } from "../utils/buildVerifier";
import { checkDeploymentReadiness } from "../utils/deploymentChecker";
import { scanProjectConfiguration } from "../utils/configurationScanner";
import { saveProjectActivity } from "../utils/projectHistory";

import DeploymentGuide from "../components/DeploymentGuide";
import PostDeploymentVerification from "../components/PostDeploymentVerification";

import "./Deployment.css";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const PROJECTS_ENDPOINT = `${API_BASE_URL}/api/projects`;

// ==========================================
// DEPLOYMENT CENTER COMPONENT
// ==========================================

function Deployment() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");

  const [projectsLoading, setProjectsLoading] = useState(true);

  const [loading, setLoading] = useState(false);
  const [activeAction, setActiveAction] = useState("");

  const [error, setError] = useState("");

  const [buildResults, setBuildResults] = useState(null);
  const [readinessResults, setReadinessResults] = useState(null);

  const [showGuide, setShowGuide] = useState(false);
  const [showPostDeployment, setShowPostDeployment] = useState(false);

  // ==========================================
  // LOAD AUTHENTICATED USER PROJECTS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadProjects = async () => {
      setProjectsLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("deploymate_token");

        if (!token) {
          throw new Error(
            "Authentication required. Please login again."
          );
        }

        const response = await fetch(PROJECTS_ENDPOINT, {
          method: "GET",

          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },

          signal: controller.signal,
        });

        const payload = await response.json();

        if (!response.ok) {
          throw new Error(
            payload.message || "Unable to load your projects."
          );
        }

        const userProjects = Array.isArray(payload.projects)
          ? payload.projects
          : [];

        const normalizedProjects = userProjects.map((project) => ({
          ...project,

          id: String(project._id || project.id),

          name: project.name || "Untitled Project",

          stack: Array.isArray(project.stack)
            ? project.stack
            : [],

          folderAccess: project.folderAccess || null,
        }));

        if (!controller.signal.aborted) {
          setProjects(normalizedProjects);

          // Remove a previously selected project
          // if it does not belong to the authenticated user.

          setSelectedProjectId((currentId) => {
            const stillExists = normalizedProjects.some(
              (project) => String(project.id) === String(currentId)
            );

            return stillExists ? currentId : "";
          });
        }
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error(
          "Unable to load authenticated projects:",
          err
        );

        if (!controller.signal.aborted) {
          setProjects([]);
          setSelectedProjectId("");

          setError(
            err.message || "Unable to load registered projects."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setProjectsLoading(false);
        }
      }
    };

    loadProjects();

    return () => {
      controller.abort();
    };
  }, []);

  // ==========================================
  // GET SELECTED PROJECT
  // ==========================================

  const getSelectedProject = () => {
    return projects.find(
      (project) =>
        String(project.id) === String(selectedProjectId)
    );
  };

  // ==========================================
  // GET PROJECT FILES
  // ==========================================

  const getLatestProjectFiles = async () => {
    const project = getSelectedProject();

    if (!project) {
      throw new Error("Please select a project first.");
    }

    const files = await getProjectFiles(project.id, true);

    if (!files || files.length === 0) {
      throw new Error(
        "No project files could be accessed. Please reconnect the project folder."
      );
    }

    return {
      project,
      files,
    };
  };

  // ==========================================
  // CLEAR ALL PREVIOUS WORKFLOW OUTPUTS
  // ==========================================

  const clearPreviousResults = () => {
    setBuildResults(null);
    setReadinessResults(null);

    setShowGuide(false);
    setShowPostDeployment(false);

    setError("");
  };

  // ==========================================
  // SAVE DEPLOYMENT ACTIVITY
  // ==========================================

  const recordActivity = async (project, type, title, result) => {
    await saveProjectActivity(project.id, {
      type,
      title,
      projectName: project.name,
      status: result?.status || "Completed",
      summary: result?.summary || result,
    });
  };

  // ==========================================
  // BUILD VERIFICATION
  // ==========================================

  const handleBuildVerification = async () => {
    clearPreviousResults();

    setLoading(true);
    setActiveAction("build");

    try {
      const { project, files } =
        await getLatestProjectFiles();

      const result = await verifyBuildSetup(files);

      const finalResult = {
        ...result,
        projectName: project.name,
        checkedAt: new Date().toISOString(),
      };

      setBuildResults(finalResult);

      await recordActivity(
        project,
        "BUILD",
        "Build Verification Completed",
        finalResult
      );
    } catch (err) {
      console.error("Build verification failed:", err);

      setError(
        err.message || "Build verification failed."
      );
    } finally {
      setLoading(false);
      setActiveAction("");
    }
  };

  // ==========================================
  // DEPLOYMENT READINESS CHECK
  // ==========================================

  const handleReadinessCheck = async () => {
    clearPreviousResults();

    setLoading(true);
    setActiveAction("readiness");

    try {
      const { project, files } =
        await getLatestProjectFiles();

      // Run shared configuration scanner

      const configurationResults =
        await scanProjectConfiguration(
          files,
          project.stack || []
        );

      // Save configuration results

      try {
        localStorage.setItem(
          `deploymate_config_${project.id}`,
          JSON.stringify(configurationResults)
        );
      } catch (storageError) {
        console.warn(
          "Unable to save configuration results:",
          storageError
        );
      }

      // Run deployment readiness check

      const result = await checkDeploymentReadiness(
        files,
        configurationResults
      );

      const finalResult = {
        ...result,
        projectName: project.name,
      };

      setReadinessResults(finalResult);

      await recordActivity(
        project,
        "DEPLOYMENT",
        "Deployment Readiness Check Completed",
        finalResult
      );
    } catch (err) {
      console.error(
        "Deployment readiness check failed:",
        err
      );

      setError(
        err.message || "Deployment readiness check failed."
      );
    } finally {
      setLoading(false);
      setActiveAction("");
    }
  };

  // ==========================================
  // OPEN DEPLOYMENT GUIDE
  // ==========================================

  const handleOpenGuide = () => {
    if (!getSelectedProject()) {
      setError("Please select a project first.");
      return;
    }

    clearPreviousResults();

    setShowGuide(true);
  };

  // ==========================================
  // OPEN POST-DEPLOYMENT VERIFICATION
  // ==========================================

  const handleOpenPostDeployment = () => {
    if (!getSelectedProject()) {
      setError("Please select a project first.");
      return;
    }

    clearPreviousResults();

    setShowPostDeployment(true);
  };

  // ==========================================
  // POST-DEPLOYMENT ACTIVITY
  // ==========================================

  const handlePostDeploymentComplete = async (result) => {
    const project = getSelectedProject();

    if (!project) return;

    await recordActivity(
      project,
      "POST_DEPLOYMENT",
      "Post-Deployment Verification",
      result
    );

    setShowPostDeployment(false);
  };

  // ==========================================
  // STATUS HELPERS
  // ==========================================

  const getStatusClass = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (
      normalized.includes("ready") ||
      normalized.includes("passed") ||
      normalized.includes("success") ||
      normalized.includes("completed")
    ) {
      return "success";
    }

    if (
      normalized.includes("warning") ||
      normalized.includes("review")
    ) {
      return "warning";
    }

    if (
      normalized.includes("failed") ||
      normalized.includes("attention") ||
      normalized.includes("error")
    ) {
      return "danger";
    }

    return "warning";
  };

  // ==========================================
  // STATUS ICON
  // ==========================================

  const getStatusIcon = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (
      normalized.includes("ready") ||
      normalized.includes("passed") ||
      normalized.includes("success") ||
      normalized.includes("completed")
    ) {
      return <CheckCircle2 size={17} />;
    }

    if (
      normalized.includes("warning") ||
      normalized.includes("review")
    ) {
      return <AlertTriangle size={17} />;
    }

    if (
      normalized.includes("failed") ||
      normalized.includes("attention") ||
      normalized.includes("error")
    ) {
      return <AlertTriangle size={17} />;
    }

    return <CircleHelp size={17} />;
  };

  // ==========================================
  // FORMAT SUMMARY LABELS
  // ==========================================

  const formatLabel = (value) => {
    return String(value)
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (character) =>
        character.toUpperCase()
      );
  };

  // ==========================================
  // RENDER RESULT SECTION
  // ==========================================

  const renderResultSection = (title, result) => {
    if (!result) return null;

    const checks =
      result.checks ||
      result.results ||
      [];

    const summary = result.summary || {};

    const summaryEntries =
      typeof summary === "object" && summary !== null
        ? Object.entries(summary)
        : [["Summary", summary]];

    return (
      <section className="deployment-results">

        {/* RESULTS HEADER */}

        <div className="deployment-results-header">
          <div>
            <h2>
              <ShieldCheck size={21} />
              {title}
            </h2>

            <p>{result.projectName}</p>
          </div>

          <span
            className={`deployment-status ${getStatusClass(
              result.status
            )}`}
          >
            {getStatusIcon(result.status)}
            {result.status || "Completed"}
          </span>
        </div>

        {/* RESULT SUMMARY */}

        {summaryEntries.length > 0 && (
          <div className="deployment-result-summary">
            {summaryEntries.map(([key, value]) => (
              <div key={key}>
                <span>{formatLabel(key)}</span>

                <strong>
                  {typeof value === "object"
                    ? JSON.stringify(value)
                    : String(value)}
                </strong>
              </div>
            ))}
          </div>
        )}

        {/* INDIVIDUAL CHECK RESULTS */}

        {checks.length > 0 && (
          <>
            <h3>Check Details</h3>

            <div className="deployment-check-list">
              {checks.map((check, index) => (
                <article
                  className="deployment-check-item"
                  key={check.id || index}
                >
                  <div>
                    {getStatusIcon(check.status)}

                    <strong>
                      {check.title ||
                        check.name ||
                        "Deployment Check"}
                    </strong>

                    <span
                      className={`deployment-status-text ${getStatusClass(
                        check.status
                      )}`}
                    >
                      {check.status || "Not Checked"}
                    </span>
                  </div>

                  <p>
                    {check.message ||
                      check.description ||
                      "No additional details available."}
                  </p>

                  {check.file && (
                    <span>
                      File: {check.file}
                    </span>
                  )}

                  {check.suggestion && (
                    <p>
                      Recommendation: {check.suggestion}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </>
        )}

        {/* RESULT NOTE */}

        {result.note && (
          <div className="deployment-disclaimer">
            {result.note}
          </div>
        )}

      </section>
    );
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="deployment-page">

      {/* PAGE HEADER */}

      <header className="deployment-header">
        <div>
          <div className="deployment-title">
            <Rocket size={27} />
            <h1>Deployment Center</h1>
          </div>

          <p>
            Verify build configuration, evaluate deployment
            readiness and validate your deployed application.
          </p>
        </div>
      </header>

      {/* PROJECT SELECTOR */}

      <section className="deployment-project-selector">

        <div className="deployment-selector-label">
          <PackageCheck size={19} />
          <span>Select Project</span>
        </div>

        <div className="deployment-select-wrapper">

          <select
            value={selectedProjectId}
            onChange={(event) => {
              setSelectedProjectId(event.target.value);
              clearPreviousResults();
            }}
            disabled={loading || projectsLoading}
          >
            <option value="">
              {projectsLoading
                ? "Loading your projects..."
                : projects.length === 0
                ? "No registered projects found"
                : "Choose a project"}
            </option>

            {projects.map((project) => (
              <option
                key={project.id}
                value={project.id}
              >
                {project.name}
              </option>
            ))}
          </select>

          <ChevronDown size={17} />

        </div>

        {selectedProjectId && (
          <div className="deployment-project-info">
            <span>
              Project: {getSelectedProject()?.name}
            </span>

            <span>
              Saved folder access will be reused for checks.
            </span>
          </div>
        )}

      </section>

      {/* ERROR BANNER */}

      {error && (
        <div className="deployment-error-banner">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* DEPLOYMENT TOOLS */}

      <section>

        <div className="deployment-section-heading">
          <h2>Deployment Tools</h2>

          <p>
            Run individual checks or open deployment
            assistance tools.
          </p>
        </div>

        <div className="deployment-workflow-grid">

          {/* BUILD VERIFICATION */}

          <article className="deployment-action-card">

            <div className="deployment-card-icon">
              <PackageCheck size={23} />
            </div>

            <h3>Build Verification</h3>

            <p>
              Inspect project build scripts, framework
              configuration and dependency lock files.
            </p>

            <button
              type="button"
              className="deployment-action-btn"
              onClick={handleBuildVerification}
              disabled={!selectedProjectId || loading}
            >
              {loading && activeAction === "build" ? (
                <>
                  <RefreshCw size={16} className="spin" />
                  Checking...
                </>
              ) : (
                <>
                  <PackageCheck size={16} />
                  Verify Build
                </>
              )}
            </button>

          </article>

          {/* DEPLOYMENT READINESS */}

          <article className="deployment-action-card">

            <div className="deployment-card-icon">
              <ShieldCheck size={23} />
            </div>

            <h3>Deployment Readiness</h3>

            <p>
              Evaluate project configuration and deployment
              requirements before release.
            </p>

            <button
              type="button"
              className="deployment-action-btn"
              onClick={handleReadinessCheck}
              disabled={!selectedProjectId || loading}
            >
              {loading && activeAction === "readiness" ? (
                <>
                  <RefreshCw size={16} className="spin" />
                  Checking...
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  Check Readiness
                </>
              )}
            </button>

          </article>

          {/* DEPLOYMENT GUIDE */}

          <article className="deployment-action-card">

            <div className="deployment-card-icon">
              <Rocket size={23} />
            </div>

            <h3>Deployment Guide</h3>

            <p>
              Follow deployment instructions and prepare
              your project for hosting.
            </p>

            <button
              type="button"
              className="deployment-action-btn"
              onClick={handleOpenGuide}
              disabled={!selectedProjectId || loading}
            >
              <Rocket size={16} />
              Open Guide
            </button>

          </article>

          {/* POST-DEPLOYMENT VERIFICATION */}

          <article className="deployment-action-card">

            <div className="deployment-card-icon">
              <ExternalLink size={23} />
            </div>

            <h3>Post-Deployment Verification</h3>

            <p>
              Verify your deployed application using
              its public URL.
            </p>

            <button
              type="button"
              className="deployment-action-btn"
              onClick={handleOpenPostDeployment}
              disabled={!selectedProjectId || loading}
            >
              <ExternalLink size={16} />
              Verify Deployment
            </button>

          </article>

        </div>

      </section>

      {/* BUILD VERIFICATION RESULTS */}

      {renderResultSection(
        "Build Verification Results",
        buildResults
      )}

      {/* DEPLOYMENT READINESS RESULTS */}

      {renderResultSection(
        "Deployment Readiness Results",
        readinessResults
      )}

      {/* EMPTY STATE */}

      {!buildResults &&
        !readinessResults &&
        !showGuide &&
        !showPostDeployment &&
        !loading &&
        !error && (
          <div className="deployment-empty">

            <Rocket size={35} />

            <h2>Ready for Deployment Checks</h2>

            <p>
              Select a project and choose a deployment
              tool to begin.
            </p>

          </div>
        )}

      {/* DEPLOYMENT GUIDE MODAL */}

      {showGuide && (
        <DeploymentGuide
          project={getSelectedProject()}
          onClose={() => setShowGuide(false)}
        />
      )}

      {/* POST-DEPLOYMENT VERIFICATION MODAL */}

      {showPostDeployment && (
        <PostDeploymentVerification
          project={getSelectedProject()}
          onClose={() => setShowPostDeployment(false)}
          onComplete={handlePostDeploymentComplete}
        />
      )}

    </div>
  );
}

export default Deployment;