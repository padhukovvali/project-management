const express = require("express");
const Task = require("../models/Task");
const Project = require("../models/Project");
const { projectRoom } = require("./projectRoutes");
const { logActivity, notifyUsers, emitNotification } = require("../utils/feed");

const router = express.Router();

async function projectMemberIds(projectId) {
    const p = await Project.findById(projectId);
    return p ? [...new Set([p.owner.toString(), ...p.members.map((m) => m.toString())])] : [];
}

router.get("/project/:projectId", async (req, res) => {
    const tasks = await Task.find({ project: req.params.projectId })
        .populate("assignee createdBy", "username email")
        .sort({ order: 1, createdAt: -1 });
    res.json(tasks);
});

router.get("/stats/:userId", async (req, res) => {
    const projects = await Project.find({
        $or: [{ owner: req.params.userId }, { members: req.params.userId }]
    }).select("_id");
    const projectIds = projects.map((p) => p._id);
    const tasks = await Task.find({ project: { $in: projectIds } });
    res.json({
        total: tasks.length,
        todo: tasks.filter((t) => t.status === "todo").length,
        in_progress: tasks.filter((t) => t.status === "in_progress").length,
        done: tasks.filter((t) => t.status === "done").length,
        projects: projectIds.length
    });
});

router.post("/", async (req, res) => {
    const { projectId, title, description, status, assignee, createdBy } = req.body;
    const count = await Task.countDocuments({ project: projectId });
    const task = await Task.create({
        project: projectId,
        title,
        description,
        status: status || "todo",
        assignee: assignee || null,
        createdBy,
        order: count
    });
    const populated = await Task.findById(task._id).populate("assignee createdBy", "username email");
    const io = req.app.get("io");
    const memberIds = await projectMemberIds(projectId);
    const msg = `New task: ${title}`;
    io?.to(projectRoom(projectId)).emit("task:created", populated);
    await logActivity({ userId: createdBy, projectId, type: "task", message: msg });
    await notifyUsers({ userIds: memberIds, projectId, type: "task", message: msg });
    emitNotification(io, memberIds, { type: "task", message: msg });
    res.status(201).json(populated);
});

router.put("/:id", async (req, res) => {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate(
        "assignee createdBy",
        "username email"
    );
    if (!task) return res.status(404).json({ message: "Task not found" });
    const io = req.app.get("io");
    const memberIds = await projectMemberIds(task.project);
    const msg = `Task updated: ${task.title}`;
    io?.to(projectRoom(task.project)).emit("task:updated", task);
    await logActivity({ userId: req.body.updatedBy, projectId: task.project, type: "task", message: msg });
    await notifyUsers({ userIds: memberIds, projectId: task.project, type: "task", message: msg });
    res.json(task);
});

router.delete("/:id", async (req, res) => {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    const io = req.app.get("io");
    const memberIds = await projectMemberIds(task.project);
    const msg = `Task deleted: ${task.title}`;
    io?.to(projectRoom(task.project)).emit("task:deleted", { _id: task._id });
    await logActivity({ userId: req.query.userId, projectId: task.project, type: "task", message: msg });
    await notifyUsers({ userIds: memberIds, projectId: task.project, type: "delete", message: msg });
    res.json({ message: "Task deleted" });
});

module.exports = router;
