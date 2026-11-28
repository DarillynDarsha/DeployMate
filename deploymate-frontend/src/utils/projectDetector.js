// ==========================================
// DEPLOYMATE - UNIVERSAL PROJECT DETECTOR
// Detects languages, frameworks, IDEs,
// databases, build tools and technologies.
// ==========================================

// ==========================================
// 1. FILE CONTENT READER
// ==========================================

const getFilePath = (file) =>
  (file.webkitRelativePath || file.name || "").replace(/\\/g, "/");

const getFileName = (file) =>
  getFilePath(file).split("/").pop().toLowerCase();

const findFile = (files, fileName) =>
  files.find((file) => getFileName(file) === fileName.toLowerCase());

const readFile = async (files, fileName) => {
  const file = findFile(files, fileName);
  if (!file) return "";

  try {
    return await file.text();
  } catch {
    return "";
  }
};

const hasFile = (files, fileName) =>
  files.some((file) => getFileName(file) === fileName.toLowerCase());

const hasPath = (files, path) =>
  files.some((file) =>
    getFilePath(file).toLowerCase().includes(path.toLowerCase())
  );

// ==========================================
// 2. PROGRAMMING LANGUAGE DETECTION
// ==========================================

const languageExtensions = {
  JavaScript: [".js", ".jsx", ".mjs", ".cjs"],
  TypeScript: [".ts", ".tsx"],
  Python: [".py"],
  Java: [".java"],
  PHP: [".php"],
  "C#": [".cs"],
  "C++": [".cpp", ".cc", ".hpp"],
  C: [".c", ".h"],
  Go: [".go"],
  Ruby: [".rb"],
  Kotlin: [".kt", ".kts"],
  Swift: [".swift"],
  Dart: [".dart"],
  Rust: [".rs"],
  HTML: [".html", ".htm"],
  CSS: [".css", ".scss", ".sass"],
};

const detectLanguages = (files) => {
  const detected = [];

  Object.entries(languageExtensions).forEach(([language, extensions]) => {
    const matches = files.some((file) => {
      const name = getFileName(file);
      return extensions.some((extension) => name.endsWith(extension));
    });

    if (matches) detected.push(language);
  });

  return detected;
};

// ==========================================
// 3. FRAMEWORK DETECTION
// ==========================================

