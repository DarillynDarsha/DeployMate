// ==========================================
// DEPLOYMATE - MY PROJECTS
// Project Management + Project Scanning
// Automatic Scan + Persistent Folder Access
// Backend Scanner + Testing Findings
// ==========================================

import React, { useEffect, useRef, useState } from "react";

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
// INITIAL PROJECT DATA
// ==========================================

const initialProjects = [
  {
    id: 1,
    name: "SpendWise",
    description: "Personal finance management application",
    stack: ["React", "Spring Boot", "MySQL"],
    folderPath: "",
    folderAccess: "not-linked",
    status: "Not Scanned",
    lastScan: "Not scanned",
    issues: 0,
    critical: 0,
    scanResults: [],
    testingFindings: [],
  },
  {
    id: 2,
    name: "Job Portal",
    description: "Full-stack job search and recruitment platform",
    stack: ["HTML", "CSS", "Java", "MySQL"],
    folderPath: "",
    folderAccess: "not-linked",
    status: "Not Scanned",
    lastScan: "Not scanned",
    issues: 0,
    critical: 0,
    scanResults: [],
    testingFindings: [],
  },
  {
    id: 3,
    name: "Portfolio",
    description: "Personal developer portfolio website",
    stack: ["React", "CSS", "JavaScript"],
    folderPath: "",
    folderAccess: "not-linked",
    status: "Not Scanned",
    lastScan: "Not scanned",
    issues: 0,
    critical: 0,
    scanResults: [],
    testingFindings: [],
  },
];

const STORAGE_KEY = "deploymate_projects";

// ==========================================
// COMMON ISSUE CARD COMPONENT
// Used for deployment and testing findings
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

      {/* FINDING HEADER */}

      <div className="scan-issue-header">

        <strong>
          {issue.type || "Detected Finding"}
        </strong>

        <span className={`severity-${safeSeverity}`}>
          {issue.severity || "Low"}
        </span>

      </div>

      {/* FINDING DESCRIPTION */}

      <p>
        {issue.message || "No description available."}
      </p>

      {/* FILE LOCATION */}

      <small>
        File: {issue.file || "Unknown file"}
      </small>

      {issue.line && (
        <small>
          Line: {issue.line}
        </small>
      )}

      {/* SUGGESTED FIX */}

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
// PROJECTS COMPONENT
// ==========================================

