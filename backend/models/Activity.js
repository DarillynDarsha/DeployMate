// ==========================================
// DEPLOYMATE - ACTIVITY MODEL
// MongoDB Activity History Storage
// ==========================================

const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    projectName: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      default: "Completed",
      trim: true,
    },

    summary: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // Additional deployment information
    report: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({
  user: 1,
  timestamp: -1,
});

activitySchema.index({
  user: 1,
  project: 1,
  timestamp: -1,
});

module.exports = mongoose.model("Activity", activitySchema);