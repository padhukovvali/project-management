document.addEventListener("DOMContentLoaded", async () => {
    const user = requireAuth();
    if (!user) return;
    renderAppNav("settings");

    const profile = await api(`/auth/users/${user._id}`);
    document.getElementById("username").value = profile.username;
    document.getElementById("email").value = profile.email;

    const alertEl = document.getElementById("alert");
    const show = (msg, err = false) => {
        alertEl.textContent = msg;
        alertEl.className = err ? "alert error" : "alert";
        alertEl.classList.remove("hidden");
    };

    document.getElementById("profileForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
            const updated = await api(`/auth/users/${user._id}`, {
                method: "PUT",
                body: JSON.stringify({
                    username: fd.get("username"),
                    email: fd.get("email")
                })
            });
            setUser({ ...user, ...updated });
            show("Profile saved");
            renderAppNav("settings");
        } catch (err) {
            show(err.message, true);
        }
    });

    document.getElementById("passwordForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = new FormData(e.target).get("password");
        if (!password) return;
        try {
            await api(`/auth/users/${user._id}`, {
                method: "PUT",
                body: JSON.stringify({ password })
            });
            e.target.reset();
            show("Password updated");
        } catch (err) {
            show(err.message, true);
        }
    });
});
