// ==========================================
// DEPLOYMATE - DASHBOARD LAYOUT
// ==========================================

import React, { useState } from "react";

import {
  FolderKanban,
  Bug,
  AlertTriangle,
  CheckCircle2,
  ScanSearch,
  Settings,
  Rocket,
  Bot,
  ShieldCheck,
  Code2,
  ArrowRight,
  Search,
  Terminal,
  Layers,
  Activity,
  Zap,
  Menu,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Projects from "../pages/Projects";
import ErrorAnalysis from "../pages/ErrorAnalysis";
import Deployment from "../pages/Deployment";
import ConfigurationCheck from "../pages/ConfigurationCheck";
import AIAssistant from "../pages/AIAssistant";
import ActivityHistory from "../pages/ActivityHistory";
import SettingsPage from "../pages/Settings";

import "./DashboardLayout.css";

// ==========================================
// DASHBOARD COMPONENT
// ==========================================

function DashboardLayout() {

  const [activePage, setActivePage] = useState("Dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ==========================================
  // QUICK ACTIONS
  // ==========================================

  const quickActions = [
    {
      title: "Scan a Project",
      description:
        "Analyze project files and identify potential development issues.",
      icon: ScanSearch,
      color: "scan-action",
      page: "Projects",
      label: "Start Scanning",
    },
    {
      title: "Error Analysis",
      description:
        "Investigate errors and understand possible solutions.",
      icon: Bug,
      color: "error-action",
      page: "Error Analysis",
      label: "Analyze Errors",
    },
    {
      title: "Configuration Check",
      description:
        "Validate environment variables, API endpoints and project settings.",
      icon: Settings,
      color: "config-action",
      page: "Configuration Check",
      label: "Check Configuration",
    },
    {
      title: "Deployment Center",
      description:
        "Verify build setup and prepare your project for deployment.",
      icon: Rocket,
      color: "deploy-action",
      page: "Deployment",
      label: "Open Deployment",
    },
  ];

  // ==========================================
  // CORE CAPABILITIES
  // ==========================================

  const capabilities = [
    {
      title: "Project Analysis",
      description:
        "Examine project files and detect potential code and configuration problems.",
      icon: FolderKanban,
      page: "Projects",
    },
    {
      title: "Issue Detection",
      description:
        "Identify errors, warnings and common development issues.",
      icon: AlertTriangle,
      page: "Error Analysis",
    },
    {
      title: "Deployment Validation",
      description:
        "Check build configuration and deployment requirements.",
      icon: ShieldCheck,
      page: "Deployment",
    },
    {
      title: "AI Development Assistant",
      description:
        "Get assistance understanding technical issues and development concepts.",
      icon: Bot,
      page: "AI Assistant",
    },
  ];

  // ==========================================
  // NAVIGATION HANDLER
  // ==========================================

  const navigateTo = (page) => {
    setActivePage(page);
    setIsSidebarOpen(false);
  };

  // ==========================================
  // OVERVIEW PAGE
  // ==========================================

  const renderOverview = () => (

    <section className="workspace-overview">

      {/* ======================================
          WELCOME SECTION
      ====================================== */}

      <div className="workspace-hero">

        <div className="workspace-hero-content">

          <span className="workspace-eyebrow">
            DEVELOPER WORKSPACE
          </span>

          <h1>
            Welcome to DeployMate
          </h1>

          <p>
            Your development workspace to analyze projects,
            troubleshoot issues and prepare applications
            for deployment.
          </p>

          <button
            className="workspace-primary-btn"
            onClick={() => navigateTo("Projects")}
          >
            <ScanSearch size={17} />
            Scan Your Project
            <ArrowRight size={16} />
          </button>

        </div>

        <div className="workspace-hero-visual">

          <div className="workspace-visual-icon">
            <Code2 size={54} strokeWidth={1.4} />
          </div>

          <div className="workspace-floating-icon floating-one">
            <Terminal size={21} />
          </div>

          <div className="workspace-floating-icon floating-two">
            <Layers size={21} />
          </div>

          <div className="workspace-floating-icon floating-three">
            <Zap size={21} />
          </div>

        </div>

      </div>

      {/* ======================================
          QUICK ACTIONS
      ====================================== */}

      <div className="workspace-section">

        <div className="workspace-section-heading">

          <div>
            <span className="workspace-section-label">
              GET STARTED
            </span>

            <h2>Quick Actions</h2>

            <p>
              Access your development tools directly.
            </p>
          </div>

        </div>

        <div className="workspace-quick-grid">

          {quickActions.map((action) => {

            const Icon = action.icon;

            return (

              <div
                className="workspace-action-card"
                key={action.title}
                onClick={() => navigateTo(action.page)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    navigateTo(action.page);
                  }
                }}
              >

                <div className={`workspace-action-icon ${action.color}`}>
                  <Icon size={23} />
                </div>

                <h3>{action.title}</h3>

                <p>{action.description}</p>

                <div className="workspace-action-link">
                  {action.label}
                  <ArrowRight size={16} />
                </div>

              </div>

            );

          })}

        </div>

      </div>

      {/* ======================================
          YOUR DEVELOPMENT WORKFLOW
      ====================================== */}

      <div className="workspace-section">

        <div className="workspace-section-heading">

          <div>
            <span className="workspace-section-label">
              WORKFLOW
            </span>

            <h2>Your Development Workflow</h2>

            <p>
              A simple workflow to move from project analysis
              to deployment preparation.
            </p>
          </div>

        </div>

        <div className="workspace-workflow">

          <div className="workspace-workflow-step">

            <div className="workflow-step-number">01</div>

            <div className="workflow-step-icon">
              <FolderKanban size={23} />
            </div>

            <h3>Select Project</h3>

            <p>
              Choose your existing project folder and
              load its supported files.
            </p>

          </div>

          <div className="workflow-connector">
            <ArrowRight size={19} />
          </div>

          <div className="workspace-workflow-step">

            <div className="workflow-step-number">02</div>

            <div className="workflow-step-icon">
              <Search size={23} />
            </div>

            <h3>Analyze Issues</h3>

            <p>
              Scan project files and review detected
              issues and warnings.
            </p>

          </div>

          <div className="workflow-connector">
            <ArrowRight size={19} />
          </div>

          <div className="workspace-workflow-step">

            <div className="workflow-step-number">03</div>

            <div className="workflow-step-icon">
              <CheckCircle2 size={23} />
            </div>

            <h3>Resolve Problems</h3>

            <p>
              Understand issues and review available
              fixes and recommendations.
            </p>

          </div>

          <div className="workflow-connector">
            <ArrowRight size={19} />
          </div>

          <div className="workspace-workflow-step">

            <div className="workflow-step-number">04</div>

            <div className="workflow-step-icon">
              <Rocket size={23} />
            </div>

            <h3>Prepare Deployment</h3>

            <p>
              Verify project configuration and
              deployment readiness.
            </p>

          </div>

        </div>

      </div>

      {/* ======================================
          CORE CAPABILITIES
      ====================================== */}

      <div className="workspace-section">

        <div className="workspace-section-heading">

          <div>
            <span className="workspace-section-label">
              PLATFORM FEATURES
            </span>

            <h2>Explore DeployMate</h2>

            <p>
              Development tools designed to simplify
              project troubleshooting.
            </p>
          </div>

        </div>

        <div className="workspace-capabilities-grid">

          {capabilities.map((item) => {

            const Icon = item.icon;

            return (

              <div
                className="workspace-capability-card"
                key={item.title}
              >

                <div className="workspace-capability-icon">
                  <Icon size={22} />
                </div>

                <div className="workspace-capability-content">

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <button
                    onClick={() => navigateTo(item.page)}
                    className="workspace-text-btn"
                  >
                    Explore Feature
                    <ArrowRight size={15} />
                  </button>

                </div>

              </div>

            );

          })}

        </div>

      </div>

      {/* ======================================
          BOTTOM INFORMATION
      ====================================== */}

      <div className="workspace-info-banner">

        <div className="workspace-info-icon">
          <Activity size={23} />
        </div>

        <div>

          <h3>Keep Your Development Workflow Organized</h3>

          <p>
            Monitor your project activities, review previous
            scans and manage your development workspace
            from one place.
          </p>

        </div>

        <button
          className="workspace-info-btn"
          onClick={() => navigateTo("Activity History")}
        >
          View Activity History
          <ArrowRight size={16} />
        </button>

      </div>

    </section>

  );

  // ==========================================
  // MAIN PAGE RENDERING
  // ==========================================

  return (

    <div className="dashboard-layout">

      {/* SIDEBAR NAVIGATION */}

      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* MAIN CONTENT AREA */}

      <main className="dashboard-main">

        {/* MOBILE TOP NAVIGATION */}

        <header className="mobile-topbar">

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={isSidebarOpen}
          >
            <Menu size={23} />
          </button>

          <div className="mobile-brand">
            <span>Deploy</span>
            <strong>Mate</strong>
          </div>

          <div className="mobile-topbar-spacer" />

        </header>

        {/* PAGE CONTENT */}

        {activePage === "Projects" ? (

          <Projects />

        ) : activePage === "Error Analysis" ? (

          <ErrorAnalysis />

        ) : activePage === "Deployment" ? (

          <Deployment />

        ) : activePage === "Configuration Check" ? (

          <ConfigurationCheck />

        ) : activePage === "Activity History" ? (

          <ActivityHistory />

        ) : activePage === "AI Assistant" ? (

          <AIAssistant />

        ) : activePage === "Settings" ? (

          <SettingsPage />

        ) : (

          renderOverview()

        )}

      </main>

    </div>

  );

}

export default DashboardLayout;