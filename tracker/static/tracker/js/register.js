document.getElementById("registerForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const button = document.getElementById("registerButton");
    const messageDiv = document.getElementById("message");
    
    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Registering...';

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
        const response = await fetch("/api/register/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        if (response.status === 201) {
            messageDiv.innerHTML = `<div class="alert alert-success">Registered successfully. <a href="/login-page/">Login here</a>.</div>`;
            document.getElementById("registerForm").reset();
        } else {
            const errorData = await response.json();
            let errorMsg = '';
            for (let key in errorData) {
                errorMsg += `<strong>${key.charAt(0).toUpperCase() + key.slice(1)}:</strong> ${errorData[key]}<br>`;
            }
            messageDiv.innerHTML = `<div class="alert alert-danger">${errorMsg}</div>`;
        }
    } catch (error) {
        messageDiv.innerHTML = `<div class="alert alert-danger">A network error occurred. Please try again.</div>`;
    } finally {
        button.disabled = false;
        button.innerHTML = 'Register';
    }
});