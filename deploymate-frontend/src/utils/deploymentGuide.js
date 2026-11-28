// ==========================================
// DEPLOYMATE - UNIVERSAL DEPLOYMENT GUIDE
// Supports multiple languages, frameworks,
// IDEs, databases and deployment platforms.
// ==========================================

import { detectProjectEnvironment } from "./projectDetector";

// ==========================================
// 1. SUPPORTED DEPLOYMENT PLATFORMS
// ==========================================

export const deploymentPlatforms = [
  {
    id: "vercel",
    name: "Vercel",
    description: "Deploy modern frontend and supported serverless applications.",
    category: "Frontend",
  },
  {
    id: "netlify",
    name: "Netlify",
    description: "Deploy frontend applications, static websites and functions.",
    category: "Frontend",
  },
  {
    id: "render",
    name: "Render",
    description: "Deploy frontend, backend and full-stack applications.",
    category: "Full Stack",
  },
  {
    id: "railway",
    name: "Railway",
    description: "Deploy backend services, databases and full-stack projects.",
    category: "Full Stack",
  },
  {
    id: "aws",
    name: "AWS",
    description: "Deploy applications using Amazon Web Services.",
    category: "Cloud",
  },
  {
    id: "azure",
    name: "Microsoft Azure",
    description: "Host web applications and backend services in Azure.",
    category: "Cloud",
  },
  {
    id: "gcp",
    name: "Google Cloud",
    description: "Deploy containerized applications and cloud services.",
    category: "Cloud",
  },
  {
    id: "github",
    name: "GitHub Pages",
    description: "Publish static websites directly from GitHub repositories.",
    category: "Static Hosting",
  },
  {
    id: "pythonanywhere",
    name: "PythonAnywhere",
    description: "Host Python web applications such as Django and Flask.",
    category: "Python",
  },
];

// ==========================================
// 2. FILE UTILITIES
// ==========================================

const getFilePath = (file) =>
  (file.webkitRelativePath || file.name || "").replace(/\\/g, "/");

const getFileName = (file) =>
  getFilePath(file).split("/").pop().toLowerCase();

const hasFile = (files, name) =>
  files.some((file) => getFileName(file) === name.toLowerCase());

const readFile = async (files, name) => {
  const file = files.find(
    (item) => getFileName(item) === name.toLowerCase()
  );

  if (!file) return "";

  try {
    return await file.text();
  } catch {
    return "";
  }
};

// ==========================================
// 3. PROJECT CLASSIFICATION
// ==========================================

const frontendFrameworks = [
  "React",
  "React + Vite",
  "React + CRA",
  "Next.js",
  "Angular",
  "Vue",
  "Vue.js",
  "Vue + Vite",
  "Svelte",
  "SvelteKit",
  "HTML / CSS / JavaScript",
  "HTML, CSS & JavaScript",
];

const backendFrameworks = [
  "Spring Boot",
  "Spring MVC",
  "Java + Spring Boot (Maven)",
  "Java + Spring Boot (Gradle)",
  "Java Servlets / JSP",
  "Express.js",
  "NestJS",
  "Fastify",
  "Django",
  "Flask",
  "FastAPI",
  "Laravel",
  "Symfony",
  "ASP.NET Core",
  ".NET Application",
  "Gin",
  "Echo",
  "Fiber",
  "Ruby on Rails",
];

const includesAny = (values, list) =>
  values.some((value) =>
    list.some((item) =>
      value.toLowerCase().includes(item.toLowerCase())
    )
  );

const classifyProject = (detection) => {
  const frameworks = detection.frameworks || [];

  const hasFrontend = includesAny(
    frameworks,
    frontendFrameworks
  );

  const hasBackend = includesAny(
    frameworks,
    backendFrameworks
  );

  if (hasFrontend && hasBackend) return "Full Stack";
  if (hasFrontend) return "Frontend";
  if (hasBackend) return "Backend";

  if (
    detection.languages?.includes("Python") &&
    frameworks.length === 0
  ) {
    return "Python Application";
  }

  if (
    detection.languages?.includes("Java") &&
    frameworks.length === 0
  ) {
    return "Java Application";
  }

  if (detection.languages?.includes("PHP")) return "PHP Application";
  if (detection.languages?.includes("Go")) return "Go Application";
  if (detection.languages?.includes("Ruby")) return "Ruby Application";
  if (detection.languages?.includes("C#")) return ".NET Application";

  return "Unknown Project";
};

// ==========================================
// 4. BUILD CONFIGURATION DETECTION
// ==========================================

