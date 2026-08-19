// Clear all stored tokens and session data
function performLogout() {
    // Clear JWT tokens
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    
    // Clear any other session data
    localStorage.clear();
    
    // Clear sessionStorage if used
    sessionStorage.clear();
    
    // Show a brief message before redirecting
    const card = document.querySelector('.logout-card');
    if (card) {
        card.innerHTML = `
            <div class="logout-icon">✅</div>
            <h3>Logged out successfully!</h3>
            <p class="text-muted">Redirecting to login page...</p>
            <div style="margin-top: 16px;">
                <div class="spinner" style="width: 30px; height: 30px;"></div>
            </div>
        `;
    }
    
    // Redirect after a short delay
    setTimeout(() => {
        window.location.href = "/login-page/";
    }, 1200);
}

// Execute logout when page loads
document.addEventListener('DOMContentLoaded', performLogout);