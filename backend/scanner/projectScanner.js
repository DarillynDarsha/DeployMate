// ==========================================
// DEPLOYMATE - UNIVERSAL PROJECT SCANNER
// HTML, CSS, JS, PHP, Python, Java and more
// ==========================================

const path = require("path");
const { detectTechnologies } = require("./technologyDetector");

// ==========================================
// 1. SCANNER CONFIGURATION
// ==========================================

const EXCLUDED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  "vendor",
  ".next",
  ".nuxt",
  ".cache",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  "bin",
  "obj",
]);

const SCANNABLE_EXTENSIONS = new Set([
  ".html", ".htm",
  ".css", ".scss", ".sass", ".less",
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
  ".json",
  ".py",
  ".java",
  ".php",
  ".cs", ".csproj",
  ".go",
  ".rb",
  ".sql",
  ".xml",
  ".yml", ".yaml",
  ".properties",
  ".env", ".example",
  ".sh",
  ".gradle", ".kts",
  ".toml",
  ".txt",
  ".mod",
  ".sum",
]);

// ------------------------------------------
// Files without standard extensions
// ------------------------------------------

const SCANNABLE_FILE_NAMES = new Set([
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
]);

const JAVASCRIPT_EXTENSIONS = [
  ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs", ".json",
];

const HTML_EXTENSIONS = [".html", ".htm"];

const CSS_EXTENSIONS = [
  ".css", ".scss", ".sass", ".less",
];

// ==========================================
// 2. PATH NORMALIZATION
// ==========================================