const getBuildConfiguration = async (files, detection) => {
  const languages = detection.languages || [];
  const frameworks = detection.frameworks || [];

  const packageContent = await readFile(files, "package.json");

  let packageData = {};

  try {
    packageData = JSON.parse(packageContent || "{}");
  } catch {
    packageData = {};
  }

  const scripts = packageData.scripts || {};

  // JavaScript projects
  if (hasFile(files, "package.json")) {
    const framework = frameworks[0] || "";

    const outputDirectory =
      framework.includes("Angular")
        ? "dist"
        : framework.includes("Next.js")
        ? "Platform managed"
        : framework.includes("SvelteKit")
        ? "Platform managed"
        : framework.includes("React") ||
          framework.includes("Vue") ||
          framework.includes("Svelte")
        ? "dist"
        : "Project root";

    return {
      buildCommand: scripts.build
        ? "npm run build"
        : "No build command detected",
      installCommand: "npm install",
      startCommand: scripts.start || "Not detected",
      outputDirectory,
    };
  }

  // Java Maven projects
  if (hasFile(files, "pom.xml")) {
    return {
      buildCommand: hasFile(files, "mvnw")
        ? "./mvnw clean package"
        : "mvn clean package",
      installCommand: "Maven dependency resolution",
      startCommand: "java -jar target/<application>.jar",
      outputDirectory: "target",
    };
  }

  // Java Gradle projects
  if (
    hasFile(files, "build.gradle") ||
    hasFile(files, "build.gradle.kts")
  ) {
    return {
      buildCommand: hasFile(files, "gradlew")
        ? "./gradlew build"
        : "gradle build",
      installCommand: "Gradle dependency resolution",
      startCommand: "java -jar build/libs/<application>.jar",
      outputDirectory: "build/libs",
    };
  }

  // Python projects
  if (languages.includes("Python")) {
    const requirements = await readFile(files, "requirements.txt");

    const pythonFramework = frameworks.find((framework) =>
      ["Django", "Flask", "FastAPI", "Streamlit", "Gradio"].includes(
        framework
      )
    );

    let startCommand = "Configure according to the Python application.";

    if (pythonFramework === "Django") {
      startCommand = "gunicorn <project_name>.wsgi:application";
    } else if (pythonFramework === "Flask") {
      startCommand = "gunicorn app:app";
    } else if (pythonFramework === "FastAPI") {
      startCommand = "uvicorn main:app --host 0.0.0.0 --port $PORT";
    } else if (pythonFramework === "Streamlit") {
      startCommand = "streamlit run app.py --server.port $PORT";
    } else if (pythonFramework === "Gradio") {
      startCommand = "python app.py";
    }

    return {
      buildCommand: "No separate build command required",
      installCommand: hasFile(files, "requirements.txt")
        ? "pip install -r requirements.txt"
        : hasFile(files, "pyproject.toml")
        ? "pip install ."
        : "Install project dependencies",
      startCommand,
      outputDirectory: "Not applicable",
      dependencyFile: requirements ? "requirements.txt" : "Python configuration",
    };
  }

  // PHP projects
  if (languages.includes("PHP")) {
    return {
      buildCommand: "No separate build command required",
      installCommand: hasFile(files, "composer.json")
        ? "composer install"
        : "No Composer configuration detected",
      startCommand: "Configure the PHP web server document root.",
      outputDirectory: "Project root / public",
    };
  }

  // .NET projects
  if (languages.includes("C#")) {
    return {
      buildCommand: "dotnet publish -c Release",
      installCommand: "dotnet restore",
      startCommand: "dotnet <application>.dll",
      outputDirectory: "bin/Release",
    };
  }

  // Go projects
  if (languages.includes("Go")) {
    return {
      buildCommand: "go build",
      installCommand: "go mod download",
      startCommand: "./<application>",
      outputDirectory: "Project root",
    };
  }

  // Ruby projects
  if (languages.includes("Ruby")) {
    return {
      buildCommand: "No separate build command required",
      installCommand: "bundle install",
      startCommand: "bundle exec rails server",
      outputDirectory: "Not applicable",
    };
  }

  // Static websites
  if (
    hasFile(files, "index.html") ||
    hasFile(files, "index.htm")
  ) {
    return {
      buildCommand: "No build required",
      installCommand: "No installation required",
      startCommand: "Static hosting",
      outputDirectory: "Project root",
    };
  }

  return {
    buildCommand: "Not detected",
    installCommand: "Not detected",
    startCommand: "Not detected",
    outputDirectory: "Not detected",
  };
};

