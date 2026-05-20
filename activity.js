document.addEventListener("DOMContentLoaded", async () => {
    const user = requireAuth();
    if (!user) return;
    renderAppNav("activity");

    const projects = await api(`/projects?userId=${user._id}`);
    const filter = document.getElementById("projectFilter");
    projects.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p._id;
        opt.textContent = p.name;
        filter.appendChild(opt);
    });

    async function load() {
        const projectId = filter.value;
        const qs = projectId ? `?projectId=${projectId}` : `?userId=${user._id}`;
        const activity = await api(`/activity${qs}`);
        const list = document.getElementById("activityList");

        if (!activity.length) {
            list.innerHTML = '<li class="empty">No activity yet</li>';
            return;
        }

        list.innerHTML = activity
            .map(
                (a, i) => `
            <li style="animation-delay:${i * 0.04}s">
                <span class="time">${new Date(a.createdAt).toLocaleString()} · ${escapeHtml(a.type)}</span>
                <p class="msg">${escapeHtml(a.message)}</p>
                <p style="font-size:0.8rem;color:var(--grey-500);margin-top:0.2rem;">
                    ${a.user?.username ? "@" + escapeHtml(a.user.username) : ""}
                    ${a.project?.name ? " · " + escapeHtml(a.project.name) : ""}
                </p>
            </li>
        `
            )
            .join("");
    }

    filter.addEventListener("change", load);
    load();
});
