document.getElementById("loginForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const button = document.getElementById("loginButton");
    const messageDiv = document.getElementById("message");

    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Logging in...';
    messageDiv.innerHTML = '';
    
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    // Basic validation
    if (!username || !password) {
        messageDiv.innerHTML = `<div class="alert alert-danger">Please fill in all fields.</div>`;
        button.disabled = false;
        button.innerHTML = 'Login';
        return;
    }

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
            
            // Show success message briefly
            messageDiv.innerHTML = `<div class="alert alert-success">✅ Login successful! Redirecting...</div>`;
            
            setTimeout(() => {
                window.location.href = "/dashboard-page/";
            }, 500);
        } else {
            const errorData = await response.json();
            let errorMsg = errorData.detail || "Invalid credentials! Please try again.";
            messageDiv.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<div class="alert alert-danger">⚠️ Network error. Please check your connection.</div>`;
    } finally {
        button.disabled = false;
        button.innerHTML = 'Login';
    }
});

// Enter key support for login
document.getElementById("password").addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        document.getElementById("loginForm").dispatchEvent(new Event("submit"));
    }
});