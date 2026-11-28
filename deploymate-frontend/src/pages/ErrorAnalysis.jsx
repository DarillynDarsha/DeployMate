// ==========================================
// DEPLOYMATE - ERROR ANALYSIS PAGE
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
  RefreshCw,
  Trash2,
  Wrench,
  Download,
  X,
  LoaderCircle,
} from "lucide-react";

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
// MAIN ERROR ANALYSIS COMPONENT
// ==========================================

const ErrorAnalysis = () => {

  // ==========================================
  // 1. STATE MANAGEMENT
  // ==========================================

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [fixLoading, setFixLoading] = useState(false);
  const [fixPreview, setFixPreview] = useState(null);

  const folderInputRef = useRef(null);
  const analysisFilesRef = useRef([]);

  // ==========================================
  // 2. LOAD REGISTERED PROJECTS
  // ==========================================

  useEffect(() => {
    try {
      const savedProjects = JSON.parse(
        localStorage.getItem("deploymate_projects") || "[]"
      );

      setProjects(savedProjects);

      if (savedProjects.length > 0) {
        setSelectedProjectId(String(savedProjects[0].id));
      }
    } catch (err) {
      console.error("Unable to load projects:", err);
      setProjects([]);
    }
  }, []);

  // ==========================================
  // 3. GET SELECTED PROJECT
  // ==========================================

  const selectedProject = projects.find(
    (project) => String(project.id) === String(selectedProjectId)
  );

  // ==========================================
  // 4. PROJECT SELECTION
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
  // 5. MANUAL FOLDER SELECTION
  // ==========================================

  const handleFolderSelection = (event) => {
    const files = Array.from(event.target.files || []);

    if (files.length === 0) return;

    setSelectedFiles(files);
    analysisFilesRef.current = files;

    setReport(null);
    setFixPreview(null);

    setError("");
    setSuccessMessage("");

    if (selectedProjectId) {
      try {
        cacheProjectFiles(selectedProjectId, files);
      } catch (err) {
        console.warn("Unable to cache project files:", err);
      }
    }
  };

  // ==========================================
  // 6. GET FOLDER NAME
  // ==========================================

  const folderName = selectedFiles.length > 0
    ? selectedFiles[0].webkitRelativePath?.split("/")[0] ||
      selectedFiles[0].name
    : selectedProject?.name || "";

  // ==========================================
  // 7. GET PROJECT FILES
  // ==========================================

  const getAnalysisFiles = async () => {

    // Use manually selected files first
    if (selectedFiles.length > 0) {
      return selectedFiles;
    }

    if (!selectedProjectId) {
      throw new Error("Please select a registered project.");
    }

    // Reuse saved folder access
    const files = await getProjectFiles(
      selectedProjectId,
      true
    );

    if (!files || files.length === 0) {
      throw new Error(
        "No project files found. Please select the project folder again."
      );
    }

    analysisFilesRef.current = files;
    setSelectedFiles(files);

    return files;
  };

  // ==========================================
  // 8. RUN ERROR ANALYSIS
  // ==========================================

  const handleAnalyze = async () => {

    if (!selectedProjectId) {
      setError("Please select a project first.");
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

      // Run central project scanner
      const scanResult = await scanProjectFiles(files);

      setReport(scanResult);

      // Save analysis activity
      saveProjectActivity(selectedProjectId, {
        type: "ANALYSIS",
        title: "Error Analysis Completed",
        description: `Analyzed ${scanResult.summary.scannedFiles} files and detected ${scanResult.summary.totalIssues} issues.`,
        status: "Completed",
      });

      setSuccessMessage(
        "Project analysis completed successfully."
      );

    } catch (err) {
      console.error("Error Analysis failed:", err);

      setError(
        err.message ||
        "Unable to analyze the selected project."
      );

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // 9. DELETE CURRENT ANALYSIS RESULT
  // ==========================================

  const handleDeleteAnalysis = () => {

    if (!report) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this analysis result?"
    );

    if (!confirmed) return;

    // Clear only current analysis result
    setReport(null);
    setFixPreview(null);

    setError("");
    setSuccessMessage("Analysis result deleted successfully.");

    // Keep selected project and folder files
  };

  // ==========================================
  // 10. GENERATE AUTOMATIC FIX PREVIEW
  // ==========================================

  const handleGenerateFix = async (issue) => {

    setFixLoading(true);
    setError("");
    setFixPreview(null);

    try {
      const files = analysisFilesRef.current.length > 0
        ? analysisFilesRef.current
        : selectedFiles;

      if (!files || files.length === 0) {
        throw new Error(
          "Project files are unavailable. Please select the folder again."
        );
      }

      // Generate fix preview
      const result = await generateFixPreview(
        issue,
        files
      );

      setFixPreview({
        ...result,
        issue,
      });

    } catch (err) {
      console.error("Fix preview failed:", err);

      setError(
        err.message ||
        "Unable to generate fix preview."
      );

    } finally {
      setFixLoading(false);
    }
  };

  // ==========================================
  // 11. APPROVE AND DOWNLOAD FIXED FILE
  // ==========================================

  const handleDownloadFixedFile = () => {

    if (
      !fixPreview ||
      !fixPreview.success ||
      !fixPreview.updatedContent
    ) {
      return;
    }

    try {
      const blob = new Blob(
        [fixPreview.updatedContent],
        { type: "text/plain;charset=utf-8" }
      );

      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = downloadUrl;

      link.download = `fixed-${fixPreview.fileName}`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      URL.revokeObjectURL(downloadUrl);

      // Save fix activity
      saveProjectActivity(selectedProjectId, {
        type: "FIX",
        title: "Automatic Fix Downloaded",
        description: `Downloaded fixed file: ${fixPreview.fileName}`,
        status: "Completed",
      });

      setFixPreview(null);

      setSuccessMessage(
        "Fixed file downloaded successfully. Original file remains unchanged."
      );

    } catch (err) {
      console.error("Download failed:", err);

      setError("Unable to download the fixed file.");
    }
  };

  // ==========================================
  // 12. CLOSE FIX PREVIEW
  // ==========================================

  const handleCloseFixPreview = () => {
    setFixPreview(null);
  };

  // ==========================================
  // 13. SEVERITY COUNTS
  // ==========================================

  const getSeverityCount = (severity) => {
    return report?.issues?.filter(
      (issue) =>
        issue.severity?.toLowerCase() === severity.toLowerCase()
    ).length || 0;
  };

  // ==========================================
  // 14. ISSUE LIST
  // ==========================================

  const issues = report?.issues || [];

  // ==========================================
  // 15. RENDER PAGE
  // ==========================================

  return (
    <div className="error-analysis-page">

      {/* ======================================
          PAGE HEADER
      ====================================== */}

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

      {/* ======================================
          PROJECT SELECTION & UPLOAD CARD
      ====================================== */}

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

        {/* Project Dropdown */}

        <div className="analysis-project-selector">

          <label htmlFor="analysis-project">
            Registered Project
          </label>

          <select
            id="analysis-project"
            value={selectedProjectId}
            onChange={handleProjectChange}
            disabled={loading}
          >

            <option value="">
              Choose a project...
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

        </div>

        {/* Hidden Folder Input */}

        <input
          ref={folderInputRef}
          type="file"
          className="analysis-hidden-input"
          webkitdirectory=""
          directory=""
          multiple
          onChange={handleFolderSelection}
        />

        {/* Upload Area */}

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
            onClick={() => folderInputRef.current?.click()}
            disabled={loading || !selectedProjectId}
          >
            <FolderOpen size={16} />
            Select Project Folder
          </button>

        </div>

        {/* Selected Folder */}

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

        {/* Upload Footer */}

        <div className="analysis-upload-footer">

          <p>
            Select a project and run the analysis to detect issues.
          </p>

          <button
            type="button"
            className="analysis-run-btn"
            onClick={handleAnalyze}
            disabled={loading || !selectedProjectId}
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

      {/* ======================================
          ERROR MESSAGE
      ====================================== */}

      {error && (

        <div className="analysis-error-message">

          <AlertTriangle size={19} />

          <p>{error}</p>

        </div>

      )}

      {/* ======================================
          SUCCESS MESSAGE
      ====================================== */}

      {successMessage && (

        <div className="analysis-success-message">

          <CheckCircle2 size={19} />

          <p>{successMessage}</p>

        </div>

      )}

      {/* ======================================
          ANALYSIS RESULTS
      ====================================== */}

      {report && (

        <div className="analysis-results">

          {/* Results Heading */}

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

          {/* ==================================
              SUMMARY CARDS
          ================================== */}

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

          {/* ==================================
              SEVERITY BREAKDOWN
          ================================== */}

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

          {/* ==================================
              DETECTED ISSUES
          ================================== */}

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

            {/* No Issues */}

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

                    {/* Issue Header */}

                    <div className="analysis-issue-top">

                      <h4>{issue.type}</h4>

                      <span
                        className={`analysis-severity-tag severity-tag-${issue.severity?.toLowerCase() || "low"}`}
                      >
                        {issue.severity}
                      </span>

                    </div>

                    {/* Issue Metadata */}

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

                    {/* Issue Message */}

                    <p className="analysis-issue-message">
                      {issue.message}
                    </p>

                    {/* Suggested Fix */}

                    {issue.suggestion && (

                      <div className="analysis-issue-suggestion">

                        <Info size={16} />

                        <div>
                          <strong>Suggested Solution</strong>

                          <p>{issue.suggestion}</p>
                        </div>

                      </div>

                    )}

                    {/* Generate Fix Button */}

                    <div className="analysis-fix-actions">

                      <button
                        type="button"
                        className="analysis-generate-fix-btn"
                        onClick={() => handleGenerateFix(issue)}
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

          {/* ==================================
              DELETE ANALYSIS BUTTON
          ================================== */}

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

      {/* ======================================
          FIX PREVIEW MODAL
      ====================================== */}

      {fixPreview && (

        <div
          className="analysis-fix-modal-overlay"
          onClick={handleCloseFixPreview}
        >

          <div
            className="analysis-fix-modal"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Modal Header */}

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

            {/* Modal Body */}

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

            {/* Modal Footer */}

            <div className="analysis-fix-modal-footer">

              <button
                type="button"
                className="analysis-fix-cancel-btn"
                onClick={handleCloseFixPreview}
              >
                Close
              </button>

              {fixPreview.success && (

                <button
                  type="button"
                  className="analysis-fix-download-btn"
                  onClick={handleDownloadFixedFile}
                >
                  <Download size={15} />
                  Approve & Download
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