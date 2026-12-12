/* =================================
   UNIGUARD HELP CENTRE LOGIN
================================= */

document.addEventListener("DOMContentLoaded", function () {
    const loginForm = document.getElementById("loginForm");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const usernameError = document.getElementById("usernameError");
    const passwordError = document.getElementById("passwordError");
    const loginError = document.getElementById("loginError");
    const loginButton = document.getElementById("loginButton");
    const togglePassword = document.getElementById("togglePassword");

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener("click", function () {
            if (passwordInput.type === "password") {
                passwordInput.type = "text";
                togglePassword.textContent = "Hide";
            } else {
                passwordInput.type = "password";
                togglePassword.textContent = "Show";
            }
        });
    }

    function clearErrors() {
        if (usernameError) usernameError.textContent = "";
        if (passwordError) passwordError.textContent = "";
        if (loginError) {
            loginError.textContent = "";
            loginError.style.display = "none";
        }
    }

    function showLoginError(message) {
        if (loginError) {
            loginError.textContent = message;
            loginError.style.display = "block";
        }
    }

    if (loginForm) {
        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            clearErrors();

            const username = usernameInput.value.trim();
            const password = passwordInput.value;

            let valid = true;

            if (username === "") {
                if (usernameError) usernameError.textContent = "Please enter your email or username.";
                valid = false;
            }

            if (password === "") {
                if (passwordError) passwordError.textContent = "Please enter your password.";
                valid = false;
            }

            if (!valid) return;

            loginButton.disabled = true;
            loginButton.textContent = "Logging in...";

            try {
                const response = await fetch('/Uniguard/BackEnd/index.php?action=login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: username,
                        password: password,
                        required_role: 'support agent'
                    })
                });

                const data = await response.json();

                if (response.ok && data.status === 'success') {
                    sessionStorage.setItem("helperLoggedIn", "true");
                    sessionStorage.setItem("helperName", `${data.user.fname} ${data.user.lname}`.trim());
                    sessionStorage.setItem("helperUsername", data.user.username);
                    sessionStorage.setItem("uniguard_user", JSON.stringify(data.user));

                    window.location.href = "dashboard.html";
                } else {
                    showLoginError(data.message || "Invalid credentials or unauthorized role.");
                    loginButton.disabled = false;
                    loginButton.textContent = "Login";
                }
            } catch (err) {
                showLoginError("Network connection error. Please try again.");
                loginButton.disabled = false;
                loginButton.textContent = "Login";
            }
        });
    }
});