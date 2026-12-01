# DeployMate 🚀
### Diagnose. Fix. Deploy.

DeployMate is an AI-assisted developer troubleshooting and deployment platform that helps developers identify project issues, analyze configuration problems, and prepare applications for deployment.

It combines project scanning, error analysis, configuration checking, AI-powered assistance, automatic fix suggestions, and deployment verification in one platform.

## 🌐 Live Application

- **Frontend:** https://deploy-mate-eight.vercel.app/
- **Backend:** https://deploymate-backend-dux1.onrender.com/

## ✨ Key Features

### 🔐 Authentication
- User registration and login.
- JWT-based authentication.
- Protected API routes.
- User-specific project access.

### 📁 Project Management
- Manage individual projects.
- Maintain project information associated with user accounts.

### 🔍 Universal Project Scanner
- Scan project folders and ZIP files.
- Detect project technologies and file structures.
- Identify potential source-code issues.
- Detect missing imports and other common project problems.

### 🛠️ Error Analysis
- Identify potential code errors.
- Display issue details and file-related information.
- Provide suggestions to help developers understand and resolve issues.

### ⚙️ Configuration Check
- Detect hardcoded localhost URLs.
- Identify potential environment configuration issues.
- Check deployment-related configurations.
- Identify potential CORS and endpoint configuration problems.

### 🤖 AI Assistant
- General developer assistance.
- Project-aware troubleshooting.
- Source-code analysis.
- AI-powered responses using Google Gemini API.

### 🔧 Automatic Fix Suggestions
- Generate suggested code fixes.
- Review suggested changes before using them.
- Download corrected project files.
- Preserve original project files.

### 🚀 Deployment Center
- Build verification.
- Deployment readiness checks.
- Deployment guidance.
- Post-deployment verification.

### 📜 Activity History
- Maintain project-related activity records.
- Review previous activities.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| File Handling | Multer, AdmZip |
| AI Integration | Google Gemini API |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | MongoDB Atlas |

## 🌍 Supported Technologies

DeployMate is designed to analyze projects using multiple programming languages and file formats, including:

- JavaScript
- TypeScript
- React
- HTML
- CSS
- Java
- Python
- PHP
- C
- C++
- C#
- Go
- Ruby
- Swift
- Kotlin
- Dart
- Rust
- SQL
- JSON
- XML
- YAML

## 📂 Project Structure

```text
DeployMate/
│
├── backend/
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── Activity.js
│   │   ├── Project.js
│   │   └── User.js
│   │
│   ├── routes/
│   │   ├── activityRoutes.js
│   │   ├── authRoutes.js
│   │   └── projectRoutes.js
│   │
│   ├── scanner/
│   │   ├── projectFileExtractor.js
│   │   ├── projectScanner.js
│   │   └── technologyDetector.js
│   │
│   ├── aiAssistant.js
│   ├── package.json
│   ├── package-lock.json
│   ├── scanner-test.cjs
│   └── server.js
│
├── deploymate-frontend/
│   │
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   │
│   ├── src/
│   │   │
│   │   ├── assets/
│   │   │   ├── hero.png
│   │   │   ├── react.svg
│   │   │   └── vite.svg
│   │   │
│   │   ├── components/
│   │   │   ├── DeploymentGuide.css
│   │   │   ├── DeploymentGuide.jsx
│   │   │   ├── PostDeploymentVerification.css
│   │   │   ├── PostDeploymentVerification.jsx
│   │   │   ├── ProjectActivityHistory.css
│   │   │   ├── ProjectActivityHistory.jsx
│   │   │   ├── Sidebar.css
│   │   │   └── Sidebar.jsx
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   │
│   │   ├── layouts/
│   │   │   ├── DashboardLayout.css
│   │   │   └── DashboardLayout.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── ActivityHistory.css
│   │   │   ├── ActivityHistory.jsx
│   │   │   ├── AIAssistant.css
│   │   │   ├── AIAssistant.jsx
│   │   │   ├── ConfigurationCheck.css
│   │   │   ├── ConfigurationCheck.jsx
│   │   │   ├── Deployment.css
│   │   │   ├── Deployment.jsx
│   │   │   ├── ErrorAnalysis.css
│   │   │   ├── ErrorAnalysis.jsx
│   │   │   ├── Projects.css
│   │   │   ├── Projects.jsx
│   │   │   ├── Settings.css
│   │   │   └── Settings.jsx
│   │   │
│   │   ├── routes/
│   │   │   └── AuthRoutes.jsx
│   │   │
│   │   ├── services/
│   │   │   └── aiAssistant.js
│   │   │
│   │   ├── styles/
│   │   │   └── Auth.css
│   │   │
│   │   ├── utils/
│   │   │   ├── autoFixEngine.js
│   │   │   ├── backendProjectScanner.js
│   │   │   ├── buildVerifier.js
│   │   │   ├── configurationScanner.js
│   │   │   ├── deploymentChecker.js
│   │   │   ├── deploymentGuide.js
│   │   │   ├── postDeploymentChecker.js
│   │   │   ├── projectDetector.js
│   │   │   ├── projectFileStore.js
│   │   │   ├── projectHistory.js
│   │   │   └── projectScanner.js
│   │   │
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── README.md
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ Local Installation

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or a local MongoDB instance
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/DarillynDarsha/DeployMate.git
cd DeployMate
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend development server:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd deploymate-frontend
npm install
npm run dev
```

Open the local development URL provided by Vite.

## 🔒 Security

- JWT-based authentication.
- Password hashing using bcryptjs.
- Protected backend routes.
- User-specific project access.
- Environment variables for sensitive credentials.
- Original project files preserved during automatic fix workflows.

## 🧪 Testing

The main application workflows have been tested, including:

- User registration and login.
- Project management.
- Project folder scanning.
- ZIP project scanning.
- Error analysis.
- Configuration checking.
- AI assistant integration.
- Automatic fix suggestions.
- Deployment readiness checks.
- Activity history.

## 🎯 Project Objective

The objective of DeployMate is to simplify developer troubleshooting and deployment preparation by combining project scanning, configuration analysis, AI-powered assistance, and deployment guidance in one platform.

## 📸 Application Screenshots

### Dashboard
![DeployMate Dashboard](screenshot/dashboard.png)

### Error Analysis
![DeployMate Error Analysis](screenshot/error-analysis.png)

### AI Assistant
![DeployMate AI Assistant](screenshot/ai-assistant.png)

## 👩‍💻 Developer

**Darillyn Darsha S.**

Information Technology Student  
Aspiring Full Stack Developer

---

**DeployMate – Diagnose. Fix. Deploy.**