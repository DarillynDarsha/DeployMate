// ==========================================
// DEPLOYMATE - CONFIGURATION SCANNER
// Environment, Database, Backend & API Checks
// ==========================================

// ==========================================
// IGNORED DIRECTORIES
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
  ".vercel",
  ".output",
  "test-results",
];

// ==========================================
// SUPPORTED FILE EXTENSIONS
// ==========================================

const SUPPORTED_EXTENSIONS = [
  ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs", ".json",
  ".java", ".properties",
  ".yml", ".yaml", ".xml",
  ".gradle", ".kts",
];

// Files without conventional extensions
const SPECIAL_SUPPORTED_FILES = [
  ".env",
  ".env.local",
  ".env.development",
  ".env.production",
  ".env.example",
  ".env.sample",
];

// ==========================================
// FILE HELPERS
// ==========================================

const getFilePath = (file) => {
  return (
    file.webkitRelativePath ||
    file.relativePath ||
    file.name ||
    ""
  ).replace(/\\/g, "/");
};

const getFileName = (file) => {
  return getFilePath(file).toLowerCase().split("/").pop();
};

const isExcludedFile = (filePath) => {
  const parts = filePath.toLowerCase().split("/");

  return parts.some((part) =>
    EXCLUDED_DIRECTORIES.includes(part)
  );
};

const isSupportedFile = (filePath) => {
  const lowerPath = filePath.toLowerCase();
  const fileName = lowerPath.split("/").pop();

  return (
    SPECIAL_SUPPORTED_FILES.includes(fileName) ||
    SUPPORTED_EXTENSIONS.some((extension) =>
      lowerPath.endsWith(extension)
    )
  );
};

const readFileContent = async (file) => {
  try {
    return await file.text();
  } catch (error) {
    console.warn(`Unable to read file: ${getFilePath(file)}`);
    return "";
  }
};

const findFiles = (files, fileNames) => {
  return files.filter((file) =>
    fileNames.includes(getFileName(file))
  );
};

// ==========================================
// RESULT BUILDER
// ==========================================

const createCheck = ({
  id,
  title,
  status,
  message,
  file = null,
  line = null,
  suggestion = null,
}) => ({
  id,
  title,
  status,
  message,
  file,
  line,
  suggestion,
});

// ==========================================
// 1. ENVIRONMENT VARIABLES CHECK
// ==========================================

const checkEnvironmentConfiguration = async (files) => {
  const envFiles = files.filter((file) => {
    const name = getFileName(file);

    return (
      name === ".env" ||
      name.startsWith(".env.")
    );
  });

  const actualEnvFiles = envFiles.filter((file) => {
    const name = getFileName(file);

    return [
      ".env",
      ".env.local",
      ".env.development",
      ".env.production",
    ].includes(name);
  });

  const templateFiles = envFiles.filter((file) => {
    const name = getFileName(file);

    return [
      ".env.example",
      ".env.sample",
    ].includes(name);
  });

  if (actualEnvFiles.length > 0) {
    return createCheck({
      id: "environment",
      title: "Environment Variables",
      status: "Passed",
      message: `Found ${actualEnvFiles.length} environment configuration file(s).`,
      file: getFilePath(actualEnvFiles[0]),
      suggestion:
        "Ensure sensitive environment values are excluded from version control and configured securely in production.",
    });
  }

  if (templateFiles.length > 0) {
    return createCheck({
      id: "environment",
      title: "Environment Variables",
      status: "Warning",
      message:
        "Environment template found, but no local environment file was detected. Production variables may be configured separately.",
      file: getFilePath(templateFiles[0]),
      suggestion:
        "Create a local environment file when required and configure production variables securely in your hosting platform.",
    });
  }

  return createCheck({
    id: "environment",
    title: "Environment Variables",
    status: "Warning",
    message:
      "No local environment file or template was found. This does not confirm that deployment environment variables are missing.",
    suggestion:
      "Verify that required environment variables are configured locally or in your deployment platform.",
  });
};

// ==========================================
// 2. DATABASE CONFIGURATION CHECK
// ==========================================

