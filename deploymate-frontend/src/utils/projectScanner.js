// ==========================================
// DEPLOYMATE - SMART PROJECT SCANNING ENGINE
// Universal Project Structure Detection
// Multi-Package Dependency Validation
// Improved Import Detection & Safe Fix Preview
// ==========================================


// ==========================================
// 1. SUPPORTED FILE EXTENSIONS
// ==========================================

const SUPPORTED_EXTENSIONS = [
  ".js", ".jsx", ".ts", ".tsx",
  ".json", ".mjs", ".cjs",
];


// ==========================================
// 2. SOURCE CODE EXTENSIONS
// ==========================================

const CODE_EXTENSIONS = [
  ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs",
];


// ==========================================
// 3. IMPORT RESOLUTION EXTENSIONS
// ==========================================

const RESOLUTION_EXTENSIONS = [
  ...SUPPORTED_EXTENSIONS,
  ".css", ".scss", ".sass", ".less",
  ".svg", ".png", ".jpg", ".jpeg",
  ".webp", ".gif", ".ico", ".txt",
];


// ==========================================
// 4. DIRECTORIES TO EXCLUDE
// ==========================================

const EXCLUDED_DIRECTORIES = new Set([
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
]);


// ==========================================
// 5. BUILT-IN NODE.JS MODULES
// ==========================================

const BUILT_IN_MODULES = new Set([
  "assert",
  "buffer",
  "child_process",
  "cluster",
  "console",
  "crypto",
  "dgram",
  "diagnostics_channel",
  "dns",
  "domain",
  "events",
  "fs",
  "http",
  "https",
  "module",
  "net",
  "os",
  "path",
  "process",
  "punycode",
  "querystring",
  "readline",
  "repl",
  "stream",
  "string_decoder",
  "timers",
  "tls",
  "tty",
  "url",
  "util",
  "v8",
  "vm",
  "wasi",
  "worker_threads",
  "zlib",
]);


// ==========================================
// 6. NORMALIZE FILE PATH
// ==========================================

const normalizePath = (path = "") => {
  const parts = [];

  String(path)
    .replace(/\\/g, "/")
    .split("/")
    .forEach((part) => {
      if (!part || part === ".") return;

      if (part === "..") {
        if (parts.length > 0) {
          parts.pop();
        }
      } else {
        parts.push(part);
      }
    });

  return parts.join("/");
};


// ==========================================
// 7. GET FILE PATH
// Supports both folder selection methods
// ==========================================

const getFilePath = (file) => {
  return normalizePath(
    file?.webkitRelativePath ||
    file?.relativePath ||
    file?.name ||
    ""
  );
};


// ==========================================
// 8. NORMALIZE PATH FOR COMPARISON
// ==========================================

const getComparablePath = (path) => {
  return normalizePath(path).toLowerCase();
};


// ==========================================
// 9. CHECK EXCLUDED DIRECTORIES
// ==========================================

const shouldExcludeFile = (filePath) => {
  const pathParts = normalizePath(filePath)
    .split("/")
    .map((part) => part.toLowerCase());

  return pathParts.some((part) =>
    EXCLUDED_DIRECTORIES.has(part)
  );
};


// ==========================================
// 10. CHECK SUPPORTED FILE
// ==========================================

const isSupportedFile = (filePath) => {
  const normalizedPath = filePath.toLowerCase();

  return SUPPORTED_EXTENSIONS.some((extension) =>
    normalizedPath.endsWith(extension)
  );
};


// ==========================================
// 11. CHECK SOURCE CODE FILE
// ==========================================

const isCodeFile = (filePath) => {
  const normalizedPath = filePath.toLowerCase();

  return CODE_EXTENSIONS.some((extension) =>
    normalizedPath.endsWith(extension)
  );
};


// ==========================================
// 12. CHECK WHETHER PATH HAS EXTENSION
// ==========================================

const hasFileExtension = (filePath) => {
  const fileName = filePath.split("/").pop();

  return /\.[a-z0-9]+$/i.test(fileName);
};


// ==========================================
// 13. CHECK WHETHER IMPORT FILE EXISTS
// ==========================================