const normalizePath = (filePath) =>
  String(filePath || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+/g, "/")
    .replace(/^\.\//, "");

// ==========================================
// 3. FILE SUPPORT VALIDATION
// ==========================================

const isScannableFile = (filePath) => {
  const normalized = normalizePath(filePath);
  const fileName = path.posix.basename(normalized).toLowerCase();
  const extension = path.posix.extname(normalized).toLowerCase();

  const isEnvironmentFile =
    fileName === ".env" ||
    fileName.startsWith(".env.");

  return (
    SCANNABLE_EXTENSIONS.has(extension) ||
    SCANNABLE_FILE_NAMES.has(fileName) ||
    isEnvironmentFile
  );
};

// ==========================================
// 4. DIRECTORY EXCLUSION
// ==========================================

const shouldExclude = (filePath) => {
  const parts = normalizePath(filePath).split("/");

  return parts.some((part) =>
    EXCLUDED_DIRECTORIES.has(part.toLowerCase())
  );
};

// ==========================================
// 5. FILE CLASSIFICATION
// ==========================================

const isTestingFile = (filePath) => {
  const normalized = normalizePath(filePath).toLowerCase();

  const parts = normalized.split("/");

  const testingDirectories = [
    "postman",
    "collections",
    "test",
    "tests",
    "__tests__",
    "spec",
    "specs",
    "fixtures",
    "mock",
    "mocks",
  ];

  const testingFileNames = [
    "postman_collection.json",
    "postman_environment.json",
  ];

  const fileName = path.posix.basename(normalized);

  return (
    parts.some((part) =>
      testingDirectories.includes(part)
    ) ||
    testingFileNames.includes(fileName) ||
    /\.(test|spec)\.[a-z0-9]+$/i.test(fileName)
  );
};

// ==========================================
// 6. FILE CONTENT HELPERS
// ==========================================

const getLineNumber = (content, index) =>
  content.substring(0, index).split("\n").length;

const createIssue = ({
  type,
  category,
  severity,
  file,
  line,
  message,
  suggestion,
}) => ({
  type,
  category: category || "Deployment",
  severity,
  file,
  line,
  message,
  suggestion,
});

// ==========================================
// 7. LOCALHOST DETECTION
// ==========================================

const scanLocalhost = (filePath, content) => {
  const issues = [];

  const regex =
    /https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/[^\s"'`)<>]*)?/gi;

  let match;

  while ((match = regex.exec(content)) !== null) {
    const testingFile = isTestingFile(filePath);

    issues.push(
      createIssue({
        type: "Hardcoded Localhost URL",

        category: testingFile
          ? "Testing Configuration"
          : "Deployment Configuration",

        severity: "Medium",

        file: filePath,

        line: getLineNumber(content, match.index),

        message: `Localhost URL detected: ${match[0]}`,

        suggestion: testingFile
          ? "Review this localhost URL as part of your local testing configuration. Update it only if the testing environment requires a different API endpoint."
          : "Use environment variables or configurable API URLs for deployment.",
      })
    );
  }

  return issues;
};

// ==========================================
// 8. JAVASCRIPT IMPORT DETECTION
// ==========================================

const scanJavaScriptImports = (
  filePath,
  content,
  availableFiles
) => {
  const issues = [];

  const regex =
    /(?:import\s+(?:[\w*{}\s,]+?\s+from\s+)?|export\s+[\w*{}\s,]+?\s+from\s+|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g;

  const extensions = [
    ".js", ".jsx", ".ts", ".tsx",
    ".mjs", ".cjs", ".json",
  ];

  let match;

  while ((match = regex.exec(content)) !== null) {
    const importPath = match[1];

    if (!importPath.startsWith(".")) {
      continue;
    }

    const directory = path.posix.dirname(filePath);

    const resolved = path.posix.normalize(
      path.posix.join(directory, importPath)
    );

    const candidates = [
      resolved,
      ...extensions.map((ext) => resolved + ext),
      ...extensions.map((ext) =>
        path.posix.join(resolved, "index" + ext)
      ),
    ];

    const exists = candidates.some((candidate) =>
      availableFiles.has(candidate)
    );

    if (!exists) {
      issues.push(
        createIssue({
          type: "Missing Import / Incorrect Import Path",
          category: "Code Quality",
          severity: "High",
          file: filePath,
          line: getLineNumber(content, match.index),
          message: `Unable to locate imported file: ${importPath}`,
          suggestion:
            "Verify the relative import path and confirm that the target file exists.",
        })
      );
    }
  }

  return issues;
};

// ==========================================
// 9. HTML ASSET REFERENCE DETECTION
// ==========================================

const scanHTMLReferences = (
  filePath,
  content,
  availableFiles
) => {
  const issues = [];

  const regex =
    /(?:src|href)\s*=\s*["']([^"'#]+)["']/gi;

  let match;

  while ((match = regex.exec(content)) !== null) {
    const reference = match[1].trim();

    if (
      /^(https?:|\/\/|data:|mailto:|tel:|javascript:|#)/i.test(reference)
    ) {
      continue;
    }

    const cleanReference = decodeURIComponent(
      reference.split("?")[0].split("#")[0]
    );

    if (!cleanReference) continue;

    let resolved;

    if (cleanReference.startsWith("/")) {
      resolved = path.posix.normalize(
        cleanReference.substring(1)
      );
    } else {
      resolved = path.posix.normalize(
        path.posix.join(
          path.posix.dirname(filePath),
          cleanReference
        )
      );
    }

    if (
      resolved === ".." ||
      resolved.startsWith("../")
    ) {
      continue;
    }

    if (!availableFiles.has(resolved)) {
      issues.push(
        createIssue({
          type: "Missing HTML Asset",
          category: "Asset Configuration",
          severity: "Medium",
          file: filePath,
          line: getLineNumber(content, match.index),
          message: `Referenced asset was not found: ${reference}`,
          suggestion:
            "Check the image, stylesheet, script or link path.",
        })
      );
    }
  }

  return issues;
};

// ==========================================
// 10. CSS ASSET REFERENCE DETECTION
// ==========================================

const scanCSSReferences = (
  filePath,
  content,
  availableFiles
) => {
  const issues = [];

  const regex =
    /url\(\s*["']?([^"')]+)["']?\s*\)/gi;

  let match;

  while ((match = regex.exec(content)) !== null) {
    const reference = match[1].trim();

    if (
      /^(https?:|\/\/|data:|#)/i.test(reference)
    ) {
      continue;
    }

    const cleanReference = reference.split("?")[0];

    const resolved = path.posix.normalize(
      path.posix.join(
        path.posix.dirname(filePath),
        cleanReference
      )
    );

    if (
      resolved === ".." ||
      resolved.startsWith("../")
    ) {
      continue;
    }

    if (!availableFiles.has(resolved)) {
      issues.push(
        createIssue({
          type: "Missing CSS Asset",
          category: "Asset Configuration",
          severity: "Low",
          file: filePath,
          line: getLineNumber(content, match.index),
          message: `CSS resource was not found: ${reference}`,
          suggestion:
            "Verify the image, font or other resource path used in CSS.",
        })
      );
    }
  }

  return issues;
};

// ==========================================
// 11. HTML ACCESSIBILITY CHECKS
// ==========================================

const scanHTMLAccessibility = (filePath, content) => {
  const issues = [];

  const imageRegex = /<img\b[^>]*>/gi;

  let match;

  while ((match = imageRegex.exec(content)) !== null) {
    if (!/\balt\s*=/i.test(match[0])) {
      issues.push(
        createIssue({
          type: "Missing Image Alt Attribute",
          category: "Accessibility",
          severity: "Low",
          file: filePath,
          line: getLineNumber(content, match.index),
          message:
            "Image element does not contain an alt attribute.",
          suggestion:
            "Add descriptive alt text to improve accessibility.",
        })
      );
    }
  }

  if (!/<html\b[^>]*\blang\s*=/i.test(content)) {
    issues.push(
      createIssue({
        type: "Missing HTML Language Attribute",
        category: "Accessibility",
        severity: "Low",
        file: filePath,
        line: 1,
        message:
          "HTML document does not declare a language.",
        suggestion:
          'Add a language attribute, for example <html lang="en">.',
      })
    );
  }

  if (
    !/<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(content)
  ) {
    issues.push(
      createIssue({
        type: "Missing Viewport Configuration",
        category: "Accessibility",
        severity: "Low",
        file: filePath,
        line: 1,
        message:
          "Viewport meta configuration was not detected.",
        suggestion:
          'Add <meta name="viewport" content="width=device-width, initial-scale=1.0">.',
      })
    );
  }

  return issues;
};

// ==========================================
// 12. CONFIGURATION CHECKS
// ==========================================

const scanConfiguration = (filePath, content) => {
  const issues = [];

  const fileName = path.posix.basename(filePath).toLowerCase();

  // --------------------------------------
  // PACKAGE JSON VALIDATION
  // --------------------------------------

  if (fileName === "package.json") {
    try {
      JSON.parse(content);
    } catch {
      issues.push(
        createIssue({
          type: "Invalid Package Configuration",
          category: "Deployment Configuration",
          severity: "High",
          file: filePath,
          line: null,
          message: "package.json contains invalid JSON.",
          suggestion:
            "Correct the JSON syntax and check missing commas or quotes.",
        })
      );
    }
  }

  // --------------------------------------
  // ENVIRONMENT VARIABLE VALIDATION
  // --------------------------------------

  if (
    fileName === ".env" ||
    fileName.startsWith(".env.")
  ) {
    const lines = content.split("\n");

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      if (
        !trimmed ||
        trimmed.startsWith("#") ||
        !trimmed.includes("=")
      ) {
        return;
      }

      const value = trimmed.substring(
        trimmed.indexOf("=") + 1
      ).trim();

      if (!value) {
        issues.push(
          createIssue({
            type: "Empty Environment Variable",
            category: "Deployment Configuration",
            severity: "Low",
            file: filePath,
            line: index + 1,
            message:
              "An environment variable has an empty value.",
            suggestion:
              "Verify whether this variable requires a value before deployment.",
          })
        );
      }
    });
  }

  return issues;
};

// ==========================================
// 13. MAIN SCAN ENGINE
// ==========================================

const scanProject = (inputFiles = []) => {
  if (!Array.isArray(inputFiles) || inputFiles.length === 0) {
    throw new Error("No project files were provided.");
  }

  // --------------------------------------
  // NORMALIZE AND FILTER PROJECT FILES
  // --------------------------------------

  const files = inputFiles
    .map((file) => ({
      path: normalizePath(file.path || file.name),
      content: String(file.content || ""),
    }))
    .filter((file) => {
      return (
        file.path &&
        !shouldExclude(file.path) &&
        isScannableFile(file.path)
      );
    });

  if (files.length === 0) {
    throw new Error("No supported project files found.");
  }

  // --------------------------------------
  // AVAILABLE FILE PATHS
  // --------------------------------------

  const availableFiles = new Set(
    files.map((file) => file.path)
  );

  // --------------------------------------
  // RESULT COLLECTIONS
  // --------------------------------------

  const deploymentIssues = [];
  const testingFindings = [];

  // --------------------------------------
  // TECHNOLOGY DETECTION
  // --------------------------------------

  const technologies = detectTechnologies(files);

  // --------------------------------------
  // SCAN EACH FILE
  // --------------------------------------

  for (const file of files) {
    const extension = path.posix.extname(file.path).toLowerCase();

    const content = file.content;

    const testingFile = isTestingFile(file.path);

    // ----------------------------------
    // LOCALHOST DETECTION
    // ----------------------------------

    const localhostIssues = scanLocalhost(
      file.path,
      content
    );

    localhostIssues.forEach((issue) => {
      if (testingFile) {
        testingFindings.push(issue);
      } else {
        deploymentIssues.push(issue);
      }
    });

    // ----------------------------------
    // JAVASCRIPT IMPORT DETECTION
    // ----------------------------------

    if (
      JAVASCRIPT_EXTENSIONS.includes(extension) &&
      !testingFile
    ) {
      deploymentIssues.push(
        ...scanJavaScriptImports(
          file.path,
          content,
          availableFiles
        )
      );
    }

    // ----------------------------------
    // HTML CHECKS
    // ----------------------------------

    if (
      HTML_EXTENSIONS.includes(extension) &&
      !testingFile
    ) {
      deploymentIssues.push(
        ...scanHTMLReferences(
          file.path,
          content,
          availableFiles
        )
      );

      deploymentIssues.push(
        ...scanHTMLAccessibility(
          file.path,
          content
        )
      );
    }

    // ----------------------------------
    // CSS CHECKS
    // ----------------------------------

    if (
      CSS_EXTENSIONS.includes(extension) &&
      !testingFile
    ) {
      deploymentIssues.push(
        ...scanCSSReferences(
          file.path,
          content,
          availableFiles
        )
      );
    }

    // ----------------------------------
    // CONFIGURATION CHECKS
    // ----------------------------------

    if (!testingFile) {
      deploymentIssues.push(
        ...scanConfiguration(
          file.path,
          content
        )
      );
    }
  }

  // ==========================================
  // 14. GENERATE SUMMARY
  // ==========================================

  const issues = deploymentIssues;

  const summary = {
    totalFiles: inputFiles.length,

    scannedFiles: files.length,

    totalIssues: issues.length,

    criticalIssues: issues.filter(
      (item) => item.severity === "Critical"
    ).length,

    highIssues: issues.filter(
      (item) => item.severity === "High"
    ).length,

    mediumIssues: issues.filter(
      (item) => item.severity === "Medium"
    ).length,

    lowIssues: issues.filter(
      (item) => item.severity === "Low"
    ).length,

    testingFindings: testingFindings.length,

    excludedFiles: inputFiles.length - files.length,
  };

  // ==========================================
  // 15. RETURN SCAN RESULTS
  // ==========================================

  return {
    success: true,

    technologies,

    summary,

    issues,

    testingFindings,

    scannedAt: new Date().toISOString(),

    scanner: {
      name: "DeployMate Universal Scanner",
      version: "1.1.0",
      coverage: "Static checks for supported file types",
    },
  };
};

// ==========================================
// 16. EXPORT
// ==========================================

module.exports = {
  scanProject,
};
