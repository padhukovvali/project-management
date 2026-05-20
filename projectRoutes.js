const express = require("express");
const Project = require("../models/Project");
const { logActivity, notifyUsers, emitNotification } = require("../utils/feed");

const router = express.Router();

function projectRoom(id) {
    return `project:${id}`;
}

router.get("/", async (req, res) => {
    const { userId } = req.query;
    const projects = await Project.find({
        $or: [{ owner: userId }, { members: userId }]
    })
        .populate("owner members", "username email")
        .sort({ updatedAt: -1 });
    res.json(projects);
});

router.get("/:id", async (req, res) => {
    const project = await Project.findById(req.params.id).populate("owner members", "username email");
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json(project);
});

router.post("/", async (req, res) => {
    const { name, description, ownerId, memberIds = [] } = req.body;
    const members = [...new Set([ownerId, ...memberIds].filter(Boolean))];
    const project = await Project.create({
        name,
        description,
        owner: ownerId,
        members
    });
    const populated = await Project.findById(project._id).populate("owner members", "username email");
    const io = req.app.get("io");
    const msg = `New project created: ${name}`;
    const memberIds = members.map((m) => m.toString());
    await logActivity({ userId: ownerId, projectId: project._id, type: "project", message: msg });
    await notifyUsers({ userIds: memberIds, projectId: project._id, type: "project", message: msg });
    emitNotification(io, memberIds, { type: "project", message: msg });
    res.status(201).json(populated);
});

router.put("/:id/members", async (req, res) => {
    const { memberId, addedBy } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });
    const memberSet = new Set(project.members.map((m) => m.toString()));
    if (!memberSet.has(String(memberId))) {
        project.members.push(memberId);
        await project.save();
    }
    const populated = await Project.findById(project._id).populate("owner members", "username email");
    const io = req.app.get("io");
    const msg = `New member added to ${project.name}`;
    io?.to(projectRoom(project._id)).emit("project:updated", populated);
    await logActivity({ userId: addedBy, projectId: project._id, type: "team", message: msg });
    await notifyUsers({ userIds: [memberId], projectId: project._id, type: "team", message: msg });
    emitNotification(io, [memberId], { type: "team", message: msg });
    res.json(populated);
});

router.delete("/:id", async (req, res) => {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json({ message: "Project deleted" });
});

module.exports = router;
module.exports.projectRoom = projectRoom;
