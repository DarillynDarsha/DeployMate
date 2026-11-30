// ==========================================
// DEPLOYMATE - ERROR ANALYSIS PAGE
// Account-Specific Projects + Complete ZIP Download
// ==========================================

import React, { useEffect, useRef, useState } from "react";

import {
  FolderOpen,
  Search,
  FileCode2,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Info,
  Trash2,
  Wrench,
  Download,
  X,
  LoaderCircle,
} from "lucide-react";

import JSZip from "jszip";

import {
  scanProjectFiles,
  generateFixPreview,
} from "../utils/projectScanner";

import {
  getProjectFiles,
  cacheProjectFiles,
} from "../utils/projectFileStore";

import {
  saveProjectActivity,
} from "../utils/projectHistory";

import "./ErrorAnalysis.css";

// ==========================================
// BACKEND API CONFIGURATION
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const PROJECTS_ENDPOINT =
  `${API_BASE_URL}/api/projects`;

// ==========================================
// MAIN ERROR ANALYSIS COMPONENT
// ==========================================

const ErrorAnalysis = () => {

  // ==========================================
  // 1. STATE MANAGEMENT
  // ==========================================

  const [projects, setProjects] = useState([]);

  const [selectedProjectId, setSelectedProjectId] =
    useState("");

  const [selectedFiles, setSelectedFiles] = useState([]);

  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(false);

  const [projectsLoading, setProjectsLoading] =
    useState(true);

  const [error, setError] = useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  const [fixLoading, setFixLoading] = useState(false);

  const [fixPreview, setFixPreview] = useState(null);

  const folderInputRef = useRef(null);

  const analysisFilesRef = useRef([]);

  // ==========================================
  // 2. GET AUTHENTICATION TOKEN
  // ==========================================

  const getAuthToken = () => {
    return localStorage.getItem("deploymate_token");
  };

  // ==========================================
  // 3. LOAD LOGGED-IN USER PROJECTS
  // FROM MONGODB BACKEND
  // ==========================================

  useEffect(() => {

    let cancelled = false;

    const loadProjects = async () => {

      setProjectsLoading(true);

      setError("");

      try {

        const token = getAuthToken();

        if (!token) {
          throw new Error(
            "Your session has expired. Please login again."
          );
        }

        const response = await fetch(
          PROJECTS_ENDPOINT,
          {
            method: "GET",

            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const payload = await response.json();

        if (!response.ok) {

          if (response.status === 401) {
            throw new Error(
              "Session expired. Please login again."
            );
          }

          throw new Error(
            payload.message ||
            "Unable to load your registered projects."
          );
        }

        // --------------------------------------
        // GET ONLY LOGGED-IN USER PROJECTS
        // --------------------------------------

        const backendProjects = Array.isArray(
          payload.projects
        )
          ? payload.projects
          : [];

        // --------------------------------------
        // NORMALIZE MONGODB PROJECT IDs
        // --------------------------------------

        const normalizedProjects = backendProjects.map(
          (project) => ({
            ...project,

            id: String(project._id || project.id),

            stack: Array.isArray(project.stack)
              ? project.stack
              : [],

            scanResults: Array.isArray(project.scanResults)
              ? project.scanResults
              : [],

            testingFindings: Array.isArray(
              project.testingFindings
            )
              ? project.testingFindings
              : [],

            issues: Number(project.issues) || 0,

            critical: Number(project.critical) || 0,

            folderAccess:
              project.folderAccess || "not-linked",
          })
        );

        if (!cancelled) {

          setProjects(normalizedProjects);

          setSelectedProjectId("");

        }

      } catch (err) {

        console.error(
          "Project loading failed:",
          err
        );

        if (!cancelled) {

          setProjects([]);

          setSelectedProjectId("");

          setError(
            err.message ||
            "Unable to load projects."
          );

        }

      } finally {

        if (!cancelled) {
          setProjectsLoading(false);
        }

      }

    };

    loadProjects();

    return () => {
      cancelled = true;
    };

  }, []);

  // ==========================================
  // 4. GET SELECTED PROJECT
  // ==========================================

  const selectedProject = projects.find(
    (project) =>
      String(project.id) === String(selectedProjectId)
  );

  // ==========================================
  // 5. PROJECT SELECTION
  // ==========================================

  const handleProjectChange = (event) => {

    setSelectedProjectId(event.target.value);

    setSelectedFiles([]);

    analysisFilesRef.current = [];

    setReport(null);

    setFixPreview(null);

    setError("");

    setSuccessMessage("");

  };

  // ==========================================
  // 6. MANUAL FOLDER SELECTION
  // ==========================================

  const handleFolderSelection = (event) => {

    const files = Array.from(
      event.target.files || []
    );

    if (files.length === 0) return;

    setSelectedFiles(files);

    analysisFilesRef.current = files;

    setReport(null);

    setFixPreview(null);

    setError("");

    setSuccessMessage("");

    if (selectedProjectId) {

      try {

        cacheProjectFiles(
          selectedProjectId,
          files
        );

      } catch (err) {

        console.warn(
          "Unable to cache project files:",
          err
        );

      }

    }

  };

  // ==========================================
  // 7. GET FOLDER NAME
  // ==========================================

  const folderName = selectedFiles.length > 0

    ? selectedFiles[0].webkitRelativePath?.split("/")[0] ||
      selectedFiles[0].name

    : selectedProject?.name || "";

  // ==========================================
  // 8. GET PROJECT FILES
  // REUSE REGISTERED PROJECT FOLDER ACCESS
  // ==========================================

  const getAnalysisFiles = async () => {

    // --------------------------------------
    // USE ALREADY SELECTED FILES
    // --------------------------------------

    if (selectedFiles.length > 0) {
      return selectedFiles;
    }

    // --------------------------------------
    // VALIDATE PROJECT SELECTION
    // --------------------------------------

    if (!selectedProjectId) {

      throw new Error(
        "Please select a registered project."
      );

    }

    // --------------------------------------
    // REUSE REGISTERED PROJECT FILE ACCESS
    // --------------------------------------

    try {

      const files = await getProjectFiles(
        selectedProjectId,
        true
      );

      if (!files || files.length === 0) {

        throw new Error(
          "No project files found."
        );

      }

      analysisFilesRef.current = files;

      setSelectedFiles(files);

      return files;

    } catch (err) {

      console.error(
        "Saved project folder access failed:",
        err
      );

      throw new Error(
        "Saved folder access is unavailable. Please select the project folder again."
      );

    }

  };

  // ==========================================
  // 9. RUN ERROR ANALYSIS
  // ==========================================

  const handleAnalyze = async () => {

    if (!selectedProjectId) {

      setError(
        "Please select a project first."
      );

      return;

    }

    setLoading(true);

    setError("");

    setSuccessMessage("");

    setReport(null);

    setFixPreview(null);

    try {

      const files = await getAnalysisFiles();

      analysisFilesRef.current = files;

      // --------------------------------------
      // RUN CENTRAL PROJECT SCANNER
      // --------------------------------------

      const scanResult = await scanProjectFiles(
        files
      );

      setReport(scanResult);

      // --------------------------------------
      // SAVE ANALYSIS ACTIVITY
      // --------------------------------------

      await saveProjectActivity(
  selectedProjectId,
        {
          type: "ANALYSIS",

          title: "Error Analysis Completed",

          description:
            `Analyzed ${scanResult.summary.scannedFiles} files and detected ${scanResult.summary.totalIssues} issues.`,

          status: "Completed",

          projectName: selectedProject?.name || "Project",
        }
      );

      setSuccessMessage(
        "Project analysis completed successfully."
      );

    } catch (err) {

      console.error(
        "Error Analysis failed:",
        err
      );

      setError(
        err.message ||
        "Unable to analyze the selected project."
      );

    } finally {

      setLoading(false);

    }

  };

  // ==========================================
  // 10. DELETE CURRENT ANALYSIS RESULT
  // ==========================================

  const handleDeleteAnalysis = () => {

    if (!report) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this analysis result?"
    );

    if (!confirmed) return;

    setReport(null);

    setFixPreview(null);

    setError("");

    setSuccessMessage(
      "Analysis result deleted successfully."
    );

  };

  // ==========================================
  // 11. GENERATE AUTOMATIC FIX PREVIEW
  // ==========================================

  const handleGenerateFix = async (issue) => {

    setFixLoading(true);

    setError("");

    setFixPreview(null);

    try {

      const files =
        analysisFilesRef.current.length > 0
          ? analysisFilesRef.current
          : selectedFiles;

      if (!files || files.length === 0) {

        throw new Error(
          "Project files are unavailable. Please select the folder again."
        );

      }

      const result = await generateFixPreview(
        issue,
        files
      );

      setFixPreview({
        ...result,
        issue,
      });

    } catch (err) {

      console.error(
        "Fix preview failed:",
        err
      );

      setError(
        err.message ||
        "Unable to generate fix preview."
      );

    } finally {

      setFixLoading(false);

    }

  };

  // ==========================================
  // 12. NORMALIZE PROJECT FILE PATH
  // ==========================================

  const normalizeProjectPath = (path) => {

    return String(path || "")

      .replace(/\\/g, "/")

      .replace(/^\/+/, "")

      .split("/")

      .filter(
        (segment) =>
          segment &&
          segment !== "." &&
          segment !== ".."
      )

      .join("/");

  };

  // ==========================================
  // 13. GET ORIGINAL PROJECT RELATIVE PATH
  // ==========================================

  const getOriginalRelativePath = (file) => {

    if (file.relativePath) {

      return normalizeProjectPath(
        file.relativePath
      );

    }

    if (file.webkitRelativePath) {

      const pathSegments =
        file.webkitRelativePath

          .replace(/\\/g, "/")

          .split("/")

          .filter(Boolean);

      pathSegments.shift();

      return normalizeProjectPath(
        pathSegments.join("/")
      );

    }

    return normalizeProjectPath(file.name);

  };

  // ==========================================
  // 14. APPROVE AND DOWNLOAD COMPLETE PROJECT ZIP
  // ==========================================

  const handleDownloadFixedFile = async () => {

    if (
      !fixPreview ||
      !fixPreview.success ||
      typeof fixPreview.updatedContent !== "string"
    ) {
      return;
    }

    try {

      setFixLoading(true);

      setError("");

      setSuccessMessage("");

      // ------------------------------------------
      // GET ORIGINAL PROJECT FILES
      // ------------------------------------------

      const files =
        analysisFilesRef.current.length > 0
          ? analysisFilesRef.current
          : selectedFiles;

      if (!files || files.length === 0) {

        throw new Error(
          "Project files are unavailable. Please select the project folder again."
        );

      }

      // ------------------------------------------
      // CREATE ZIP INSTANCE
      // ------------------------------------------

      const zip = new JSZip();

      // ------------------------------------------
      // GET PROJECT ROOT FOLDER NAME
      // ------------------------------------------

      const rawFolderName =
        folderName ||
        selectedProject?.name ||
        "project";

      const rootFolderName = String(rawFolderName)

        .replace(/[<>:"/\\|?*]/g, "-")

        .trim() || "project";

      const projectFolder = zip.folder(
        rootFolderName
      );

      if (!projectFolder) {

        throw new Error(
          "Unable to create the project folder inside ZIP."
        );

      }

      // ------------------------------------------
      // IDENTIFY APPROVED FILE
      // ------------------------------------------

      const issueFilePath = normalizeProjectPath(
        fixPreview.issue?.file || ""
      );

      const previewFileName = normalizeProjectPath(
        fixPreview.fileName || ""
      );

      const targetMatches = files.filter(
        (file) => {

          const originalPath =
            getOriginalRelativePath(file);

          if (!originalPath) return false;

          if (
            issueFilePath &&
            originalPath === issueFilePath
          ) {
            return true;
          }

          if (
            issueFilePath &&
            originalPath.endsWith(
              `/${issueFilePath}`
            )
          ) {
            return true;
          }

          if (
            issueFilePath &&
            issueFilePath.endsWith(
              `/${originalPath}`
            )
          ) {
            return true;
          }

          if (
            !issueFilePath &&
            originalPath.split("/").pop() ===
              previewFileName.split("/").pop()
          ) {
            return true;
          }

          return false;

        }
      );

      // ------------------------------------------
      // VERIFY TARGET FILE
      // ------------------------------------------

      if (targetMatches.length === 0) {

        throw new Error(
          `Unable to locate the original file: ${
            issueFilePath || previewFileName
          }. Please select the project folder again.`
        );

      }

      if (targetMatches.length > 1) {

        throw new Error(
          "Multiple matching files were found. Download cancelled to prevent updating the wrong file."
        );

      }

      const targetFile = targetMatches[0];

      // ------------------------------------------
      // ADD COMPLETE PROJECT FILES TO ZIP
      // ------------------------------------------

      let updatedFileCount = 0;

      let addedFileCount = 0;

      for (const file of files) {

        const relativePath =
          getOriginalRelativePath(file);

        if (!relativePath) continue;

        if (file === targetFile) {

          projectFolder.file(
            relativePath,
            fixPreview.updatedContent
          );

          updatedFileCount++;

        } else {

          projectFolder.file(
            relativePath,
            file
          );

          addedFileCount++;

        }

      }

      // ------------------------------------------
      // VERIFY ZIP CONTENT
      // ------------------------------------------

      if (updatedFileCount !== 1) {

        throw new Error(
          "The approved file could not be updated in the ZIP."
        );

      }

      // ------------------------------------------
      // GENERATE COMPLETE PROJECT ZIP
      // ------------------------------------------

      const zipBlob = await zip.generateAsync({

        type: "blob",

        compression: "DEFLATE",

        compressionOptions: {
          level: 6,
        },

      });

      // ------------------------------------------
      // DOWNLOAD ZIP FILE
      // ------------------------------------------

      const downloadUrl = URL.createObjectURL(
        zipBlob
      );

      const link = document.createElement("a");

      link.href = downloadUrl;

      link.download =
        `${rootFolderName}-fixed.zip`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1500);

      // ------------------------------------------
      // SAVE FIX ACTIVITY
      // ------------------------------------------

     await saveProjectActivity(
  selectedProjectId,
        {
          type: "FIX",

          title: "Complete Project ZIP Downloaded",

          description:
            `Downloaded ${rootFolderName} with one approved file updated. ${addedFileCount} original files preserved.`,

          status: "Completed",

          projectName: selectedProject?.name || rootFolderName,
        }
      );

      // ------------------------------------------
      // CLOSE FIX PREVIEW
      // ------------------------------------------

      setFixPreview(null);

      setSuccessMessage(
        `Complete project downloaded successfully as ${rootFolderName}-fixed.zip. Only ${fixPreview.fileName} was updated. Original project remains unchanged.`
      );

    } catch (err) {

      console.error(
        "Complete project ZIP download failed:",
        err
      );

      setError(
        err.message ||
        "Unable to download the complete project ZIP."
      );

    } finally {

      setFixLoading(false);

    }

  };

  // ==========================================
  // 15. CLOSE FIX PREVIEW
  // ==========================================

  const handleCloseFixPreview = () => {
    setFixPreview(null);
  };

  // ==========================================
  // 16. SEVERITY COUNTS
  // ==========================================

  const getSeverityCount = (severity) => {

    return report?.issues?.filter(
      (issue) =>
        issue.severity?.toLowerCase() ===
        severity.toLowerCase()
    ).length || 0;

  };

  // ==========================================
  // 17. ISSUE LIST
  // ==========================================

  const issues = report?.issues || [];

  // ==========================================
  // 18. RENDER PAGE
  // ==========================================

  return (

    <div className="error-analysis-page">

      {/* PAGE HEADER */}

      <div className="error-analysis-header">

        <div>

          <h1>Error Analysis</h1>

          <p>
            Identify project issues and generate safe automatic fixes.
          </p>

        </div>

        <div className="analysis-status-badge">

          <span></span>

          Analysis Engine Ready

        </div>

      </div>

      {/* PROJECT SELECTION CARD */}

      <div className="analysis-upload-card">

        <div className="analysis-section-heading">

          <div className="analysis-heading-icon">
            <FolderOpen size={21} />
          </div>

          <div>

            <h2>Select Project</h2>

            <p>
              Choose a registered project to analyze.
            </p>

          </div>

        </div>

        {/* PROJECT DROPDOWN */}

        <div className="analysis-project-selector">

          <label htmlFor="analysis-project">
            Registered Project
          </label>

          <select
            id="analysis-project"
            value={selectedProjectId}
            onChange={handleProjectChange}
            disabled={
              loading ||
              fixLoading ||
              projectsLoading
            }
          >

            <option value="">

              {projectsLoading
                ? "Loading your projects..."
                : "Choose a project..."}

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

          {!projectsLoading && projects.length === 0 && (

            <p>
              No registered projects found. Scan a project from My Projects first.
            </p>

          )}

        </div>

        {/* HIDDEN FOLDER INPUT */}

        <input
          ref={folderInputRef}
          type="file"
          className="analysis-hidden-input"
          webkitdirectory=""
          directory=""
          multiple
          onChange={handleFolderSelection}
        />

        {/* UPLOAD AREA */}

        <div className="analysis-upload-area">

          <div className="analysis-upload-icon">
            <FolderOpen size={28} />
          </div>

          <h3>Project Folder Access</h3>

          <p>
            Reuse your saved project folder or select the folder again
            if access is unavailable.
          </p>

          <button
            type="button"
            className="analysis-folder-btn"
            onClick={() =>
              folderInputRef.current?.click()
            }
            disabled={
              loading ||
              fixLoading ||
              !selectedProjectId
            }
          >

            <FolderOpen size={16} />

            Select Project Folder

          </button>

        </div>

        {/* SELECTED FOLDER */}

        {selectedFiles.length > 0 && (

          <div className="analysis-selected-folder">

            <CheckCircle2 size={19} />

            <div>

              <strong>{folderName}</strong>

              <span>
                {selectedFiles.length} files selected
              </span>

            </div>

          </div>

        )}

        {/* UPLOAD FOOTER */}

        <div className="analysis-upload-footer">

          <p>
            Select a project and run the analysis to detect issues.
          </p>

          <button
            type="button"
            className="analysis-run-btn"
            onClick={handleAnalyze}
            disabled={
              loading ||
              fixLoading ||
              !selectedProjectId ||
              projectsLoading
            }
          >

            {loading ? (

              <>
                <LoaderCircle
                  size={16}
                  className="analysis-spin"
                />

                Analyzing...

              </>

            ) : (

              <>
                <Search size={16} />

                Analyze Project

              </>

            )}

          </button>

        </div>

      </div>

      {/* ERROR MESSAGE */}

      {error && (

        <div className="analysis-error-message">

          <AlertTriangle size={19} />

          <p>{error}</p>

        </div>

      )}

      {/* SUCCESS MESSAGE */}

      {successMessage && (

        <div className="analysis-success-message">

          <CheckCircle2 size={19} />

          <p>{successMessage}</p>

        </div>

      )}

      {/* ANALYSIS RESULTS */}

      {report && (

        <div className="analysis-results">

          <div className="analysis-results-heading">

            <div>

              <h2>Analysis Results</h2>

              <p>
                Project: {selectedProject?.name || "Selected Project"}
              </p>

            </div>

            <div className="analysis-completed-badge">

              <CheckCircle2 size={15} />

              Analysis Completed

            </div>

          </div>

          {/* SUMMARY CARDS */}

          <div className="analysis-summary-grid">

            <div className="analysis-summary-card analysis-files">

              <div className="analysis-summary-icon">
                <FolderOpen size={19} />
              </div>

              <h3>{report.summary.totalFiles}</h3>

              <p>Total Files</p>

            </div>

            <div className="analysis-summary-card analysis-scanned">

              <div className="analysis-summary-icon">
                <FileCode2 size={19} />
              </div>

              <h3>{report.summary.scannedFiles}</h3>

              <p>Scanned Files</p>

            </div>

            <div className="analysis-summary-card analysis-issues">

              <div className="analysis-summary-icon">
                <AlertTriangle size={19} />
              </div>

              <h3>{report.summary.totalIssues}</h3>

              <p>Total Issues</p>

            </div>

            <div className="analysis-summary-card analysis-critical">

              <div className="analysis-summary-icon">
                <ShieldAlert size={19} />
              </div>

              <h3>{report.summary.criticalIssues}</h3>

              <p>Critical Issues</p>

            </div>

          </div>

          {/* SEVERITY BREAKDOWN */}

          <div className="analysis-severity-panel">

            <h3>Issue Severity Breakdown</h3>

            <div className="analysis-severity-grid">

              <div className="severity-box severity-box-critical">
                <span>Critical</span>
                <strong>{getSeverityCount("Critical")}</strong>
              </div>

              <div className="severity-box severity-box-high">
                <span>High</span>
                <strong>{getSeverityCount("High")}</strong>
              </div>

              <div className="severity-box severity-box-medium">
                <span>Medium</span>
                <strong>{getSeverityCount("Medium")}</strong>
              </div>

              <div className="severity-box severity-box-low">
                <span>Low</span>
                <strong>{getSeverityCount("Low")}</strong>
              </div>

            </div>

          </div>

          {/* DETECTED ISSUES */}

          <div className="analysis-detected-section">

            <div className="analysis-detected-heading">

              <div>

                <h3>Detected Issues</h3>

                <p>
                  Review the detected problems and suggested solutions.
                </p>

              </div>

              <span>
                {issues.length} Issues Found
              </span>

            </div>

            {issues.length === 0 ? (

              <div className="analysis-no-issues">

                <CheckCircle2 size={35} />

                <h3>No Issues Found!</h3>

                <p>
                  Your project passed all currently supported scan checks.
                </p>

              </div>

            ) : (

              <div className="analysis-issues-list">

                {issues.map((issue, index) => (

                  <div
                    className="analysis-issue-card"
                    key={`${issue.file}-${issue.type}-${index}`}
                  >

                    <div className="analysis-issue-top">

                      <h4>{issue.type}</h4>

                      <span
                        className={`analysis-severity-tag severity-tag-${issue.severity?.toLowerCase() || "low"}`}
                      >
                        {issue.severity}
                      </span>

                    </div>

                    <div className="analysis-issue-meta">

                      <span>
                        <FileCode2 size={13} />
                        {issue.file}
                      </span>

                      <span>
                        <Info size={13} />
                        Line: {issue.line || "Not specified"}
                      </span>

                    </div>

                    <p className="analysis-issue-message">
                      {issue.message}
                    </p>

                    {issue.suggestion && (

                      <div className="analysis-issue-suggestion">

                        <Info size={16} />

                        <div>

                          <strong>Suggested Solution</strong>

                          <p>{issue.suggestion}</p>

                        </div>

                      </div>

                    )}

                    <div className="analysis-fix-actions">

                      <button
                        type="button"
                        className="analysis-generate-fix-btn"
                        onClick={() =>
                          handleGenerateFix(issue)
                        }
                        disabled={fixLoading}
                      >

                        {fixLoading ? (

                          <LoaderCircle
                            size={15}
                            className="analysis-spin"
                          />

                        ) : (

                          <Wrench size={15} />

                        )}

                        Generate Fix Preview

                      </button>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

          {/* DELETE ANALYSIS */}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "20px",
            }}
          >

            <button
              type="button"
              onClick={handleDeleteAnalysis}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "10px 16px",
                background: "rgba(239, 68, 68, 0.10)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                borderRadius: "8px",
                color: "#FCA5A5",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >

              <Trash2 size={15} />

              Delete Analysis

            </button>

          </div>

        </div>

      )}

      {/* FIX PREVIEW MODAL */}

      {fixPreview && (

        <div
          className="analysis-fix-modal-overlay"
          onClick={handleCloseFixPreview}
        >

          <div
            className="analysis-fix-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="analysis-fix-modal-header">

              <div>

                <h3>Automatic Fix Preview</h3>

                <p>
                  Review the suggested code change before downloading.
                </p>

              </div>

              <button
                type="button"
                className="analysis-fix-modal-close"
                onClick={handleCloseFixPreview}
              >
                <X size={18} />
              </button>

            </div>

            <div className="analysis-fix-modal-body">

              <div className="analysis-fix-info">

                <strong>
                  {fixPreview.success
                    ? "Fix Preview Generated"
                    : "Automatic Fix Unavailable"}
                </strong>

                <p>{fixPreview.message}</p>

              </div>

              {fixPreview.success && (

                <>

                  <div className="analysis-fix-code-section">

                    <h4>File: {fixPreview.fileName}</h4>

                    <p className="analysis-issue-message">
                      Line: {fixPreview.lineNumber || "Not specified"}
                    </p>

                  </div>

                  <div className="analysis-fix-code-section">

                    <h4>Original Code</h4>

                    <pre className="analysis-fix-code">
                      <code>
                        {fixPreview.oldLine || "Original line unavailable"}
                      </code>
                    </pre>

                  </div>

                  <div className="analysis-fix-code-section">

                    <h4>Updated Code</h4>

                    <pre className="analysis-fix-code">
                      <code>
                        {fixPreview.newLine || "Updated line unavailable"}
                      </code>
                    </pre>

                  </div>

                </>

              )}

            </div>

            <div className="analysis-fix-modal-footer">

              <button
                type="button"
                className="analysis-fix-cancel-btn"
                onClick={handleCloseFixPreview}
                disabled={fixLoading}
              >
                Close
              </button>

              {fixPreview.success && (

                <button
                  type="button"
                  className="analysis-fix-download-btn"
                  onClick={handleDownloadFixedFile}
                  disabled={fixLoading}
                >

                  {fixLoading ? (

                    <>
                      <LoaderCircle
                        size={15}
                        className="analysis-spin"
                      />

                      Creating Project ZIP...
                    </>

                  ) : (

                    <>
                      <Download size={15} />

                      Approve & Download ZIP

                    </>

                  )}

                </button>

              )}

            </div>

          </div>

        </div>

      )}

    </div>

  );

};

export default ErrorAnalysis;