document.getElementById("loginForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const button = document.getElementById("loginButton");
    const messageDiv = document.getElementById("message");

    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Logging in...';
    
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
        const response = await fetch("/api/token/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        if (response.status === 200) {
            const data = await response.json();
            localStorage.setItem("access_token", data.access);
            localStorage.setItem("refresh_token", data.refresh);
            window.location.href = "/dashboard-page/";
        } else {
            const errorData = await response.json();
            let errorMsg = errorData.detail || "Invalid credentials!";
            messageDiv.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<div class="alert alert-danger">A network error occurred. Please try again.</div>`;
    } finally {
        button.disabled = false;
        button.innerHTML = 'Login';
    }
});