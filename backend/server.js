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
const AdmZip = require("adm-zip");
const path = require("path");
const mongoose = require("mongoose");

const { analyzeWithAI } = require("./aiAssistant");
const { scanProject } = require("./scanner/projectScanner");
const authRoutes = require("./routes/authRoutes");

const app = express();

// ==========================================
// 2. SERVER CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

// ==========================================
// 3. CORS CONFIGURATION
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
// 4. MIDDLEWARE
// ==========================================

app.use(express.json({ limit: "2mb" }));

// ==========================================
// 5. AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// 6. PROJECT UPLOAD CONFIGURATION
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
// 7. HEALTH CHECK ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "DeployMate Backend is running!",

    services: {
      aiAssistant: true,
      projectScanner: true,
      technologyDetection: true,
      authentication: true,

      database:
        mongoose.connection.readyState === 1
          ? "connected"
          : "disconnected",
    },
  });
});

// ==========================================
// 8. AI ASSISTANT API
// ==========================================

app.post("/api/ai-assistant/analyze", async (req, res) => {
  try {
    const { projectName, problem } = req.body;

    if (!problem || typeof problem !== "string" || !problem.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter an error or problem to analyze.",
      });
    }

    const result = await analyzeWithAI({
      projectName,
      problem: problem.trim(),
    });

    return res.json({
      success: true,
      analysis: result,
    });

  } catch (error) {
    console.error("AI Assistant Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to analyze the problem. Please try again.",
    });
  }
});

// ==========================================
// 9. PROJECT SCANNER API
// ==========================================

