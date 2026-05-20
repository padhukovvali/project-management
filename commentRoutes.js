const express = require("express");
const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Project = require("../models/Project");
const { projectRoom } = require("./projectRoutes");
const { logActivity, notifyUsers, emitNotification } = require("../utils/feed");

const router = express.Router();

router.get("/task/:taskId", async (req, res) => {
    const comments = await Comment.find({ task: req.params.taskId })
        .populate("author", "username email")
        .sort({ createdAt: 1 });
    res.json(comments);
});

router.post("/", async (req, res) => {
    const { taskId, authorId, content } = req.body;
    const comment = await Comment.create({ task: taskId, author: authorId, content });
    const populated = await Comment.findById(comment._id).populate("author", "username email");
    const task = await Task.findById(taskId);
    const io = req.app.get("io");
    if (task) {
        const project = await Project.findById(task.project);
        const memberIds = project
            ? [...new Set([project.owner.toString(), ...project.members.map((m) => m.toString())])]
            : [];
        const msg = `New comment on "${task.title}"`;
        io?.to(projectRoom(task.project)).emit("comment:added", { comment: populated, taskId });
        await logActivity({ userId: authorId, projectId: task.project, type: "comment", message: msg });
        await notifyUsers({ userIds: memberIds, projectId: task.project, type: "comment", message: msg });
        emitNotification(io, memberIds, { type: "comment", message: msg });
    }
    res.status(201).json(populated);
});

module.exports = router;
