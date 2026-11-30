// ==========================================
// DEPLOYMATE - MY PROJECTS
// MongoDB Account-Based Project Management
// JWT Authentication
// Backend Scanner + Automatic Scanning
// Persistent Folder Access + Testing Findings
// ==========================================

import React, { useEffect, useRef, useState } from "react";

import { useAuth } from "../context/AuthContext";

import { scanProjectWithBackend } from "../utils/backendProjectScanner";

import {
  saveProjectActivity,
  clearAllProjectHistory,
} from "../utils/projectHistory";

import {
  selectedProjectFilesByIdRef,
  selectProjectDirectory,
  saveProjectDirectoryHandle,
  getProjectDirectoryHandle,
  checkDirectoryPermission,
  getFilesFromDirectoryHandle,
  cacheProjectFiles,
  removeProjectDirectoryHandle,
  clearProjectFileCache,
} from "../utils/projectFileStore";

import "./Projects.css";

// ==========================================
// 1. BACKEND API CONFIGURATION
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const PROJECTS_ENDPOINT = `${API_BASE_URL}/api/projects`;

// ==========================================
// 2. AUTHENTICATED API REQUEST
// ==========================================

async function projectApiRequest(endpoint, token, options = {}) {
  if (!token) {
    throw new Error("Your session has expired. Please login again.");
  }

  let response;

  try {
    response = await fetch(endpoint, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Unable to connect to DeployMate backend. Please check your connection."
    );
  }

  let payload;

  try {
    payload = await response.json();
  } catch {
    throw new Error("Backend returned an invalid response.");
  }

  if (!response.ok || payload.success === false) {
    if (response.status === 401) {
      throw new Error("Your session has expired. Please login again.");
    }

    if (response.status === 403) {
      throw new Error("You do not have permission to access this project.");
    }

    throw new Error(
      payload.message ||
        `Request failed. Server returned ${response.status}.`
    );
  }

  return payload;
}

// ==========================================
// 3. NORMALIZE MONGODB PROJECT
// ==========================================

function normalizeProject(project) {
  return {
    ...project,

    id: String(project._id || project.id),

    name: project.name || "Untitled Project",

    description: project.description || "",

    stack: Array.isArray(project.stack)
      ? project.stack
      : [],

    status: project.status || "Not Scanned",

    lastScan: project.lastScan
      ? new Date(project.lastScan).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "Not scanned",

    issues: Number(project.issues) || 0,

    critical: Number(project.critical) || 0,

    scanResults: Array.isArray(project.scanResults)
      ? project.scanResults
      : [],

    testingFindings: Array.isArray(project.testingFindings)
      ? project.testingFindings
      : [],

    scannedFiles: Number(project.scannedFiles) || 0,

    totalFiles: Number(project.totalFiles) || 0,

    folderPath: project.folderPath || "",

    folderAccess: project.folderAccess || "not-linked",
  };
}

// ==========================================
// 4. COMMON ISSUE CARD COMPONENT
// ==========================================

const ScanFindingCard = ({ issue, index }) => {
  const severity = (
    issue.severity || "low"
  ).toLowerCase();

  const safeSeverity = [
    "critical",
    "high",
    "medium",
    "low",
  ].includes(severity)
    ? severity
    : "low";

  return (
    <div
      className="scan-issue-card"
      key={`${issue.file || "issue"}-${index}`}
    >
      <div className="scan-issue-header">
        <strong>
          {issue.type || "Detected Finding"}
        </strong>

        <span className={`severity-${safeSeverity}`}>
          {issue.severity || "Low"}
        </span>
      </div>

      <p>
        {issue.message || "No description available."}
      </p>

      <small>
        File: {issue.file || "Unknown file"}
      </small>

      {issue.line && (
        <small>
          Line: {issue.line}
        </small>
      )}

      <div className="scan-issue-suggestion">
        <strong>Suggested Fix</strong>

        <p>
          {issue.suggestion ||
            "Review this finding and update the affected configuration."}
        </p>
      </div>
    </div>
  );
};

