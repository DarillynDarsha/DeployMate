// ==========================================
// DEPLOYMATE - DEPLOYMENT READINESS CHECKER
// Reuses Configuration Scanner Results
// ==========================================

// ==========================================
// EXCLUDED DIRECTORIES
// ==========================================

const EXCLUDED_DIRECTORIES = [
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  "target",
  "vendor",
  ".next",
  ".nuxt",
  ".vite",
  ".cache",
  ".turbo",
  ".output",
];

// ==========================================
// FILE HELPERS
// ==========================================

const getFilePath = (file) =>
  (
    file.webkitRelativePath ||
    file.relativePath ||
    file.name ||
    ""
  ).replace(/\\/g, "/");

const isExcludedFile = (file) => {
  const parts = getFilePath(file).toLowerCase().split("/");
  return parts.some((part) =>
    EXCLUDED_DIRECTORIES.includes(part)
  );
};

const findRootFile = (files, fileName) => {
  return files.find((file) => {
    const path = getFilePath(file).toLowerCase();

    // Deployment configuration is checked at project root.
    return path === fileName.toLowerCase();
  });
};

const readFileContent = async (file) => {
  try {
    return await file.text();
  } catch {
    return "";
  }
};

// ==========================================
// RESULT BUILDER
// ==========================================

const createCheck = (
  id,
  title,
  status,
  message,
  suggestion = null,
  file = null
) => ({
  id,
  title,
  status,
  message,
  suggestion,
  file,
});

// ==========================================
// 1. DEPLOYMENT CONFIGURATION
// ==========================================

const checkDeploymentConfiguration = (files) => {
  const deploymentFiles = [
    "vercel.json",
    "netlify.toml",
    "Dockerfile",
    "render.yaml",
    "railway.json",
    "railway.toml",
  ];

  const detectedFiles = deploymentFiles.filter((name) =>
    findRootFile(files, name)
  );

  if (detectedFiles.length > 0) {
    return createCheck(
      "deployment-config",
      "Deployment Configuration",
      "Passed",
      `Deployment configuration detected: ${detectedFiles.join(", ")}.`,
      null,
      detectedFiles.join(", ")
    );
  }

  return createCheck(
    "deployment-config",
    "Deployment Configuration",
    "Warning",
    "No supported deployment configuration file was found.",
    "Add a deployment configuration file if your hosting platform requires one."
  );
};

// ==========================================
// 2. PRODUCTION BUILD SCRIPT
// ==========================================

const checkProductionBuild = async (files) => {
  const packageFile = findRootFile(files, "package.json");

  if (!packageFile) {
    return createCheck(
      "production-build",
      "Production Build Setup",
      "Not Checked",
      "Root-level package.json was not found.",
      "Verify the project's build configuration."
    );
  }

  try {
    const content = await readFileContent(packageFile);
    const packageData = JSON.parse(content);

    const scripts = packageData.scripts || {};

    if (scripts.build) {
      return createCheck(
        "production-build",
        "Production Build Setup",
        "Passed",
        `Production build script detected: ${scripts.build}`,
        "Build script configuration was detected. Actual build execution has not been performed.",
        getFilePath(packageFile)
      );
    }

    return createCheck(
      "production-build",
      "Production Build Setup",
      "Warning",
      "No production build script was found in package.json.",
      "Add an appropriate build script to package.json.",
      getFilePath(packageFile)
    );
  } catch {
    return createCheck(
      "production-build",
      "Production Build Setup",
      "Warning",
      "Unable to read or parse package.json.",
      "Check whether package.json contains valid JSON.",
      getFilePath(packageFile)
    );
  }
};

// ==========================================
// 3. PROJECT MANIFEST CHECK
// ==========================================