// ==========================================
// 5. COMPLETE PROJECT DETECTION
// ==========================================

const detectProjectType = async (files) => {
  const detection = await detectProjectEnvironment(files);

  const projectType = classifyProject(detection);

  const build = await getBuildConfiguration(files, detection);

  const frameworkName =
    detection.frameworks?.join(", ") || "Framework not identified";

  return {
    type: projectType,
    framework: frameworkName,

    language: detection.languages?.join(", ") || "Not identified",
    ide: detection.ide?.join(", ") || "Not identified",

    buildTools: detection.buildTools || [],
    databases: detection.databases || [],
    servers: detection.servers || [],
    technologies: detection.technologies || [],

    buildCommand: build.buildCommand,
    installCommand: build.installCommand,
    startCommand: build.startCommand,
    outputDirectory: build.outputDirectory,

    frontend: {
      framework: frontendFrameworks.find((item) =>
        detection.frameworks?.includes(item)
      ) || null,
    },

    backend: {
      framework: backendFrameworks.find((item) =>
        detection.frameworks?.includes(item)
      ) || null,
    },

    detection,
  };
};

// ==========================================
// 6. PLATFORM COMPATIBILITY
// ==========================================

const checkPlatformCompatibility = (platform, project) => {
  const frameworks = project.detection.frameworks || [];
  const languages = project.detection.languages || [];

  const isStatic =
    project.type === "Frontend" &&
    (
      frameworks.includes("HTML / CSS / JavaScript") ||
      frameworks.includes("HTML, CSS & JavaScript")
    );

  const isPython = languages.includes("Python");

  const isBackend =
    project.type === "Backend" ||
    project.type === "Python Application" ||
    project.type === "Java Application" ||
    project.type === "PHP Application" ||
    project.type === "Go Application" ||
    project.type === "Ruby Application" ||
    project.type === ".NET Application";

  const isFullStack = project.type === "Full Stack";

  const result = {
    supported: true,
    status: "Compatible",
    message: "Review the platform's runtime and deployment requirements.",
  };

  switch (platform) {
    case "vercel":
      if (
        isBackend &&
        !isFullStack &&
        !frameworks.includes("Next.js")
      ) {
        result.supported = false;
        result.status = "Limited Compatibility";
        result.message =
          "Vercel is primarily designed for frontend and supported serverless applications. Consider a backend hosting platform.";
      }

      if (isFullStack) {
        result.status = "Partial Compatibility";
        result.message =
          "Deploy the supported frontend on Vercel. Host unsupported backend services separately.";
      }
      break;

    case "netlify":
      if (isBackend && !isFullStack) {
        result.supported = false;
        result.status = "Limited Compatibility";
        result.message =
          "Netlify primarily supports static sites and serverless functions. A traditional backend may need separate hosting.";
      }

      if (isFullStack) {
        result.status = "Partial Compatibility";
        result.message =
          "Deploy the frontend on Netlify and host the backend separately unless it is adapted to supported functions.";
      }
      break;

    case "github":
      if (!isStatic) {
        result.supported = false;
        result.status = "Not Directly Compatible";
        result.message =
          "GitHub Pages supports static websites. Backend applications need a separate hosting service.";
      }
      break;

    case "pythonanywhere":
      if (!isPython) {
        result.supported = false;
        result.status = "Not Recommended";
        result.message =
          "PythonAnywhere is intended for Python applications. This project uses a different primary language.";
      }
      break;

    case "render":
    case "railway":
    case "aws":
    case "azure":
    case "gcp":
      result.message =
        "The platform can host multiple application types. Confirm runtime, build environment, region and service configuration.";
      break;

    default:
      result.supported = false;
      result.status = "Unknown Platform";
      result.message = "Platform compatibility could not be determined.";
  }

  return result;
};

// ==========================================
// 7. VERCEL DEPLOYMENT INSTRUCTIONS
// ==========================================

const getVercelInstructions = (project) => ({
  platformName: "Vercel",

  steps: [
    "Create or sign in to your Vercel account.",
    "Push your project to a GitHub repository.",
    "Import the repository into Vercel.",
    `Review the detected framework: ${project.framework}.`,
    `Configure the build command: ${project.buildCommand}.`,
    `Review the output configuration: ${project.outputDirectory}.`,
    "Configure environment variables in project settings.",
    "Verify production API URLs and deployment settings.",
    "Deploy the application and inspect the build logs.",
  ],

  note: "Vercel supports many frontend frameworks and selected serverless runtimes. Traditional backend services may require separate hosting.",

  officialUrl: "https://vercel.com/new",
});

