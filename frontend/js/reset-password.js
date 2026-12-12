
const SUPABASE_URL = "https://vfzesjpacvcwnoixnkie.supabase.co";
const SUPABASE_KEY = "sb_publishable_of7ngGVYTKxWo5Qu46GlPQ_R8KOu0iB";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const resetForm = document.getElementById("reset-password-form");
const message = document.getElementById("auth-message");

function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#ff8a8a" : "#d4af70";
}

// Show / hide passwords
document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);

        if (!input) return;

        if (input.type === "password") {
            input.type = "text";
            button.textContent = "🙈";
        } else {
            input.type = "password";
            button.textContent = "👁";
        }
    });
});

// Update password
resetForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const password = document.getElementById("new-password").value;
    const confirmPassword = document.getElementById("confirm-new-password").value;

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.", true);
        return;
    }

    if (password.length < 6) {
        showMessage("Password must be at least 6 characters.", true);
        return;
    }

    showMessage("Updating password...");

    const { data, error } = await supabaseClient.auth.updateUser({
        password: password
    });

    if (error) {
        showMessage(error.message, true);
        return;
    }

    showMessage("Password updated successfully!");

    resetForm.reset();

    setTimeout(() => {
        window.location.href = "login.html";
    }, 2000);
});
