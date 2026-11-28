// ==========================================
// DEPLOYMATE - UNIVERSAL TECHNOLOGY DETECTOR
// Detects Languages, Frameworks, Databases,
// Build Tools, DevOps and Project Architecture
// ==========================================

const path = require("path");

// ==========================================
// 1. LANGUAGE EXTENSION DETECTION
// ==========================================

const LANGUAGE_EXTENSIONS = {
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",

  ".ts": "TypeScript",
  ".tsx": "TypeScript",

  ".py": "Python",
  ".java": "Java",

  ".c": "C",
  ".cpp": "C++",
  ".cc": "C++",
  ".h": "C/C++",
  ".hpp": "C++",

  ".cs": "C#",
  ".php": "PHP",

  ".go": "Go",
  ".rb": "Ruby",

  ".swift": "Swift",
  ".kt": "Kotlin",
  ".kts": "Kotlin",

  ".dart": "Dart",
  ".rs": "Rust",

  ".sql": "SQL",
  ".html": "HTML",
  ".htm": "HTML",
  ".css": "CSS",
  ".scss": "SCSS",
  ".sass": "Sass",
  ".less": "Less",

  ".xml": "XML",
  ".json": "JSON",
  ".yml": "YAML",
  ".yaml": "YAML",
  ".sh": "Shell",
  ".bat": "Batch",
  ".ps1": "PowerShell",
};

// ==========================================
// 2. JAVASCRIPT FRAMEWORK DETECTION
// ==========================================

const FRAMEWORK_PACKAGES = {
  // Frontend
  react: "React",
  "react-dom": "React",
  "@angular/core": "Angular",
  vue: "Vue.js",
  next: "Next.js",
  nuxt: "Nuxt.js",
  svelte: "Svelte",
  "@sveltejs/kit": "SvelteKit",
  "react-scripts": "Create React App",

  // Backend
  express: "Express.js",
  "@nestjs/core": "NestJS",
  fastify: "Fastify",
  koa: "Koa",
  hapi: "Hapi",

  // Mobile
  "react-native": "React Native",
};

// ==========================================
// 3. DATABASE DETECTION
// ==========================================

const DATABASE_PACKAGES = {
  mysql: "MySQL",
  mysql2: "MySQL",
  pg: "PostgreSQL",
  postgres: "PostgreSQL",

  mongodb: "MongoDB",
  mongoose: "MongoDB",

  sqlite3: "SQLite",
  "better-sqlite3": "SQLite",

  sequelize: "Sequelize ORM",
  typeorm: "TypeORM",
  prisma: "Prisma ORM",
  "@prisma/client": "Prisma ORM",

  redis: "Redis",
  ioredis: "Redis",

  knex: "Knex.js",
};

// ==========================================
// 4. BUILD TOOL DETECTION
// ==========================================

const BUILD_TOOLS = {
  "package.json": "npm / Node.js",
  "package-lock.json": "npm",
  "pnpm-lock.yaml": "pnpm",
  "yarn.lock": "Yarn",

  "pom.xml": "Maven",
  "build.gradle": "Gradle",
  "build.gradle.kts": "Gradle Kotlin DSL",

  "requirements.txt": "pip",
  "pyproject.toml": "Python Project",
  pipfile: "Pipenv",

  "composer.json": "Composer",
  "cargo.toml": "Cargo",
  "go.mod": "Go Modules",

  "pubspec.yaml": "Flutter / Dart Pub",
  "cargo.lock": "Cargo",
};

// ==========================================
// 5. DEVOPS TECHNOLOGY DETECTION
// ==========================================

const detectDevOps = (filePath, fileName, devops) => {
  const normalizedPath = filePath.toLowerCase();

  if (fileName === "dockerfile") {
    devops.add("Docker");
  }

  if (
    fileName === "docker-compose.yml" ||
    fileName === "docker-compose.yaml" ||
    fileName === "compose.yml" ||
    fileName === "compose.yaml"
  ) {
    devops.add("Docker Compose");
  }

  if (normalizedPath.includes(".github/workflows/")) {
    devops.add("GitHub Actions");
  }

  if (fileName === "chart.yaml") {
    devops.add("Helm");
  }

  if (
    fileName === "jenkinsfile" ||
    normalizedPath.includes("jenkinsfile")
  ) {
    devops.add("Jenkins");
  }

  if (fileName === "terraform.tf") {
    devops.add("Terraform");
  }

  if (
    normalizedPath.includes("kubernetes/") ||
    fileName === "deployment.yaml"
  ) {
    devops.add("Kubernetes");
  }
};

