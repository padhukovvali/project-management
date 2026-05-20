const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();

router.post("/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const exists = await User.findOne({ $or: [{ email }, { username }] });
        if (exists) return res.status(400).json({ message: "User already exists" });
        const hashed = await bcrypt.hash(password, 10);
        const user = await User.create({ username, email, password: hashed });
        res.status(201).json({ _id: user._id, username: user.username, email: user.email });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: "Invalid credentials" });
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ message: "Invalid credentials" });
        res.json({ _id: user._id, username: user.username, email: user.email });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.get("/users", async (req, res) => {
    const users = await User.find().select("username email");
    res.json(users);
});

router.get("/users/:id", async (req, res) => {
    const user = await User.findById(req.params.id).select("username email createdAt");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
});

router.put("/users/:id", async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const updates = {};
        if (username) updates.username = username;
        if (email) updates.email = email;
        if (password) updates.password = await bcrypt.hash(password, 10);
        const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select(
            "username email"
        );
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
