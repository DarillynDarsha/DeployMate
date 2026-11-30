// ==========================================
// DEPLOYMATE - AI ASSISTANT API SERVICE
// General + Project-Aware Assistance
// ==========================================

// ==========================================
// 1. API CONFIGURATION
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// ==========================================
// 2. ANALYZE PROBLEM
// ==========================================

export const analyzeProblem = async (
  problem,
  token,
  projectId = null
) => {
  try {
    // --------------------------------------
    // VALIDATE QUESTION
    // --------------------------------------

    if (
      !problem ||
      typeof problem !== "string" ||
      !problem.trim()
    ) {
      throw new Error(
        "Please enter a question or problem."
      );
    }

    if (problem.trim().length > 10000) {
      throw new Error(
        "Your question exceeds the 10000 character limit."
      );
    }

    // --------------------------------------
    // VALIDATE AUTHENTICATION
    // --------------------------------------

    if (!token) {
      throw new Error(
        "Authentication token missing. Please log in again."
      );
    }

    // --------------------------------------
    // PREPARE REQUEST DATA
    // --------------------------------------

    const requestData = {
      problem: problem.trim(),
    };

    // Project ID is optional.
    // Without projectId = General Assistance.
    // With projectId = Project-Aware Assistance.

    if (projectId) {
      requestData.projectId = projectId;
    }

    // --------------------------------------
    // SEND REQUEST TO BACKEND
    // --------------------------------------

    const response = await fetch(
      `${API_URL}/api/ai-assistant/analyze`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(requestData),
      }
    );

    // --------------------------------------
    // HANDLE API ERRORS
    // --------------------------------------

    if (!response.ok) {
      let errorMessage =
        "AI analysis request failed.";

      try {
        const errorData = await response.json();

        errorMessage =
          errorData.message ||
          errorData.error ||
          errorMessage;

      } catch {
        // Keep default error message
      }

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      if (response.status === 404) {
        throw new Error(
          "Selected project was not found or is no longer available."
        );
      }

      if (response.status === 400) {
        throw new Error(errorMessage);
      }

      throw new Error(
        `${errorMessage} (HTTP ${response.status})`
      );
    }

    // --------------------------------------
    // READ SUCCESS RESPONSE
    // --------------------------------------

    const data = await response.json();

    if (!data.success || !data.analysis) {
      throw new Error(
        data.message ||
        "AI could not generate an analysis."
      );
    }

    return data;

  } catch (error) {
    console.error(
      "AI Assistant API Error:",
      error
    );

    // --------------------------------------
    // HANDLE CONNECTION ERRORS
    // --------------------------------------

    if (error instanceof TypeError) {
      throw new Error(
        "Unable to connect to the backend server. Check whether the backend is running and the API URL is correct."
      );
    }

    throw error;
  }
};

// ==========================================
// 3. DEFAULT EXPORT
// ==========================================

export default analyzeProblem;