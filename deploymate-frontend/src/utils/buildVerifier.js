// ==========================================
// DEPLOYMATE - BUILD VERIFICATION ENGINE
// ==========================================

// ==========================================
// 1. SUPPORTED BUILD TOOLS
// ==========================================

const BUILD_TOOLS = {
  vite: {
    name: "Vite",
    command: "npm run build",
    configFiles: ["vite.config.js", "vite.config.ts"],
  },

  reactScripts: {
    name: "Create React App",
    command: "npm run build",
    configFiles: [],
  },

  next: {
    name: "Next.js",
    command: "npm run build",
    configFiles: ["next.config.js", "next.config.ts"],
  },

  webpack: {
    name: "Webpack",
    command: "npm run build",
    configFiles: ["webpack.config.js"],
  },

  angular: {
    name: "Angular",
    command: "npm run build",
    configFiles: ["angular.json"],
  },
};

// ==========================================
// 2. READ FILE CONTENT
// ==========================================

const readFileContent = async (files, fileName) => {
  const file = files.find((item) => {
    const path = item.webkitRelativePath || item.name;

    return path.split("/").pop() === fileName;
  });

  if (!file) return null;

  try {
    return await file.text();
  } catch {
    return null;
  }
};

// ==========================================
// 3. DETECT PROJECT FRAMEWORK
// ==========================================

const detectFramework = (dependencies = {}) => {
  if (dependencies.next) return BUILD_TOOLS.next;

  if (dependencies.vite) return BUILD_TOOLS.vite;

  if (dependencies["react-scripts"]) {
    return BUILD_TOOLS.reactScripts;
  }

  if (dependencies["@angular/core"]) {
    return BUILD_TOOLS.angular;
  }

  if (dependencies.webpack) {
    return BUILD_TOOLS.webpack;
  }

  if (dependencies.react) {
    return {
      name: "React",
      command: null,
      configFiles: [],
    };
  }

  return {
    name: "Unknown",
    command: null,
    configFiles: [],
  };
};

// ==========================================
// 4. MAIN BUILD VERIFICATION
// ==========================================

export const verifyBuildSetup = async (fileList) => {
  const files = Array.from(fileList || []);

  const issues = [];
  const checks = [];

  // ==========================================
  // CHECK PACKAGE.JSON
  // ==========================================

  const packageContent = await readFileContent(
    files,
    "package.json"
  );

  if (!packageContent) {
    return {
      success: false,
      status: "Cannot Verify",
      framework: "Unknown",
      buildCommand: null,
      scripts: {},
      checks: [],
      issues: [
        {
          severity: "High",
          message: "package.json was not found.",
          suggestion: "Select the project root folder.",
        },
      ],
      message: "Build configuration cannot be verified.",
    };
  }

  let packageData;

  try {
    packageData = JSON.parse(packageContent);
  } catch {
    return {
      success: false,
      status: "Failed",
      framework: "Unknown",
      buildCommand: null,
      scripts: {},
      checks: [],
      issues: [
        {
          severity: "High",
          message: "package.json contains invalid JSON.",
          suggestion: "Correct the JSON syntax.",
        },
      ],
      message: "Invalid package configuration.",
    };
  }

  // ==========================================
  // READ PROJECT CONFIGURATION
  // ==========================================

  const dependencies = {
    ...(packageData.dependencies || {}),
    ...(packageData.devDependencies || {}),
  };

  const scripts = packageData.scripts || {};

  const framework = detectFramework(dependencies);

  // ==========================================
  // CHECK BUILD SCRIPT
  // ==========================================

  const hasBuildScript = Boolean(scripts.build);

  checks.push({
    name: "Build Script",
    status: hasBuildScript ? "Passed" : "Failed",
    message: hasBuildScript
      ? `Build script found: ${scripts.build}`
      : "No build script found in package.json.",
  });

  if (!hasBuildScript) {
    issues.push({
      severity: "High",
      message: "Build script is missing.",
      suggestion:
        "Add a suitable build script to package.json.",
    });
  }

  // ==========================================
  // CHECK FRAMEWORK CONFIGURATION
  // ==========================================

  let detectedConfig = null;

  for (const configFile of framework.configFiles || []) {
    const exists = files.some((file) => {
      const path = file.webkitRelativePath || file.name;

      return path.split("/").pop() === configFile;
    });

    if (exists) {
      detectedConfig = configFile;
      break;
    }
  }

  if (framework.configFiles?.length > 0) {
    checks.push({
      name: "Framework Configuration",
      status: detectedConfig ? "Passed" : "Warning",
      message: detectedConfig
        ? `${detectedConfig} detected.`
        : "Expected framework configuration file was not found.",
    });

    if (!detectedConfig) {
      issues.push({
        severity: "Medium",
        message: "Framework configuration file not detected.",
        suggestion:
          "Check whether the required configuration file exists.",
      });
    }
  } else {
    checks.push({
      name: "Framework Detection",
      status: framework.name === "Unknown" ? "Warning" : "Passed",
      message: `${framework.name} project detected.`,
    });
  }

  // ==========================================
  // CHECK PACKAGE LOCK FILE
  // ==========================================

  const lockFiles = [
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "bun.lock",
    "bun.lockb",
  ];

  const detectedLockFile = files.find((file) => {
    const path = file.webkitRelativePath || file.name;

    return lockFiles.includes(path.split("/").pop());
  });

  checks.push({
    name: "Dependency Lock File",
    status: detectedLockFile ? "Passed" : "Warning",
    message: detectedLockFile
      ? `${detectedLockFile.name} detected.`
      : "No dependency lock file detected.",
  });

  if (!detectedLockFile) {
    issues.push({
      severity: "Low",
      message: "Dependency lock file is missing.",
      suggestion:
        "Generate and commit a lock file using your package manager.",
    });
  }

  // ==========================================
  // CHECK BUILD COMMAND
  // ==========================================

  let buildCommand = null;

  if (hasBuildScript) {
    buildCommand = "npm run build";
  }

  // ==========================================
  // GENERATE FINAL STATUS
  // ==========================================

  const hasHighIssues = issues.some(
    (issue) => issue.severity === "High"
  );

  const hasMediumIssues = issues.some(
    (issue) => issue.severity === "Medium"
  );

  const status = hasHighIssues
    ? "Needs Attention"
    : hasMediumIssues
      ? "Review Recommended"
      : "Ready for Build";

  return {
    success: true,
    status,
    framework: framework.name,
    buildCommand,
    scripts,
    checks,
    issues,
    message:
      "Build configuration analysis completed. Actual build execution has not been performed.",
    verifiedAt: new Date().toISOString(),
  };
};