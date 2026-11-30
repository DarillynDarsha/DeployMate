// ==========================================
// DEPLOYMATE - AI ASSISTANT
// General + Project-Aware Assistance
// Account-Based Project Integration
// ==========================================

import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { analyzeProblem } from "../services/aiAssistant";

import {
  Bot,
  Send,
  Sparkles,
  AlertCircle,
  Loader2,
  Bug,
  Code2,
  Rocket,
  Settings,
} from "lucide-react";

import "./AIAssistant.css";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// SUGGESTED PROMPTS
// ==========================================

const SUGGESTIONS = [
  {
    title: "Debug an Error",
    description: "Understand and troubleshoot an error.",
    icon: Bug,
    prompt: "Help me identify and troubleshoot a technical error.",
  },
  {
    title: "Code Explanation",
    description: "Understand a code snippet or concept.",
    icon: Code2,
    prompt: "Explain my code and its workflow.",
  },
  {
    title: "Deployment Help",
    description: "Resolve deployment-related problems.",
    icon: Rocket,
    prompt: "Help me troubleshoot a deployment issue.",
  },
  {
    title: "Configuration Help",
    description: "Understand environment and API settings.",
    icon: Settings,
    prompt: "Help me troubleshoot a project configuration issue.",
  },
];

// ==========================================
// AI ASSISTANT COMPONENT
// ==========================================

