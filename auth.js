document.addEventListener("DOMContentLoaded", () => {
    const user = getUser();
    if (user) {
        window.location.href = "dashboard.html";
        return;
    }

    const alertEl = document.getElementById("alert");
    const showAlert = (msg, err = false) => {
        alertEl.textContent = msg;
        alertEl.className = err ? "alert error" : "alert";
        alertEl.classList.remove("hidden");
    };

    document.getElementById("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
            const user = await api("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") })
            });
            setUser(user);
            window.location.href = "dashboard.html";
        } catch (err) {
            showAlert(err.message, true);
        }
    });

    document.getElementById("registerForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
            const user = await api("/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    username: fd.get("username"),
                    email: fd.get("email"),
                    password: fd.get("password")
                })
            });
            setUser(user);
            window.location.href = "dashboard.html";
        } catch (err) {
            showAlert(err.message, true);
        }
    });
});
