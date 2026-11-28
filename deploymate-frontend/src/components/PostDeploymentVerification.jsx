import React, { useState } from "react";
import { verifyDeployment } from "../utils/postDeploymentChecker";
import "./PostDeploymentVerification.css";

// ==========================================
// POST-DEPLOYMENT VERIFICATION COMPONENT
// ==========================================

const PostDeploymentVerification = ({
  project,
  onClose,
  onVerified,
}) => {
  const [deploymentUrl, setDeploymentUrl] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // RUN DEPLOYMENT VERIFICATION
  // ==========================================

  const handleVerification = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setReport(null);

    try {
      const result = await verifyDeployment(deploymentUrl.trim());

      // Save verification result to project activity history.
      onVerified?.(result, deploymentUrl.trim());

      if (!result.success) {
        const firstIssue = result.issues?.[0];

        const errorMessage =
          typeof firstIssue === "string"
            ? firstIssue
            : firstIssue?.message || result.message;

        setError(
          errorMessage || "Deployment verification failed."
        );

        // Show available verification details even on failure.
        setReport(result);
      } else {
        setReport(result);
      }
    } catch (err) {
      setError(
        err.message || "Unable to verify the deployed website."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // COMPONENT UI
  // ==========================================

  return (
    <div className="post-deployment-overlay">
      <div className="post-deployment-modal">

        {/* HEADER */}
        <div className="post-deployment-header">
          <div>
            <span>QUALITY & VERIFICATION</span>
            <h2>Post-Deployment Verification</h2>
            <p>{project?.name || "Selected Project"}</p>
          </div>

          <button type="button" onClick={onClose}>
            ×
          </button>
        </div>

        {/* DEPLOYMENT URL INPUT */}
        <form onSubmit={handleVerification}>
          <label>Live Deployment URL</label>

          <div className="deployment-url-input">
            <input
              type="url"
              placeholder="https://your-project.vercel.app"
              value={deploymentUrl}
              onChange={(event) =>
                setDeploymentUrl(event.target.value)
              }
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Checking..." : "Verify Website"}
            </button>
          </div>
        </form>

        {/* LOADING MESSAGE */}
        {loading && (
          <div className="post-deployment-loading">
            Verifying deployed website... Please wait.
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="post-deployment-error">
            {error}
          </div>
        )}

        {/* VERIFICATION REPORT */}
        {report && (
          <div className="post-deployment-report">

            {/* VERIFICATION STATUS */}
            <div className="post-deployment-status">
              <div>
                <span>VERIFICATION STATUS</span>
                <h3>{report.status || "Verification Completed"}</h3>
              </div>

              <span className="verification-badge">
                {report.success ? "Verified" : "Attention"}
              </span>
            </div>

            {/* REPORT SUMMARY */}
            <div className="post-deployment-summary">

              <div>
                <span>Total Checks</span>
                <strong>{report.checks?.length || 0}</strong>
              </div>

              <div>
                <span>HTTP Status</span>
                <strong>{report.statusCode || "N/A"}</strong>
              </div>

              <div>
                <span>Response Time</span>
                <strong>
                  {report.responseTime != null
                    ? `${report.responseTime} ms`
                    : "N/A"}
                </strong>
              </div>

            </div>

            {/* INDIVIDUAL VERIFICATION CHECKS */}
            <h3 className="post-deployment-section-title">
              Verification Checks
            </h3>

            <div className="post-deployment-checks">

              {report.checks?.length > 0 ? (
                report.checks.map((check, index) => (

                  <div
                    className="post-deployment-check"
                    key={index}
                  >
                    <div>
                      <strong>{check.name}</strong>
                      <p>{check.message}</p>
                    </div>

                    <span
                      className={`check-status ${
                        check.status === "Passed"
                          ? "passed"
                          : check.status === "Warning"
                            ? "warning"
                            : "failed"
                      }`}
                    >
                      {check.status}
                    </span>
                  </div>

                ))
              ) : (
                <p>No verification checks available.</p>
              )}

            </div>

            {/* DETECTED ISSUES */}
            {report.issues?.length > 0 && (
              <div className="post-deployment-issues">

                <h3>Detected Issues</h3>

                {report.issues.map((issue, index) => (

                  <div key={index}>
                    <strong>
                      {issue.severity || "Issue"}
                    </strong>

                    <p>
                      {typeof issue === "string"
                        ? issue
                        : issue.message}
                    </p>

                    {issue.suggestion && (
                      <small>{issue.suggestion}</small>
                    )}
                  </div>

                ))}

              </div>
            )}

            {/* DISCLAIMER */}
            {report.disclaimer && (
              <p className="post-deployment-disclaimer">
                {report.disclaimer}
              </p>
            )}

          </div>
        )}

      </div>
    </div>
  );
};

export default PostDeploymentVerification;