const checkDatabaseConfiguration = async (files) => {
  const databaseConfigNames = [
    "application.properties",
    "application.yml",
    "application.yaml",
  ];

  const databaseFiles = findFiles(
    files,
    databaseConfigNames
  );

  // ------------------------------------------
  // Spring Boot Properties / YAML Detection
  // ------------------------------------------

  for (const file of databaseFiles) {
    const content = await readFileContent(file);

    if (!content) continue;

    const hasDatasource =
      /spring\s*\.?\s*datasource\s*[:.]?/i.test(content);

    const hasJdbcUrl =
      /spring\.datasource\.url\s*=/i.test(content) ||
      /(?:^|\n)\s*url\s*:\s*jdbc:/im.test(content);

    const hasDatasourceUrl =
      /datasource\s*:\s*(?:\r?\n[\s\S]{0,500}?)?url\s*:\s*jdbc:/i.test(content);

    const hasUrl = hasJdbcUrl || hasDatasourceUrl;

    const hasDatabaseEvidence =
      hasDatasource ||
      /jdbc:(mysql|postgresql|mariadb|h2|oracle):/i.test(content);

    if (hasDatabaseEvidence) {
      return createCheck({
        id: "database",
        title: "Database Configuration",
        status: hasUrl ? "Passed" : "Warning",
        message: hasUrl
          ? "Database datasource URL configuration was detected."
          : "Database datasource settings were found, but a valid datasource URL could not be confirmed.",
        file: getFilePath(file),
        suggestion: hasUrl
          ? "Verify that database credentials are securely configured and the database is reachable."
          : "Verify the datasource URL and database connection settings.",
      });
    }
  }

  // ------------------------------------------
  // Node.js Database Dependency Detection
  // ------------------------------------------

  const packageFiles = findFiles(files, ["package.json"]);

  for (const file of packageFiles) {
    const content = await readFileContent(file);

    try {
      const packageData = JSON.parse(content);

      const dependencies = {
        ...packageData.dependencies,
        ...packageData.devDependencies,
      };

      const databasePackages = [
        "mysql",
        "mysql2",
        "pg",
        "mongoose",
        "mongodb",
        "sequelize",
        "typeorm",
        "prisma",
        "@prisma/client",
      ];

      const detectedDatabase = databasePackages.some(
        (dependency) => dependencies[dependency]
      );

      if (detectedDatabase) {
        return createCheck({
          id: "database",
          title: "Database Configuration",
          status: "Not Checked",
          message:
            "Database-related dependency detected, but an active database connection configuration could not be verified.",
          file: getFilePath(file),
          suggestion:
            "Verify database connection settings and ensure credentials are configured securely.",
        });
      }
    } catch (error) {
      console.warn("Unable to parse package.json:", error);
    }
  }

  return createCheck({
    id: "database",
    title: "Database Configuration",
    status: "Not Checked",
    message:
      "No supported database configuration was detected in the selected project files.",
    suggestion:
      "If this project uses a database, verify its datasource URL and connection settings.",
  });
};

// ==========================================
// 3. BACKEND CONFIGURATION CHECK
// ==========================================

const checkBackendConfiguration = async (files) => {
  const pomFiles = findFiles(files, ["pom.xml"]);

  const gradleFiles = findFiles(files, [
    "build.gradle",
    "build.gradle.kts",
  ]);

  const packageFiles = findFiles(files, ["package.json"]);

  // ------------------------------------------
  // Spring Boot / Maven Detection
  // ------------------------------------------

  for (const file of pomFiles) {
    const content = await readFileContent(file);

    if (/spring-boot-starter|spring-boot-maven-plugin/i.test(content)) {
      return createCheck({
        id: "backend",
        title: "Backend Configuration",
        status: "Passed",
        message:
          "Spring Boot backend configuration was detected.",
        file: getFilePath(file),
      });
    }
  }

  // ------------------------------------------
  // Spring Boot / Gradle Detection
  // ------------------------------------------

  for (const file of gradleFiles) {
    const content = await readFileContent(file);

    if (
      /spring-boot|org\.springframework\.boot/i.test(content)
    ) {
      return createCheck({
        id: "backend",
        title: "Backend Configuration",
        status: "Passed",
        message:
          "Spring Boot Gradle configuration was detected.",
        file: getFilePath(file),
      });
    }
  }

  // ------------------------------------------
  // Node.js Backend Detection
  // ------------------------------------------

  for (const file of packageFiles) {
    const content = await readFileContent(file);

    try {
      const packageData = JSON.parse(content);

      const dependencies = {
        ...packageData.dependencies,
        ...packageData.devDependencies,
      };

      const backendFrameworks = [
        "express",
        "@nestjs/core",
        "koa",
        "fastify",
      ];

      const detectedFramework = backendFrameworks.find(
        (framework) => dependencies[framework]
      );

      if (detectedFramework) {
        return createCheck({
          id: "backend",
          title: "Backend Configuration",
          status: "Passed",
          message: `Backend framework detected: ${detectedFramework}.`,
          file: getFilePath(file),
        });
      }
    } catch (error) {
      console.warn("Unable to parse package.json:", error);
    }
  }

  // ------------------------------------------
  // Spring Boot Java Source Fallback
  // ------------------------------------------

  const javaFiles = files.filter((file) =>
    getFilePath(file).toLowerCase().endsWith(".java")
  );

  for (const file of javaFiles) {
    const content = await readFileContent(file);

    const hasSpringBackend =
      /org\.springframework\.boot|@SpringBootApplication|@RestController|@Controller/i.test(
        content
      );

    if (hasSpringBackend) {
      return createCheck({
        id: "backend",
        title: "Backend Configuration",
        status: "Passed",
        message:
          "Spring Boot backend source code was detected.",
        file: getFilePath(file),
        suggestion:
          "Verify that the backend build configuration and required dependencies are available.",
      });
    }
  }

  return createCheck({
    id: "backend",
    title: "Backend Configuration",
    status: "Not Checked",
    message:
      "No supported backend framework or build configuration was detected.",
    suggestion:
      "If this project includes a backend, verify its source files and build configuration.",
  });
};