function AIAssistant() {
  // ----------------------------------------
  // PROJECT STATES
  // ----------------------------------------

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");

  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");

  // ----------------------------------------
  // INPUT STATES
  // ----------------------------------------

  const [problem, setProblem] = useState("");

  // ----------------------------------------
  // AI ANALYSIS STATES
  // ----------------------------------------

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [analysisResult, setAnalysisResult] = useState("");
  const [analysisError, setAnalysisError] = useState("");

  const [analysisMode, setAnalysisMode] = useState("");
  const [analysisProjectName, setAnalysisProjectName] = useState("");

  // ==========================================
  // LOAD LOGGED-IN USER PROJECTS
  // ==========================================

  useEffect(() => {
    const fetchProjects = async () => {
      setProjectsLoading(true);
      setProjectsError("");

      try {
        const token = localStorage.getItem("deploymate_token");

        if (!token) {
          throw new Error(
            "Your session has expired. Please log in again."
          );
        }

        const response = await fetch(
          `${API_BASE_URL}/api/projects`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        let payload = {};

        try {
          payload = await response.json();
        } catch {
          throw new Error(
            "Invalid response received while loading projects."
          );
        }

        if (
          response.status === 401 ||
          response.status === 403
        ) {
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

        const normalizedProjects = accountProjects.map((project) => ({
          ...project,

          id: String(project._id || project.id),

          stack: Array.isArray(project.stack)
            ? project.stack
            : [],
        }));

        setProjects(normalizedProjects);

        setSelectedProject((previousId) => {
          const stillExists = normalizedProjects.some(
            (project) =>
              String(project.id) === String(previousId)
          );

          return stillExists ? previousId : "";
        });

      } catch (error) {
        console.error("Unable to load projects:", error);

        setProjects([]);
        setSelectedProject("");

        setProjectsError(
          error.message ||
            "Unable to load your registered projects."
        );

      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // ==========================================
  // CLEAR PREVIOUS ANALYSIS
  // ==========================================

  const clearPreviousAnalysis = () => {
    setAnalysisResult("");
    setAnalysisError("");
    setAnalysisMode("");
    setAnalysisProjectName("");
  };

  // ==========================================
  // HANDLE PROJECT SELECTION
  // ==========================================

  const handleProjectChange = (event) => {
    setSelectedProject(event.target.value);

    clearPreviousAnalysis();
  };

  // ==========================================
  // HANDLE SUGGESTION
  // ==========================================

  const handleSuggestion = (prompt) => {
    setProblem(prompt);

    clearPreviousAnalysis();
  };

  // ==========================================
  // ANALYZE PROBLEM
  // GENERAL + PROJECT-AWARE
  // ==========================================

  const handleAnalyze = async (event) => {
    event.preventDefault();

    // ----------------------------------------
    // VALIDATE QUESTION
    // ----------------------------------------

    if (!problem.trim()) {
      setAnalysisError(
        "Please describe your problem before submitting."
      );
      return;
    }

    // ----------------------------------------
    // GET SELECTED PROJECT
    // ----------------------------------------

    let project = null;

    if (selectedProject) {
      project = projects.find(
        (item) =>
          String(item.id) === String(selectedProject)
      );

      if (!project) {
        setAnalysisError(
          "Selected project could not be found. Please refresh the page."
        );
        return;
      }
    }

    // ----------------------------------------
    // AUTHENTICATION
    // ----------------------------------------

    const token = localStorage.getItem("deploymate_token");

    if (!token) {
      setAnalysisError(
        "Your session has expired. Please log in again."
      );
      return;
    }

    // ----------------------------------------
    // DETERMINE ASSISTANCE MODE
    // ----------------------------------------

    const currentMode = project
      ? "project"
      : "general";

    const currentProjectName = project
      ? project.name
      : "";

    setIsAnalyzing(true);

    setAnalysisError("");
    setAnalysisResult("");

    setAnalysisMode("");
    setAnalysisProjectName("");

    try {
      // ----------------------------------------
      // CALL AI ASSISTANT API
      // ----------------------------------------

      const response = await analyzeProblem(
        problem.trim(),
        token,
        project ? project.id : null
      );

      // ----------------------------------------
      // EXTRACT AI RESPONSE
      // ----------------------------------------

      const result =
        typeof response === "string"
          ? response
          : response?.analysis ||
            response?.result ||
            response?.response ||
            "";

      if (
        typeof result !== "string" ||
        !result.trim()
      ) {
        throw new Error(
          "AI assistant returned an empty response."
        );
      }

      // ----------------------------------------
      // SAVE RESPONSE
      // ----------------------------------------

      setAnalysisResult(result);

      setAnalysisMode(
        response?.mode || currentMode
      );

      setAnalysisProjectName(
        response?.project?.name || currentProjectName
      );

    } catch (error) {
      console.error("AI analysis failed:", error);

      setAnalysisError(
        error.message ||
          "Unable to analyze the problem. Please try again."
      );

    } finally {
      setIsAnalyzing(false);
    }
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="ai-assistant-page">

      {/* ==================================
          PAGE HEADER
      ================================== */}

      <div className="ai-assistant-header">

        <div>
          <span className="ai-eyebrow">
            INTELLIGENT TROUBLESHOOTING
          </span>

          <h1>AI Assistant</h1>

          <p>
            Get assistance with debugging, code explanations,
            configuration and deployment problems.
          </p>
        </div>

        <div className="ai-header-icon">
          <Bot size={28} />
        </div>

      </div>

      {/* ==================================
          ASSISTANCE MODE INFORMATION
      ================================== */}

      <section className="ai-project-section">

        <label htmlFor="ai-project-select">
          Choose Assistance Mode
        </label>

        <select
          id="ai-project-select"
          value={selectedProject}
          onChange={handleProjectChange}
          disabled={isAnalyzing || projectsLoading}
        >

          <option value="">
            General Assistance
          </option>

          {projects.map((project) => (
            <option
              key={project.id}
              value={project.id}
            >
              Project: {project.name}
            </option>
          ))}

        </select>

        {/* GENERAL MODE DESCRIPTION */}

        {!selectedProject && (
          <p className="ai-project-note">
            Ask any programming, coding, debugging or
            deployment-related question without selecting
            a project.
          </p>
        )}

        {/* PROJECT MODE DESCRIPTION */}

        {selectedProject && (
          <p className="ai-project-note">
            Project-aware assistance is active.
            AI will use the selected project's saved
            scan findings and available project information.
          </p>
        )}

        {/* PROJECT LOADING INFORMATION */}

        {projectsLoading && (
          <p className="ai-project-note">
            Loading your registered projects...
          </p>
        )}

        {/* PROJECT FETCH ERROR */}

        {!projectsLoading && projectsError && (
          <p className="ai-project-note">
            Registered projects could not be loaded.
            General Assistance is still available.
          </p>
        )}

        {/* NO PROJECTS INFORMATION */}

        {!projectsLoading &&
          !projectsError &&
          projects.length === 0 && (
            <p className="ai-project-note">
              No registered projects found.
              You can still use General Assistance.
            </p>
          )}

      </section>

      {/* ==================================
          SUGGESTIONS
      ================================== */}

      <section className="ai-suggestions-section">

        <div className="ai-section-heading">

          <h2>
            <Sparkles size={19} />
            How can I help?
          </h2>

          <p>
            Choose a topic or describe your own problem.
          </p>

        </div>

        <div className="ai-suggestions-grid">

          {SUGGESTIONS.map((suggestion) => {

            const Icon = suggestion.icon;

            return (
              <button
                type="button"
                className="ai-suggestion-card"
                key={suggestion.title}
                onClick={() =>
                  handleSuggestion(suggestion.prompt)
                }
                disabled={isAnalyzing}
              >

                <div className="ai-suggestion-icon">
                  <Icon size={21} />
                </div>

                <div>
                  <h3>{suggestion.title}</h3>

                  <p>{suggestion.description}</p>
                </div>

              </button>
            );
          })}

        </div>

      </section>

      {/* ==================================
          PROBLEM INPUT
      ================================== */}

      <section className="ai-input-section">

        <form onSubmit={handleAnalyze}>

          <label htmlFor="ai-problem-input">
            Describe Your Problem
          </label>

          <textarea
            id="ai-problem-input"
            value={problem}
            onChange={(event) => {
              setProblem(event.target.value);
              setAnalysisError("");
            }}
            placeholder="Ask a programming question, explain an error, paste an error message or describe a deployment issue..."
            rows={6}
            maxLength={10000}
            disabled={isAnalyzing}
          />

          <div className="ai-input-footer">

            <span>
              {selectedProject
                ? "Using selected project context."
                : "General Assistance is active. No project selection required."}
            </span>

            <button
              type="submit"
              className="ai-analyze-btn"
              disabled={
                isAnalyzing ||
                !problem.trim()
              }
            >

              {isAnalyzing ? (
                <>
                  <Loader2
                    size={17}
                    className="ai-spinning"
                  />

                  Analyzing...
                </>
              ) : (
                <>
                  <Send size={17} />

                  Analyze Problem
                </>
              )}

            </button>

          </div>

        </form>

      </section>

      {/* ==================================
          ERROR MESSAGE
      ================================== */}

      {analysisError && (
        <div className="ai-error-message">

          <AlertCircle size={19} />

          <span>{analysisError}</span>

        </div>
      )}

      {/* ==================================
          LOADING STATE
      ================================== */}

      {isAnalyzing && (
        <div className="ai-loading-state">

          <Loader2
            size={25}
            className="ai-spinning"
          />

          <h3>Analyzing Your Problem</h3>

          <p>
            Please wait while the AI assistant prepares
            its response.
          </p>

        </div>
      )}

      {/* ==================================
          AI RESPONSE
      ================================== */}

      {analysisResult && (
        <section className="ai-response-section">

          <div className="ai-response-header">

            <div>

              <div className="ai-response-icon">
                <Bot size={20} />
              </div>

              <div>

                <h2>Analysis Result</h2>

                <p>
                  {analysisMode === "project"
                    ? `Project: ${analysisProjectName}`
                    : "General Developer Assistance"}
                </p>

              </div>

            </div>

          </div>

          <div className="ai-response-content">

            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
            >
              {analysisResult}
            </ReactMarkdown>

          </div>

        </section>
      )}

    </div>
  );
}

export default AIAssistant;
