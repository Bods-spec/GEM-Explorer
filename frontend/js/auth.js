
const SUPABASE_URL = "https://vfzesjpacvcwnoixnkie.supabase.co";
const SUPABASE_KEY = "sb_publishable_of7ngGVYTKxWo5Qu46GlPQ_R8KOu0iB";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Message display
function showMessage(text, isError = false) {
    const message = document.getElementById("auth-message");

    if (!message) return;

    message.textContent = text;
    message.style.color = isError ? "#ff8a8a" : "#d4af70";
}

// ========================================
// SHOW / HIDE PASSWORD
// ========================================

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);

        if (!input) return;

        if (input.type === "password") {
            input.type = "text";
            button.textContent = "🫣";
            button.setAttribute("aria-label", "Hide password");
        } else {
            input.type = "password";
            button.textContent = "👁";
            button.setAttribute("aria-label", "Show password");
        }
    });
});

// ========================================
// REGISTER
// ========================================

const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const fullName = document.getElementById("full-name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.", true);
            return;
        }

        if (password.length < 6) {
            showMessage("Password must be at least 6 characters.", true);
            return;
        }

        showMessage("Creating your account...");

        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    full_name: fullName
                }
            }
        });

        if (error) {
            showMessage(error.message, true);
            return;
        }

        showMessage("Account created! Check your email to verify your account.");
        registerForm.reset();
    });
}

// ========================================
// LOGIN
// ========================================

const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        showMessage("Signing in...");

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            showMessage(error.message, true);
            return;
        }

        showMessage("Login successful!");

        window.location.href = "profile.html";
    });
}

// ========================================
// FORGOT PASSWORD
// ========================================

const forgotPasswordLink = document.getElementById("forgot-password");

if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener("click", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();

        if (!email) {
            showMessage("Please enter your email address first.", true);
            return;
        }

        showMessage("Sending reset link...");

        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: "http://localhost:3000/reset-password.html"
        });

        if (error) {
            showMessage(error.message, true);
            return;
        }

        showMessage(
            "If an account exists with this email, a password reset link has been sent. Please check your inbox and spam folder."
        );
    });
}
