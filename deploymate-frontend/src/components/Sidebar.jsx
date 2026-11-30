// ==========================================
// DEPLOYMATE - SIDEBAR COMPONENT
// ==========================================

import {
  LayoutDashboard,
  FolderKanban,
  Bug,
  Settings2,
  Bot,
  Rocket,
  History,
  Settings,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Sidebar.css";

// ==========================================
// SIDEBAR NAVIGATION DATA
// ==========================================

const sidebarSections = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Overview", icon: LayoutDashboard },
      { name: "My Projects", icon: FolderKanban },
    ],
  },
  {
    title: "ANALYSIS",
    items: [
      { name: "Error Analysis", icon: Bug },
      { name: "Configuration Check", icon: Settings2 },
      { name: "AI Assistant", icon: Bot },
    ],
  },
  {
    title: "DEPLOYMENT",
    items: [{ name: "Deployment", icon: Rocket }],
  },
  {
    title: "ACTIVITY",
    items: [{ name: "Activity History", icon: History }],
  },
  {
    title: "PREFERENCES",
    items: [{ name: "Settings", icon: Settings }],
  },
];

// ==========================================
// SIDEBAR COMPONENT
// ==========================================

function Sidebar({ activePage, setActivePage }) {
  const { user, logout } = useAuth();

  const userName = user?.name || "Developer";
  const avatarLetter = userName.charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
  };

  return (
    <aside className="sidebar">

      {/* Brand Logo */}
      <div className="sidebar-brand">
        <div className="brand-mark">D</div>

        <div className="brand-details">
          <h2>
            Deploy<span>Mate</span>
          </h2>
          <p>Diagnose. Fix. Deploy.</p>
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="sidebar-navigation">
        {sidebarSections.map((section) => (
          <div
            className="sidebar-section"
            key={section.title}
          >
            <p className="sidebar-section-title">
              {section.title}
            </p>

            {section.items.map((item) => {
              const Icon = item.icon;

              const pageName =
                item.name === "Overview"
                  ? "Dashboard"
                  : item.name === "My Projects"
                  ? "Projects"
                  : item.name;

              return (
                <button
                  type="button"
                  className={`sidebar-link ${
                    activePage === pageName ? "active" : ""
                  }`}
                  key={item.name}
                  onClick={() => setActivePage(pageName)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="sidebar-profile">

        <div className="profile-avatar">
          {avatarLetter}
        </div>

        <div className="profile-info">
          <h4 title={userName}>{userName}</h4>
          <p>Free Plan</p>
        </div>

        <button
          type="button"
          className="profile-logout"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
        >
          <LogOut size={17} />
        </button>

      </div>

    </aside>
  );
}

export default Sidebar;