// ==========================================
// 8. NETLIFY DEPLOYMENT INSTRUCTIONS
// ==========================================

const getNetlifyInstructions = (project) => ({
  platformName: "Netlify",

  steps: [
    "Create or sign in to your Netlify account.",
    "Push your project to GitHub.",
    "Import the repository into Netlify.",
    `Review the detected project framework: ${project.framework}.`,
    `Configure the build command: ${project.buildCommand}.`,
    `Configure the publish directory: ${project.outputDirectory}.`,
    "Add environment variables in site configuration.",
    "Configure redirects if your frontend uses client-side routing.",
    "Deploy and inspect the deployment logs.",
  ],

  note: "Netlify is best suited for frontend and static applications. Traditional backend services may need separate hosting.",

  officialUrl: "https://app.netlify.com/start",
});

// ==========================================
// 9. RENDER DEPLOYMENT INSTRUCTIONS
// ==========================================

const getRenderInstructions = (project) => {
  const isFrontend = project.type === "Frontend";
  const isFullStack = project.type === "Full Stack";

  const steps = [
    "Create or sign in to your Render account.",
    "Connect your GitHub repository.",
  ];

  if (isFrontend) {
    steps.push(
      "Create a new Static Site.",
      `Configure the build command: ${project.buildCommand}.`,
      `Set the publish directory: ${project.outputDirectory}.`,
      "Configure environment variables if required.",
      "Deploy and inspect the build logs."
    );
  } else {
    steps.push(
      "Create a new Web Service.",
      `Configure the detected project: ${project.framework}.`,
      `Configure the build command: ${project.buildCommand}.`,
      `Configure the start command: ${project.startCommand}.`,
      "Configure environment variables and application port.",
      "Deploy and monitor service logs."
    );
  }

  if (isFullStack) {
    steps.push(
      "Deploy the frontend as a Static Site where appropriate.",
      "Deploy the backend as a separate Web Service.",
      "Connect the frontend to the deployed backend API URL."
    );
  }

  return {
    platformName: "Render",
    steps,

    note: "Check the selected runtime, application port, environment variables and build configuration before deployment.",

    officialUrl: "https://dashboard.render.com/",
  };
};

// ==========================================
// 10. RAILWAY DEPLOYMENT INSTRUCTIONS
// ==========================================

const getRailwayInstructions = (project) => ({
  platformName: "Railway",

  steps: [
    "Create or sign in to your Railway account.",
    "Connect your GitHub repository.",
    "Create a new project and deploy from the repository.",
    "Review the detected language and framework.",
    `Configure the build command: ${project.buildCommand}.`,
    `Configure the start command: ${project.startCommand}.`,
    "Add the required environment variables.",
    "Configure the application port and networking.",
    "Review deployment logs and verify the service.",
  ],

  note: "Railway can support multiple application runtimes. Verify the required buildpack, container configuration and database connectivity.",

  officialUrl: "https://railway.com/",
});

// ==========================================
// 11. AWS DEPLOYMENT INSTRUCTIONS
// ==========================================

const getAWSInstructions = (project) => ({
  platformName: "AWS",

  steps: [
    "Create or sign in to your AWS account.",
    "Choose a suitable AWS hosting service for your project.",
    "For static frontend applications, evaluate AWS Amplify or S3 with CloudFront.",
    "For backend applications, evaluate Elastic Beanstalk, App Runner, ECS or EC2.",
    `Review the detected application: ${project.framework}.`,
    `Prepare the build command: ${project.buildCommand}.`,
    `Prepare the start command: ${project.startCommand}.`,
    "Configure environment variables, IAM permissions and networking.",
    "Configure the database and security settings if required.",
    "Deploy and monitor application health.",
  ],

  note: "AWS offers multiple hosting services. The correct service depends on the framework, runtime, traffic and infrastructure requirements.",

  officialUrl: "https://aws.amazon.com/",
});

// ==========================================
// 12. AZURE DEPLOYMENT INSTRUCTIONS
// ==========================================

const getAzureInstructions = (project) => ({
  platformName: "Microsoft Azure",

  steps: [
    "Create or sign in to your Microsoft Azure account.",
    "Create an Azure resource group.",
    "Choose an appropriate hosting service such as Azure App Service or Static Web Apps.",
    "Connect your source repository or deployment workflow.",
    `Review the detected project: ${project.framework}.`,
    `Configure the build command: ${project.buildCommand}.`,
    `Configure the start command: ${project.startCommand}.`,
    "Configure application settings and environment variables.",
    "Configure database connections and networking if required.",
    "Deploy and inspect application logs.",
  ],

  note: "Select the Azure service according to the application's language, framework and hosting requirements.",

  officialUrl: "https://azure.microsoft.com/",
});

