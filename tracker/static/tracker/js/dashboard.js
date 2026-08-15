// Check if token exists
const token = localStorage.getItem("access_token");
if (!token) {
    console.warn("User not logged in. Redirecting."); 
    window.location.href = "/login-page/";
}

// Logout function - redirects to logout page
function logout() {
    // Optional: Add a small animation or confirmation
    // For immediate redirect to logout page
    window.location.href = "/logout-page/";
}

// Alternative: If you want to show a confirmation before logout
function logoutWithConfirm() {
    if (confirm("Are you sure you want to logout?")) {
        window.location.href = "/logout-page/";
    }
}

// Note: If you want to use the confirmation version,
// change the onclick in HTML to: onclick="logoutWithConfirm()"