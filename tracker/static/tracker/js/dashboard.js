// Check if token exists
const token = localStorage.getItem("access_token");
if (!token) {
    console.warn("User not logged in. Redirecting."); 
    window.location.href = "/login-page/";
}

// Logout function - redirects to logout page
function logout() {
    window.location.href = "/logout-page/";
}

// Optional: Add keyboard shortcut for logout (Ctrl+Shift+L)
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === 'L') {
        logout();
    }
});

// Optional: Auto-refresh token before expiry
function startTokenRefreshTimer() {
    // Refresh token every 4 minutes (if token lifetime is 5 min)
    setInterval(async function() {
        try {
            const refreshToken = localStorage.getItem("refresh_token");
            if (!refreshToken) return;
            
            const response = await fetch("/api/token/refresh/", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ refresh: refreshToken })
            });
            
            if (response.ok) {
                const data = await response.json();
                localStorage.setItem("access_token", data.access);
                console.log("Token refreshed automatically");
            }
        } catch (e) {
            console.log("Token refresh failed:", e);
        }
    }, 4 * 60 * 1000); // 4 minutes
}

// Start token refresh if logged in
if (token) {
    startTokenRefreshTimer();
}