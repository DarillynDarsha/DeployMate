const { scanProject } = require("./scanner/projectScanner");

const files = [
  { path: "Dockerfile", content: "FROM node:20" },
  { path: "requirements.txt", content: "flask==3.0.0" },
  { path: "go.mod", content: "module example.com/test" },
  { path: ".env", content: "API_KEY=\nPORT=5000" },
  { path: "src/app.js", content: 'const API_URL="http://localhost:8080";' }
];

const result = scanProject(files);

console.log(JSON.stringify({
  summary: result.summary,
  technologies: result.technologies,
  issues: result.issues.map(issue => ({
    type: issue.type,
    file: issue.file
  }))
}, null, 2));
