const COLUMNS = [
    { id: "todo", label: "To Do" },
    { id: "in_progress", label: "In Progress" },
    { id: "done", label: "Done" }
];

let socket;
let project;
let tasks = [];
let members = [];
let activeTaskId = null;

document.addEventListener("DOMContentLoaded", async () => {
    const user = getUser();
    if (!user) {
        window.location.href = "index.html";
        return;
    }

    const params = new URLSearchParams(location.search);
    const projectId = params.get("id");
    if (!projectId) {
        window.location.href = "dashboard.html";
        return;
    }

    renderAppNav("");

    project = await api(`/projects/${projectId}`);
    document.getElementById("boardTitle").textContent = project.name;
    document.getElementById("boardDesc").textContent = project.description || "";

    members = project.members || [];
    populateAssigneeSelects();
    initSocket(projectId);
    await loadTasks(projectId);
    renderBoard();

    document.getElementById("newTaskForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await api("/tasks", {
            method: "POST",
            body: JSON.stringify({
                projectId,
                title: fd.get("title"),
                description: fd.get("description"),
                assignee: fd.get("assignee") || null,
                createdBy: user._id
            })
        });
        e.target.reset();
        showToast("Task created");
    });

    document.getElementById("closeModal").addEventListener("click", closeModal);
    document.getElementById("modalOverlay").addEventListener("click", (e) => {
        if (e.target.id === "modalOverlay") closeModal();
    });

    document.getElementById("saveTaskBtn").addEventListener("click", saveTask);
    document.getElementById("deleteTaskBtn").addEventListener("click", deleteTask);
    document.getElementById("commentForm").addEventListener("submit", postComment);
});

function initSocket(projectId) {
    socket = io();
    socket.emit("join:project", projectId);

    socket.on("task:created", (task) => {
        if (!tasks.find((t) => t._id === task._id)) {
            tasks.push(task);
            renderBoard();
            showToast("New task added");
        }
    });

    socket.on("task:updated", (task) => {
        const i = tasks.findIndex((t) => t._id === task._id);
        if (i >= 0) tasks[i] = task;
        else tasks.push(task);
        renderBoard();
        if (activeTaskId === task._id) openTaskModal(task._id);
    });

    socket.on("task:deleted", ({ _id }) => {
        tasks = tasks.filter((t) => t._id !== _id);
        renderBoard();
        closeModal();
        showToast("Task removed");
    });

    socket.on("comment:added", ({ taskId }) => {
        if (activeTaskId === taskId) loadComments(taskId);
        showToast("New comment");
    });

    socket.on("notification", (data) => {
        if (data?.message) showToast(data.message);
    });
}

async function loadTasks(projectId) {
    tasks = await api(`/tasks/project/${projectId}`);
}

function populateAssigneeSelects() {
    ["taskAssignee", "modalAssignee"].forEach((id) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = '<option value="">Unassigned</option>';
        members.forEach((m) => {
            const opt = document.createElement("option");
            opt.value = m._id;
            opt.textContent = m.username;
            sel.appendChild(opt);
        });
    });
}

function renderBoard() {
    const board = document.getElementById("kanban");
    board.innerHTML = COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        return `
            <div class="column" data-status="${col.id}">
                <div class="column-head">
                    <span>${col.label}</span>
                    <span class="column-count">${colTasks.length}</span>
                </div>
                <div class="column-body" id="col-${col.id}"></div>
            </div>
        `;
    }).join("");

    COLUMNS.forEach((col) => {
        const body = document.getElementById(`col-${col.id}`);
        const colTasks = tasks.filter((t) => t.status === col.id);
        if (!colTasks.length) {
            body.innerHTML = '<p class="empty" style="padding:1rem;font-size:0.65rem;">—</p>';
            return;
        }
        colTasks.forEach((task) => {
            const card = document.createElement("div");
            card.className = "task-card";
            card.innerHTML = `
                <h4>${escapeHtml(task.title)}</h4>
                <div class="assignee">${task.assignee ? "→ " + escapeHtml(task.assignee.username) : "unassigned"}</div>
                <div class="task-actions">
                    ${COLUMNS.filter((c) => c.id !== col.id)
                        .map(
                            (c) =>
                                `<button type="button" class="btn-sm outline" data-move="${task._id}" data-status="${c.id}">${c.label}</button>`
                        )
                        .join("")}
                </div>
            `;
            card.addEventListener("click", (e) => {
                if (e.target.dataset.move) return;
                openTaskModal(task._id);
            });
            card.querySelectorAll("[data-move]").forEach((btn) => {
                btn.addEventListener("click", async (e) => {
                    e.stopPropagation();
                    await api(`/tasks/${task._id}`, {
                        method: "PUT",
                        body: JSON.stringify({ status: btn.dataset.status, updatedBy: user._id })
                    });
                });
            });
            body.appendChild(card);
        });
    });
}

async function openTaskModal(taskId) {
    activeTaskId = taskId;
    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    document.getElementById("modalOverlay").classList.remove("hidden");
    document.getElementById("modalTitle").value = task.title;
    document.getElementById("modalDesc").value = task.description || "";
    document.getElementById("modalAssignee").value = task.assignee?._id || task.assignee || "";
    document.getElementById("modalStatus").value = task.status;
    await loadComments(taskId);
}

function closeModal() {
    activeTaskId = null;
    document.getElementById("modalOverlay").classList.add("hidden");
}

async function saveTask() {
    if (!activeTaskId) return;
    const user = getUser();
    await api(`/tasks/${activeTaskId}`, {
        method: "PUT",
        body: JSON.stringify({
            title: document.getElementById("modalTitle").value,
            description: document.getElementById("modalDesc").value,
            assignee: document.getElementById("modalAssignee").value || null,
            status: document.getElementById("modalStatus").value,
            updatedBy: getUser()._id
        })
    });
    showToast("Task saved");
    closeModal();
}

async function deleteTask() {
    if (!activeTaskId || !confirm("Delete this task?")) return;
    await api(`/tasks/${activeTaskId}?userId=${getUser()._id}`, { method: "DELETE" });
}

async function loadComments(taskId) {
    const comments = await api(`/comments/task/${taskId}`);
    document.getElementById("commentsList").innerHTML = comments.length
        ? comments
              .map(
                  (c) =>
                      `<div class="comment"><strong>${escapeHtml(c.author?.username)}</strong><br>${escapeHtml(c.content)}</div>`
              )
              .join("")
        : '<p class="empty" style="padding:0.5rem;">No comments</p>';
}

async function postComment(e) {
    e.preventDefault();
    const user = getUser();
    const content = document.getElementById("commentInput").value;
    await api("/comments", {
        method: "POST",
        body: JSON.stringify({ taskId: activeTaskId, authorId: user._id, content })
    });
    document.getElementById("commentInput").value = "";
    await loadComments(activeTaskId);
}
