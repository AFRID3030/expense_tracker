// Clear all stored tokens and session data
function performLogout() {
    // Clear JWT tokens
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    
    // Clear any other session data
    localStorage.clear();
    
    // Clear sessionStorage if used
    sessionStorage.clear();
    
    // Redirect after a short delay to show the animation
    setTimeout(() => {
        window.location.href = "/login-page/";
    }, 1500);
}

// Execute logout when page loads
document.addEventListener('DOMContentLoaded', performLogout);