const detectFrameworks = async (files) => {
  const frameworks = [];
  const technologies = [];

  const packageJson = await readFile(files, "package.json");
  const requirements = await readFile(files, "requirements.txt");
  const pyproject = await readFile(files, "pyproject.toml");
  const composer = await readFile(files, "composer.json");
  const pom = await readFile(files, "pom.xml");
  const gradle = await readFile(files, "build.gradle");
  const csproj = files.find((file) =>
    getFileName(file).endsWith(".csproj")
  );

  let dependencies = {};

  try {
    const parsed = JSON.parse(packageJson);
    dependencies = {
      ...parsed.dependencies,
      ...parsed.devDependencies,
    };
  } catch {
    // package.json may be missing or invalid
  }

  const addFramework = (name) => {
    if (!frameworks.includes(name)) frameworks.push(name);
  };

  const addTechnology = (name) => {
    if (!technologies.includes(name)) technologies.push(name);
  };

  // JavaScript frameworks
  if (dependencies.next) addFramework("Next.js");
  else if (dependencies["@angular/core"]) addFramework("Angular");
  else if (dependencies.vue) addFramework("Vue.js");
  else if (dependencies.svelte || dependencies["@sveltejs/kit"])
    addFramework("Svelte");

  if (dependencies.react) addFramework("React");
  if (dependencies.vite) addTechnology("Vite");
  if (dependencies.express) addFramework("Express.js");
  if (dependencies["@nestjs/core"]) addFramework("NestJS");
  if (dependencies.fastify) addFramework("Fastify");

  // CSS and UI technologies
  if (dependencies.bootstrap || hasPath(files, "bootstrap"))
    addTechnology("Bootstrap");

  if (dependencies.tailwindcss) addTechnology("Tailwind CSS");
  if (dependencies.sass) addTechnology("Sass");

  // JavaScript databases and ORMs
  if (dependencies.mysql || dependencies.mysql2)
    addTechnology("MySQL");

  if (dependencies.pg) addTechnology("PostgreSQL");
  if (dependencies.mongodb || dependencies.mongoose)
    addTechnology("MongoDB");

  if (dependencies.prisma || dependencies["@prisma/client"])
    addTechnology("Prisma");

  // Python frameworks
  const pythonContent = `${requirements}\n${pyproject}`.toLowerCase();

  if (pythonContent.includes("django")) addFramework("Django");
  if (pythonContent.includes("flask")) addFramework("Flask");
  if (pythonContent.includes("fastapi")) addFramework("FastAPI");
  if (pythonContent.includes("streamlit")) addFramework("Streamlit");
  if (pythonContent.includes("gradio")) addFramework("Gradio");

  if (pythonContent.includes("mysql")) addTechnology("MySQL");
  if (pythonContent.includes("psycopg")) addTechnology("PostgreSQL");
  if (pythonContent.includes("pymongo")) addTechnology("MongoDB");

  // Java frameworks
  const javaContent = `${pom}\n${gradle}`.toLowerCase();

  if (javaContent.includes("spring-boot"))
    addFramework("Spring Boot");

  if (javaContent.includes("spring-web"))
    addFramework("Spring MVC");

  if (
    javaContent.includes("jakarta.servlet") ||
    javaContent.includes("javax.servlet") ||
    hasFile(files, "web.xml")
  ) {
    addFramework("Java Servlets / JSP");
  }

  if (javaContent.includes("mysql"))
    addTechnology("MySQL");

  if (javaContent.includes("postgresql"))
    addTechnology("PostgreSQL");

  if (javaContent.includes("mongodb"))
    addTechnology("MongoDB");

  // PHP frameworks
  const phpContent = composer.toLowerCase();

  if (phpContent.includes("laravel"))
    addFramework("Laravel");

  if (phpContent.includes("symfony"))
    addFramework("Symfony");

  if (phpContent.includes("slim/slim"))
    addFramework("Slim PHP");

  // .NET
  if (csproj) {
    const content = (await csproj.text()).toLowerCase();

    if (content.includes("microsoft.aspnetcore"))
      addFramework("ASP.NET Core");
    else
      addFramework(".NET Application");

    if (content.includes("entityframework"))
      addTechnology("Entity Framework");
  }

  // Go
  if (hasFile(files, "go.mod")) {
    const content = (await readFile(files, "go.mod")).toLowerCase();

    if (content.includes("gin-gonic/gin")) addFramework("Gin");
    if (content.includes("labstack/echo")) addFramework("Echo");
    if (content.includes("gofiber/fiber")) addFramework("Fiber");
  }

  // Ruby
  const gemfile = await readFile(files, "Gemfile");

  if (gemfile.toLowerCase().includes("rails"))
    addFramework("Ruby on Rails");

  // Static web project
  if (
    frameworks.length === 0 &&
    (hasFile(files, "index.html") || hasFile(files, "index.htm"))
  ) {
    addFramework("HTML / CSS / JavaScript");
  }

  return { frameworks, technologies };
};

// ==========================================
// 4. IDE DETECTION
// ==========================================

const detectIDEs = (files) => {
  const ides = [];

  if (
    hasFile(files, ".project") ||
    hasFile(files, ".classpath") ||
    hasPath(files, ".settings/")
  ) {
    ides.push("Eclipse");
  }

  if (hasPath(files, ".vscode/"))
    ides.push("Visual Studio Code");

  if (
    hasPath(files, ".idea/") ||
    files.some((file) => getFileName(file).endsWith(".iml"))
  ) {
    ides.push("IntelliJ IDEA / JetBrains IDE");
  }

  if (
    hasFile(files, "pyvenv.cfg") ||
    hasPath(files, ".idea/")
  ) {
    // PyCharm shares IntelliJ project metadata.
    // Confirming PyCharm requires additional evidence.
  }

  if (
    files.some((file) => getFileName(file).endsWith(".sln")) ||
    files.some((file) => getFileName(file).endsWith(".csproj"))
  ) {
    ides.push("Visual Studio compatible");
  }

  if (hasPath(files, ".metadata/"))
    ides.push("Eclipse Workspace");

  if (hasFile(files, "pubspec.yaml"))
    ides.push("Flutter-compatible IDE");

  return ides.length ? ides : ["IDE not identifiable from project files"];
};