const checkProjectManifest = (files) => {
  const packageFile = findRootFile(files, "package.json");

  if (packageFile) {
    return createCheck(
      "project-manifest",
      "Project Manifest",
      "Passed",
      "Root-level package.json was found.",
      null,
      getFilePath(packageFile)
    );
  }

  const pomFile = findRootFile(files, "pom.xml");

  if (pomFile) {
    return createCheck(
      "project-manifest",
      "Project Manifest",
      "Passed",
      "Maven project manifest was found.",
      null,
      getFilePath(pomFile)
    );
  }

  const gradleFile = files.find((file) => {
    const path = getFilePath(file).toLowerCase();

    return (
      path === "build.gradle" ||
      path === "build.gradle.kts"
    );
  });

  if (gradleFile) {
    return createCheck(
      "project-manifest",
      "Project Manifest",
      "Passed",
      "Gradle project manifest was found.",
      null,
      getFilePath(gradleFile)
    );
  }

  return createCheck(
    "project-manifest",
    "Project Manifest",
    "Warning",
    "No supported root-level project manifest was found.",
    "Verify that the selected folder contains the project build files."
  );
};

// ==========================================
// 4. LOCK FILE CHECK
// ==========================================

const checkDependencyLockFile = (files) => {
  const lockFiles = [
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "bun.lock",
    "bun.lockb",
  ];

  const detected = lockFiles.find((name) =>
    findRootFile(files, name)
  );

  if (detected) {
    return createCheck(
      "dependency-lock",
      "Dependency Lock File",
      "Passed",
      `Dependency lock file detected: ${detected}.`,
      null,
      detected
    );
  }

  const packageFile = findRootFile(files, "package.json");

  if (!packageFile) {
    return createCheck(
      "dependency-lock",
      "Dependency Lock File",
      "Not Checked",
      "JavaScript dependency lock file check is not applicable because package.json was not found."
    );
  }

  return createCheck(
    "dependency-lock",
    "Dependency Lock File",
    "Warning",
    "No supported dependency lock file was found.",
    "Generate and commit a lock file using your package manager."
  );
};

// ==========================================
// 5. CONFIGURATION RESULT MAPPING
// ==========================================

const mapConfigurationResults = (configurationResults) => {
  if (
    !configurationResults ||
    !Array.isArray(configurationResults.checks)
  ) {
    return [];
  }

  return configurationResults.checks.map((check) => ({
    ...check,
    id: `configuration-${check.id}`,
    title: `${check.title} (Configuration)`,
  }));
};

// ==========================================
// SUMMARY GENERATOR
// ==========================================

const generateSummary = (checks) => {
  const passed = checks.filter(
    (check) => check.status === "Passed"
  ).length;

  const warnings = checks.filter(
    (check) => check.status === "Warning"
  ).length;

  const notChecked = checks.filter(
    (check) => check.status === "Not Checked"
  ).length;

  return {
    totalChecks: checks.length,
    passed,
    warnings,
    notChecked,
  };
};

// ==========================================
// MAIN DEPLOYMENT READINESS CHECKER
// ==========================================

export const checkDeploymentReadiness = async (
  projectFiles = [],
  configurationResults = null
) => {
  try {
    const files = projectFiles.filter(
      (file) => !isExcludedFile(file)
    );

    if (files.length === 0) {
      throw new Error(
        "No accessible project files were found."
      );
    }

    // Reuse Configuration Check results.
    // Do not independently repeat environment/API checks.
    const configurationChecks =
      mapConfigurationResults(configurationResults);

    // Run deployment-specific checks.
    const deploymentChecks = await Promise.all([
      Promise.resolve(checkProjectManifest(files)),
      Promise.resolve(checkDeploymentConfiguration(files)),
      checkProductionBuild(files),
      Promise.resolve(checkDependencyLockFile(files)),
    ]);

    const checks = [
      ...configurationChecks,
      ...deploymentChecks,
    ];

    const summary = generateSummary(checks);

    const status =
      summary.warnings > 0
        ? "Review Recommended"
        : summary.notChecked > 0
          ? "Review Recommended"
          : "Ready for Deployment";

    return {
      success: true,
      status,
      summary,
      checks,
      scannedFiles: files.length,
      configurationReused: configurationChecks.length > 0,
      checkedAt: new Date().toISOString(),
      note:
        "This assessment checks project configuration. It does not execute the production build or deploy the application.",
    };
  } catch (error) {
    console.error(
      "Deployment Readiness Error:",
      error
    );

    throw error;
  }
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default checkDeploymentReadiness;