function Projects() {

  // ==========================================
  // PROJECT DATA
  // ==========================================

  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      const parsed = saved
        ? JSON.parse(saved)
        : initialProjects;

      return Array.isArray(parsed)
        ? parsed.map((project) => ({
            ...project,

            stack: Array.isArray(project.stack)
              ? project.stack
              : [],

            scanResults: Array.isArray(project.scanResults)
              ? project.scanResults
              : [],

            testingFindings: Array.isArray(project.testingFindings)
              ? project.testingFindings
              : [],

            issues: Number(project.issues) || 0,

            critical: Number(project.critical) || 0,

            folderAccess:
              project.folderAccess || "not-linked",
          }))
        : initialProjects;

    } catch {
      return initialProjects;
    }
  });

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
  // FOLDER SELECTION AND SCAN REFERENCES
  // ==========================================

  const folderInputRef = useRef(null);

  const activeProjectIdRef = useRef(null);

  const autoScanStartedRef = useRef(false);

  // ==========================================
  // SAVE PROJECT DATA
  // ==========================================

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(projects)
      );
    } catch (error) {
      console.error(
        "Unable to save projects:",
        error
      );
    }
  }, [projects]);

  // ==========================================
  // COMMON PROJECT SCANNING FUNCTION
  // Supports Manual and Automatic Scanning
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

    const projectId = targetId;

    const projectName =
      existingProject?.name || folderName;

    try {

      // --------------------------------------
      // RUN CENTRAL BACKEND PROJECT SCANNER
      // --------------------------------------

      const result = await scanProjectWithBackend(files);

      const scannedDate = new Date().toLocaleString(
        "en-IN",
        {
          dateStyle: "medium",
          timeStyle: "short",
        }
      );

      // --------------------------------------
      // SEPARATE DEPLOYMENT ISSUES
      // AND TESTING CONFIGURATION FINDINGS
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
      // PREPARE UPDATED PROJECT INFORMATION
      // --------------------------------------

      const updatedProject = {
        id: projectId,

        name: projectName,

        description:
          existingProject?.description ||
          "Project added through folder scan",

        stack:
          result.stack?.length
            ? result.stack
            : existingProject?.stack || [],

        folderPath: folderName,

        folderAccess: persistentAccess
          ? "persistent"
          : "session-only",

        status: "Completed",

        lastScan: scannedDate,

        // Only deployment issues are counted here.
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

      // --------------------------------------
      // UPDATE PROJECT STATE
      // --------------------------------------

      if (isNewProject) {

        setProjects((previous) => [
          ...previous,
          updatedProject,
        ]);

      } else {

        setProjects((previous) =>
          previous.map((project) =>
            String(project.id) === String(projectId)
              ? {
                  ...project,
                  ...updatedProject,
                }
              : project
          )
        );

      }

      // --------------------------------------
      // CACHE PROJECT FILES
      // --------------------------------------

      cacheProjectFiles(
        projectId,
        files
      );

      // --------------------------------------
      // SHARE FILES WITH OTHER MODULES
      // --------------------------------------

      selectedProjectFilesByIdRef.current[
        String(projectId)
      ] = files;

      // --------------------------------------
      // DISPLAY SCAN REPORT
      // Manual scans only
      // --------------------------------------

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
              summary.testingFindings ?? testingFindings.length,
          },

          issues,

          testingFindings,
        });

      }

      // --------------------------------------
      // SAVE ACTIVITY HISTORY
      // --------------------------------------

      saveProjectActivity(projectId, {
        type: "SCAN",

        title: "Project Scan Completed",

        status: "Completed",

        projectName,

        summary: {
          totalFiles: updatedProject.totalFiles,

          scannedFiles: updatedProject.scannedFiles,

          totalIssues: updatedProject.issues,

          criticalIssues: updatedProject.critical,

          testingFindings: testingFindings.length,
        },

        report: result,
      });

      // --------------------------------------
      // MANUAL SCAN SUCCESS MESSAGE
      // --------------------------------------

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
  // AUTOMATIC PROJECT SCANNING
  // Reads Settings and Scans Saved Folders
  // ==========================================

  useEffect(() => {

    let cancelled = false;

    const runAutomaticScans = async () => {

      // --------------------------------------
      // PREVENT DUPLICATE AUTOMATIC SCANS
      // --------------------------------------

      if (autoScanStartedRef.current) {
        return;
      }

      // --------------------------------------
      // READ AUTOMATIC SCAN SETTING
      // --------------------------------------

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

      // --------------------------------------
      // MARK AUTOMATIC SCAN AS STARTED
      // --------------------------------------

      autoScanStartedRef.current = true;

      setAutoScanning(true);

      setScanError("");

      setFolderMessage("");

      // --------------------------------------
      // PROCESS SAVED PROJECTS SEQUENTIALLY
      // --------------------------------------

      for (const project of projects) {

        if (cancelled) {
          break;
        }

        try {

          // ----------------------------------
          // RETRIEVE SAVED DIRECTORY HANDLE
          // ----------------------------------

          const savedFolder =
            await getProjectDirectoryHandle(
              project.id
            );

          if (
            !savedFolder ||
            !savedFolder.directoryHandle
          ) {
            continue;
          }

          // ----------------------------------
          // CHECK EXISTING DIRECTORY PERMISSION
          // ----------------------------------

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

          // ----------------------------------
          // READ LATEST PROJECT FILES
          // ----------------------------------

          const files =
            await getFilesFromDirectoryHandle(
              savedFolder.directoryHandle,
              false
            );

          if (cancelled) {
            break;
          }

          // ----------------------------------
          // UPDATE ACTIVE SCAN PROJECT
          // ----------------------------------

          setActiveScanProjectId(project.id);

          // ----------------------------------
          // RUN AUTOMATIC PROJECT SCAN
          // ----------------------------------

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

      // --------------------------------------
      // AUTOMATIC SCAN COMPLETION
      // --------------------------------------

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

  }, []);

  // ==========================================
  // DELETE PROJECT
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
      // REMOVE PROJECT FROM STATE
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
      // CLEAR CACHED PROJECT FILES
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

        clearAllProjectHistory(project.id);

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
        "Unable to delete the project. Please try again."
      );

    } finally {

      setDeletingProjectId(null);

    }

  };

  // ==========================================
  // OPEN FOLDER PICKER
  // Manual Project Scanning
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
            ? Date.now()
            : projectId;

        // ----------------------------------
        // SAVE DIRECTORY HANDLE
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
  // HANDLE FALLBACK FOLDER SELECTION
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
        ? Date.now()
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
  // VIEW PROJECT DETAILS
  // ==========================================

  const handleViewDetails = (project) => {
    setSelectedProject(project);
  };

  // ==========================================
  // PROJECT SUMMARY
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
  // PAGE UI
  // ==========================================

  return (

    <div className="projects-page">

      {/* ======================================
          HIDDEN FALLBACK FOLDER INPUT
      ====================================== */}

      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        className="projects-folder-input"
        onChange={handleFolderSelection}
      />

      {/* ======================================
          PAGE HEADER
      ====================================== */}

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
            deletingProjectId !== null
          }
        >

          {scanning && activeScanProjectId === "new"
            ? "Scanning..."
            : "＋ Scan New Project"}

        </button>

      </div>

      {/* ======================================
          SUMMARY CARDS
      ====================================== */}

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

      {/* ======================================
          SCANNER ERROR MESSAGE
      ====================================== */}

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

      {/* ======================================
          FOLDER MESSAGE
      ====================================== */}

      {folderMessage && (

        <div className="scanner-loading">
          {folderMessage}
        </div>

      )}

      {/* ======================================
          MANUAL SCAN LOADING
      ====================================== */}

      {scanning && !autoScanning && (

        <div className="scanner-loading">
          Scanning project files... Please wait.
        </div>

      )}

      {/* ======================================
          AUTOMATIC SCAN LOADING
      ====================================== */}

      {autoScanning && (

        <div className="scanner-loading">
          Automatic project scanning is in progress... Please wait.
        </div>

      )}

      {/* ======================================
          PROJECTS LIST
      ====================================== */}

      <section className="projects-section">

        <div className="projects-section-heading">

          <h2>All Projects</h2>

          <span>
            {projects.length} Projects
          </span>

        </div>

        {projects.length === 0 ? (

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

                {/* PROJECT DESCRIPTION */}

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

              {/* NEW: TESTING FINDINGS COUNT */}

              <div className="project-detail-box">

                <label>Testing Findings</label>

                <strong>
                  {scanReport.summary.testingFindings ?? 0}
                </strong>

              </div>

            </div>

            {/* ======================================
                DEPLOYMENT ISSUES
            ====================================== */}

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

            {/* ======================================
                TESTING CONFIGURATION FINDINGS
                Separate from Deployment Issues
            ====================================== */}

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

            {/* ======================================
                SCANNER INFORMATION
            ====================================== */}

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