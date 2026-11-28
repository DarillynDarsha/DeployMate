// ==========================================
// DEPLOYMATE - AI ASSISTANT
// Dynamic Project Integration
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
// STORAGE
// ==========================================

const PROJECT_STORAGE_KEY = "deploymate_projects";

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
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [problem, setProblem] = useState("");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState("");
  const [analysisError, setAnalysisError] = useState("");

  // ==========================================
  // LOAD REGISTERED PROJECTS
  // ==========================================

  useEffect(() => {
    try {
      const savedProjects = JSON.parse(
        localStorage.getItem(PROJECT_STORAGE_KEY) || "[]"
      );

      const validProjects = Array.isArray(savedProjects)
        ? savedProjects
        : [];

      setProjects(validProjects);

      if (validProjects.length > 0) {
        setSelectedProject(String(validProjects[0].id));
      }
    } catch (error) {
      console.error("Unable to load projects:", error);
      setProjects([]);
    }
  }, []);

  // ==========================================
  // HANDLE SUGGESTION
  // ==========================================

  const handleSuggestion = (prompt) => {
    setProblem(prompt);
    setAnalysisError("");
    setAnalysisResult("");
  };

  // ==========================================
  // ANALYZE PROBLEM
  // ==========================================

  const handleAnalyze = async (event) => {
    event.preventDefault();

    if (!selectedProject) {
      setAnalysisError("Please select a project first.");
      return;
    }

    if (!problem.trim()) {
      setAnalysisError("Please describe your problem.");
      return;
    }

    const project = projects.find(
      (item) => String(item.id) === String(selectedProject)
    );

    if (!project) {
      setAnalysisError("Selected project could not be found.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError("");
    setAnalysisResult("");

    try {
      const response = await analyzeProblem(
        project.name,
        problem.trim()
      );

      // Support common backend response formats.
      const result =
        typeof response === "string"
          ? response
          : response?.analysis ||
            response?.result ||
            response?.response ||
            response?.message ||
            "";

      if (!result) {
        throw new Error(
          "AI assistant returned an empty response."
        );
      }

      setAnalysisResult(result);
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

      {/* PAGE HEADER */}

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

      {/* PROJECT SELECTION */}

      <section className="ai-project-section">
        <label htmlFor="ai-project-select">
          Select Project
        </label>

        <select
          id="ai-project-select"
          value={selectedProject}
          onChange={(event) => {
            setSelectedProject(event.target.value);
            setAnalysisResult("");
            setAnalysisError("");
          }}
          disabled={isAnalyzing}
        >
          <option value="">Choose a registered project</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        {projects.length === 0 && (
          <p className="ai-project-note">
            No registered projects found. Add a project in My Projects first.
          </p>
        )}
      </section>

      {/* SUGGESTIONS */}

      <section className="ai-suggestions-section">
        <div className="ai-section-heading">
          <h2>
            <Sparkles size={19} />
            How can I help?
          </h2>

          <p>Choose a topic or describe your own problem.</p>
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

      {/* PROBLEM INPUT */}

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
            placeholder="Describe the error, code issue, configuration problem or deployment issue..."
            rows={6}
            disabled={isAnalyzing}
          />

          <div className="ai-input-footer">
            <span>
              Select a project and provide sufficient technical details.
            </span>

            <button
              type="submit"
              className="ai-analyze-btn"
              disabled={
                isAnalyzing ||
                !selectedProject ||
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

      {/* ERROR */}

      {analysisError && (
        <div className="ai-error-message">
          <AlertCircle size={19} />
          <span>{analysisError}</span>
        </div>
      )}

      {/* LOADING */}

      {isAnalyzing && (
        <div className="ai-loading-state">
          <Loader2 size={25} className="ai-spinning" />

          <h3>Analyzing Your Problem</h3>

          <p>
            Please wait while the AI assistant prepares its response.
          </p>
        </div>
      )}

      {/* AI RESPONSE */}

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
                  Project:{" "}
                  {
                    projects.find(
                      (project) =>
                        String(project.id) ===
                        String(selectedProject)
                    )?.name
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="ai-response-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {analysisResult}
            </ReactMarkdown>
          </div>
        </section>
      )}

    </div>
  );
}

export default AIAssistant;