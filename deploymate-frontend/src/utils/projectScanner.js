// ==========================================
// DEPLOYMATE - SMART PROJECT SCANNING ENGINE
// ==========================================

// ==========================================
// 1. SUPPORTED FILE EXTENSIONS
// ==========================================

const SUPPORTED_EXTENSIONS = [
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".json",
  ".mjs",
  ".cjs",
];

// ==========================================
// 2. SOURCE CODE EXTENSIONS
// ==========================================

const CODE_EXTENSIONS = [
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
];

// ==========================================
// 3. DIRECTORIES TO EXCLUDE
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
];

// ==========================================
// 4. NORMALIZE FILE PATH
// ==========================================

const normalizePath = (path) => {
  const parts = [];

  path.replace(/\\/g, "/").split("/").forEach((part) => {
    if (!part || part === ".") return;

    if (part === "..") {
      parts.pop();
    } else {
      parts.push(part);
    }
  });

  return parts.join("/");
};

// ==========================================
// 5. CHECK EXCLUDED DIRECTORIES
// ==========================================

const shouldExcludeFile = (filePath) => {
  const normalizedPath = normalizePath(filePath);
  const pathParts = normalizedPath.split("/");

  return pathParts.some((part) =>
    EXCLUDED_DIRECTORIES.includes(part)
  );
};

// ==========================================
// 6. CHECK SUPPORTED FILE
// ==========================================

const isSupportedFile = (filePath) => {
  return SUPPORTED_EXTENSIONS.some((extension) =>
    filePath.toLowerCase().endsWith(extension)
  );
};

// ==========================================
// 7. CHECK SOURCE CODE FILE
// ==========================================

const isCodeFile = (filePath) => {
  return CODE_EXTENSIONS.some((extension) =>
    filePath.toLowerCase().endsWith(extension)
  );
};

// ==========================================
// 8. CHECK WHETHER IMPORT FILE EXISTS
// ==========================================

const fileExists = (targetPath, availableFiles) => {
  const normalized = normalizePath(targetPath);

  const possiblePaths = [
    normalized,

    ...SUPPORTED_EXTENSIONS.map(
      (extension) => normalized + extension
    ),

    ...SUPPORTED_EXTENSIONS.map(
      (extension) => `${normalized}/index${extension}`
    ),

    `${normalized}/index`,
  ];

  return possiblePaths.some((path) =>
    availableFiles.has(path)
  );
};

// ==========================================
// 9. DETECT IMPORT STATEMENTS
// ==========================================

const extractImports = (content) => {
  const importRegex =
    /(?:\bimport\s+(?:[\w*{}\s,]+?\s+from\s+)?|\bexport\s+[\w*{}\s,]+?\s+from\s+|\bimport\s*\(|\brequire\s*\()\s*["']([^"']+)["']/g;

  const imports = [];
  const seenImports = new Set();

  let match;

  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1];

    if (importPath && !seenImports.has(importPath)) {
      seenImports.add(importPath);
      imports.push(importPath);
    }
  }

  return imports;
};

// ==========================================
// 10. DETECT HARDCODED LOCALHOST URLS
// ==========================================

const detectLocalhost = (filePath, content) => {
  const issues = [];

  const localhostRegex =
    /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/gi;

  let match;

  while ((match = localhostRegex.exec(content)) !== null) {
    const lineNumber = content
      .substring(0, match.index)
      .split("\n").length;

    issues.push({
      type: "Hardcoded Localhost URL",
      severity: "Medium",
      file: filePath,
      line: lineNumber,

      message: `Localhost URL detected: ${match[0]}`,

      suggestion:
        "Consider using an environment variable for API configuration.",
    });
  }

  return issues;
};

// ==========================================
// 11. DETECT MISSING IMPORT FILES
// ==========================================

const detectMissingImports = (
  filePath,
  content,
  availableFiles
) => {
  const issues = [];
  const imports = extractImports(content);

  const currentDirectory = filePath.includes("/")
    ? filePath.substring(0, filePath.lastIndexOf("/"))
    : "";

  imports.forEach((importPath) => {
    if (!importPath.startsWith(".")) return;

    const resolvedPath = normalizePath(
      `${currentDirectory}/${importPath}`
    );

    if (!fileExists(resolvedPath, availableFiles)) {
      issues.push({
        type: "Missing Import / Incorrect Import Path",
        severity: "High",
        file: filePath,
        line: null,

        message: `Unable to locate imported file: ${importPath}`,

        suggestion:
          "Check whether the file exists and verify the relative import path.",
      });
    }
  });

  return issues;
};

