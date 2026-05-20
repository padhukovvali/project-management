require("dotenv").config();

const path = require("path");
const http = require("http");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { Server } = require("socket.io");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const commentRoutes = require("./routes/commentRoutes");
const activityRoutes = require("./routes/activityRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const { projectRoom } = require("./routes/projectRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" }
});

app.set("io", io);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../client")));

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch((err) => console.error("MongoDB error:", err.message));

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Board API running" });
});

io.on("connection", (socket) => {
    socket.on("join:project", (projectId) => {
        socket.join(projectRoom(projectId));
    });

    socket.on("leave:project", (projectId) => {
        socket.leave(projectRoom(projectId));
    });

    socket.on("join:user", (userId) => {
        socket.join(`user:${userId}`);
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Board running at http://localhost:${PORT}`);
});
