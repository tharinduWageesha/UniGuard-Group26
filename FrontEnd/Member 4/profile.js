/* =====================================================
   SUPPORT AGENT PROFILE MANAGEMENT (MEMBER 4)
===================================================== */

document.addEventListener("DOMContentLoaded", function () {
    checkAuthAndLoadProfile();
    updateClock();
    setInterval(updateClock, 1000);
    setupProfileForm();
});

let currentUser = null;

async function checkAuthAndLoadProfile() {
    try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=check_auth');
        const data = await response.json();

        if (!response.ok || !data.authenticated) {
            window.location.href = "login.html";
            return;
        }

        currentUser = data.user;
        populateProfileFields(currentUser);
    } catch (e) {
        const storedUser = sessionStorage.getItem("uniguard_user");
        if (storedUser) {
            currentUser = JSON.parse(storedUser);
            populateProfileFields(currentUser);
        } else {
            window.location.href = "login.html";
        }
    }
}

function populateProfileFields(user) {
    if (!user) return;

    const fullName = `${user.fname || ''} ${user.lname || ''}`.trim() || user.username;
    
    // Header
    const headerName = document.getElementById("headerName");
    if (headerName) headerName.textContent = fullName;

    // Profile Card
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profileRole = document.getElementById("profileRole");

    if (profileName) profileName.textContent = fullName;
    if (profileEmail) profileEmail.textContent = user.email || 'support@uniguard.lk';
    if (profileRole) profileRole.textContent = user.role || 'Support Agent';

    // Form inputs
    const fnameInput = document.getElementById("fname") || document.getElementById("firstName");
    const lnameInput = document.getElementById("lname") || document.getElementById("lastName");
    const emailInput = document.getElementById("email");
    const usernameInput = document.getElementById("username");

    if (fnameInput) fnameInput.value = user.fname || '';
    if (lnameInput) lnameInput.value = user.lname || '';
    if (emailInput) emailInput.value = user.email || '';
    if (usernameInput) usernameInput.value = user.username || '';
}

function updateClock() {
    const clockEl = document.getElementById("clock");
    if (clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString("en-US", { hour12: false });
    }
}

function setupProfileForm() {
    const profileForm = document.getElementById("profileForm");
    if (!profileForm) return;

    profileForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        if (!currentUser || !currentUser.id) {
            alert("Session error. Please login again.");
            return;
        }

        const fname = (document.getElementById("fname") || document.getElementById("firstName")).value.trim();
        const lname = (document.getElementById("lname") || document.getElementById("lastName")).value.trim();
        const email = document.getElementById("email").value.trim();
        const username = document.getElementById("username").value.trim();
        const password = (document.getElementById("password") ? document.getElementById("password").value : '').trim();

        try {
            const payload = {
                id: currentUser.id,
                fname: fname,
                lname: lname,
                email: email,
                username: username,
                role: currentUser.role || 'Support Agent',
                status: 'Active'
            };

            if (password) {
                payload.password = password;
            }

            const response = await fetch('/Uniguard/BackEnd/index.php?action=update_user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();
            if (result.status === 'success') {
                alert("Profile updated successfully!");
                // Update local session
                currentUser.fname = fname;
                currentUser.lname = lname;
                currentUser.email = email;
                currentUser.username = username;
                sessionStorage.setItem("uniguard_user", JSON.stringify(currentUser));
                populateProfileFields(currentUser);
            } else {
                alert(result.message || "Failed to update profile.");
            }
        } catch (err) {
            alert("Error updating profile.");
        }
    });

    const logoutBtn = document.getElementById("logoutButton");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", async function (e) {
            e.preventDefault();
            try { await fetch('/Uniguard/BackEnd/index.php?action=logout'); } catch(e){}
            sessionStorage.clear();
            window.location.href = "login.html";
        });
    }
}