// ==========================================
// DEPLOYMATE - PROJECT ACTIVITY HISTORY
// ==========================================

// ==========================================
// 1. STORAGE CONFIGURATION
// ==========================================

const HISTORY_STORAGE_KEY = "deploymate_project_history";

const MAX_ACTIVITIES_PER_PROJECT = 100;


// ==========================================
// 2. GET PROJECT HISTORY
// Supports both all-project and single-project history
// ==========================================

export const getProjectHistory = (projectId = null) => {

  try {

    const history = localStorage.getItem(HISTORY_STORAGE_KEY);

    if (!history) {
      return projectId !== null ? [] : {};
    }

    const parsedHistory = JSON.parse(history);

    const validHistory =
      parsedHistory &&
      typeof parsedHistory === "object" &&
      !Array.isArray(parsedHistory)
        ? parsedHistory
        : {};

    // Return history for one project
    if (projectId !== null && projectId !== undefined) {

      const projectActivities = validHistory[String(projectId)];

      return Array.isArray(projectActivities)
        ? projectActivities
        : [];

    }

    // Return history for all projects
    return validHistory;

  } catch (error) {

    console.error("Unable to load project history:", error);

    return projectId !== null ? [] : {};

  }

};


// ==========================================
// 3. SAVE PROJECT ACTIVITY
// ==========================================

export const saveProjectActivity = (projectId, activity) => {

  try {

    if (
      projectId === undefined ||
      projectId === null ||
      !activity ||
      typeof activity !== "object"
    ) {
      console.error("Invalid project activity data.");
      return null;
    }

    const normalizedProjectId = String(projectId);

    const history = getProjectHistory();

    if (!Array.isArray(history[normalizedProjectId])) {
      history[normalizedProjectId] = [];
    }

    // Create new activity

    const newActivity = {

      ...activity,

      id: `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`,

      projectId: normalizedProjectId,

      timestamp: new Date().toISOString(),

    };

    // Add latest activity first

    history[normalizedProjectId].unshift(newActivity);

    // Keep latest 100 activities

    history[normalizedProjectId] =
      history[normalizedProjectId].slice(
        0,
        MAX_ACTIVITIES_PER_PROJECT
      );

    // Save to local storage

    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(history)
    );

    return newActivity;

  } catch (error) {

    console.error("Unable to save project activity:", error);

    return null;

  }

};


// ==========================================
// 4. GET HISTORY FOR ONE PROJECT
// ==========================================

export const getProjectActivity = (projectId) => {

  if (projectId === undefined || projectId === null) {
    return [];
  }

  return getProjectHistory(projectId);

};


// ==========================================
// 5. CLEAR ONE PROJECT HISTORY
// ==========================================

export const clearProjectHistory = (projectId) => {

  try {

    if (projectId === undefined || projectId === null) {
      return false;
    }

    const history = getProjectHistory();

    delete history[String(projectId)];

    localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(history)
    );

    return true;

  } catch (error) {

    console.error("Unable to clear project history:", error);

    return false;

  }

};


// ==========================================
// 6. CLEAR PROJECT HISTORY
// Supports one project or all projects
// ==========================================

export const clearAllProjectHistory = (projectId = null) => {

  try {

    // Clear one project's history
    if (projectId !== null && projectId !== undefined) {

      return clearProjectHistory(projectId);

    }

    // Clear all projects' history
    localStorage.removeItem(HISTORY_STORAGE_KEY);

    return true;

  } catch (error) {

    console.error("Unable to clear project history:", error);

    return false;

  }

};


// ==========================================
// 7. GET TOTAL ACTIVITY COUNT
// ==========================================

export const getTotalActivityCount = () => {

  const history = getProjectHistory();

  return Object.values(history).reduce(

    (total, activities) => {

      return total + (
        Array.isArray(activities)
          ? activities.length
          : 0
      );

    },

    0

  );

};