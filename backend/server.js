// ==========================================
// DEPLOYMATE - BACKEND SERVER
// Express + MongoDB + AI + Project Scanner
// ==========================================

// ==========================================
// 1. IMPORT DEPENDENCIES
// ==========================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const mongoose = require("mongoose");

const { analyzeWithAI } = require("./aiAssistant");
const { scanProject } = require("./scanner/projectScanner");

const {
  extractProjectFiles,
} = require("./scanner/projectFileExtractor");

const Project = require("./models/Project");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const activityRoutes = require("./routes/activityRoutes");

const { protect } = require("./middleware/authMiddleware");

// ==========================================
// 2. INITIALIZE EXPRESS APPLICATION
// ==========================================

const app = express();

// ==========================================
// 3. SERVER CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5000;

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

// ==========================================
// 4. CORS CONFIGURATION
// ==========================================

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS."));
    },
  })
);

// ==========================================
// 5. MIDDLEWARE
// ==========================================

app.use(express.json({ limit: "2mb" }));

// ==========================================
// 6. AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// 7. PROJECT UPLOAD CONFIGURATION
// ==========================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith(".zip")) {
      return callback(new Error("Only ZIP files are supported."));
    }

    callback(null, true);
  },
});

// ==========================================
// 8. HEALTH CHECK ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "DeployMate Backend is running!",

    services: {
      aiAssistant: true,
      sourceCodeAnalysis: true,
      projectScanner: true,
      technologyDetection: true,
      authentication: true,
      projects: true,
      activityHistory: true,

      database:
        mongoose.connection.readyState === 1
          ? "connected"
          : "disconnected",
    },
  });
});

// ==========================================
// 9. AI ASSISTANT API
// GENERAL + PROJECT-AWARE
// JWT PROTECTED
// ==========================================

app.post(
  "/api/ai-assistant/analyze",
  protect,
  async (req, res) => {
    try {
      const { problem, projectId } = req.body;

      // --------------------------------------
      // VALIDATE USER QUESTION
      // --------------------------------------

      if (
        !problem ||
        typeof problem !== "string" ||
        !problem.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter an error or problem to analyze.",
        });
      }

      if (problem.trim().length > 10000) {
        return res.status(400).json({
          success: false,
          message: "Your question exceeds the 10000 character limit.",
        });
      }

      // --------------------------------------
      // GENERAL ASSISTANCE MODE
      // --------------------------------------

      let project = null;

      // --------------------------------------
      // PROJECT-AWARE ASSISTANCE MODE
      // --------------------------------------

      if (
        projectId !== undefined &&
        projectId !== null &&
        projectId !== ""
      ) {
        if (!mongoose.isValidObjectId(projectId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid project ID.",
          });
        }

        project = await Project.findOne({
          _id: projectId,
          user: req.user.id,
        }).lean();

        if (!project) {
          return res.status(404).json({
            success: false,
            message: "Project not found.",
          });
        }
      }

      // --------------------------------------
      // GENERATE AI RESPONSE
      // --------------------------------------

      const result = await analyzeWithAI({
        problem: problem.trim(),
        project,
      });

      // --------------------------------------
      // RETURN AI RESPONSE
      // --------------------------------------

      return res.status(200).json({
        success: true,

        mode: project ? "project" : "general",

        project: project
          ? {
              id: project._id,
              name: project.name,
            }
          : null,

        analysis: result,
      });

    } catch (error) {
      console.error("AI Assistant Error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to analyze the problem. Please try again.",
      });
    }
  }
);

// ==========================================
// 10. ACTUAL SOURCE CODE ANALYSIS API
// JWT PROTECTED
// GEMINI SOURCE CODE ANALYSIS
// ==========================================

