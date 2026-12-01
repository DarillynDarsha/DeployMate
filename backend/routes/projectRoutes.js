// ==========================================
// DEPLOYMATE - PROJECT ROUTES
// ==========================================

const express = require("express");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// All project routes require authentication
router.use(protect);

// ==========================================
// GET ALL PROJECTS - Logged-in user only
// ==========================================

router.get("/", async (req, res) => {
  try {
    const projects = await Project.find({
      user: req.user.id,
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch projects.",
    });
  }
});

// ==========================================
// CREATE NEW PROJECT
// ==========================================

router.post("/", async (req, res) => {
  try {
    const { name, description, stack } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required.",
      });
    }

    const project = await Project.create({
      user: req.user.id,
      name: name.trim(),
      description: description || "",
      stack: Array.isArray(stack) ? stack : [],
    });

    res.status(201).json({
      success: true,
      message: "Project created successfully.",
      project,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create project.",
    });
  }
});

// ==========================================
// GET SINGLE PROJECT
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch project.",
    });
  }
});

// ==========================================
// UPDATE PROJECT
// ==========================================

router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "stack",
      "status",
      "lastScan",
      "issues",
      "critical",
      "scanResults",
      "testingFindings",
      "scannedFiles",
      "totalFiles",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.name !== undefined) {
      if (typeof updates.name !== "string" || !updates.name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Project name cannot be empty.",
        });
      }

      updates.name = updates.name.trim();
    }

    const project = await Project.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
      },
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Project updated successfully.",
      project,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update project.",
    });
  }
});

// ==========================================
// DELETE PROJECT
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Project deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete project.",
    });
  }
});

module.exports = router;