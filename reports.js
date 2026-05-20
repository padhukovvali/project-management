document.addEventListener("DOMContentLoaded", async () => {
    const user = requireAuth();
    if (!user) return;
    renderAppNav("reports");

    const stats = await api(`/tasks/stats/${user._id}`);
    const projects = await api(`/projects?userId=${user._id}`);

    document.getElementById("statsGrid").innerHTML = `
        <div class="stat-card"><strong>${stats.projects}</strong><span>Projects</span></div>
        <div class="stat-card"><strong>${stats.total}</strong><span>Total tasks</span></div>
        <div class="stat-card"><strong>${stats.todo}</strong><span>To do</span></div>
        <div class="stat-card"><strong>${stats.in_progress}</strong><span>In progress</span></div>
        <div class="stat-card"><strong>${stats.done}</strong><span>Done</span></div>
    `;

    const max = Math.max(stats.todo, stats.in_progress, stats.done, 1);
    const bars = [
        { label: "To do", val: stats.todo },
        { label: "In progress", val: stats.in_progress },
        { label: "Done", val: stats.done }
    ];
    document.getElementById("statusChart").innerHTML = bars
        .map(
            (b) => `
        <div class="bar-row">
            <span class="bar-label">${b.label}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${(b.val / max) * 100}%"></div></div>
            <span class="bar-val">${b.val}</span>
        </div>
    `
        )
        .join("");

    let allTasks = [];
    for (const p of projects) {
        const tasks = await api(`/tasks/project/${p._id}`);
        tasks.forEach((t) => (t.projectName = p.name));
        allTasks = allTasks.concat(tasks);
    }

    const upcoming = allTasks
        .filter((t) => t.status !== "done")
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 8);

    document.getElementById("upcomingList").innerHTML = upcoming.length
        ? upcoming
              .map(
                  (t) => `
            <div class="item">
                <span>${escapeHtml(t.title)} <small style="color:var(--grey-500);">(${escapeHtml(t.projectName)})</small></span>
                <span class="status">${t.status.replace("_", " ")}</span>
            </div>
        `
              )
              .join("")
        : '<p class="empty">No open tasks</p>';

    document.getElementById("projectSummary").innerHTML = projects.length
        ? projects
              .map(async (p) => {
                  const tasks = await api(`/tasks/project/${p._id}`);
                  const done = tasks.filter((t) => t.status === "done").length;
                  return `<div class="team-row"><div><strong>${escapeHtml(p.name)}</strong><p style="font-size:0.85rem;color:var(--grey-400);">${tasks.length} tasks · ${done} done</p></div><a href="board.html?id=${p._id}" class="nav-btn">Open board</a></div>`;
              })
        : '<p class="empty">No projects</p>';

    const summaries = await Promise.all(
        projects.map(async (p) => {
            const tasks = await api(`/tasks/project/${p._id}`);
            const done = tasks.filter((t) => t.status === "done").length;
            return { p, total: tasks.length, done };
        })
    );

    document.getElementById("projectSummary").innerHTML = summaries
        .map(
            ({ p, total, done }) => `
        <div class="team-row">
            <div>
                <strong>${escapeHtml(p.name)}</strong>
                <p style="font-size:0.85rem;color:var(--grey-400);">${total} tasks · ${done} completed</p>
            </div>
            <a href="board.html?id=${p._id}" class="nav-btn">Board</a>
        </div>
    `
        )
        .join("");
});
