// ==========================================
// DEPLOYMATE - PROJECT FILE EXTRACTOR
// Secure ZIP Extraction & Source Code Collection
// ==========================================

const AdmZip = require("adm-zip");
const path = require("path");

// ==========================================
// 1. EXTRACTION LIMITS
// ==========================================

const MAX_FILES = 3000;
const MAX_TOTAL_SIZE = 100 * 1024 * 1024;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ==========================================
// 2. SUPPORTED FILE EXTENSIONS
// ==========================================

const ALLOWED_EXTENSIONS = new Set([
  ".html", ".htm",
  ".css", ".scss", ".sass", ".less",
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
  ".json",
  ".py",
  ".java",
  ".c", ".cpp", ".cc", ".h", ".hpp",
  ".php",
  ".cs",
  ".go",
  ".rb",
  ".swift",
  ".kt", ".kts",
  ".dart",
  ".rs",
  ".sql",
  ".xml",
  ".yml", ".yaml",
  ".properties",
  ".toml",
  ".gradle",
  ".sh", ".bat", ".ps1",
  ".tf",
  ".txt",
  ".mod", ".sum",
]);

// ==========================================
// 3. SUPPORTED SPECIAL FILE NAMES
// ==========================================

const ALLOWED_FILE_NAMES = new Set([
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

// ==========================================
// 4. EXCLUDED DIRECTORIES
// ==========================================

const EXCLUDED_DIRECTORIES = new Set([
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

// ==========================================
// 5. SENSITIVE FILE PROTECTION
// ==========================================

const SENSITIVE_FILE_NAMES = new Set([
  ".npmrc",
  ".pypirc",
  "credentials",
  "credentials.json",
  "service-account.json",
  "firebase-adminsdk.json",
  "authorized_keys",
  "known_hosts",
  "id_rsa",
  "id_ed25519",
  "id_ecdsa",
  "id_dsa",
]);

const SENSITIVE_EXTENSIONS = new Set([
  ".pem",
  ".key",
  ".p12",
  ".pfx",
  ".jks",
  ".keystore",
  ".ppk",
]);

// ==========================================
// 6. PATH NORMALIZATION
// ==========================================

const normalizePath = (filePath) => {
  return String(filePath || "")
    .replace(/\\/g, "/")
    .replace(/^\.\/+/, "")
    .replace(/\/+/g, "/");
};

// ==========================================
// 7. SENSITIVE FILE CHECK
// ==========================================

const isSensitiveFile = (filePath) => {
  const fileName = path.posix.basename(filePath).toLowerCase();

  const extension = path.posix.extname(fileName);

  const isEnvironmentFile =
    fileName === ".env" ||
    fileName.startsWith(".env.");

  const isCredentialFile =
    SENSITIVE_FILE_NAMES.has(fileName) ||
    fileName.startsWith("service-account-") ||
    fileName.startsWith("firebase-adminsdk-") ||
    fileName.startsWith("secrets.");

  return (
    isEnvironmentFile ||
    isCredentialFile ||
    SENSITIVE_EXTENSIONS.has(extension)
  );
};

// ==========================================
// 8. SECRET VALUE REDACTION
// ==========================================

const redactSecrets = (content) => {
  let safeContent = content;

  // --------------------------------------
  // PRIVATE KEY BLOCKS
  // --------------------------------------

  safeContent = safeContent.replace(
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    "[REDACTED PRIVATE KEY]"
  );

  // --------------------------------------
  // BEARER TOKENS
  // --------------------------------------

  safeContent = safeContent.replace(
    /Bearer\s+[A-Za-z0-9._~+/=-]+/gi,
    "Bearer [REDACTED]"
  );

  // --------------------------------------
  // SECRET ASSIGNMENTS
  // Only redact actual quoted string literals.
  // Do not redact variable references such as:
  // password: password
  // password: formData.password
  // password: user.password
  // --------------------------------------

  const secretKeyPattern =
    String.raw`(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|secret[_-]?key|password|passwd|mongodb_uri|database_url|private[_-]?key|aws_secret_access_key)`;

  const quotedSecretRegex = new RegExp(
    String.raw`^(\s*(?:(?:const|let|var)\s+)?["']?${secretKeyPattern}["']?\s*[:=]\s*)("[^"\r\n]*"|'[^'\r\n]*')`,
    "gim"
  );

  safeContent = safeContent.replace(
    quotedSecretRegex,
    (match, prefix, secretValue) => {
      const quote = secretValue[0];

      return `${prefix}${quote}[REDACTED]${quote}`;
    }
  );

  // --------------------------------------
  // GOOGLE API KEYS
  // --------------------------------------

  safeContent = safeContent.replace(
    /\bAIza[0-9A-Za-z_-]{30,}\b/g,
    "[REDACTED API KEY]"
  );

  // --------------------------------------
  // AWS ACCESS KEY IDENTIFIERS
  // --------------------------------------

  safeContent = safeContent.replace(
    /\bAKIA[0-9A-Z]{16}\b/g,
    "[REDACTED AWS KEY]"
  );

  return safeContent;
};

// ==========================================
// 9. CHECK SUPPORTED FILE
// ==========================================

const isSupportedFile = (filePath) => {
  const fileName = path.posix.basename(filePath).toLowerCase();

  const extension = path.posix.extname(fileName);

  return (
    ALLOWED_EXTENSIONS.has(extension) ||
    ALLOWED_FILE_NAMES.has(fileName)
  );
};

// ==========================================
// 10. SAFE ZIP EXTRACTION
// ==========================================

const extractProjectFiles = (zipBuffer) => {
  if (!Buffer.isBuffer(zipBuffer) || zipBuffer.length === 0) {
    throw new Error("Invalid or empty ZIP file.");
  }

  let zip;

  try {
    zip = new AdmZip(zipBuffer);
  } catch {
    throw new Error("Unable to read the uploaded ZIP archive.");
  }

  const entries = zip.getEntries();

  if (entries.length === 0) {
    throw new Error("The uploaded ZIP archive is empty.");
  }

  if (entries.length > MAX_FILES) {
    throw new Error("Project contains too many files.");
  }

  const projectFiles = [];
  const processedPaths = new Set();

  let totalUncompressedSize = 0;
  let excludedFiles = 0;

  // ======================================
  // PROCESS ZIP ENTRIES
  // ======================================

  for (const entry of entries) {
    if (entry.isDirectory) {
      continue;
    }

    const filePath = normalizePath(entry.entryName);
    const pathParts = filePath.split("/");

    // ----------------------------------
    // PREVENT UNSAFE ZIP PATHS
    // ----------------------------------

    if (
      !filePath ||
      filePath.startsWith("/") ||
      pathParts.some(
        (part) => part === ".." || part === ""
      ) ||
      /^[a-zA-Z]:/.test(filePath) ||
      filePath.includes("\0")
    ) {
      throw new Error(
        "Unsafe file path detected in ZIP archive."
      );
    }

    // ----------------------------------
    // EXCLUDE GENERATED DIRECTORIES
    // ----------------------------------

    if (
      pathParts.some((part) =>
        EXCLUDED_DIRECTORIES.has(part.toLowerCase())
      )
    ) {
      excludedFiles++;
      continue;
    }

    // ----------------------------------
    // EXCLUDE SENSITIVE FILES
    // ----------------------------------

    if (isSensitiveFile(filePath)) {
      excludedFiles++;
      continue;
    }

    // ----------------------------------
    // CHECK FILE SIZE
    // ----------------------------------

    const fileSize = entry.header.size;

    if (
      !Number.isFinite(fileSize) ||
      fileSize < 0
    ) {
      throw new Error("Invalid file size detected in ZIP.");
    }

    totalUncompressedSize += fileSize;

    if (totalUncompressedSize > MAX_TOTAL_SIZE) {
      throw new Error(
        "Project exceeds the 100 MB extraction limit."
      );
    }

    if (fileSize > MAX_FILE_SIZE) {
      excludedFiles++;
      continue;
    }

    // ----------------------------------
    // CHECK SUPPORTED FILE TYPE
    // ----------------------------------

    if (!isSupportedFile(filePath)) {
      excludedFiles++;
      continue;
    }

    // ----------------------------------
    // PREVENT DUPLICATE FILE PATHS
    // ----------------------------------

    if (processedPaths.has(filePath)) {
      continue;
    }

    processedPaths.add(filePath);

    // ----------------------------------
    // READ FILE CONTENT
    // ----------------------------------

    let buffer;

    try {
      buffer = entry.getData();
    } catch {
      throw new Error(
        `Unable to extract file: ${filePath}`
      );
    }

    // ----------------------------------
    // SKIP BINARY FILES
    // ----------------------------------

    if (buffer.includes(0)) {
      excludedFiles++;
      continue;
    }

    // ----------------------------------
    // CONVERT TO TEXT
    // ----------------------------------

    let content = buffer.toString("utf8");

    // ----------------------------------
    // REDACT DETECTED SECRETS
    // ----------------------------------

    content = redactSecrets(content);

    projectFiles.push({
      path: filePath,
      content,
    });
  }

  // ======================================
  // VALIDATE EXTRACTION RESULT
  // ======================================

  if (projectFiles.length === 0) {
    throw new Error(
      "No supported source files found in the ZIP."
    );
  }

  // ======================================
  // RETURN EXTRACTED PROJECT
  // ======================================

  return {
    projectFiles,

    metadata: {
      totalEntries: entries.length,
      extractedFiles: projectFiles.length,
      excludedFiles,
      uncompressedSize: totalUncompressedSize,
    },
  };
};

// ==========================================
// 11. EXPORTS
// ==========================================

module.exports = {
  extractProjectFiles,
};