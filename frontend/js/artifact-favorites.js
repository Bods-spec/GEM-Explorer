
(() => {
    const SUPABASE_URL = "https://soyijwicfymzbvsbarpt.supabase.co";
    const SUPABASE_KEY = "sb_publishable_cEIqkZu63Mqzr-6VjDyubg_4NnSSpwA";

    const client = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    const button = document.getElementById("add-favorite");
    const message = document.getElementById("favorite-message");

    if (!button || !message) return;

    button.addEventListener("click", async () => {
        button.disabled = true;

        try {
            const { data: { session }, error } =
                await client.auth.getSession();

            if (error) throw error;

            if (!session) {
                window.location.href = "login.html";
                return;
            }

            const artifactId = Number(
                new URLSearchParams(window.location.search).get("id")
            );

            if (!Number.isSafeInteger(artifactId) || artifactId < 1) {
                throw new Error("Invalid artifact ID");
            }

            const response = await fetch("/api/favorites", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                    artifact_id: artifactId
                })
            });

            const result = await response.json();

            if (response.ok || 
                (response.status === 409 &&
                 result.error === "ALREADY_FAVORITED")) {
                button.textContent = "♥ Added to Favorites";
                message.textContent = "Saved to your profile.";
            } else {
                throw new Error(result.error || "Request failed");
            }
        } catch (error) {
            message.textContent = "Could not save favorite. Try again.";
            console.error(error);
        } finally {
            button.disabled = false;
        }
    });
})();
