import React, { useEffect, useState } from "react";

import {
  Scan,
  Eye,
  Bell,
  AlertTriangle,
  Rocket,
  RotateCcw,
  Save,
} from "lucide-react";

import "./Settings.css";

// ==========================================
// DEPLOYMATE - SETTINGS PAGE
// Automatic Scan + Application Preferences
// ==========================================

// ==========================================
// DEFAULT SETTINGS
// ==========================================

const DEFAULT_SETTINGS = {
  autoScan: false,
  scanHiddenFiles: false,
  showNotifications: true,
  scanAlerts: true,
  deploymentAlerts: true,
};

const SETTINGS_STORAGE_KEY = "deploymate_settings";

// ==========================================
// SETTINGS COMPONENT
// ==========================================

const SettingsPage = () => {

  // ==========================================
  // SETTINGS STATE
  // ==========================================

  const [settings, setSettings] = useState({
    ...DEFAULT_SETTINGS,
  });

  const [saved, setSaved] = useState(false);

  // ==========================================
  // LOAD SAVED SETTINGS
  // ==========================================

  useEffect(() => {

    try {

      const savedSettings = localStorage.getItem(
        SETTINGS_STORAGE_KEY
      );

      if (savedSettings) {

        const parsedSettings = JSON.parse(savedSettings);

        setSettings({
          ...DEFAULT_SETTINGS,
          ...parsedSettings,
        });

      }

    } catch (error) {

      console.error(
        "Unable to load settings:",
        error
      );

    }

  }, []);

  // ==========================================
  // HANDLE SETTING CHANGES
  // ==========================================

  const handleToggle = (key) => {

    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));

    setSaved(false);

  };

  // ==========================================
  // SAVE SETTINGS
  // ==========================================

  const handleSave = () => {

    try {

      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(settings)
      );

      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 2500);

    } catch (error) {

      console.error(
        "Unable to save settings:",
        error
      );

    }

  };

  // ==========================================
  // RESET SETTINGS
  // ==========================================

  const handleReset = () => {

    const confirmed = window.confirm(
      "Are you sure you want to reset all settings to default?"
    );

    if (!confirmed) return;

    const defaultValues = {
      ...DEFAULT_SETTINGS,
    };

    setSettings(defaultValues);

    try {

      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(defaultValues)
      );

      setSaved(false);

    } catch (error) {

      console.error(
        "Unable to reset settings:",
        error
      );

    }

  };

  // ==========================================
  // SETTING ITEM COMPONENT
  // ==========================================

  const SettingOption = ({
    icon: Icon,
    title,
    description,
    settingKey,
  }) => (

    <div className="settings-option">

      {/* SETTING INFORMATION */}

      <div className="settings-option-info">

        <div className="settings-option-icon">
          <Icon size={20} />
        </div>

        <div>

          <h4>{title}</h4>

          <p>{description}</p>

        </div>

      </div>

      {/* SETTING TOGGLE */}

      <button
        type="button"
        className={`settings-toggle ${
          settings[settingKey] ? "active" : ""
        }`}
        onClick={() => handleToggle(settingKey)}
        aria-label={`Toggle ${title}`}
        aria-pressed={Boolean(settings[settingKey])}
      >

        <span />

      </button>

    </div>

  );

  // ==========================================
  // MAIN SETTINGS PAGE
  // ==========================================

  return (

    <div className="settings-page">

      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div className="settings-header">

        <div>

          <h2>Settings</h2>

          <p>
            Manage your DeployMate preferences.
          </p>

        </div>

      </div>

      {/* ======================================
          PROJECT SCANNING SETTINGS
      ====================================== */}

      <div className="settings-section">

        <div className="settings-section-header">

          <Scan size={20} />

          <div>

            <h3>Project Scanning</h3>

            <p>
              Configure project scanning preferences.
            </p>

          </div>

        </div>

        {/* AUTOMATIC SCAN */}

        <SettingOption
          icon={Scan}
          title="Automatic Scan"
          description={
            settings.autoScan
              ? "Automatic scanning is enabled. Saved project folders with existing browser permission will be scanned when you open My Projects."
              : "Automatic scanning is disabled. Start scans manually from My Projects using the Scan Project button."
          }
          settingKey="autoScan"
        />

        {/* SCAN HIDDEN FILES */}

        <SettingOption
          icon={Eye}
          title="Scan Hidden Files"
          description="Include supported hidden files during project scanning."
          settingKey="scanHiddenFiles"
        />

      </div>

      {/* ======================================
          NOTIFICATION SETTINGS
      ====================================== */}

      <div className="settings-section">

        <div className="settings-section-header">

          <Bell size={20} />

          <div>

            <h3>Notifications</h3>

            <p>
              Manage application notifications.
            </p>

          </div>

        </div>

        {/* SHOW NOTIFICATIONS */}

        <SettingOption
          icon={Bell}
          title="Show Notifications"
          description="Enable or disable application notifications."
          settingKey="showNotifications"
        />

        {/* SCAN ALERTS */}

        <SettingOption
          icon={AlertTriangle}
          title="Scan Alerts"
          description="Receive alerts related to project scan results."
          settingKey="scanAlerts"
        />

        {/* DEPLOYMENT ALERTS */}

        <SettingOption
          icon={Rocket}
          title="Deployment Alerts"
          description="Receive alerts related to deployment checks."
          settingKey="deploymentAlerts"
        />

      </div>

      {/* ======================================
          SETTINGS ACTIONS
      ====================================== */}

      <div className="settings-actions">

        {/* RESET DEFAULTS */}

        <button
          type="button"
          className="settings-reset-btn"
          onClick={handleReset}
        >

          <RotateCcw size={16} />

          Reset Defaults

        </button>

        {/* SAVE SETTINGS */}

        <button
          type="button"
          className="settings-save-btn"
          onClick={handleSave}
        >

          <Save size={16} />

          {saved
            ? "Saved Successfully"
            : "Save Settings"}

        </button>

      </div>

    </div>

  );

};

export default SettingsPage;