app.post(
  "/api/projects/scan",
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
      // READ ZIP ARCHIVE
      // --------------------------------------

      const zip = new AdmZip(req.file.buffer);

      const entries = zip.getEntries();

      const projectFiles = [];

      // --------------------------------------
      // UPLOAD AND EXTRACTION LIMITS
      // --------------------------------------

      const MAX_FILES = 3000;
      const MAX_TOTAL_SIZE = 100 * 1024 * 1024;
      const MAX_FILE_SIZE = 5 * 1024 * 1024;

      let totalUncompressedSize = 0;

      if (entries.length > MAX_FILES) {
        return res.status(413).json({
          success: false,
          message: "Project contains too many files.",
        });
      }

      // --------------------------------------
      // SUPPORTED FILE EXTENSIONS
      // --------------------------------------

      const allowedExtensions = new Set([
        ".html",
        ".htm",

        ".css",
        ".scss",
        ".sass",
        ".less",

        ".js",
        ".jsx",
        ".ts",
        ".tsx",
        ".mjs",
        ".cjs",

        ".json",

        ".py",
        ".java",

        ".c",
        ".cpp",
        ".cc",
        ".h",
        ".hpp",

        ".php",
        ".cs",

        ".go",
        ".rb",

        ".swift",
        ".kt",
        ".kts",

        ".dart",
        ".rs",

        ".sql",

        ".xml",
        ".yml",
        ".yaml",
        ".properties",
        ".toml",

        ".gradle",

        ".sh",
        ".bat",
        ".ps1",

        ".tf",
      ]);

      // --------------------------------------
      // SUPPORTED SPECIAL FILE NAMES
      // --------------------------------------

      const allowedFileNames = new Set([
        "dockerfile",
        "jenkinsfile",
        "makefile",

        "requirements.txt",
        "go.mod",
        "go.sum",

        "pipfile",
        "procfile",
        "gemfile",

        "cmakelists.txt",

        "package.json",
        "package-lock.json",
        "pnpm-lock.yaml",
        "yarn.lock",

        "pom.xml",

        "build.gradle",
        "build.gradle.kts",

        "pyproject.toml",

        "composer.json",

        "cargo.toml",
        "cargo.lock",

        "pubspec.yaml",

        "application.properties",
        "application.yml",
        "application.yaml",

        "vite.config.js",
        "vite.config.ts",
      ]);

      // --------------------------------------
      // EXCLUDED DIRECTORIES
      // --------------------------------------

      const excludedDirectories = new Set([
        "node_modules",
        ".git",
        "vendor",
        "dist",
        "build",
        "__pycache__",
        ".venv",
        "venv",
        "coverage",
        ".next",
        ".nuxt",
        ".cache",
        ".turbo",
        ".output",
        "target",
        "bin",
        "obj",
      ]);

      // ======================================
      // 10. SENSITIVE FILE PROTECTION
      // ======================================

      const sensitiveFileNames = new Set([
        "id_rsa",
        "id_ed25519",
        "id_ecdsa",
        "id_dsa",

        "credentials",
        "credentials.json",

        "service-account.json",
        "firebase-adminsdk.json",

        ".npmrc",
        ".pypirc",

        "authorized_keys",
        "known_hosts",
      ]);

      const sensitiveExtensions = new Set([
        ".pem",
        ".key",
        ".p12",
        ".pfx",
        ".jks",
        ".keystore",
        ".ppk",
      ]);

      // --------------------------------------
      // CHECK WHETHER FILE CONTAINS SECRETS
      // --------------------------------------

      const isSensitiveFile = (fileName, extension) => {
        const isEnvironmentFile =
          fileName === ".env" ||
          fileName.startsWith(".env.");

        const isCredentialFile =
          sensitiveFileNames.has(fileName) ||
          fileName.startsWith("service-account-") ||
          fileName.startsWith("firebase-adminsdk-") ||
          fileName.startsWith("secrets.");

        const isPrivateKey =
          sensitiveExtensions.has(extension);

        return (
          isEnvironmentFile ||
          isCredentialFile ||
          isPrivateKey
        );
      };

      // ======================================
      // 11. PROCESS PROJECT FILES
      // ======================================

      for (const entry of entries) {

        // Skip directories
        if (entry.isDirectory) continue;

        // ------------------------------------
        // NORMALIZE FILE PATH
        // ------------------------------------

        const filePath = entry.entryName.replace(/\\/g, "/");

        const pathParts = filePath.split("/");

        // ------------------------------------
        // PREVENT UNSAFE ZIP PATHS
        // ------------------------------------

        if (
          filePath.startsWith("/") ||
          pathParts.some((part) => part === "..") ||
          /^[a-zA-Z]:/.test(filePath)
        ) {
          return res.status(400).json({
            success: false,
            message: "Unsafe file path detected in ZIP.",
          });
        }

        // ------------------------------------
        // EXCLUDE GENERATED DIRECTORIES
        // ------------------------------------

        if (
          pathParts.some((part) =>
            excludedDirectories.has(part.toLowerCase())
          )
        ) {
          continue;
        }

        // ------------------------------------
        // ENFORCE UNCOMPRESSED SIZE LIMITS
        // ------------------------------------

        const fileSize = entry.header.size;

        totalUncompressedSize += fileSize;

        if (totalUncompressedSize > MAX_TOTAL_SIZE) {
          return res.status(413).json({
            success: false,
            message: "Project exceeds the extraction size limit.",
          });
        }

        if (fileSize > MAX_FILE_SIZE) {
          continue;
        }

        // ------------------------------------
        // IDENTIFY FILE TYPE
        // ------------------------------------

        const fileName = path.posix.basename(filePath).toLowerCase();

        const extension = path.posix.extname(filePath).toLowerCase();

        // ------------------------------------
        // SECURITY FILTER
        // ------------------------------------

        if (isSensitiveFile(fileName, extension)) {
          continue;
        }

        // ------------------------------------
        // CHECK SUPPORTED FILES
        // ------------------------------------

        const isSupportedFile =
          allowedExtensions.has(extension) ||
          allowedFileNames.has(fileName);

        if (!isSupportedFile) {
          continue;
        }

        // ------------------------------------
        // READ FILE CONTENT
        // ------------------------------------

        const buffer = entry.getData();

        // Skip binary files
        if (buffer.includes(0)) {
          continue;
        }

        projectFiles.push({
          path: filePath,
          content: buffer.toString("utf8"),
        });
      }

      // ======================================
      // 12. VALIDATE SCANNABLE FILES
      // ======================================

      if (projectFiles.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No supported source files found in the ZIP.",
        });
      }

      // ======================================
      // 13. RUN PROJECT SCANNER
      // ======================================

      const result = scanProject(projectFiles);

      // ======================================
      // 14. RETURN SCAN RESULTS
      // ======================================

      return res.json({
        success: true,

        message: "Project scan completed successfully.",

        result,
      });

    } catch (error) {
      console.error("Project Scanner Error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to scan the uploaded project.",
      });
    }
  }
);

// ==========================================
// 15. GLOBAL ERROR HANDLER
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
// 16. DATABASE CONNECTION & SERVER START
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
      console.log("Project Scanner is ready!");
      console.log("AI Assistant is ready!");
    });

  } catch (error) {

    console.error("Backend Startup Error:", error.message);

    process.exit(1);
  }
};

// ==========================================
// 17. START SERVER
// ==========================================

startServer();