// ==========================================
// 5. BUILD TOOL DETECTION
// ==========================================

const detectBuildTools = (files) => {
  const tools = [];

  if (hasFile(files, "package.json")) tools.push("npm / Node.js");
  if (hasFile(files, "pnpm-lock.yaml")) tools.push("pnpm");
  if (hasFile(files, "yarn.lock")) tools.push("Yarn");

  if (hasFile(files, "pom.xml")) tools.push("Maven");
  if (
    hasFile(files, "build.gradle") ||
    hasFile(files, "build.gradle.kts")
  ) {
    tools.push("Gradle");
  }

  if (hasFile(files, "requirements.txt")) tools.push("pip");
  if (hasFile(files, "pyproject.toml")) tools.push("Python Build Configuration");
  if (hasFile(files, "Pipfile")) tools.push("Pipenv");

  if (hasFile(files, "composer.json")) tools.push("Composer");
  if (hasFile(files, "Gemfile")) tools.push("Bundler");
  if (hasFile(files, "go.mod")) tools.push("Go Modules");
  if (hasFile(files, "Cargo.toml")) tools.push("Cargo");
  if (hasFile(files, "pubspec.yaml")) tools.push("Pub");

  if (
    files.some((file) => getFileName(file).endsWith(".csproj")) ||
    files.some((file) => getFileName(file).endsWith(".sln"))
  ) {
    tools.push(".NET CLI / MSBuild");
  }

  return tools.length ? tools : ["Not identified"];
};

// ==========================================
// 6. DATABASE DETECTION
// ==========================================

const detectDatabases = (technologies) => {
  const databases = [
    "MySQL",
    "PostgreSQL",
    "MongoDB",
    "SQLite",
    "Microsoft SQL Server",
    "Oracle Database",
    "Redis",
  ];

  return technologies.filter((technology) =>
    databases.includes(technology)
  );
};

// ==========================================
// 7. APPLICATION SERVER DETECTION
// ==========================================

const detectServers = (files, frameworks, technologies) => {
  const servers = [];

  if (
    frameworks.includes("Java Servlets / JSP") ||
    hasFile(files, "web.xml")
  ) {
    servers.push("Java Servlet Container (Tomcat-compatible)");
  }

  if (frameworks.includes("Spring Boot"))
    servers.push("Embedded Spring Boot Server");

  if (
    frameworks.includes("Express.js") ||
    frameworks.includes("NestJS") ||
    frameworks.includes("Fastify")
  ) {
    servers.push("Node.js Server");
  }

  if (
    frameworks.includes("Django") ||
    frameworks.includes("Flask") ||
    frameworks.includes("FastAPI")
  ) {
    servers.push("Python Application Server");
  }

  if (frameworks.includes("ASP.NET Core"))
    servers.push("ASP.NET Core Hosting");

  if (frameworks.includes("Laravel") || frameworks.includes("Symfony"))
    servers.push("PHP Web Server");

  return servers.length ? servers : ["Not identified"];
};

// ==========================================
// 8. COMPLETE PROJECT ANALYSIS
// ==========================================

export const detectProjectEnvironment = async (files = []) => {
  if (!files.length) {
    throw new Error("No project files available for analysis.");
  }

  const languages = detectLanguages(files);

  const { frameworks, technologies } =
    await detectFrameworks(files);

  const ide = detectIDEs(files);
  const buildTools = detectBuildTools(files);
  const databases = detectDatabases(technologies);
  const servers = detectServers(files, frameworks, technologies);

  const projectType =
    frameworks.includes("HTML / CSS / JavaScript")
      ? "Static Web Application"
      : frameworks.length > 0
      ? "Application Project"
      : "Unknown Project";

  return {
    projectType,
    languages,
    frameworks,
    ide,
    buildTools,
    databases,
    servers,
    technologies,
    totalFiles: files.length,
    analysisStatus: "Completed",
  };
};