// ==========================================
// 4. API ENDPOINT CONFIGURATION CHECK
// ==========================================

const checkAPIConfiguration = async (files) => {
  const sourceFiles = files.filter((file) => {
    const path = getFilePath(file).toLowerCase();

    return (
      /\.(js|jsx|ts|tsx|mjs|cjs)$/.test(path) &&
      !isExcludedFile(path)
    );
  });

  let localhostReference = null;
  let apiConfigurationFound = false;

  for (const file of sourceFiles) {
    const content = await readFileContent(file);

    if (!content) continue;

    const lines = content.split(/\r?\n/);

    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];

      const localhostMatch = line.match(
        /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/i
      );

      if (localhostMatch && !localhostReference) {
        localhostReference = {
          file: getFilePath(file),
          line: index + 1,
          value: localhostMatch[0],
        };
      }

      if (
        /axios\.create|baseURL|baseUrl|VITE_API_URL|REACT_APP_API_URL|NEXT_PUBLIC_API_URL|fetch\s*\(/i.test(
          line
        )
      ) {
        apiConfigurationFound = true;
      }
    }
  }

  if (localhostReference) {
    return createCheck({
      id: "api",
      title: "API Endpoint Configuration",
      status: "Warning",
      message:
        `A hardcoded local API address was detected: ${localhostReference.value}`,
      file: localhostReference.file,
      line: localhostReference.line,
      suggestion:
        "Use an environment variable for the API base URL so production deployment does not depend on localhost.",
    });
  }

  if (apiConfigurationFound) {
    return createCheck({
      id: "api",
      title: "API Endpoint Configuration",
      status: "Passed",
      message:
        "API-related configuration or endpoint usage was detected. No hardcoded localhost URL was found.",
    });
  }

  return createCheck({
    id: "api",
    title: "API Endpoint Configuration",
    status: "Not Checked",
    message:
      "No identifiable API endpoint configuration was found in the supported source files.",
    suggestion:
      "If the project communicates with an API, verify its endpoint and environment configuration.",
  });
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
// MAIN CONFIGURATION SCANNER
// ==========================================

export const scanProjectConfiguration = async (
  projectFiles = [],
  projectStack = []
) => {
  try {
    const files = projectFiles.filter((file) => {
      const path = getFilePath(file);

      return (
        path &&
        !isExcludedFile(path) &&
        isSupportedFile(path)
      );
    });

    if (files.length === 0) {
      throw new Error(
        "No supported project files were found for configuration analysis."
      );
    }

    const checks = await Promise.all([
      checkEnvironmentConfiguration(files),
      checkDatabaseConfiguration(files),
      checkBackendConfiguration(files),
      checkAPIConfiguration(files),
    ]);

    return {
      success: true,
      summary: generateSummary(checks),
      stack: Array.isArray(projectStack)
        ? projectStack
        : [],
      checks,
      scannedFiles: files.length,
      checkedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Configuration Scanner Error:", error);
    throw error;
  }
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default scanProjectConfiguration;
