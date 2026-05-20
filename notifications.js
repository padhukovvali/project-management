document.addEventListener("DOMContentLoaded", async () => {
    const user = requireAuth();
    if (!user) return;
    renderAppNav("notifications");

    async function load() {
        const list = await api(`/notifications?userId=${user._id}`);
        const el = document.getElementById("notifList");
        if (!list.length) {
            el.innerHTML = '<p class="empty">No notifications yet</p>';
            return;
        }
        el.innerHTML = list
            .map(
                (n) => `
            <div class="notif-item ${n.read ? "" : "unread"}" data-id="${n._id}">
                <div>
                    <span class="badge">${escapeHtml(n.type)}</span>
                    <p style="margin-top:0.35rem;">${escapeHtml(n.message)}</p>
                    ${n.project?.name ? `<p style="font-size:0.8rem;color:var(--grey-500);margin-top:0.25rem;">${escapeHtml(n.project.name)}</p>` : ""}
                    <p class="time" style="font-family:var(--mono);font-size:0.65rem;color:var(--grey-500);margin-top:0.35rem;">${new Date(n.createdAt).toLocaleString()}</p>
                </div>
                ${!n.read ? `<button type="button" class="btn-sm outline mark-read" data-id="${n._id}">Read</button>` : ""}
            </div>
        `
            )
            .join("");

        el.querySelectorAll(".mark-read").forEach((btn) => {
            btn.addEventListener("click", async () => {
                await api(`/notifications/${btn.dataset.id}/read`, { method: "PUT" });
                load();
            });
        });
    }

    document.getElementById("markAllRead").addEventListener("click", async () => {
        await api("/notifications/read-all", {
            method: "PUT",
            body: JSON.stringify({ userId: user._id })
        });
        showToast("All marked read");
        load();
    });

    if (typeof io !== "undefined") {
        const socket = io();
        socket.emit("join:user", user._id);
        socket.on("notification", () => {
            load();
            showToast("New alert");
        });
    }

    load();
});