// ==========================================
// 13. GOOGLE CLOUD DEPLOYMENT INSTRUCTIONS
// ==========================================

const getGCPInstructions = (project) => ({
  platformName: "Google Cloud",

  steps: [
    "Create or sign in to your Google Cloud account.",
    "Create a Google Cloud project.",
    "Enable the required cloud services and APIs.",
    "Choose an appropriate hosting service such as Cloud Run or App Engine.",
    "Prepare the application source or Docker configuration.",
    `Review the detected project: ${project.framework}.`,
    `Configure the build command: ${project.buildCommand}.`,
    `Configure the start command: ${project.startCommand}.`,
    "Configure environment variables and service permissions.",
    "Deploy and monitor the application.",
  ],

  note: "The final deployment method depends on the selected Google Cloud service and supported runtime.",

  officialUrl: "https://cloud.google.com/",
});

// ==========================================
// 14. GITHUB PAGES INSTRUCTIONS
// ==========================================

const getGitHubInstructions = (project) => ({
  platformName: "GitHub Pages",

  steps: [
    "Create or sign in to your GitHub account.",
    "Push the static website project to a GitHub repository.",
    "Open the repository settings.",
    "Navigate to the Pages section.",
    "Select the deployment source and branch.",
    `Review the project output directory: ${project.outputDirectory}.`,
    "Configure a GitHub Actions workflow if a build step is required.",
    "Save the Pages configuration.",
    "Open the published website and verify all assets and routes.",
  ],

  note: "GitHub Pages hosts static content. It does not run traditional backend servers or databases.",

  officialUrl: "https://pages.github.com/",
});

// ==========================================
// 15. PYTHONANYWHERE INSTRUCTIONS
// ==========================================

const getPythonAnywhereInstructions = (project) => ({
  platformName: "PythonAnywhere",

  steps: [
    "Create or sign in to your PythonAnywhere account.",
    "Upload your Python project or clone its Git repository.",
    "Create a Python virtual environment.",
    `Install dependencies using: ${project.installCommand}.`,
    "Configure the Python version and web application settings.",
    "Configure the WSGI entry point for the selected framework.",
    "Set environment variables and database configuration.",
    "Reload the web application.",
    "Open the application URL and verify its functionality.",
  ],

  note: "PythonAnywhere is suitable for supported Python web applications. Check framework, Python version and account-plan limitations.",

  officialUrl: "https://www.pythonanywhere.com/",
});

// ==========================================
// 16. PLATFORM INSTRUCTION SELECTOR
// ==========================================

const getPlatformInstructions = (platform, project) => {
  switch (platform) {
    case "vercel":
      return getVercelInstructions(project);

    case "netlify":
      return getNetlifyInstructions(project);

    case "render":
      return getRenderInstructions(project);

    case "railway":
      return getRailwayInstructions(project);

    case "aws":
      return getAWSInstructions(project);

    case "azure":
      return getAzureInstructions(project);

    case "gcp":
      return getGCPInstructions(project);

    case "github":
      return getGitHubInstructions(project);

    case "pythonanywhere":
      return getPythonAnywhereInstructions(project);

    default:
      return null;
  }
};

// ==========================================
// 17. MAIN DEPLOYMENT GUIDE GENERATOR
// ==========================================

export const generateDeploymentGuide = async (files, platform) => {
  if (!files || files.length === 0) {
    throw new Error("No project files available for analysis.");
  }

  // Universal project detection
  const project = await detectProjectType(files);

  if (project.type === "Unknown Project") {
    throw new Error(
      "Unable to identify this project. Please check its source files and configuration."
    );
  }

  // Platform compatibility
  const compatibility = checkPlatformCompatibility(
    platform,
    project
  );

  // Platform-specific instructions
  const guide = getPlatformInstructions(platform, project);

  if (!guide) {
    throw new Error("Unsupported deployment platform.");
  }

  return {
    success: true,

    project,

    compatibility,

    platform: guide.platformName,

    steps: guide.steps,

    note: guide.note,

    officialUrl: guide.officialUrl,

    generatedAt: new Date().toISOString(),

    disclaimer:
      "DeployMate generates deployment guidance based on detected project files. It does not perform an actual deployment. Verify platform requirements before deploying.",
  };
};