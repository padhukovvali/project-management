const express = require("express");
const Activity = require("../models/Activity");
const Project = require("../models/Project");

const router = express.Router();

router.get("/", async (req, res) => {
    const { userId, projectId, limit = 50 } = req.query;
    const filter = {};

    if (projectId) {
        filter.project = projectId;
    } else if (userId) {
        const projects = await Project.find({
            $or: [{ owner: userId }, { members: userId }]
        }).select("_id");
        filter.project = { $in: projects.map((p) => p._id) };
    }

    const activity = await Activity.find(filter)
        .populate("user project", "username name")
        .sort({ createdAt: -1 })
        .limit(Number(limit));
    res.json(activity);
});

module.exports = router;