const fileExists = (targetPath, availableFiles) => {
  const normalized = normalizePath(targetPath);

  const possiblePaths = [normalized];

  // Resolve extensionless imports.

  if (!hasFileExtension(normalized)) {
    RESOLUTION_EXTENSIONS.forEach((extension) => {
      possiblePaths.push(normalized + extension);

      possiblePaths.push(
        `${normalized}/index${extension}`
      );
    });

    possiblePaths.push(`${normalized}/index`);
  }

  // Resolve compatible JS/TS extensions.

  const extensionMatch = normalized.match(
    /\.(js|jsx|ts|tsx|mjs|cjs)$/i
  );

  if (extensionMatch) {
    const basePath = normalized.replace(
      /\.(js|jsx|ts|tsx|mjs|cjs)$/i,
      ""
    );

    const alternatives = {
      ".js": [".ts", ".tsx"],
      ".jsx": [".tsx", ".ts"],
      ".ts": [".tsx"],
      ".tsx": [],
      ".mjs": [],
      ".cjs": [],
    };

    const currentExtension = extensionMatch[0].toLowerCase();

    (alternatives[currentExtension] || []).forEach(
      (extension) => {
        possiblePaths.push(basePath + extension);
      }
    );
  }

  return possiblePaths.some((possiblePath) =>
    availableFiles.has(
      getComparablePath(possiblePath)
    )
  );
};


// ==========================================
// 14. EXTRACT IMPORT STATEMENTS
// ==========================================

const extractImports = (content) => {
  const imports = [];

  const patterns = [

    // Standard imports.

    /\bimport\s+(?:type\s+)?(?:[\w$*{}\s,]+?\s+from\s+)?["']([^"']+)["']/g,

    // Re-export statements.

    /\bexport\s+(?:\*|\{[\s\S]*?\})\s+from\s+["']([^"']+)["']/g,

    // Dynamic imports and require.

    /\b(?:import|require)\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];

  const seenImports = new Set();

  patterns.forEach((pattern) => {
    let match;

    while ((match = pattern.exec(content)) !== null) {
      const importPath = match[1];

      if (!importPath || seenImports.has(importPath)) {
        continue;
      }

      seenImports.add(importPath);

      imports.push({
        path: importPath,
        index: match.index,
      });
    }
  });

  imports.sort((a, b) => a.index - b.index);

  return imports;
};


// ==========================================
// 15. DETECT TEST / EXAMPLE FILES
// Improved test filename recognition
// ==========================================

const isTestOrExampleFile = (filePath) => {
  const normalized = normalizePath(filePath).toLowerCase();

  const parts = normalized.split("/");
  const fileName = parts.pop() || "";

  const specialDirectories = new Set([
    "test",
    "tests",
    "__tests__",
    "fixtures",
    "examples",
    "example",
    "sample",
    "samples",
    "mocks",
    "__mocks__",
  ]);

  if (
    parts.some((part) =>
      specialDirectories.has(part)
    )
  ) {
    return true;
  }

  return (
    /\.(test|spec|tests?|example|sample)[.-]?(js|jsx|ts|tsx|mjs|cjs)$/i.test(
      fileName
    ) ||
    /[-_.](test|spec|example|sample)\.(js|jsx|ts|tsx|mjs|cjs)$/i.test(
      fileName
    )
  );
};


// ==========================================
// 16. REMOVE COMMENTS FROM SOURCE CODE
// Preserves strings and line numbers
// ==========================================

const removeCommentsPreservingStrings = (content) => {
  let result = "";

  let state = "normal";
  let escaped = false;

  for (let i = 0; i < content.length; i++) {
    const current = content[i];
    const next = content[i + 1];

    // --------------------------------------
    // HANDLE STRING CONTENT
    // --------------------------------------

    if (
      state === "single" ||
      state === "double" ||
      state === "template"
    ) {
      result += current;

      if (escaped) {
        escaped = false;
        continue;
      }

      if (current === "\\") {
        escaped = true;
        continue;
      }

      if (
        (state === "single" && current === "'") ||
        (state === "double" && current === '"') ||
        (state === "template" && current === "`")
      ) {
        state = "normal";
      }

      continue;
    }

    // --------------------------------------
    // HANDLE MULTI-LINE COMMENTS
    // --------------------------------------

    if (state === "blockComment") {
      if (current === "*" && next === "/") {
        result += "  ";
        i++;
        state = "normal";
        continue;
      }

      result += current === "\n" ? "\n" : " ";
      continue;
    }

    // --------------------------------------
    // HANDLE SINGLE-LINE COMMENTS
    // --------------------------------------

    if (state === "lineComment") {
      if (current === "\n") {
        result += "\n";
        state = "normal";
      } else {
        result += " ";
      }

      continue;
    }

    // --------------------------------------
    // DETECT COMMENT START
    // --------------------------------------

    if (current === "/" && next === "/") {
      result += "  ";
      i++;
      state = "lineComment";
      continue;
    }

    if (current === "/" && next === "*") {
      result += "  ";
      i++;
      state = "blockComment";
      continue;
    }

    // --------------------------------------
    // DETECT STRING START
    // --------------------------------------

    if (current === "'") {
      state = "single";
    } else if (current === '"') {
      state = "double";
    } else if (current === "`") {
      state = "template";
    }

    result += current;
  }

  return result;
};

