// ==========================================
// DEPLOYMATE - UNIVERSAL DEPLOYMENT GUIDE
// ==========================================

import React, { useState } from "react";

import {
  deploymentPlatforms,
  generateDeploymentGuide,
} from "../utils/deploymentGuide";

import {
  getProjectFiles,
} from "../utils/projectFileStore";

import {
  X,
  Rocket,
  CheckCircle,
  ExternalLink,
  AlertTriangle,
  LoaderCircle,
  Code2,
  Monitor,
  Database,
  Server,
  Wrench,
  Layers,
  ShieldCheck,
  Terminal,
  Cpu,
} from "lucide-react";

import "./DeploymentGuide.css";

// ==========================================
// REUSABLE INFORMATION CARD
// ==========================================

const InfoCard = ({ icon: Icon, label, value }) => (
  <div className="guide-info-card">
    <div className="guide-info-icon">
      <Icon size={17} />
    </div>

    <div className="guide-info-content">
      <span>{label}</span>
      <strong>{value || "Not detected"}</strong>
    </div>
  </div>
);

// ==========================================
// REUSABLE INFORMATION LIST
// ==========================================

const InfoList = ({ title, icon: Icon, items }) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="guide-detection-group">
      <div className="guide-detection-heading">
        <Icon size={17} />
        <h4>{title}</h4>
      </div>

      <div className="guide-detection-tags">
        {items.map((item, index) => (
          <span key={`${item}-${index}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// MAIN COMPONENT
// ==========================================

const DeploymentGuide = ({ project, files = [], onClose }) => {

  // ==========================================
  // STATE MANAGEMENT
  // ==========================================

  const [selectedPlatform, setSelectedPlatform] = useState("vercel");

  const [guide, setGuide] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // ==========================================
  // GENERATE DEPLOYMENT GUIDE
  // ==========================================

  const handleGenerateGuide = async () => {
    setError("");
    setGuide(null);
    setLoading(true);

    try {
      let projectFiles = files;

      // ------------------------------------------
      // GET FILES FROM SELECTED PROJECT IF NEEDED
      // ------------------------------------------

      if (!projectFiles || projectFiles.length === 0) {

        const projectId = project?.id ?? project?.projectId;

        if (!projectId) {
          throw new Error(
            "Selected project ID is missing. Please select a project first."
          );
        }

        projectFiles = await getProjectFiles(projectId);
      }

      // ------------------------------------------
      // VALIDATE PROJECT FILES
      // ------------------------------------------

      if (!projectFiles || projectFiles.length === 0) {
        throw new Error(
          "Project files are unavailable. Please scan your project folder again."
        );
      }

      // ------------------------------------------
      // GENERATE DEPLOYMENT GUIDE
      // ------------------------------------------

      const result = await generateDeploymentGuide(
        projectFiles,
        selectedPlatform
      );

      if (!result || !result.success) {
        throw new Error(
          "Unable to generate deployment guide."
        );
      }

      setGuide(result);

    } catch (err) {
      console.error("Deployment Guide Error:", err);

      setError(
        err.message || "Unable to generate deployment guide."
      );

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // SELECT DEPLOYMENT PLATFORM
  // ==========================================

  const handlePlatformSelection = (platformId) => {
    setSelectedPlatform(platformId);
    setGuide(null);
    setError("");
  };

  // ==========================================
  // COMPATIBILITY STATUS CLASS
  // ==========================================

  const getCompatibilityClass = (status) => {
    if (!status) return "";

    if (status === "Compatible") return "compatible";

    if (status === "Partial Compatibility") return "partial";

    return "limited";
  };

  // ==========================================
  // RENDER COMPONENT
  // ==========================================

  return (
    <div
      className="deployment-guide-overlay"
      onClick={onClose}
    >
      <div
        className="deployment-guide-modal"
        onClick={(event) => event.stopPropagation()}
      >

        {/* ======================================
            MODAL HEADER
        ====================================== */}

        <div className="deployment-guide-header">

          <div className="deployment-guide-heading">

            <span className="deployment-guide-label">
              DEPLOYMENT ASSISTANT
            </span>

            <h2>Deployment Guide</h2>

            <p>
              {project?.name || "Selected Project"}
            </p>

          </div>

          <button
            className="deployment-guide-close"
            onClick={onClose}
            aria-label="Close deployment guide"
          >
            <X size={21} />
          </button>

        </div>

        {/* ======================================
            PLATFORM SELECTION
        ====================================== */}

        <div className="deployment-platform-section">

          <div className="deployment-guide-section-heading">

            <h3>Select Deployment Platform</h3>

            <p>
              Choose a platform to generate deployment instructions.
            </p>

          </div>

          <div className="deployment-platform-grid">

            {deploymentPlatforms.map((platform) => (

              <button
                key={platform.id}
                type="button"
                className={`deployment-platform-card ${
                  selectedPlatform === platform.id ? "active" : ""
                }`}
                onClick={() => handlePlatformSelection(platform.id)}
              >

                <span className="platform-category">
                  {platform.category}
                </span>

                <h4>{platform.name}</h4>

                <p>{platform.description}</p>

                <span className="platform-select">

                  {selectedPlatform === platform.id ? (
                    <>
                      <CheckCircle size={15} />
                      Selected
                    </>
                  ) : (
                    "Select Platform"
                  )}

                </span>

              </button>

            ))}

          </div>

          {/* ======================================
              GENERATE BUTTON
          ====================================== */}

          <button
            type="button"
            className="generate-deployment-guide"
            onClick={handleGenerateGuide}
            disabled={loading}
          >

            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="guide-spinner"
                />
                Generating Guide...
              </>
            ) : (
              <>
                <Rocket size={18} />
                Generate Deployment Guide
              </>
            )}

          </button>

        </div>

        {/* ======================================
            ERROR MESSAGE
        ====================================== */}

        {error && (

          <div className="deployment-guide-error">

            <AlertTriangle size={19} />

            <p>{error}</p>

          </div>

        )}

        {/* ======================================
            GENERATED DEPLOYMENT GUIDE
        ====================================== */}

        {guide && (

          <div className="generated-guide">

            {/* ==================================
                RESULT HEADER
            ================================== */}

            <div className="guide-result-heading">

              <div>

                <span>YOUR DEPLOYMENT PLAN</span>

                <h3>
                  {guide.platform} Deployment
                </h3>

              </div>

              <span className="guide-ready-badge">
                <CheckCircle size={15} />
                Guide Generated
              </span>

            </div>

            {/* ==================================
                PLATFORM COMPATIBILITY
            ================================== */}

            {guide.compatibility && (

              <div
                className={`guide-compatibility-card ${
                  getCompatibilityClass(guide.compatibility.status)
                }`}
              >

                <div className="guide-compatibility-heading">

                  <ShieldCheck size={20} />

                  <div>
                    <span>PLATFORM COMPATIBILITY</span>

                    <strong>
                      {guide.compatibility.status}
                    </strong>
                  </div>

                </div>

                <p>
                  {guide.compatibility.message}
                </p>

              </div>

            )}

            {/* ==================================
                PROJECT OVERVIEW
            ================================== */}

            <div className="guide-information-section">

              <div className="guide-section-title">

                <Code2 size={19} />

                <h3>Project Overview</h3>

              </div>

              <div className="guide-project-info">

                <InfoCard
                  icon={Layers}
                  label="Project Type"
                  value={guide.project.type}
                />

                <InfoCard
                  icon={Code2}
                  label="Framework"
                  value={guide.project.framework}
                />

                <InfoCard
                  icon={Monitor}
                  label="Development IDE"
                  value={guide.project.ide}
                />

                <InfoCard
                  icon={Cpu}
                  label="Programming Language"
                  value={guide.project.language}
                />

                <InfoCard
                  icon={Terminal}
                  label="Build Command"
                  value={guide.project.buildCommand}
                />

                <InfoCard
                  icon={Server}
                  label="Output Directory"
                  value={guide.project.outputDirectory}
                />

              </div>

            </div>

            {/* ==================================
                TECHNOLOGY STACK
            ================================== */}

            <div className="guide-information-section">

              <div className="guide-section-title">

                <Layers size={19} />

                <h3>Detected Technology Stack</h3>

              </div>

              <div className="guide-detection-grid">

                <InfoList
                  title="Build Tools"
                  icon={Wrench}
                  items={guide.project.buildTools}
                />

                <InfoList
                  title="Databases"
                  icon={Database}
                  items={guide.project.databases}
                />

                <InfoList
                  title="Application Servers"
                  icon={Server}
                  items={guide.project.servers}
                />

                <InfoList
                  title="Additional Technologies"
                  icon={Cpu}
                  items={guide.project.technologies}
                />

              </div>

            </div>

            {/* ==================================
                BUILD CONFIGURATION
            ================================== */}

            <div className="guide-build-section">

              <div className="guide-section-title">

                <Terminal size={19} />

                <h3>Build Configuration</h3>

              </div>

              <div className="guide-build-details">

                <div>
                  <span>Install Command</span>
                  <code>{guide.project.installCommand}</code>
                </div>

                <div>
                  <span>Build Command</span>
                  <code>{guide.project.buildCommand}</code>
                </div>

                <div>
                  <span>Start Command</span>
                  <code>{guide.project.startCommand}</code>
                </div>

              </div>

            </div>

            {/* ==================================
                DEPLOYMENT STEPS
            ================================== */}

            <div className="guide-steps-section">

              <div className="guide-section-title">

                <Rocket size={19} />

                <h3 className="guide-steps-title">
                  Deployment Steps
                </h3>

              </div>

              <div className="guide-steps-list">

                {guide.steps.map((step, index) => (

                  <div
                    className="guide-step"
                    key={index}
                  >

                    <span className="guide-step-number">
                      {index + 1}
                    </span>

                    <p>{step}</p>

                  </div>

                ))}

              </div>

            </div>

            {/* ==================================
                IMPORTANT NOTE
            ================================== */}

            <div className="guide-note">

              <div>
                <AlertTriangle size={18} />

                <strong>Important Note</strong>
              </div>

              <p>{guide.note}</p>

            </div>

            {/* ==================================
                OFFICIAL PLATFORM LINK
            ================================== */}

            <a
              href={guide.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="guide-platform-link"
            >

              <Rocket size={18} />

              Open {guide.platform}

              <ExternalLink size={16} />

            </a>

            {/* ==================================
                DISCLAIMER
            ================================== */}

            <p className="guide-disclaimer">
              {guide.disclaimer}
            </p>

          </div>

        )}

      </div>

    </div>
  );
};

// ==========================================
// EXPORT COMPONENT
// ==========================================

export default DeploymentGuide;