// ==========================================
// 6. PACKAGE DEPENDENCY DETECTION
// ==========================================

const detectPackageTechnologies = (
  parsed,
  frameworks,
  databases,
  buildTools
) => {
  const dependencies = {
    ...(parsed.dependencies || {}),
    ...(parsed.devDependencies || {}),
    ...(parsed.peerDependencies || {}),
    ...(parsed.optionalDependencies || {}),
  };

  Object.entries(FRAMEWORK_PACKAGES).forEach(
    ([packageName, frameworkName]) => {
      if (dependencies[packageName]) {
        frameworks.add(frameworkName);
      }
    }
  );

  Object.entries(DATABASE_PACKAGES).forEach(
    ([packageName, databaseName]) => {
      if (dependencies[packageName]) {
        databases.add(databaseName);
      }
    }
  );

  if (dependencies.vite) {
    buildTools.add("Vite");
  }

  if (dependencies.webpack) {
    buildTools.add("Webpack");
  }

  if (dependencies["parcel"]) {
    buildTools.add("Parcel");
  }

  if (dependencies.typescript) {
    buildTools.add("TypeScript Compiler");
  }

  if (dependencies.tailwindcss) {
    frameworks.add("Tailwind CSS");
  }

  if (dependencies.bootstrap) {
    frameworks.add("Bootstrap");
  }
};

// ==========================================
// 7. PYTHON FRAMEWORK DETECTION
// ==========================================

const detectPythonTechnologies = (
  content,
  frameworks,
  databases
) => {
  const text = content.toLowerCase();

  if (/\bdjango\b/.test(text)) {
    frameworks.add("Django");
  }

  if (/\bflask\b/.test(text)) {
    frameworks.add("Flask");
  }

  if (/\bfastapi\b/.test(text)) {
    frameworks.add("FastAPI");
  }

  if (/\bstreamlit\b/.test(text)) {
    frameworks.add("Streamlit");
  }

  if (/\bmysqlclient\b|\bpymysql\b/.test(text)) {
    databases.add("MySQL");
  }

  if (/\bpsycopg2\b|\basyncpg\b/.test(text)) {
    databases.add("PostgreSQL");
  }

  if (/\bpymongo\b/.test(text)) {
    databases.add("MongoDB");
  }

  if (/\bsqlite\b/.test(text)) {
    databases.add("SQLite");
  }
};

// ==========================================
// 8. JAVA FRAMEWORK DETECTION
// ==========================================

const detectJavaTechnologies = (
  content,
  frameworks,
  databases
) => {
  const text = content.toLowerCase();

  if (text.includes("spring-boot")) {
    frameworks.add("Spring Boot");
  }

  if (text.includes("spring-framework")) {
    frameworks.add("Spring Framework");
  }

  if (
    text.includes("spring-boot-starter-data-jpa") ||
    text.includes("hibernate-core")
  ) {
    databases.add("JPA / Hibernate");
  }

  if (text.includes("mysql-connector")) {
    databases.add("MySQL");
  }

  if (text.includes("postgresql")) {
    databases.add("PostgreSQL");
  }

  if (text.includes("mongodb")) {
    databases.add("MongoDB");
  }
};

// ==========================================
// 9. PHP FRAMEWORK DETECTION
// ==========================================

const detectPHPTechnologies = (
  parsed,
  frameworks,
  databases
) => {
  const dependencies = {
    ...(parsed.require || {}),
    ...(parsed["require-dev"] || {}),
  };

  if (dependencies["laravel/framework"]) {
    frameworks.add("Laravel");
  }

  if (dependencies["symfony/framework-bundle"]) {
    frameworks.add("Symfony");
  }

  if (dependencies["codeigniter4/framework"]) {
    frameworks.add("CodeIgniter");
  }

  Object.keys(dependencies).forEach((dependency) => {
    if (dependency.includes("mysql")) {
      databases.add("MySQL");
    }

    if (dependency.includes("mongodb")) {
      databases.add("MongoDB");
    }
  });
};

// ==========================================
// 10. .NET TECHNOLOGY DETECTION
// ==========================================

