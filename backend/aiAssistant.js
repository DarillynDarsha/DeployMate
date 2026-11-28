// ==========================================
// DEPLOYMATE - GEMINI AI SERVICE
// ==========================================

const { GoogleGenAI } = require("@google/genai");

// Initialize Gemini AI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// ==========================================
// ANALYZE DEVELOPER PROBLEM
// ==========================================

async function analyzeWithAI({ projectName, problem }) {

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing.");
  }

  const prompt = `
You are DeployMate AI, an expert developer assistant.

Project: ${projectName || "Not specified"}

Problem:
${problem}

Provide:
1. Problem Summary
2. Root Cause
3. Why This Happens
4. Step-by-Step Solution
5. Corrected Code (if applicable)
6. Prevention Tips

Explain clearly for beginner developers.
Use Markdown formatting.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
  });

  return response.text;
}

// ==========================================
// EXPORT FUNCTION
// ==========================================

module.exports = {
  analyzeWithAI,
};