// ==========================================
// 12. BUILT-IN NODE.JS MODULES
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
// 13. DETECT MISSING DEPENDENCIES
// ==========================================

const detectMissingDependencies = (
  filePath,
  content,
  dependencies,
  reportedDependencies
) => {
  const issues = [];
  const imports = extractImports(content);

  imports.forEach((importPath) => {
    if (
      importPath.startsWith(".") ||
      importPath.startsWith("/") ||
      importPath.startsWith("@/") ||
      importPath.startsWith("~/") ||
      importPath.startsWith("#")
    ) {
      return;
    }

    const packageName = importPath.startsWith("@")
      ? importPath.split("/").slice(0, 2).join("/")
      : importPath.split("/")[0];

    if (
      BUILT_IN_MODULES.has(packageName) ||
      packageName.startsWith("node:")
    ) {
      return;
    }

    if (reportedDependencies.has(packageName)) {
      return;
    }

    if (!dependencies[packageName]) {
      reportedDependencies.add(packageName);

      issues.push({
        type: "Missing Dependency",
        severity: "High",
        file: filePath,
        line: null,

        message: `Package "${packageName}" is not listed in package.json.`,

        suggestion:
          `Verify the package and install it if required: npm install ${packageName}`,
      });
    }
  });

  return issues;
};

// ==========================================
// 14. FIND PROJECT PACKAGE.JSON
// ==========================================

const findPackageFile = (files) => {
  const packageFiles = files.filter((file) => {
    const filePath = normalizePath(
      file.webkitRelativePath || file.name
    );

    return (
      file.name === "package.json" &&
      !shouldExcludeFile(filePath)
    );
  });

  packageFiles.sort((a, b) => {
    const pathA = normalizePath(
      a.webkitRelativePath || a.name
    );

    const pathB = normalizePath(
      b.webkitRelativePath || b.name
    );

    return pathA.split("/").length - pathB.split("/").length;
  });

  return packageFiles[0] || null;
};

// ==========================================
// 15. READ PROJECT FILE CONTENT
// ==========================================

const readProjectFile = async (file) => {
  try {
    return await file.text();
  } catch {
    return null;
  }
};

// ==========================================
// 16. FIND FILE BY PROJECT PATH
// ==========================================

const findProjectFile = (filePath, files) => {
  const normalizedTarget = normalizePath(filePath);

  return files.find((file) => {
    const currentPath = normalizePath(
      file.webkitRelativePath || file.name
    );

    return currentPath === normalizedTarget;
  });
};

// ==========================================
// 17. FIND FRAMEWORK CONFIGURATION
// ==========================================

const getProjectFramework = async (files) => {
  const packageFile = findPackageFile(files);

  if (!packageFile) {
    return null;
  }

  const content = await readProjectFile(packageFile);

  if (!content) {
    return null;
  }

  try {
    const packageJson = JSON.parse(content);

    const dependencies = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
    };

    if (dependencies.vite) {
      return "vite";
    }

    if (dependencies["react-scripts"]) {
      return "cra";
    }

    return null;
  } catch {
    return null;
  }
};

// ==========================================
// 18. GENERATE FIX PREVIEW
// ==========================================

