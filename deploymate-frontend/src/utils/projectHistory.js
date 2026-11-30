// ==========================================
// DEPLOYMATE - PROJECT ACTIVITY HISTORY
// MongoDB API Integration
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const ACTIVITIES_ENDPOINT = `${API_BASE_URL}/api/activities`;

// ==========================================
// AUTHENTICATION HEADERS
// ==========================================

const getHeaders = () => {
  const token = localStorage.getItem("deploymate_token");

  return {
    "Content-Type": "application/json",
    ...(token && {
      Authorization: `Bearer ${token}`,
    }),
  };
};

// ==========================================
// NORMALIZE ACTIVITY RESPONSE
// ==========================================

const normalizeActivity = (activity) => ({
  ...activity,
  id: activity._id || activity.id,
  projectId: String(activity.project?._id || activity.project),
  timestamp: activity.timestamp || activity.createdAt,
});

// ==========================================
// GET ALL ACCOUNT ACTIVITIES
// ==========================================

export const getAllProjectActivities = async () => {
  try {
    const response = await fetch(ACTIVITIES_ENDPOINT, {
      method: "GET",
      headers: getHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to fetch activity history."
      );
    }

    return (data.activities || []).map(normalizeActivity);

  } catch (error) {
    console.error("Unable to fetch activities:", error);
    throw error;
  }
};

// ==========================================
// GET ACTIVITIES GROUPED BY PROJECT
// ==========================================

export const getProjectHistory = async (projectId = null) => {
  try {
    const activities = await getAllProjectActivities();

    if (projectId !== null && projectId !== undefined) {
      return activities.filter(
        (activity) =>
          String(activity.projectId) === String(projectId)
      );
    }

    return activities.reduce((history, activity) => {
      const id = String(activity.projectId);

      if (!history[id]) {
        history[id] = [];
      }

      history[id].push(activity);

      return history;
    }, {});

  } catch (error) {
    console.error("Unable to load project history:", error);
    throw error;
  }
};

// ==========================================
// GET ONE PROJECT'S ACTIVITIES
// ==========================================

export const getProjectActivity = async (projectId) => {
  try {
    if (!projectId) return [];

    const response = await fetch(
      `${ACTIVITIES_ENDPOINT}/project/${projectId}`,
      {
        method: "GET",
        headers: getHeaders(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to fetch project activities."
      );
    }

    return (data.activities || []).map(normalizeActivity);

  } catch (error) {
    console.error("Unable to fetch project activities:", error);
    throw error;
  }
};

// ==========================================
// SAVE PROJECT ACTIVITY
// ==========================================

export const saveProjectActivity = async (projectId, activity) => {
  try {
    if (!projectId || !activity || typeof activity !== "object") {
      console.error("Invalid project activity data.");
      return null;
    }

    const payload = {
      projectId: String(projectId),
      type: String(activity.type || "SCAN").toUpperCase(),
      title: activity.title || "Activity Completed",
      status: activity.status || "Completed",

      summary:
        activity.summary ??
        (activity.description
          ? { description: activity.description }
          : null),

      report: activity.report ?? null,
    };

    const response = await fetch(ACTIVITIES_ENDPOINT, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to save project activity."
      );
    }

    console.log("Activity saved to MongoDB:", data.activity);

    return normalizeActivity(data.activity);

  } catch (error) {
    console.error("Unable to save project activity:", error);
    return null;
  }
};

// ==========================================
// CLEAR ONE PROJECT'S HISTORY
// ==========================================

export const clearProjectHistory = async (projectId) => {
  try {
    if (!projectId) return false;

    const response = await fetch(
      `${ACTIVITIES_ENDPOINT}/project/${projectId}`,
      {
        method: "DELETE",
        headers: getHeaders(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to clear project history."
      );
    }

    return true;

  } catch (error) {
    console.error("Unable to clear project history:", error);
    return false;
  }
};

// ==========================================
// CLEAR PROJECT OR ACCOUNT HISTORY
// ==========================================

export const clearAllProjectHistory = async (projectId = null) => {
  try {
    if (projectId !== null && projectId !== undefined) {
      return await clearProjectHistory(projectId);
    }

    const response = await fetch(ACTIVITIES_ENDPOINT, {
      method: "DELETE",
      headers: getHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to clear activity history."
      );
    }

    return true;

  } catch (error) {
    console.error("Unable to clear activity history:", error);
    return false;
  }
};

// ==========================================
// GET TOTAL ACTIVITY COUNT
// ==========================================

export const getTotalActivityCount = async () => {
  try {
    const activities = await getAllProjectActivities();
    return activities.length;
  } catch (error) {
    console.error("Unable to count activities:", error);
    return 0;
  }
};