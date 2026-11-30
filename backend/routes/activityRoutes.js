// ==========================================
// DEPLOYMATE - ACTIVITY ROUTES
// MongoDB Activity History API
// ==========================================

const express = require("express");
const mongoose = require("mongoose");

const Activity = require("../models/Activity");
const Project = require("../models/Project");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// All activity routes require authentication
router.use(protect);

// ==========================================
// GET ALL ACCOUNT ACTIVITIES
// ==========================================

router.get("/", async (req, res) => {
  try {
    const activities = await Activity.find({
      user: req.user.id,
    }).sort({ timestamp: -1 });

    res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });

  } catch (error) {
    console.error("Fetch activities error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch activity history.",
    });
  }
});

// ==========================================
// GET ACTIVITIES FOR ONE PROJECT
// ==========================================

router.get("/project/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    // Verify project belongs to logged-in user
    const project = await Project.findOne({
      _id: projectId,
      user: req.user.id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const activities = await Activity.find({
      user: req.user.id,
      project: projectId,
    }).sort({ timestamp: -1 });

    res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });

  } catch (error) {
    console.error("Project activities error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch project activities.",
    });
  }
});

// ==========================================
// CREATE ACTIVITY
// ==========================================

router.post("/", async (req, res) => {
  try {
    const {
      projectId,
      type,
      title,
      status,
      summary,
      report,
      timestamp,
    } = req.body;

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "A valid project ID is required.",
      });
    }

    if (!type || !String(type).trim()) {
      return res.status(400).json({
        success: false,
        message: "Activity type is required.",
      });
    }

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: "Activity title is required.",
      });
    }

    // Verify project ownership
    const project = await Project.findOne({
      _id: projectId,
      user: req.user.id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const activity = await Activity.create({
      user: req.user.id,
      project: project._id,
      projectName: project.name,
      type: String(type).trim().toUpperCase(),
      title: String(title).trim(),
      status: status || "Completed",
      summary: summary ?? null,
      report: report ?? null,
      ...(timestamp && { timestamp }),
    });

    res.status(201).json({
      success: true,
      message: "Activity saved successfully.",
      activity,
    });

  } catch (error) {
    console.error("Create activity error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to save activity.",
    });
  }
});

// ==========================================
// CLEAR ONE PROJECT'S ACTIVITIES
// ==========================================

router.delete("/project/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    // Verify project ownership
    const project = await Project.findOne({
      _id: projectId,
      user: req.user.id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const result = await Activity.deleteMany({
      user: req.user.id,
      project: projectId,
    });

    res.status(200).json({
      success: true,
      message: "Project activity history cleared.",
      deletedCount: result.deletedCount,
    });

  } catch (error) {
    console.error("Clear project activities error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to clear project activity history.",
    });
  }
});

// ==========================================
// CLEAR ALL ACCOUNT ACTIVITIES
// ==========================================

router.delete("/", async (req, res) => {
  try {
    const result = await Activity.deleteMany({
      user: req.user.id,
    });

    res.status(200).json({
      success: true,
      message: "Account activity history cleared.",
      deletedCount: result.deletedCount,
    });

  } catch (error) {
    console.error("Clear account activities error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to clear activity history.",
    });
  }
});

module.exports = router;