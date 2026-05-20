function requireAuth() {
    const user = getUser();
    if (!user) {
        window.location.href = "index.html";
        return null;
    }
    return user;
}

function renderAppNav(active = "") {
    const user = getUser();
    if (!user) return;
    const nav = document.getElementById("appNav");
    if (!nav) return;

    const links = [
        { id: "dashboard", href: "dashboard.html", label: "Projects" },
        { id: "activity", href: "activity.html", label: "Activity" },
        { id: "notifications", href: "notifications.html", label: "Alerts" },
        { id: "team", href: "team.html", label: "Team" },
        { id: "reports", href: "reports.html", label: "Reports" },
        { id: "settings", href: "settings.html", label: "Settings" }
    ];

    nav.innerHTML = `
        <span class="nav-user">@${escapeHtml(user.username)}</span>
        ${links
            .map(
                (l) =>
                    `<a href="${l.href}" class="nav-btn${active === l.id ? " active" : ""}">${l.label}</a>`
            )
            .join("")}
        <button type="button" id="logoutBtn" class="nav-btn">Logout</button>
    `;
    document.getElementById("logoutBtn")?.addEventListener("click", logout);
}
