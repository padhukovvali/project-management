const express = require("express");
const Notification = require("../models/Notification");

const router = express.Router();

router.get("/", async (req, res) => {
    const { userId } = req.query;
    const notifications = await Notification.find({ user: userId })
        .populate("project", "name")
        .sort({ createdAt: -1 })
        .limit(80);
    res.json(notifications);
});

router.put("/read-all", async (req, res) => {
    const { userId } = req.body;
    await Notification.updateMany({ user: userId, read: false }, { read: true });
    res.json({ message: "All marked read" });
});

router.put("/:id/read", async (req, res) => {
    const note = await Notification.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
    res.json(note);
});

module.exports = router;
