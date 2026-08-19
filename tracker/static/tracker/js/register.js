document.getElementById("registerForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const button = document.getElementById("registerButton");
    const messageDiv = document.getElementById("message");
    
    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Registering...';
    messageDiv.innerHTML = '';

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    // Basic validation
    if (!username || !password) {
        messageDiv.innerHTML = `<div class="alert alert-danger">Please fill in all fields.</div>`;
        button.disabled = false;
        button.innerHTML = 'Register';
        return;
    }

    if (password.length < 8) {
        messageDiv.innerHTML = `<div class="alert alert-danger">Password must be at least 8 characters.</div>`;
        button.disabled = false;
        button.innerHTML = 'Register';
        return;
    }

    try {
        const response = await fetch("/api/register/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        if (response.status === 201) {
            messageDiv.innerHTML = `
                <div class="alert alert-success">
                    ✅ Registration successful! <br>
                    <a href="/login-page/" style="color: #00a381; font-weight: 600;">Click here to login</a>
                </div>
            `;
            document.getElementById("registerForm").reset();
        } else {
            const errorData = await response.json();
            let errorMsg = '';
            if (typeof errorData === 'object') {
                for (let key in errorData) {
                    errorMsg += `<strong>${key.charAt(0).toUpperCase() + key.slice(1)}:</strong> ${errorData[key]}<br>`;
                }
            } else {
                errorMsg = errorData.detail || "Registration failed. Please try again.";
            }
            messageDiv.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<div class="alert alert-danger">⚠️ Network error. Please check your connection.</div>`;
    } finally {
        button.disabled = false;
        button.innerHTML = 'Register';
    }
});

// Enter key support
document.getElementById("password").addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        document.getElementById("registerForm").dispatchEvent(new Event("submit"));
    }
});