const detectDotNetTechnologies = (
  content,
  frameworks,
  databases
) => {
  const text = content.toLowerCase();

  if (
    text.includes("microsoft.aspnetcore") ||
    text.includes("microsoft.net.sdk.web")
  ) {
    frameworks.add("ASP.NET Core");
  }

  if (text.includes("entityframeworkcore")) {
    frameworks.add("Entity Framework Core");
  }

  if (text.includes("mysql")) {
    databases.add("MySQL");
  }

  if (text.includes("npgsql")) {
    databases.add("PostgreSQL");
  }

  if (text.includes("mongodb")) {
    databases.add("MongoDB");
  }
};

// ==========================================
// 11. NORMALIZE FILE INFORMATION
// ==========================================

const normalizeFile = (file) => {
  const filePath = String(
    file.path || file.webkitRelativePath || file.name || ""
  ).replace(/\\/g, "/");

  return {
    path: filePath,
    name: path.posix.basename(filePath).toLowerCase(),
    extension: path.posix.extname(filePath).toLowerCase(),
    content:
      typeof file.content === "string"
        ? file.content
        : "",
  };
};

// ==========================================
// 12. MAIN TECHNOLOGY DETECTOR
// ==========================================

const detectTechnologies = (files = []) => {
  const languages = new Set();
  const frameworks = new Set();
  const databases = new Set();
  const buildTools = new Set();
  const devops = new Set();

  const detectedFiles = [];

  let hasHTML = false;
  let hasCSS = false;
  let hasJavaScript = false;

  let hasBackendSource = false;
  let hasFrontendSource = false;

  let packageJsonCount = 0;

  // ------------------------------------------
  // PROCESS PROJECT FILES
  // ------------------------------------------

  for (const originalFile of files) {
    const file = normalizeFile(originalFile);

    if (!file.path) continue;

    const {
      path: filePath,
      name: fileName,
      extension,
      content,
    } = file;

    detectedFiles.push(filePath);

    // ----------------------------------------
    // LANGUAGE DETECTION
    // ----------------------------------------

    if (LANGUAGE_EXTENSIONS[extension]) {
      languages.add(LANGUAGE_EXTENSIONS[extension]);
    }

    if (extension === ".html" || extension === ".htm") {
      hasHTML = true;
      hasFrontendSource = true;
    }

    if (
      [".css", ".scss", ".sass", ".less"].includes(extension)
    ) {
      hasCSS = true;
      hasFrontendSource = true;
    }

    if (
      [".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"].includes(
        extension
      )
    ) {
      hasJavaScript = true;
    }

    if (
      [".php", ".java", ".py", ".go", ".cs", ".rb"].includes(
        extension
      )
    ) {
      hasBackendSource = true;
    }

    // ----------------------------------------
    // BUILD TOOL DETECTION
    // ----------------------------------------

    if (BUILD_TOOLS[fileName]) {
      buildTools.add(BUILD_TOOLS[fileName]);
    }

    // ----------------------------------------
    // DEVOPS DETECTION
    // ----------------------------------------

    detectDevOps(filePath, fileName, devops);

    // ----------------------------------------
    // PACKAGE.JSON
    // ----------------------------------------

    if (fileName === "package.json") {
      packageJsonCount++;

      if (content) {
        try {
          const parsed = JSON.parse(content);

          detectPackageTechnologies(
            parsed,
            frameworks,
            databases,
            buildTools
          );
        } catch (error) {
          console.warn(
            "Invalid package.json:",
            error.message
          );
        }
      }
    }

    // ----------------------------------------
    // PYTHON DEPENDENCIES
    // ----------------------------------------

    if (
      ["requirements.txt", "pyproject.toml", "pipfile"].includes(
        fileName
      ) &&
      content
    ) {
      detectPythonTechnologies(
        content,
        frameworks,
        databases
      );
    }

    // ----------------------------------------
    // JAVA DEPENDENCIES
    // ----------------------------------------

    if (
      ["pom.xml", "build.gradle", "build.gradle.kts"].includes(
        fileName
      ) &&
      content
    ) {
      detectJavaTechnologies(
        content,
        frameworks,
        databases
      );
    }

    // ----------------------------------------
    // PHP DEPENDENCIES
    // ----------------------------------------

    if (fileName === "composer.json" && content) {
      try {
        const parsed = JSON.parse(content);

        detectPHPTechnologies(
          parsed,
          frameworks,
          databases
        );
      } catch (error) {
        console.warn(
          "Invalid composer.json:",
          error.message
        );
      }
    }

    // ----------------------------------------
    // .NET PROJECT FILES
    // ----------------------------------------

    if (extension === ".csproj" && content) {
      detectDotNetTechnologies(
        content,
        frameworks,
        databases
      );
    }

    // ----------------------------------------
    // FLUTTER DETECTION
    // ----------------------------------------

    if (fileName === "pubspec.yaml" && content) {
      if (content.includes("flutter:")) {
        frameworks.add("Flutter");
      }
    }

    // ----------------------------------------
    // DATABASE CONFIGURATION DETECTION
    // ----------------------------------------

    if (
      ["application.properties", "application.yml",
       "application.yaml"].includes(fileName) &&
      content
    ) {
      const text = content.toLowerCase();

      if (text.includes("jdbc:mysql")) {
        databases.add("MySQL");
      }

      if (text.includes("jdbc:postgresql")) {
        databases.add("PostgreSQL");
      }

      if (text.includes("jdbc:sqlite")) {
        databases.add("SQLite");
      }

      if (text.includes("mongodb://")) {
        databases.add("MongoDB");
      }
    }
  }

  // ==========================================
  // 13. VANILLA FRONTEND DETECTION
  // ==========================================

  const hasFrontendFramework = [
    "React",
    "Angular",
    "Vue.js",
    "Next.js",
    "Nuxt.js",
    "Svelte",
    "SvelteKit",
  ].some((framework) => frameworks.has(framework));

  if (
    (hasHTML || hasCSS || hasJavaScript) &&
    !hasFrontendFramework
  ) {
    frameworks.add("Vanilla JavaScript (No Framework)");
  }

  // ==========================================
  // 14. DETERMINE PROJECT ARCHITECTURE
  // ==========================================

  const frontendFrameworks = [
    "React",
    "Angular",
    "Vue.js",
    "Next.js",
    "Nuxt.js",
    "Svelte",
    "SvelteKit",
    "Create React App",
  ];

  const backendFrameworks = [
    "Express.js",
    "NestJS",
    "Fastify",
    "Koa",
    "Hapi",
    "Django",
    "Flask",
    "FastAPI",
    "Laravel",
    "Symfony",
    "CodeIgniter",
    "Spring Boot",
    "Spring Framework",
    "ASP.NET Core",
  ];

  const mobileFrameworks = [
    "React Native",
    "Flutter",
  ];

  const hasFrontendFrameworkDetected =
    frontendFrameworks.some((item) =>
      frameworks.has(item)
    );

  const hasBackendFrameworkDetected =
    backendFrameworks.some((item) =>
      frameworks.has(item)
    );

  const hasMobileFramework =
    mobileFrameworks.some((item) =>
      frameworks.has(item)
    );

  const hasFrontend =
    hasFrontendSource ||
    hasFrontendFrameworkDetected;

  const hasBackend =
    hasBackendFrameworkDetected ||
    (languages.has("PHP") && hasBackendSource) ||
    (languages.has("Python") && hasBackendSource) ||
    (languages.has("Java") && hasBackendSource) ||
    (languages.has("C#") && hasBackendSource);

  let projectType = "General Software Project";

  if (hasMobileFramework) {
    projectType = "Mobile Application";
  } else if (hasFrontend && hasBackend) {
    projectType = "Full-Stack Web Application";
  } else if (hasFrontend) {
    projectType = "Frontend Web Application";
  } else if (hasBackend) {
    projectType = "Backend Application";
  }

  // ==========================================
  // 15. ANALYSIS COVERAGE
  // ==========================================

  const hasKnownTechnology =
    languages.size > 0 ||
    frameworks.size > 0 ||
    buildTools.size > 0 ||
    databases.size > 0;

  const coverage = hasKnownTechnology
    ? "Technology Identified"
    : "Generic Analysis Only";

  // ==========================================
  // 16. RETURN RESULTS
  // ==========================================

  return {
    projectType,

    languages: [...languages],

    frameworks: [...frameworks],

    databases: [...databases],

    buildTools: [...buildTools],

    devops: [...devops],

    totalFiles: detectedFiles.length,

    packageJsonCount,

    coverage,

    analysisCapabilities: {
      technologyDetection: true,
      frontendDetected: hasFrontend,
      backendDetected: hasBackend,
      mobileDetected: hasMobileFramework,
      vanillaFrontendSupported: true,
    },

    detectedAt: new Date().toISOString(),
  };
};

// ==========================================
// 17. EXPORT
// ==========================================

module.exports = {
  detectTechnologies,
};