// ==========================================
// DEPLOYMATE - AI ASSISTANT SERVICE
// Backend API Integration
// ==========================================

// ==========================================
// API CONFIGURATION
// ==========================================

// Vite environment variable:
// VITE_API_URL=http://localhost:5000

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// ANALYZE USER PROBLEM
// ==========================================

export const analyzeProblem = async (projectName, problem) => {
  try {
    if (!projectName || !problem?.trim()) {
      throw new Error(
        "Project name and problem description are required."
      );
    }

    const response = await fetch(
      `${API_URL}/api/ai-assistant/analyze`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          projectName,
          problem: problem.trim(),
        }),
      }
    );

    // ==========================================
    // HANDLE HTTP ERRORS
    // ==========================================

    if (!response.ok) {
      let errorMessage = "AI analysis request failed.";

      try {
        const errorData = await response.json();

        errorMessage =
          errorData.message ||
          errorData.error ||
          errorMessage;
      } catch {
        // Keep default error message.
      }

      throw new Error(
        `${errorMessage} (HTTP ${response.status})`
      );
    }

    // ==========================================
    // PARSE RESPONSE
    // ==========================================

    const data = await response.json();

    return data;
  } catch (error) {
    console.error("AI Assistant API Error:", error);

    if (error instanceof TypeError) {
      throw new Error(
        "Unable to connect to the backend server. Check whether the backend is running and the API URL is correct."
      );
    }

    throw error;
  }
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default analyzeProblem;