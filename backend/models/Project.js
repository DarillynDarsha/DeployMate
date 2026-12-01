
// ==========================================
// DEPLOYMATE - PROJECT MODEL
// ==========================================

const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    // Project owner
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Basic project information
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      default: "",
      maxlength: 500,
    },

    stack: {
      type: [String],
      default: [],
    },

    // Scan information
    status: {
      type: String,
      enum: ["Not Scanned", "Completed", "Issues Found", "Failed"],
      default: "Not Scanned",
    },

    lastScan: {
      type: Date,
      default: null,
    },

    issues: {
      type: Number,
      default: 0,
      min: 0,
    },

    critical: {
      type: Number,
      default: 0,
      min: 0,
    },

    scanResults: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    testingFindings: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    scannedFiles: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalFiles: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Efficient user-specific project lookup
projectSchema.index({ user: 1, updatedAt: -1 });

module.exports = mongoose.model("Project", projectSchema);