// ==========================================
// 5. PROJECTS COMPONENT
// ==========================================

function Projects() {
  const { token } = useAuth();

  // ==========================================
  // PROJECT DATA
  // ==========================================

  const [projects, setProjects] = useState([]);

  const [projectsLoading, setProjectsLoading] = useState(true);

  const [projectsLoaded, setProjectsLoaded] = useState(false);

  // ==========================================
  // PAGE STATES
  // ==========================================

  const [selectedProject, setSelectedProject] = useState(null);

  const [scanReport, setScanReport] = useState(null);

  const [scanning, setScanning] = useState(false);

  const [autoScanning, setAutoScanning] = useState(false);

  const [scanError, setScanError] = useState("");

  const [folderMessage, setFolderMessage] = useState("");

  const [activeScanProjectId, setActiveScanProjectId] =
    useState(null);

  const [deletingProjectId, setDeletingProjectId] =
    useState(null);

  // ==========================================
  // REFERENCES
  // ==========================================

  const folderInputRef = useRef(null);

  const activeProjectIdRef = useRef(null);

  const autoScanStartedRef = useRef(false);

  // ==========================================
  // 6. LOAD LOGGED-IN USER PROJECTS
  // MONGODB IS THE SOURCE OF TRUTH
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadProjects = async () => {
      setProjectsLoading(true);
      setProjectsLoaded(false);

      try {
        const payload = await projectApiRequest(
          PROJECTS_ENDPOINT,
          token
        );

        if (cancelled) return;

        const userProjects = Array.isArray(payload.projects)
          ? payload.projects.map(normalizeProject)
          : [];

        setProjects(userProjects);

        setScanError("");
      } catch (error) {
        if (cancelled) return;

        console.error(
          "Unable to load account projects:",
          error
        );

        setProjects([]);

        setScanError(error.message);
      } finally {
        if (!cancelled) {
          setProjectsLoading(false);
          setProjectsLoaded(true);
        }
      }
    };

    if (token) {
      loadProjects();
    } else {
      setProjects([]);
      setProjectsLoading(false);
      setProjectsLoaded(true);
    }

    return () => {
      cancelled = true;
    };
  }, [token]);

  // ==========================================
  // 7. COMMON PROJECT SCANNING FUNCTION
  // MANUAL + AUTOMATIC SCANNING
  // ==========================================

  const processProjectFiles = async (
    files,
    folderName,
    targetId,
    persistentAccess = false,
    showReport = true
  ) => {
    if (!files || files.length === 0) {
      throw new Error(
        "No files found in the selected folder."
      );
    }

    if (!token) {
      throw new Error(
        "Your session has expired. Please login again."
      );
    }

    setScanning(true);
    setScanError("");
    setFolderMessage("");

    if (showReport) {
      setScanReport(null);
    }

    const existingProject = projects.find(
      (project) =>
        String(project.id) === String(targetId)
    );

    const isNewProject = !existingProject;

    const projectName =
      existingProject?.name || folderName;

    try {
      // --------------------------------------
      // RUN BACKEND SCANNER
      // --------------------------------------

      const result = await scanProjectWithBackend(files);

      const scannedAt = new Date();

      const scannedDate = scannedAt.toLocaleString(
        "en-IN",
        {
          dateStyle: "medium",
          timeStyle: "short",
        }
      );

      // --------------------------------------
      // SEPARATE SCAN FINDINGS
      // --------------------------------------

      const issues = Array.isArray(result.issues)
        ? result.issues
        : [];

      const testingFindings = Array.isArray(
        result.testingFindings
      )
        ? result.testingFindings
        : [];

      const summary = result.summary || {};

      // --------------------------------------
      // PREPARE PROJECT DATA
      // --------------------------------------

      const projectData = {
        name: projectName,

        description:
          existingProject?.description ||
          "Project added through folder scan",

        stack:
          result.stack?.length
            ? result.stack
            : existingProject?.stack || [],

        status: "Completed",

        lastScan: scannedAt.toISOString(),

        issues:
          summary.totalIssues ?? issues.length,

        critical:
          summary.criticalIssues ?? 0,

        scanResults: issues,

        testingFindings,

        scannedFiles:
          summary.scannedFiles ?? files.length,

        totalFiles:
          summary.totalFiles ?? files.length,
      };

      // ======================================
      // SAVE / UPDATE PROJECT IN MONGODB
      // ======================================

      let savedProject;

      if (isNewProject) {
        // ----------------------------------
        // CREATE NEW ACCOUNT-OWNED PROJECT
        // ----------------------------------

        const payload = await projectApiRequest(
          PROJECTS_ENDPOINT,
          token,
          {
            method: "POST",
            body: JSON.stringify(projectData),
          }
        );

        savedProject = normalizeProject(
          payload.project
        );

        // ----------------------------------
        // MOVE FOLDER HANDLE TO MONGODB ID
        // ----------------------------------

        if (persistentAccess) {
          try {
            await saveProjectDirectoryHandle(
              savedProject.id,
              await getProjectDirectoryHandle(targetId).then(
                (saved) => saved?.directoryHandle
              )
            );

            await removeProjectDirectoryHandle(targetId);
          } catch (error) {
            console.warn(
              "Folder handle migration skipped:",
              error
            );
          }
        }
      } else {
        // ----------------------------------
        // UPDATE EXISTING ACCOUNT PROJECT
        // ----------------------------------

        const payload = await projectApiRequest(
          `${PROJECTS_ENDPOINT}/${encodeURIComponent(targetId)}`,
          token,
          {
            method: "PUT",
            body: JSON.stringify(projectData),
          }
        );

        savedProject = normalizeProject(
          payload.project
        );
      }

      const projectId = savedProject.id;

      // ======================================
      // UPDATE FRONTEND PROJECT STATE
      // ======================================

      setProjects((previous) => {
        if (isNewProject) {
          return [...previous, savedProject];
        }

        return previous.map((project) =>
          String(project.id) === String(projectId)
            ? savedProject
            : project
        );
      });

      // ======================================
      // CACHE PROJECT FILES
      // ======================================

      cacheProjectFiles(projectId, files);

      selectedProjectFilesByIdRef.current[
        String(projectId)
      ] = files;

      // ======================================
      // UPDATE SELECTED PROJECT MODAL
      // ======================================

      setSelectedProject((previous) => {
        if (
          previous &&
          String(previous.id) === String(projectId)
        ) {
          return savedProject;
        }

        return previous;
      });

      // ======================================
      // DISPLAY SCAN REPORT
      // ======================================

      if (showReport) {
        setScanReport({
          projectId,

          projectName,

          summary: {
            totalFiles:
              summary.totalFiles ?? files.length,

            scannedFiles:
              summary.scannedFiles ?? files.length,

            totalIssues:
              summary.totalIssues ?? issues.length,

            criticalIssues:
              summary.criticalIssues ?? 0,

            highIssues:
              summary.highIssues ?? 0,

            mediumIssues:
              summary.mediumIssues ?? 0,

            lowIssues:
              summary.lowIssues ?? 0,

            testingFindings:
              summary.testingFindings ??
              testingFindings.length,
          },

          issues,

          testingFindings,
        });
      }

      // ======================================
      // SAVE ACTIVITY HISTORY
      // ======================================

      await saveProjectActivity(projectId, {
        type: "SCAN",

        title: "Project Scan Completed",

        status: "Completed",

        projectName,

        summary: {
          totalFiles: savedProject.totalFiles,

          scannedFiles: savedProject.scannedFiles,

          totalIssues: savedProject.issues,

          criticalIssues: savedProject.critical,

          testingFindings: testingFindings.length,
        },

        report: result,
      });

      // ======================================
      // SUCCESS MESSAGE
      // ======================================

      if (!persistentAccess) {
        setFolderMessage(
          "Project scanned successfully. Folder access is available for this browser session only."
        );
      }
    } catch (error) {
      console.error(
        "Project scanning failed:",
        error
      );

      throw error;
    } finally {
      setScanning(false);

      activeProjectIdRef.current = null;

      setActiveScanProjectId(null);
    }
  };

  // ==========================================
  // 8. AUTOMATIC PROJECT SCANNING
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const runAutomaticScans = async () => {
      if (
        !projectsLoaded ||
        projectsLoading ||
        !token ||
        autoScanStartedRef.current
      ) {
        return;
      }

      let settings = {};

      try {
        settings = JSON.parse(
          localStorage.getItem("deploymate_settings") || "{}"
        );
      } catch (error) {
        console.error(
          "Unable to read automatic scan settings:",
          error
        );

        return;
      }

      if (settings.autoScan !== true) {
        return;
      }

      autoScanStartedRef.current = true;

      setAutoScanning(true);
      setScanError("");
      setFolderMessage("");

      for (const project of projects) {
        if (cancelled) break;

        try {
          const savedFolder =
            await getProjectDirectoryHandle(project.id);

          if (
            !savedFolder ||
            !savedFolder.directoryHandle
          ) {
            continue;
          }

          const hasPermission =
            await checkDirectoryPermission(
              savedFolder.directoryHandle,
              false
            );

          if (!hasPermission) {
            console.info(
              `Automatic scan skipped: Permission unavailable for ${project.name}`
            );

            continue;
          }

          const files =
            await getFilesFromDirectoryHandle(
              savedFolder.directoryHandle,
              false
            );

          if (cancelled) break;

          setActiveScanProjectId(project.id);

          await processProjectFiles(
            files,

            savedFolder.folderName ||
              savedFolder.directoryHandle.name,

            project.id,

            true,

            false
          );
        } catch (error) {
          console.warn(
            `Automatic scan skipped for ${project.name}:`,
            error
          );
        }
      }

      if (!cancelled) {
        setAutoScanning(false);
        setActiveScanProjectId(null);

        setFolderMessage(
          "Automatic project scanning completed."
        );
      }
    };

    runAutomaticScans();

    return () => {
      cancelled = true;
    };
  }, [
    projectsLoaded,
    projectsLoading,
    token,
  ]);

  // ==========================================
  // 9. DELETE PROJECT
  // DELETE FROM MONGODB FIRST
  // ==========================================

  const handleDeleteProject = async (project) => {
    if (
      scanning ||
      autoScanning ||
      deletingProjectId !== null
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?\n\nThis will remove the project from My Projects, its saved folder access, cached files and its Activity History.`
    );

    if (!confirmed) return;

    try {
      setDeletingProjectId(project.id);

      // --------------------------------------
      // DELETE ACCOUNT-OWNED MONGODB PROJECT
      // --------------------------------------

      await projectApiRequest(
        `${PROJECTS_ENDPOINT}/${encodeURIComponent(project.id)}`,
        token,
        {
          method: "DELETE",
        }
      );

      // --------------------------------------
      // REMOVE FROM FRONTEND STATE
      // --------------------------------------

      setProjects((previous) =>
        previous.filter(
          (item) =>
            String(item.id) !== String(project.id)
        )
      );

      // --------------------------------------
      // REMOVE SAVED FOLDER HANDLE
      // --------------------------------------

      try {
        await removeProjectDirectoryHandle(
          project.id
        );
      } catch (error) {
        console.warn(
          "Unable to remove saved folder handle:",
          error
        );
      }

      // --------------------------------------
      // CLEAR PROJECT FILE CACHE
      // --------------------------------------

      try {
        clearProjectFileCache(project.id);

        delete selectedProjectFilesByIdRef.current[
          String(project.id)
        ];
      } catch (error) {
        console.warn(
          "Unable to clear project file cache:",
          error
        );
      }

      // --------------------------------------
      // CLEAR PROJECT ACTIVITY HISTORY
      // --------------------------------------

      try {
       await clearAllProjectHistory(project.id);
      } catch (error) {
        console.warn(
          "Unable to clear project history:",
          error
        );
      }

      // --------------------------------------
      // CLOSE RELATED MODALS
      // --------------------------------------

      if (
        selectedProject &&
        String(selectedProject.id) === String(project.id)
      ) {
        setSelectedProject(null);
      }

      if (
        scanReport &&
        String(scanReport.projectId) === String(project.id)
      ) {
        setScanReport(null);
      }

      setFolderMessage(
        `"${project.name}" deleted successfully.`
      );
    } catch (error) {
      console.error(
        "Project deletion failed:",
        error
      );

      setScanError(
        error.message ||
          "Unable to delete the project. Please try again."
      );
    } finally {
      setDeletingProjectId(null);
    }
  };

  // ==========================================
  // 10. OPEN FOLDER PICKER
  // ==========================================

  const openFolderPicker = async (projectId) => {
    if (
      scanning ||
      autoScanning ||
      deletingProjectId !== null
    ) {
      return;
    }

    activeProjectIdRef.current = projectId;

    setActiveScanProjectId(projectId);

    setScanError("");
    setFolderMessage("");
    setScanReport(null);

    // --------------------------------------
    // PERSISTENT DIRECTORY PICKER
    // --------------------------------------

    if (window.showDirectoryPicker) {
      try {
        const directoryHandle =
          await selectProjectDirectory();

        if (!directoryHandle) {
          activeProjectIdRef.current = null;
          setActiveScanProjectId(null);
          return;
        }

        const folderName = directoryHandle.name;

        const targetId =
          projectId === "new"
            ? `temporary-${Date.now()}`
            : projectId;

        // ----------------------------------
        // SAVE TEMPORARY OR EXISTING HANDLE
        // ----------------------------------

        await saveProjectDirectoryHandle(
          targetId,
          directoryHandle
        );

        // ----------------------------------
        // READ PROJECT FILES
        // ----------------------------------

        const files =
          await getFilesFromDirectoryHandle(
            directoryHandle,
            true
          );

        // ----------------------------------
        // PROCESS PROJECT FILES
        // ----------------------------------

        await processProjectFiles(
          files,
          folderName,
          targetId,
          true,
          true
        );

        return;
      } catch (error) {
        if (error.name === "AbortError") {
          activeProjectIdRef.current = null;
          setActiveScanProjectId(null);
          return;
        }

        console.error(
          "Persistent folder access failed:",
          error
        );

        activeProjectIdRef.current = null;
        setActiveScanProjectId(null);

        setScanError(
          error.message ||
            "Unable to access the selected project folder."
        );

        return;
      }
    }

    // --------------------------------------
    // FALLBACK FOR UNSUPPORTED BROWSERS
    // --------------------------------------

    if (folderInputRef.current) {
      folderInputRef.current.value = "";
      folderInputRef.current.click();
    }
  };

  // ==========================================
  // 11. HANDLE FALLBACK FOLDER SELECTION
  // ==========================================

  const handleFolderSelection = async (event) => {
    const files = Array.from(
      event.target.files || []
    );

    const targetId = activeProjectIdRef.current;

    if (!files.length) {
      activeProjectIdRef.current = null;
      setActiveScanProjectId(null);
      return;
    }

    if (
      targetId === null ||
      targetId === undefined
    ) {
      return;
    }

    const folderName =
      files[0]?.webkitRelativePath?.split("/")[0] ||
      "New Project";

    const actualTargetId =
      targetId === "new"
        ? `temporary-${Date.now()}`
        : targetId;

    try {
      await processProjectFiles(
        files,
        folderName,
        actualTargetId,
        false,
        true
      );
    } catch (error) {
      console.error(
        "Project scanning failed:",
        error
      );

      setScanError(
        error.message ||
          "Unable to scan project folder."
      );
    } finally {
      event.target.value = "";
    }
  };

  // ==========================================
  // 12. VIEW PROJECT DETAILS
  // ==========================================

  const handleViewDetails = (project) => {
    setSelectedProject(project);
  };

  // ==========================================
  // 13. PROJECT SUMMARY
  // ==========================================

  const totalProjects = projects.length;

  const scannedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const totalIssues = projects.reduce(
    (total, project) =>
      total + (Number(project.issues) || 0),
    0
  );

  const totalCritical = projects.reduce(
    (total, project) =>
      total + (Number(project.critical) || 0),
    0
  );

  // ==========================================
  // 14. PAGE UI
  // ==========================================

  return (
    <div className="projects-page">

      {/* HIDDEN FALLBACK FOLDER INPUT */}

      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        className="projects-folder-input"
        onChange={handleFolderSelection}
      />

      {/* PAGE HEADER */}

      <div className="projects-header">
        <div>
          <h1>My Projects</h1>

          <p>
            Scan, review and manage your development projects.
          </p>
        </div>

        <button
          type="button"
          className="add-project-btn"
          onClick={() => openFolderPicker("new")}
          disabled={
            scanning ||
            autoScanning ||
            deletingProjectId !== null ||
            projectsLoading
          }
        >
          {scanning && activeScanProjectId === "new"
            ? "Scanning..."
            : "＋ Scan New Project"}
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="projects-summary">
        <div className="project-summary-card">
          <span>Total Projects</span>
          <h2>
            {String(totalProjects).padStart(2, "0")}
          </h2>
        </div>

        <div className="project-summary-card">
          <span>Projects Scanned</span>
          <h2>
            {String(scannedProjects).padStart(2, "0")}
          </h2>
        </div>

        <div className="project-summary-card">
          <span>Total Issues</span>
          <h2>
            {String(totalIssues).padStart(2, "0")}
          </h2>
        </div>

        <div className="project-summary-card">
          <span>Critical Issues</span>
          <h2>
            {String(totalCritical).padStart(2, "0")}
          </h2>
        </div>
      </div>

      {/* SCANNER ERROR MESSAGE */}

      {scanError && (
        <div className="scanner-error">
          <span>{scanError}</span>

          <button
            type="button"
            onClick={() => setScanError("")}
          >
            ×
          </button>
        </div>
      )}

      {/* FOLDER MESSAGE */}

      {folderMessage && (
        <div className="scanner-loading">
          {folderMessage}
        </div>
      )}

      {/* PROJECT LOADING */}

      {projectsLoading && (
        <div className="scanner-loading">
          Loading your projects...
        </div>
      )}

      {/* MANUAL SCAN LOADING */}

      {scanning && !autoScanning && (
        <div className="scanner-loading">
          Scanning project files... Please wait.
        </div>
      )}

      {/* AUTOMATIC SCAN LOADING */}

      {autoScanning && (
        <div className="scanner-loading">
          Automatic project scanning is in progress... Please wait.
        </div>
      )}

      {/* PROJECTS LIST */}

      <section className="projects-section">

        <div className="projects-section-heading">
          <h2>All Projects</h2>

          <span>
            {projects.length} Projects
          </span>
        </div>

        {projectsLoading ? (
          <div className="projects-empty-state">
            <h3>Loading projects...</h3>
            <p>Please wait while your projects are retrieved.</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="projects-empty-state">
            <h3>No projects yet</h3>

            <p>
              Select Scan New Project to choose a folder and add
              your first project.
            </p>
          </div>
        ) : (
          <div className="projects-grid">

            {projects.map((project) => (
              <article
                className="project-card"
                key={project.id}
              >

                {/* PROJECT HEADER */}

                <div className="project-card-header">
                  <div className="project-icon">
                    {(project.name || "P")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <span
                    className={`project-status ${
                      project.status === "Completed"
                        ? "status-completed"
                        : ""
                    }`}
                  >
                    {project.status || "Not Scanned"}
                  </span>
                </div>

                {/* PROJECT NAME */}

                <h3>{project.name}</h3>

                {/* DESCRIPTION */}

                <p className="project-description">
                  {project.description ||
                    "No description available"}
                </p>

                {/* TECHNOLOGY STACK */}

                <div className="project-tech-stack">
                  {project.stack?.length ? (
                    project.stack.map((tech, index) => (
                      <span key={index}>
                        {tech}
                      </span>
                    ))
                  ) : (
                    <span>Stack not detected</span>
                  )}
                </div>

                {/* PROJECT STATISTICS */}

                <div className="project-stats">
                  <div>
                    <span>Issues Found</span>

                    <strong>
                      {project.issues || 0}
                    </strong>
                  </div>

                  <div>
                    <span>Critical Issues</span>

                    <strong className="critical-count">
                      {project.critical || 0}
                    </strong>
                  </div>
                </div>

                {/* LAST SCAN */}

                <div className="project-last-scan">
                  Last scanned:{" "}
                  {project.lastScan || "Not scanned"}
                </div>

                {/* PROJECT ACTIONS */}

                <div className="project-actions">

                  <button
                    type="button"
                    className="scan-project-btn"
                    onClick={() =>
                      openFolderPicker(project.id)
                    }
                    disabled={
                      scanning ||
                      autoScanning ||
                      deletingProjectId !== null
                    }
                  >
                    {scanning &&
                    String(activeScanProjectId) ===
                      String(project.id)
                      ? "Scanning..."
                      : "Scan Project"}
                  </button>

                  <button
                    type="button"
                    className="view-project-btn"
                    onClick={() =>
                      handleViewDetails(project)
                    }
                    disabled={
                      deletingProjectId !== null
                    }
                  >
                    View Details
                  </button>

                  <button
                    type="button"
                    className="delete-project-btn"
                    onClick={() =>
                      handleDeleteProject(project)
                    }
                    disabled={
                      scanning ||
                      autoScanning ||
                      deletingProjectId !== null
                    }
                    style={{
                      background: "transparent",
                      color: "#F87171",
                      border:
                        "1px solid rgba(248, 113, 113, 0.4)",
                      borderRadius: "8px",
                      padding: "9px 14px",
                      cursor:
                        deletingProjectId !== null ||
                        autoScanning
                          ? "not-allowed"
                          : "pointer",
                      fontWeight: 600,
                      opacity:
                        deletingProjectId === project.id
                          ? 0.6
                          : 1,
                    }}
                  >
                    {deletingProjectId === project.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>

                </div>
              </article>
            ))}

          </div>
        )}
      </section>

      {/* ==========================================
          PROJECT DETAILS MODAL
      ========================================== */}

      {selectedProject && (
        <div
          className="project-modal-overlay"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="project-details-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* MODAL HEADER */}

            <div className="project-modal-header">
              <div className="project-details-title">
                <div className="project-icon">
                  {(selectedProject.name || "P")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <h2>{selectedProject.name}</h2>

                  <p>
                    Project information and latest scan details
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedProject(null)}
              >
                ×
              </button>
            </div>

            {/* DESCRIPTION */}

            <div className="project-detail-section">
              <label>Description</label>

              <p>
                {selectedProject.description ||
                  "No description available."}
              </p>
            </div>

            {/* PROJECT STATISTICS */}

            <div className="project-detail-grid">
              <div className="project-detail-box">
                <label>Project Status</label>

                <strong>
                  {selectedProject.status || "Not Scanned"}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Last Scanned</label>

                <strong>
                  {selectedProject.lastScan || "Not scanned"}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Total Issues</label>

                <strong>
                  {selectedProject.issues || 0}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Critical Issues</label>

                <strong className="critical-count">
                  {selectedProject.critical || 0}
                </strong>
              </div>
            </div>

            {/* TECHNOLOGY STACK */}

            <div className="project-detail-section">
              <label>Technology Stack</label>

              <div className="project-tech-stack">
                {selectedProject.stack?.length ? (
                  selectedProject.stack.map(
                    (tech, index) => (
                      <span key={index}>
                        {tech}
                      </span>
                    )
                  )
                ) : (
                  <span>Not detected</span>
                )}
              </div>
            </div>

            {/* PROJECT FOLDER */}

            <div className="project-detail-section">
              <label>Project Folder</label>

              <p className="project-folder-path">
                {selectedProject.folderPath ||
                  "No folder selected yet"}
              </p>

              <small>
                Folder access:{" "}
                {selectedProject.folderAccess === "persistent"
                  ? "Persistent access enabled"
                  : selectedProject.folderAccess === "session-only"
                  ? "Current session only"
                  : "Not linked"}
              </small>
            </div>

            {/* FILE COUNTS */}

            <div className="project-detail-section">
              <label>Files Scanned</label>

              <p>
                {selectedProject.scannedFiles ?? 0} supported
                files out of{" "}
                {selectedProject.totalFiles ?? 0} total files.
              </p>
            </div>

            {/* SAVED SCAN RESULTS */}

            <div className="project-detail-section">
              <label>Saved Scan Results</label>

              <p>
                {selectedProject.scanResults?.length || 0} deployment
                issue(s) recorded in the latest scan.
              </p>

              <p>
                {selectedProject.testingFindings?.length || 0} testing
                finding(s) recorded in the latest scan.
              </p>
            </div>

            {/* MODAL FOOTER */}

            <div className="project-details-footer">
              <button
                type="button"
                className="modal-save-btn"
                onClick={() => setSelectedProject(null)}
              >
                Close Details
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ==========================================
          SCAN REPORT MODAL
      ========================================== */}

      {scanReport && (
        <div
          className="project-modal-overlay"
          onClick={() => setScanReport(null)}
        >
          <div
            className="project-details-modal scan-report-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            {/* REPORT HEADER */}

            <div className="project-modal-header">
              <div>
                <h2>Scan Report</h2>
                <p>{scanReport.projectName}</p>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setScanReport(null)}
              >
                ×
              </button>
            </div>

            {/* SCAN SUMMARY */}

            <div className="project-detail-grid">

              <div className="project-detail-box">
                <label>Total Files</label>

                <strong>
                  {scanReport.summary.totalFiles}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Files Scanned</label>

                <strong>
                  {scanReport.summary.scannedFiles}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Total Issues</label>

                <strong>
                  {scanReport.summary.totalIssues}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Critical Issues</label>

                <strong className="critical-count">
                  {scanReport.summary.criticalIssues}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>High Severity</label>

                <strong>
                  {scanReport.summary.highIssues}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Medium Severity</label>

                <strong>
                  {scanReport.summary.mediumIssues}
                </strong>
              </div>

              <div className="project-detail-box">
                <label>Testing Findings</label>

                <strong>
                  {scanReport.summary.testingFindings ?? 0}
                </strong>
              </div>

            </div>

            {/* DEPLOYMENT ISSUES */}

            <div className="project-detail-section">
              <label>Detected Issues</label>

              {scanReport.issues.length === 0 ? (
                <div className="scan-no-issues">
                  <h3>No Deployment Issues Detected!</h3>

                  <p>
                    No deployment-related issues were found by
                    the current DeployMate scanner.
                  </p>
                </div>
              ) : (
                <div className="scan-issues-list">
                  {scanReport.issues.map((issue, index) => (
                    <ScanFindingCard
                      issue={issue}
                      index={index}
                      key={`deployment-${issue.file || "issue"}-${index}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* TESTING CONFIGURATION FINDINGS */}

            <div className="project-detail-section testing-findings-section">
              <label>
                Testing Configuration Findings
              </label>

              {scanReport.testingFindings?.length === 0 ? (
                <div className="scan-no-issues">
                  <h3>No Testing Findings!</h3>

                  <p>
                    No testing-related configuration findings
                    were detected in this project.
                  </p>
                </div>
              ) : (
                <div className="scan-issues-list">
                  {scanReport.testingFindings.map(
                    (issue, index) => (
                      <ScanFindingCard
                        issue={issue}
                        index={index}
                        key={`testing-${issue.file || "finding"}-${index}`}
                      />
                    )
                  )}
                </div>
              )}
            </div>

            {/* SCANNER INFORMATION */}

            <div className="project-detail-section">
              <label>Scanner Information</label>

              <p>
                DeployMate Universal Project Scanner
              </p>

              <small>
                Deployment issues and testing configuration
                findings are analyzed and reported separately.
              </small>
            </div>

            {/* REPORT FOOTER */}

            <div className="project-details-footer">
              <button
                type="button"
                className="modal-save-btn"
                onClick={() => setScanReport(null)}
              >
                Close Report
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Projects;