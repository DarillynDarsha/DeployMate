// ==========================================
// DEPLOYMATE - BACKEND PROJECT SCANNER
// ZIP Upload + Express Backend Integration
// Secure Project File Processing
// ==========================================

import JSZip from "jszip";

// ==========================================
// 1. BACKEND API CONFIGURATION
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const SCAN_ENDPOINT = `${API_BASE_URL}/api/projects/scan`;

// ==========================================
// 2. EXCLUDED DIRECTORIES
// ==========================================

const EXCLUDED_DIRECTORIES = [
  "node_modules",
  ".git",
  ".next",
  ".nuxt",
  "dist",
  "build",
  "coverage",
  ".cache",
  ".turbo",
  ".vercel",
  ".output",
  "vendor",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  "bin",
  "obj",
];

// ==========================================
// 3. SENSITIVE FILE CONFIGURATION
// ==========================================

const SENSITIVE_FILE_NAMES = [
  ".npmrc",
  ".pypirc",
  "id_rsa",
  "id_ed25519",
  "id_ecdsa",
  "id_dsa",
  "credentials",
  "credentials.json",
  "service-account.json",
  "firebase-adminsdk.json",
  "authorized_keys",
  "known_hosts",
];

const SENSITIVE_EXTENSIONS = [
  ".pem",
  ".key",
  ".p12",
  ".pfx",
  ".jks",
  ".keystore",
  ".ppk",
];

// ==========================================
// 4. GET RELATIVE FILE PATH
// ==========================================

function getRelativeFilePath(file) {
  return (
    file.webkitRelativePath ||
    file.relativePath ||
    file.path ||
    file.name
  ).replace(/\\/g, "/");
}

// ==========================================
// 5. EXCLUDE GENERATED DIRECTORIES
// ==========================================

function shouldExcludeDirectory(filePath) {
  const segments = filePath.split("/").filter(Boolean);

  return segments.some((segment) =>
    EXCLUDED_DIRECTORIES.includes(segment.toLowerCase())
  );
}

// ==========================================
// 6. EXCLUDE SENSITIVE FILES
// ==========================================

function shouldExcludeSensitiveFile(filePath) {
  const fileName = filePath.split("/").pop().toLowerCase();

  const lastDot = fileName.lastIndexOf(".");

  const extension =
    lastDot > 0 ? fileName.substring(lastDot) : "";

  // Environment files and their variants
  const isEnvironmentFile =
    fileName === ".env" ||
    fileName.startsWith(".env.");

  // Private keys and credential files
  const isSensitiveName =
    SENSITIVE_FILE_NAMES.includes(fileName) ||
    fileName.startsWith("service-account-") ||
    fileName.startsWith("firebase-adminsdk-") ||
    fileName.startsWith("secrets.");

  const isSensitiveExtension =
    SENSITIVE_EXTENSIONS.includes(extension);

  return (
    isEnvironmentFile ||
    isSensitiveName ||
    isSensitiveExtension
  );
}

// ==========================================
// 7. CHECK WHETHER FILE SHOULD BE EXCLUDED
// ==========================================

function shouldExcludeFile(filePath) {
  if (!filePath) return true;

  if (shouldExcludeDirectory(filePath)) {
    return true;
  }

  if (shouldExcludeSensitiveFile(filePath)) {
    return true;
  }

  return false;
}

// ==========================================
// 8. CREATE SECURE PROJECT ZIP
// ==========================================

async function createProjectZip(files) {
  const zip = new JSZip();

  let addedFiles = 0;

  for (const file of files) {

    // --------------------------------------
    // ACCEPT ONLY BROWSER FILE OBJECTS
    // --------------------------------------

    if (!(file instanceof File)) {
      continue;
    }

    // --------------------------------------
    // GET PROJECT RELATIVE PATH
    // --------------------------------------

    const relativePath = getRelativeFilePath(file);

    if (!relativePath) {
      continue;
    }

    // --------------------------------------
    // SECURITY VALIDATION
    // --------------------------------------

    if (shouldExcludeFile(relativePath)) {
      continue;
    }

    // --------------------------------------
    // SKIP UNSUPPORTED EMPTY FILES?
    // --------------------------------------
    // Empty source files are retained because
    // they may be valid project files.
    // --------------------------------------

    zip.file(relativePath, file);

    addedFiles++;
  }

  // ======================================
  // VALIDATE PROJECT CONTENT
  // ======================================

  if (addedFiles === 0) {
    throw new Error(
      "No valid project files were found to upload."
    );
  }

  // ======================================
  // GENERATE COMPRESSED ZIP
  // ======================================

  const zipBlob = await zip.generateAsync({
    type: "blob",

    compression: "DEFLATE",

    compressionOptions: {
      level: 3,
    },
  });

  return {
    blob: zipBlob,
    fileCount: addedFiles,
  };
}