export const generateFixPreview = async (issue, projectFiles) => {
  try {
    const files = Array.from(projectFiles || []);

    if (!issue || !issue.type || !issue.file) {
      return {
        success: false,
        message: "Invalid issue information.",
      };
    }

    const targetFile = findProjectFile(issue.file, files);

    if (!targetFile) {
      return {
        success: false,
        message: "Unable to locate the original project file.",
      };
    }

    const originalContent = await readProjectFile(targetFile);

    if (originalContent === null) {
      return {
        success: false,
        message: "Unable to read the selected project file.",
      };
    }

    // ==========================================
    // FIX 1: HARDCODED LOCALHOST URL
    // ==========================================

    if (issue.type === "Hardcoded Localhost URL") {
      const framework = await getProjectFramework(files);

      if (!framework) {
        return {
          success: false,
          message:
            "Automatic fix is unavailable. A supported Vite or Create React App configuration was not detected.",
        };
      }

      const environmentVariable =
        framework === "vite"
          ? "import.meta.env.VITE_API_URL"
          : "process.env.REACT_APP_API_URL";

      const localhostPattern =
        /(["'`])(https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)([^"'`]*)\1/;

      const match = originalContent.match(localhostPattern);

      if (!match) {
        return {
          success: false,
          message:
            "The localhost URL could not be safely identified in the selected file.",
        };
      }

      const oldValue = match[0];
      const apiPath = match[3] || "";

      const replacement =
        apiPath
          ? `${environmentVariable} + ${JSON.stringify(apiPath)}`
          : environmentVariable;

      const updatedContent = originalContent.replace(
        oldValue,
        replacement
      );

      const lineNumber = originalContent
        .substring(0, match.index)
        .split("\n").length;

      const oldLine = originalContent.split("\n")[lineNumber - 1];

      const newLine = updatedContent.split("\n")[lineNumber - 1];

      return {
        success: true,
        fileName: targetFile.name,
        updatedContent,
        oldLine,
        newLine,
        lineNumber,

        message:
          "Localhost URL replaced with an environment variable. Ensure the corresponding environment variable is configured in your project.",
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

      const targetName = missingImport
        .split("/")
        .pop()
        .replace(/\.(js|jsx|ts|tsx|mjs|cjs)$/, "");

      const candidates = files.filter((file) => {
        const filePath = normalizePath(
          file.webkitRelativePath || file.name
        );

        if (
          shouldExcludeFile(filePath) ||
          !isCodeFile(filePath)
        ) {
          return false;
        }

        const fileName = file.name.replace(
          /\.(js|jsx|ts|tsx|mjs|cjs)$/i,
          ""
        );

        return fileName === targetName;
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

      const sourcePath = normalizePath(
        targetFile.webkitRelativePath || targetFile.name
      );

      const destinationPath = normalizePath(
        candidates[0].webkitRelativePath || candidates[0].name
      );

      const sourceDirectory = sourcePath.includes("/")
        ? sourcePath.substring(0, sourcePath.lastIndexOf("/"))
        : "";

      const sourceParts = sourceDirectory
        ? sourceDirectory.split("/")
        : [];

      const destinationParts = destinationPath.split("/");

      let commonIndex = 0;

      while (
        commonIndex < sourceParts.length &&
        commonIndex < destinationParts.length - 1 &&
        sourceParts[commonIndex] === destinationParts[commonIndex]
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

      const updatedContent = originalContent.replace(
        missingImport,
        correctedImport
      );

      const lineNumber = originalContent
        .substring(0, originalContent.indexOf(missingImport))
        .split("\n").length;

      return {
        success: true,
        fileName: targetFile.name,
        updatedContent,
        oldLine: originalContent.split("\n")[lineNumber - 1],
        newLine: updatedContent.split("\n")[lineNumber - 1],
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
// 19. MAIN PROJECT SCANNER
// ==========================================

export const scanProjectFiles = async (fileList) => {
  const allFiles = Array.from(fileList || []);

  if (allFiles.length === 0) {
    throw new Error(
      "No project files selected. Please choose a project folder."
    );
  }

  // Exclude generated and unnecessary directories
  const files = allFiles.filter((file) => {
    const filePath = normalizePath(
      file.webkitRelativePath || file.name
    );

    return !shouldExcludeFile(filePath);
  });

  if (files.length === 0) {
    throw new Error(
      "No scannable project files found in the selected folder."
    );
  }

  // Store available project files
  const availableFiles = new Set(
    files.map((file) =>
      normalizePath(file.webkitRelativePath || file.name)
    )
  );

  const issues = [];
  const reportedDependencies = new Set();

  // ==========================================
  // READ PACKAGE.JSON
  // ==========================================

  let dependencies = {};
  let hasPackageJson = false;

  const packageFile = findPackageFile(files);

  if (packageFile) {
    hasPackageJson = true;

    try {
      const packageContent = JSON.parse(
        await packageFile.text()
      );

      dependencies = {
        ...(packageContent.dependencies || {}),
        ...(packageContent.devDependencies || {}),
        ...(packageContent.peerDependencies || {}),
        ...(packageContent.optionalDependencies || {}),
      };

    } catch {
      issues.push({
        type: "Invalid Package Configuration",
        severity: "High",

        file:
          packageFile.webkitRelativePath ||
          packageFile.name,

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

  for (const file of files) {
    const filePath = normalizePath(
      file.webkitRelativePath || file.name
    );

    if (!isSupportedFile(filePath)) continue;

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
          availableFiles
        )
      );

      if (hasPackageJson) {
        issues.push(
          ...detectMissingDependencies(
            filePath,
            content,
            dependencies,
            reportedDependencies
          )
        );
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