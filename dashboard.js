document.addEventListener("DOMContentLoaded", async () => {
    const user = getUser();
    if (!user) {
        window.location.href = "index.html";
        return;
    }

    renderAppNav("dashboard");

    let allUsers = [];
    try {
        allUsers = await api("/auth/users");
    } catch (_) {}

    const memberSelect = document.getElementById("memberSelect");
    allUsers
        .filter((u) => u._id !== user._id)
        .forEach((u) => {
            const opt = document.createElement("option");
            opt.value = u._id;
            opt.textContent = `${u.username} (${u.email})`;
            memberSelect.appendChild(opt);
        });

    async function loadProjects() {
        const projects = await api(`/projects?userId=${user._id}`);
        const grid = document.getElementById("projectGrid");
        if (!projects.length) {
            grid.innerHTML = '<p class="empty">No projects yet — create one below.</p>';
            return;
        }
        grid.innerHTML = projects
            .map(
                (p, i) => `
            <div class="card project-card" data-id="${p._id}" style="animation-delay:${i * 0.05}s">
                <h3>${escapeHtml(p.name)}</h3>
                <p>${escapeHtml(p.description || "No description")}</p>
                <div class="member-tags">
                    ${(p.members || []).map((m) => `<span class="tag">${escapeHtml(m.username || "")}</span>`).join("")}
                </div>
                <div class="project-meta">${p.members?.length || 0} members</div>
                <div style="margin-top:0.75rem;display:flex;gap:0.35rem;flex-wrap:wrap;">
                    <a href="board.html?id=${p._id}" class="nav-btn" onclick="event.stopPropagation()">Board</a>
                    <a href="team.html?project=${p._id}" class="nav-btn" onclick="event.stopPropagation()">Team</a>
                </div>
            </div>
        `
            )
            .join("");

        grid.querySelectorAll(".project-card").forEach((el) => {
            el.addEventListener("click", () => {
                window.location.href = `board.html?id=${el.dataset.id}`;
            });
        });
    }

    document.getElementById("createProjectForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const selected = Array.from(memberSelect.selectedOptions).map((o) => o.value);
        await api("/projects", {
            method: "POST",
            body: JSON.stringify({
                name: fd.get("name"),
                description: fd.get("description"),
                ownerId: user._id,
                memberIds: selected
            })
        });
        e.target.reset();
        showToast("Project created");
        loadProjects();
    });

    loadProjects();
});