// ==========================================
// 9. EXTRACT TECHNOLOGY STACK
// ==========================================

function extractTechnologyStack(technologies) {
  if (!technologies) return [];

  const stack = [];

  const categories = [
    "languages",
    "frameworks",
    "databases",
    "buildTools",
    "devops",
  ];

  categories.forEach((category) => {
    const values = technologies[category];

    if (Array.isArray(values)) {
      values.forEach((item) => {
        const name =
          typeof item === "string"
            ? item
            : item?.name;

        if (name && !stack.includes(name)) {
          stack.push(name);
        }
      });
    }
  });

  return stack;
}

// ==========================================
// 10. SCAN PROJECT WITH BACKEND
// ==========================================

export async function scanProjectWithBackend(files) {

  // --------------------------------------
  // VALIDATE PROJECT SELECTION
  // --------------------------------------

  if (!files || files.length === 0) {
    throw new Error(
      "Please select a project folder before scanning."
    );
  }

  // --------------------------------------
  // CREATE SECURE PROJECT ZIP
  // --------------------------------------

  const { blob, fileCount } =
    await createProjectZip(files);

  // --------------------------------------
  // PREPARE MULTIPART REQUEST
  // --------------------------------------

  const formData = new FormData();

  formData.append(
    "project",
    blob,
    "deploymate-project.zip"
  );

  // ======================================
  // 11. SEND PROJECT TO BACKEND
  // ======================================

  let response;

  try {

    response = await fetch(SCAN_ENDPOINT, {
      method: "POST",
      body: formData,
    });

  } catch (error) {

    throw new Error(
      "Unable to connect to DeployMate backend. Make sure the backend server is running."
    );
  }

  // ======================================
  // 12. PROCESS BACKEND RESPONSE
  // ======================================

  let payload;

  try {

    payload = await response.json();

  } catch {

    throw new Error(
      "Backend returned an invalid response."
    );
  }

  // --------------------------------------
  // HANDLE SERVER ERRORS
  // --------------------------------------

  if (!response.ok || payload.success === false) {

    throw new Error(
      payload.message ||
      `Project scan failed. Server returned ${response.status}.`
    );
  }

  // ======================================
  // 13. VALIDATE SCAN RESULT
  // ======================================

  const result = payload.result || payload;

  if (!Array.isArray(result.issues)) {

    throw new Error(
      "Backend scan response is missing issue information."
    );
  }

  // ======================================
  // 14. PREPARE TECHNOLOGY INFORMATION
  // ======================================

  const summary = result.summary || {};

  const technologies = result.technologies || {};

  // ======================================
  // 15. RETURN STANDARDIZED SCAN RESULT
  // ======================================

  return {

    ...result,

    success: true,

    summary: {

      ...summary,

      totalFiles:
        summary.totalFiles ?? fileCount,

      scannedFiles:
        summary.scannedFiles ?? fileCount,

      totalIssues:
        summary.totalIssues ?? result.issues.length,

      criticalIssues:
        summary.criticalIssues ?? 0,

      highIssues:
        summary.highIssues ?? 0,

      mediumIssues:
        summary.mediumIssues ?? 0,

      lowIssues:
        summary.lowIssues ?? 0,
    },

    issues: result.issues,

    technologies,

    stack: extractTechnologyStack(technologies),

    scanEngine: "DeployMate Backend Scanner",
  };
}

// ==========================================
// 16. DEFAULT EXPORT
// ==========================================

export default scanProjectWithBackend;