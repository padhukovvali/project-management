document.addEventListener("DOMContentLoaded", async () => {
    const user = requireAuth();
    if (!user) return;
    renderAppNav("team");

    const projects = await api(`/projects?userId=${user._id}`);
    const allUsers = await api("/auth/users");
    const projectSelect = document.getElementById("projectSelect");
    const newMemberSelect = document.getElementById("newMemberSelect");

    projects.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p._id;
        opt.textContent = p.name;
        projectSelect.appendChild(opt);
    });

    let currentProject = null;

    async function loadTeam(projectId) {
        if (!projectId) {
            document.getElementById("teamCard").classList.add("hidden");
            document.getElementById("teamPlaceholder").classList.remove("hidden");
            return;
        }
        currentProject = await api(`/projects/${projectId}`);
        document.getElementById("teamCard").classList.remove("hidden");
        document.getElementById("teamPlaceholder").classList.add("hidden");
        document.getElementById("teamProjectName").textContent = currentProject.name + " — Members";

        const memberIds = new Set(
            [currentProject.owner._id || currentProject.owner, ...currentProject.members.map((m) => m._id || m)].map(String)
        );

        newMemberSelect.innerHTML = '<option value="">Choose user...</option>';
        allUsers
            .filter((u) => !memberIds.has(u._id))
            .forEach((u) => {
                const opt = document.createElement("option");
                opt.value = u._id;
                opt.textContent = `${u.username} (${u.email})`;
                newMemberSelect.appendChild(opt);
            });

        const owner = currentProject.owner;
        const members = currentProject.members || [];
        const rows = [
            { user: owner, role: "Owner" },
            ...members
                .filter((m) => (m._id || m) !== (owner._id || owner))
                .map((m) => ({ user: m, role: "Member" }))
        ];

        document.getElementById("memberList").innerHTML = rows
            .map(
                ({ user: u, role }) => `
            <div class="team-row">
                <div>
                    <strong>${escapeHtml(u.username)}</strong>
                    <p style="font-size:0.85rem;color:var(--grey-400);">${escapeHtml(u.email)}</p>
                </div>
                <span class="role">${role}</span>
            </div>
        `
            )
            .join("");
    }

    projectSelect.addEventListener("change", () => loadTeam(projectSelect.value));

    document.getElementById("addMemberForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const memberId = newMemberSelect.value;
        if (!memberId || !currentProject) return;
        await api(`/projects/${currentProject._id}/members`, {
            method: "PUT",
            body: JSON.stringify({ memberId, addedBy: user._id })
        });
        showToast("Member added");
        loadTeam(currentProject._id);
    });

    const params = new URLSearchParams(location.search);
    if (params.get("project")) {
        projectSelect.value = params.get("project");
        loadTeam(params.get("project"));
    }
});