app.post(
  "/api/ai-assistant/analyze-source",
  protect,
  upload.single("project"),
  async (req, res) => {
    try {
      // --------------------------------------
      // VALIDATE UPLOADED ZIP
      // --------------------------------------

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a project ZIP file.",
        });
      }

      // --------------------------------------
      // VALIDATE USER QUESTION
      // --------------------------------------

      const { problem, projectId } = req.body;

      if (
        !problem ||
        typeof problem !== "string" ||
        !problem.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please describe what you want the AI to analyze.",
        });
      }

      if (problem.trim().length > 10000) {
        return res.status(400).json({
          success: false,
          message: "Your question exceeds the 10000 character limit.",
        });
      }

      // --------------------------------------
      // VALIDATE OPTIONAL PROJECT ID
      // --------------------------------------

      let project = null;

      if (
        projectId !== undefined &&
        projectId !== null &&
        projectId !== ""
      ) {
        if (!mongoose.isValidObjectId(projectId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid project ID.",
          });
        }

        // Only fetch projects owned by logged-in user
        project = await Project.findOne({
          _id: projectId,
          user: req.user.id,
        }).lean();

        if (!project) {
          return res.status(404).json({
            success: false,
            message: "Project not found.",
          });
        }
      }

      // --------------------------------------
      // EXTRACT ACTUAL SOURCE CODE
      // --------------------------------------

      const {
        projectFiles,
        metadata,
      } = extractProjectFiles(req.file.buffer);

      // --------------------------------------
      // VALIDATE EXTRACTED SOURCE FILES
      // --------------------------------------

      if (!projectFiles || projectFiles.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No supported source files found in the ZIP.",
        });
      }

      // --------------------------------------
      // GENERATE SOURCE CODE ANALYSIS
      // --------------------------------------

      const analysis = await analyzeWithAI({
        problem: problem.trim(),
        project,
        sourceFiles: projectFiles,
      });

      // --------------------------------------
      // RETURN ANALYSIS
      // --------------------------------------

      return res.status(200).json({
        success: true,

        mode: "source-analysis",

        project: project
          ? {
              id: project._id,
              name: project.name,
            }
          : null,

        metadata: {
          extractedFiles: metadata.extractedFiles,
          excludedFiles: metadata.excludedFiles,
          totalEntries: metadata.totalEntries,
        },

        analysis,
      });

    } catch (error) {
      console.error("Source Code Analysis Error:", error);

      const message = error.message || "";

      const statusCode =
        message.includes("100 MB") ||
        message.includes("too many files")
          ? 413
          : 400;

      return res.status(statusCode).json({
        success: false,
        message:
          error.message ||
          "Unable to analyze the uploaded source code.",
      });
    }
  }
);

// ==========================================
// 11. PROJECT SCANNER API
// SECURE ZIP EXTRACTION
// JWT PROTECTED
// ==========================================

app.post(
  "/api/projects/scan",
  protect,
  upload.single("project"),
  async (req, res) => {
    try {
      // --------------------------------------
      // VALIDATE UPLOADED FILE
      // --------------------------------------

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a project ZIP file.",
        });
      }

      // --------------------------------------
      // EXTRACT PROJECT SOURCE FILES
      // --------------------------------------

      const {
        projectFiles,
        metadata,
      } = extractProjectFiles(req.file.buffer);

      // --------------------------------------
      // RUN UNIVERSAL PROJECT SCANNER
      // --------------------------------------

      const result = scanProject(projectFiles);

      // --------------------------------------
      // RETURN SCAN RESULTS
      // --------------------------------------

      return res.status(200).json({
        success: true,

        message: "Project scan completed successfully.",

        metadata,

        result,
      });

    } catch (error) {
      console.error("Project Scanner Error:", error);

      const message = error.message || "";

      const statusCode =
        message.includes("100 MB") ||
        message.includes("too many files")
          ? 413
          : 400;

      return res.status(statusCode).json({
        success: false,
        message:
          error.message ||
          "Unable to scan the uploaded project.",
      });
    }
  }
);

// ==========================================
// 12. PROJECT MANAGEMENT ROUTES
// JWT PROTECTED
// ==========================================

app.use("/api/projects", projectRoutes);

// ==========================================
// 13. ACTIVITY HISTORY ROUTES
// JWT PROTECTED
// ==========================================

app.use("/api/activities", activityRoutes);

// ==========================================
// 14. GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  console.error("Backend Error:", error.message);

  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,

      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "ZIP file exceeds the 20 MB upload limit."
          : "Invalid file upload.",
    });
  }

  return res.status(400).json({
    success: false,
    message: error.message || "Something went wrong.",
  });
});

// ==========================================
// 15. DATABASE CONNECTION & SERVER START
// ==========================================

const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in .env file.");
    }

    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 32
    ) {
      throw new Error(
        "JWT_SECRET must contain at least 32 characters."
      );
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
      console.log(
        `DeployMate Backend running at http://localhost:${PORT}`
      );

      console.log("Authentication service is ready!");
      console.log("Project Management service is ready!");
      console.log("Activity History service is ready!");
      console.log("Project Scanner is ready!");
      console.log("Secure Project File Extractor is ready!");
      console.log("AI Assistant is ready!");
      console.log("General Assistance mode is ready!");
      console.log("Project-Aware Assistance mode is ready!");
      console.log("Actual Source Code Analysis API is ready!");
    });

  } catch (error) {
    console.error("Backend Startup Error:", error.message);

    process.exit(1);
  }
};

// ==========================================
// 16. START SERVER
// ==========================================

startServer();