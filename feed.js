const Activity = require("../models/Activity");
const Notification = require("../models/Notification");

async function logActivity({ userId, projectId, type, message }) {
    return Activity.create({
        user: userId,
        project: projectId,
        type,
        message
    });
}

async function notifyUsers({ userIds, projectId, type, message }) {
    const unique = [...new Set(userIds.filter(Boolean))];
    const docs = unique.map((userId) => ({
        user: userId,
        project: projectId,
        type,
        message
    }));
    if (!docs.length) return [];
    return Notification.insertMany(docs);
}

function emitNotification(io, userIds, payload) {
    userIds.forEach((id) => {
        io?.to(`user:${id}`).emit("notification", payload);
    });
}

module.exports = { logActivity, notifyUsers, emitNotification };