// ==========================================
// 17. DETECT HARDCODED LOCALHOST URLS
// Context-aware localhost detection
// ==========================================

const detectLocalhost = (filePath, content) => {
  const issues = [];

  // Remove comments without changing line numbers.
  const cleanedContent =
    removeCommentsPreservingStrings(content);

  const localhostRegex =
    /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/gi;

  const isTestFile = isTestOrExampleFile(filePath);

  const lines = cleanedContent.split("\n");

  let match;

  while (
    (match = localhostRegex.exec(cleanedContent)) !== null
  ) {
    const lineNumber = cleanedContent
      .substring(0, match.index)
      .split("\n").length;

    const currentLine = lines[lineNumber - 1] || "";

    // --------------------------------------
    // IGNORE SINGLE-LINE AND MULTI-LINE LOGS
    // --------------------------------------

    const lineStartIndex =
      cleanedContent.lastIndexOf("\n", match.index - 1) + 1;

    const textBeforeMatch =
      cleanedContent.slice(
        Math.max(0, match.index - 300),
        match.index
      );

    const logCalls = [
      ...textBeforeMatch.matchAll(
        /\b(?:console|logger)\s*\.\s*(?:log|debug|info)\s*\(/gi
      ),
    ];

    const lastLogCall = logCalls.pop();

    if (lastLogCall) {
      const textAfterLogStart =
        textBeforeMatch.slice(lastLogCall.index);

      // Ignore only when the logging statement
      // has not already closed before the URL.
      if (!/\)\s*;/.test(textAfterLogStart)) {
        continue;
      }
    }

    // --------------------------------------
    // IDENTIFY CORS CONFIGURATION
    // --------------------------------------

    const isCorsConfiguration =
      /\ballowedOrigins\b|\bCLIENT_URL\b|\bcors\s*\(/i.test(
        currentLine
      );

    // --------------------------------------
    // DETERMINE ISSUE CLASSIFICATION
    // --------------------------------------

    let issueType = "Hardcoded Localhost URL";

    let severity = "Medium";

    let suggestion =
      "Consider using an environment variable for API configuration.";

    if (isTestFile) {
      severity = "Low";

      suggestion =
        "This localhost URL appears in test or example code. Verify whether it is intentional.";
    } else if (isCorsConfiguration) {
      issueType = "Development CORS Origin";

      severity = "Low";

      suggestion =
        "Ensure CLIENT_URL is configured with the correct production frontend origin.";
    }

    // --------------------------------------
    // ADD DETECTED ISSUE
    // --------------------------------------

    issues.push({
      type: issueType,

      severity,

      file: filePath,

      line: lineNumber,

      message: `Localhost URL detected: ${match[0]}`,

      suggestion,
    });
  }

  return issues;
};

// ==========================================
// 18. EXTRACT PACKAGE DEPENDENCIES
// ==========================================

const extractDependencies = (packageJson) => {
  return {
    ...(packageJson.dependencies || {}),
    ...(packageJson.devDependencies || {}),
    ...(packageJson.peerDependencies || {}),
    ...(packageJson.optionalDependencies || {}),
  };
};


// ==========================================
// 19. FIND NEAREST PACKAGE CONFIGURATION
// ==========================================

const getNearestPackageInfo = (
  filePath,
  packageInfos
) => {
  const normalizedFilePath = getComparablePath(filePath);

  const matchingPackages = packageInfos.filter((info) => {
    const packageDirectory = info.directory
      ? `${getComparablePath(info.directory)}/`
      : "";

    return (
      packageDirectory === "" ||
      normalizedFilePath.startsWith(packageDirectory)
    );
  });

  // The deepest matching package directory wins.

  matchingPackages.sort((a, b) => {
    return b.directory.length - a.directory.length;
  });

  return matchingPackages[0] || null;
};


// ==========================================
// 20. DETECT MISSING IMPORT FILES
// Package-aware import resolution
// ==========================================

const detectMissingImports = (
  filePath,
  content,
  availableFiles,
  packageInfos
) => {
  const issues = [];

  const imports = extractImports(content);

  const currentDirectory = filePath.includes("/")
    ? filePath.substring(0, filePath.lastIndexOf("/"))
    : "";

  const packageInfo = getNearestPackageInfo(
    filePath,
    packageInfos
  );

  // Restrict import matching to the owning package.

  let packageFiles = availableFiles;

  if (packageInfo && packageInfo.directory) {
    const packagePrefix =
      getComparablePath(packageInfo.directory) + "/";

    packageFiles = new Set(
      [...availableFiles].filter((path) =>
        path.startsWith(packagePrefix)
      )
    );
  }

  imports.forEach((importItem) => {
    const importPath = importItem.path;

    // Only relative imports are resolved here.

    if (!importPath.startsWith(".")) {
      return;
    }

    const resolvedPath = normalizePath(
      `${currentDirectory}/${importPath}`
    );

    if (!fileExists(resolvedPath, packageFiles)) {
      const lineNumber = content
        .substring(0, importItem.index)
        .split("\n").length;

      issues.push({
        type: "Missing Import / Incorrect Import Path",

        severity: "High",

        file: filePath,

        line: lineNumber,

        message: `Unable to locate imported file: ${importPath}`,

        suggestion:
          "Check whether the imported file exists and verify the relative import path.",
      });
    }
  });

  return issues;
};


// ==========================================
// 21. DETECT MISSING DEPENDENCIES
// Uses nearest package.json
// ==========================================

const detectMissingDependencies = (
  filePath,
  content,
  packageInfo,
  reportedDependencies
) => {
  const issues = [];

  if (!packageInfo) {
    return issues;
  }

  const imports = extractImports(content);

  imports.forEach((importItem) => {
    const importPath = importItem.path;

    // Ignore relative imports and aliases.

    if (
      importPath.startsWith(".") ||
      importPath.startsWith("/") ||
      importPath.startsWith("@/") ||
      importPath.startsWith("~/") ||
      importPath.startsWith("#")
    ) {
      return;
    }

    // Extract package name.

    const packageName = importPath.startsWith("@")
      ? importPath.split("/").slice(0, 2).join("/")
      : importPath.split("/")[0];

    // Ignore Node.js built-in modules.

    if (
      BUILT_IN_MODULES.has(packageName) ||
      packageName.startsWith("node:")
    ) {
      return;
    }

    // Track dependencies separately for each package.

    const reportKey =
      `${getComparablePath(packageInfo.path)}::${packageName}`;

    if (reportedDependencies.has(reportKey)) {
      return;
    }

    if (!packageInfo.dependencies[packageName]) {
      reportedDependencies.add(reportKey);

      const lineNumber = content
        .substring(0, importItem.index)
        .split("\n").length;

      issues.push({
        type: "Missing Dependency",

        severity: "High",

        file: filePath,

        line: lineNumber,

        message:
          `Package "${packageName}" is not listed in ${packageInfo.path}.`,

        suggestion:
          `Verify the package and install it if required: npm install ${packageName}`,
      });
    }
  });

  return issues;
};


// ==========================================
// 22. READ PROJECT FILE CONTENT
// ==========================================

const readProjectFile = async (file) => {
  try {
    return await file.text();
  } catch {
    return null;
  }
};


// ==========================================
// 23. FIND FILE BY PROJECT PATH
// ==========================================

const findProjectFile = (filePath, files) => {
  const normalizedTarget = getComparablePath(filePath);

  return files.find((file) => {
    return (
      getComparablePath(getFilePath(file)) === normalizedTarget
    );
  });
};

// ==========================================
// FIND ALL PACKAGE.JSON FILES
// Collects package.json from every project folder
// ==========================================

const findAllPackageFiles = (files) => {
  if (!Array.isArray(files)) {
    return [];
  }

  return files.filter((file) => {
    const filePath = getFilePath(file);

    if (!filePath) {
      return false;
    }

    const normalizedPath = filePath
      .replace(/\\/g, "/")
      .toLowerCase();

    const fileName = normalizedPath.split("/").pop();

    return fileName === "package.json";
  });
};

// ==========================================
// 24. FIND FRAMEWORK CONFIGURATION
// Uses owning package.json
// ==========================================

const getProjectFramework = async (
  files,
  sourceFilePath
) => {
  const packageFiles = findAllPackageFiles(files);

  const packageInfos = [];

  for (const packageFile of packageFiles) {
    const path = getFilePath(packageFile);

    const content = await readProjectFile(packageFile);

    if (content === null) {
      continue;
    }

    try {
      const packageJson = JSON.parse(content);

      const directory = path.includes("/")
        ? path.substring(0, path.lastIndexOf("/"))
        : "";

      packageInfos.push({
        path,

        directory,

        dependencies: extractDependencies(packageJson),
      });

    } catch {
      continue;
    }
  }

  const packageInfo = getNearestPackageInfo(
    sourceFilePath,
    packageInfos
  );

  if (!packageInfo) {
    return null;
  }

  if (packageInfo.dependencies.vite) {
    return "vite";
  }

  if (packageInfo.dependencies["react-scripts"]) {
    return "cra";
  }

  return null;
};


// ==========================================
// 25. GENERATE RELATIVE IMPORT PATH
// ==========================================

const generateRelativeImportPath = (
  sourceFile,
  destinationFile
) => {
  const sourceDirectory = sourceFile.includes("/")
    ? sourceFile.substring(0, sourceFile.lastIndexOf("/"))
    : "";

  const sourceParts = sourceDirectory
    ? sourceDirectory.split("/")
    : [];

  const destinationParts = destinationFile.split("/");

  let commonIndex = 0;

  while (
    commonIndex < sourceParts.length &&
    commonIndex < destinationParts.length - 1 &&
    sourceParts[commonIndex].toLowerCase() ===
      destinationParts[commonIndex].toLowerCase()
  ) {
    commonIndex++;
  }

  const relativeParts = [
    ...Array(sourceParts.length - commonIndex).fill(".."),
    ...destinationParts.slice(commonIndex),
  ];

  let correctedImport = relativeParts.join("/");

  if (!correctedImport.startsWith(".")) {
    correctedImport = `./${correctedImport}`;
  }

  return correctedImport;
};


// ==========================================
// 26. GENERATE FIX PREVIEW
// Original project files remain unchanged
// ==========================================

export const generateFixPreview = async (
  issue,
  projectFiles
) => {
  try {
    const files = Array.from(projectFiles || []);

    if (!issue || !issue.type || !issue.file) {
      return {
        success: false,
        message: "Invalid issue information.",
      };
    }

    const targetFile = findProjectFile(
      issue.file,
      files
    );

    if (!targetFile) {
      return {
        success: false,
        message: "Unable to locate the original project file.",
      };
    }

    const originalContent = await readProjectFile(
      targetFile
    );

    if (originalContent === null) {
      return {
        success: false,
        message: "Unable to read the selected project file.",
      };
    }

  // ==========================================
  // FIX 1: HARDCODED LOCALHOST URL
  // Smart environment variable replacement
  // ==========================================

  if (issue.type === "Hardcoded Localhost URL") {
    const framework = await getProjectFramework(
      files,
      issue.file
    );

    if (!framework) {
      return {
        success: false,
        message:
          "Automatic fix is unavailable. A supported Vite or Create React App configuration was not detected.",
      };
    }

    // --------------------------------------
    // SELECT ENVIRONMENT VARIABLE
    // --------------------------------------

    const environmentVariable =
      framework === "vite"
        ? "import.meta.env.VITE_API_URL"
        : "process.env.REACT_APP_API_URL";

    const environmentVariableName =
      framework === "vite"
        ? "VITE_API_URL"
        : "REACT_APP_API_URL";

    // --------------------------------------
    // IDENTIFY LOCALHOST URL
    // --------------------------------------

    const localhostPattern =
      /(["'`])(https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)([^"'`]*)\1/;

    const match = localhostPattern.exec(originalContent);

    if (!match) {
      return {
        success: false,
        message:
          "The localhost URL could not be safely identified in the selected file.",
      };
    }

    const oldValue = match[0];

    const apiPath = match[3] || "";

    // --------------------------------------
    // CHECK EXISTING ENVIRONMENT FALLBACK
    // --------------------------------------

    const contentBeforeUrl = originalContent.slice(
      0,
      match.index
    );

    const escapedVariable =
      environmentVariable.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

    const existingFallbackPattern = new RegExp(
      `${escapedVariable}\\s*\\|\\|\\s*$`
    );

    const existingFallback =
      existingFallbackPattern.exec(contentBeforeUrl);

    // --------------------------------------
    // GENERATE CORRECT REPLACEMENT
    // --------------------------------------

    const replacement = apiPath
      ? `${environmentVariable} + ${JSON.stringify(apiPath)}`
      : environmentVariable;

    // If the environment variable already exists
    // before the localhost fallback, replace both.
    const replacementStart = existingFallback
      ? existingFallback.index
      : match.index;

    const updatedContent = [
      originalContent.slice(0, replacementStart),
      replacement,
      originalContent.slice(
        match.index + oldValue.length
      ),
    ].join("");

    // --------------------------------------
    // GENERATE PREVIEW DETAILS
    // --------------------------------------

    const lineNumber = originalContent
      .substring(0, replacementStart)
      .split("\n").length;

    const oldLine =
      originalContent.split("\n")[lineNumber - 1];

    const newLine =
      updatedContent.split("\n")[lineNumber - 1];

    return {
      success: true,

      fileName: targetFile.name,

      updatedContent,

      oldLine,

      newLine,

      lineNumber,

      environmentVariableName,

      environmentExample:
        framework === "vite"
          ? `VITE_API_URL=https://your-backend-domain.com`
          : `REACT_APP_API_URL=https://your-backend-domain.com`,

      message:
        `Localhost configuration replaced with ${environmentVariableName}. Configure this variable in your project's environment file before running the application.`,
    };
  }

    // ==========================================
    // FIX 2: MISSING IMPORT / INCORRECT PATH
    // ==========================================

    if (
      issue.type === "Missing Import / Incorrect Import Path"
    ) {
      const importMatch = issue.message.match(
        /Unable to locate imported file:\s*(.+)/
      );

      if (!importMatch) {
        return {
          success: false,
          message: "Unable to identify the missing import path.",
        };
      }

      const missingImport = importMatch[1].trim();

      const sourcePath = getFilePath(targetFile);

      const sourceDirectory = sourcePath.includes("/")
        ? sourcePath.substring(0, sourcePath.lastIndexOf("/"))
        : "";

      const resolvedImportPath = normalizePath(
        `${sourceDirectory}/${missingImport}`
      );

      const targetName = resolvedImportPath
        .split("/")
        .pop()
        .replace(/\.(js|jsx|ts|tsx|mjs|cjs)$/i, "");

      const candidates = files.filter((file) => {
        const filePath = getFilePath(file);

        if (
          shouldExcludeFile(filePath) ||
          !isCodeFile(filePath)
        ) {
          return false;
        }

        const fileName = filePath
          .split("/")
          .pop()
          .replace(/\.(js|jsx|ts|tsx|mjs|cjs)$/i, "");

        return (
          fileName.toLowerCase() === targetName.toLowerCase()
        );
      });

      if (candidates.length !== 1) {
        return {
          success: false,
          message:
            candidates.length === 0
              ? "No matching project file was found. Manual import correction is required."
              : "Multiple matching files were found. Automatic correction is unsafe.",
        };
      }

      const destinationPath = getFilePath(
        candidates[0]
      );

      const correctedImport = generateRelativeImportPath(
        sourcePath,
        destinationPath
      );

      const importPosition = originalContent.indexOf(
        missingImport
      );

      if (importPosition === -1) {
        return {
          success: false,
          message:
            "The original import statement could not be located safely.",
        };
      }

      const updatedContent = [
        originalContent.substring(0, importPosition),
        correctedImport,
        originalContent.substring(
          importPosition + missingImport.length
        ),
      ].join("");

      const lineNumber = originalContent
        .substring(0, importPosition)
        .split("\n").length;

      return {
        success: true,

        fileName: targetFile.name,

        updatedContent,

        oldLine:
          originalContent.split("\n")[lineNumber - 1],

        newLine:
          updatedContent.split("\n")[lineNumber - 1],

        lineNumber,

        message:
          "A unique matching project file was found. Review the corrected relative import path before downloading.",
      };
    }


    // ==========================================
    // OTHER ISSUES: SAFE AUTO FIX NOT AVAILABLE
    // ==========================================

    return {
      success: false,
      message:
        "Automatic fix is not available for this issue yet. Review the suggested solution and make the change manually.",
    };

  } catch (error) {
    console.error("Fix preview error:", error);

    return {
      success: false,
      message:
        error.message || "Unable to generate the fix preview.",
    };
  }
};


// ==========================================
// 27. MAIN PROJECT SCANNER
// ==========================================

export const scanProjectFiles = async (fileList) => {
  const allFiles = Array.from(fileList || []);

  if (allFiles.length === 0) {
    throw new Error(
      "No project files selected. Please choose a project folder."
    );
  }


  // ==========================================
  // FILTER EXCLUDED DIRECTORIES
  // ==========================================

  const files = allFiles.filter((file) => {
    return !shouldExcludeFile(getFilePath(file));
  });

  if (files.length === 0) {
    throw new Error(
      "No scannable project files found in the selected folder."
    );
  }


  // ==========================================
  // BUILD CASE-INSENSITIVE FILE INDEX
  // ==========================================

  const availableFiles = new Set(
    files.map((file) =>
      getComparablePath(getFilePath(file))
    )
  );


  // ==========================================
  // INITIALIZE SCANNER DATA
  // ==========================================

  const issues = [];

  const reportedDependencies = new Set();

  const packageInfos = [];

  let hasPackageJson = false;


  // ==========================================
  // READ ALL PACKAGE.JSON FILES
  // ==========================================

  const packageFiles = findAllPackageFiles(files);

  for (const packageFile of packageFiles) {
    const packagePath = getFilePath(packageFile);

    const packageContent = await readProjectFile(
      packageFile
    );

    if (packageContent === null) {
      continue;
    }

    try {
      const packageJson = JSON.parse(packageContent);

      const packageDirectory = packagePath.includes("/")
        ? packagePath.substring(
            0,
            packagePath.lastIndexOf("/")
          )
        : "";

      packageInfos.push({
        path: packagePath,

        directory: packageDirectory,

        dependencies: extractDependencies(packageJson),

        name: packageJson.name || null,
      });

      hasPackageJson = true;

    } catch {
      issues.push({
        type: "Invalid Package Configuration",

        severity: "High",

        file: packagePath,

        line: null,

        message: "Unable to parse package.json.",

        suggestion:
          "Check the JSON syntax in package.json.",
      });
    }
  }


  // ==========================================
  // SCAN SUPPORTED PROJECT FILES
  // ==========================================

  let scannedFiles = 0;

  let unreadableFiles = 0;

  let unsupportedFiles = 0;

  for (const file of files) {
    const filePath = getFilePath(file);

    if (!isSupportedFile(filePath)) {
      unsupportedFiles++;
      continue;
    }

    let content;

    try {
      content = await file.text();

    } catch (error) {
      unreadableFiles++;

      console.warn(
        `Unable to read file: ${filePath}`,
        error
      );

      continue;
    }

    scannedFiles++;


    // ==========================================
    // CHECK HARDCODED LOCALHOST URLS
    // ==========================================

    if (isCodeFile(filePath)) {
      issues.push(
        ...detectLocalhost(filePath, content)
      );
    }


    // ==========================================
    // CHECK IMPORT CONFIGURATION
    // ==========================================

    if (isCodeFile(filePath)) {
      issues.push(
        ...detectMissingImports(
          filePath,
          content,
          availableFiles,
          packageInfos
        )
      );


      // ==========================================
      // CHECK MISSING DEPENDENCIES
      // ==========================================

      if (hasPackageJson) {
        const packageInfo = getNearestPackageInfo(
          filePath,
          packageInfos
        );

        if (packageInfo) {
          issues.push(
            ...detectMissingDependencies(
              filePath,
              content,
              packageInfo,
              reportedDependencies
            )
          );
        }
      }
    }
  }


  // ==========================================
  // GENERATE SCAN SUMMARY
  // ==========================================

  const summary = {
    totalFiles: files.length,

    scannedFiles,

    totalIssues: issues.length,

    criticalIssues: issues.filter(
      (issue) => issue.severity === "Critical"
    ).length,

    highIssues: issues.filter(
      (issue) => issue.severity === "High"
    ).length,

    mediumIssues: issues.filter(
      (issue) => issue.severity === "Medium"
    ).length,

    lowIssues: issues.filter(
      (issue) => issue.severity === "Low"
    ).length,

    excludedFiles: allFiles.length - files.length,

    unreadableFiles,

    unsupportedFiles,
  };


  // ==========================================
  // RETURN SCAN RESULTS
  // ==========================================

  return {
    summary,

    issues,

    scannedAt: new Date().toISOString(),
  };
};