const SUPABASE_URL = "https://vfzesjpacvcwnoixnkie.supabase.co";
const SUPABASE_KEY = "sb_publishable_of7ngGVYTKxWo5Qu46GlPQ_R8KOu0iB";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Load the logged-in user's profile
async function loadProfile() {
    const { data: { user }, error } = await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.href = "login.html";
        return null;
    }

    const fullName = user.user_metadata?.full_name || "Explorer";

    const nameElement = document.getElementById("profile-name");
    const emailElement = document.getElementById("profile-email");

    if (nameElement) {
        nameElement.textContent = fullName;
    }

    if (emailElement) {
        emailElement.textContent = user.email || "";
    }

    return user;
}

// Load the user's real favorites from the backend
async function loadFavorites() {
    const favoritesGrid = document.getElementById("favorites-grid");
    const emptyMessage = document.getElementById("favorites-empty");
    const favoritesCount = document.getElementById("favorites-count");

    if (!favoritesGrid) return;

    try {
        // Get the current session and access token
        const { data: { session }, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError || !session) {
            window.location.href = "login.html";
            return;
        }

        // Send the access token to our backend
        const response = await fetch("/api/favorites", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${session.access_token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not load favorites.");
        }

        const favorites = result.data || [];

        // Update favorites counter
        if (favoritesCount) {
            favoritesCount.textContent = favorites.length;
        }

        // Remove the old placeholder cards
        favoritesGrid.innerHTML = "";

        // Show the empty state if there are no favorites
        if (favorites.length === 0) {
            if (emptyMessage) {
                emptyMessage.hidden = false;
            }

            return;
        }

        if (emptyMessage) {
            emptyMessage.hidden = true;
        }

        // Create a card for every favorite
        favorites.forEach((favorite) => {
            const artifact = favorite.artifacts;

            // Skip invalid or unavailable artifacts
            if (!artifact) return;

            const card = document.createElement("article");
            card.className = "favorite-card";

            const imageContainer = document.createElement("div");
            imageContainer.className = "favorite-card__image";

            const image = document.createElement("img");
            image.src = artifact.image_url || "assets/brand-mark.svg";
            image.alt = artifact.title_en || "Museum artifact";
            image.loading = "lazy";

            const heartButton = document.createElement("button");
            heartButton.className = "favorite-heart";
            heartButton.type = "button";
            heartButton.setAttribute("aria-label", "Remove from favorites");
            heartButton.innerHTML = "♥";

            // Remove this artifact from favorites
            heartButton.addEventListener("click", async () => {
                await removeFavorite(artifact.id, card);
            });

            imageContainer.appendChild(image);
            imageContainer.appendChild(heartButton);

            const title = document.createElement("p");
            title.textContent = artifact.title_en || "Untitled Artifact";

            card.appendChild(imageContainer);
            card.appendChild(title);

            favoritesGrid.appendChild(card);
        });

    } catch (error) {
        console.error("Favorites loading error:", error);

        favoritesGrid.innerHTML = "";

        if (emptyMessage) {
            emptyMessage.hidden = false;
            emptyMessage.textContent =
                "We couldn't load your favorites right now. Please try again later.";
        }
    }
}

// Remove an artifact from favorites
async function removeFavorite(artifactId, card) {
    try {
        const { data: { session } } = await supabaseClient.auth.getSession();

        if (!session) {
            window.location.href = "login.html";
            return;
        }

        const response = await fetch(`/api/favorites/${artifactId}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${session.access_token}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not remove favorite.");
        }

        // Remove the card from the page
        card.remove();

        // Update the counter
        const favoritesCount = document.getElementById("favorites-count");
        const favoritesGrid = document.getElementById("favorites-grid");
        const emptyMessage = document.getElementById("favorites-empty");

        const remainingFavorites = favoritesGrid.querySelectorAll(".favorite-card").length;

        if (favoritesCount) {
            favoritesCount.textContent = remainingFavorites;
        }

        // Show empty message if there are no more favorites
        if (remainingFavorites === 0 && emptyMessage) {
            emptyMessage.hidden = false;
        }

    } catch (error) {
        console.error("Remove favorite error:", error);
        alert("Couldn't remove this artifact from your favorites.");
    }
}

// Edit profile
async function editProfile() {
    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    const currentName = user.user_metadata?.full_name || "";

    const newName = prompt("Enter your new name:", currentName);

    if (newName === null) return;

    if (newName.trim() === "") {
        alert("Name cannot be empty.");
        return;
    }

    const { error } = await supabaseClient.auth.updateUser({
        data: {
            full_name: newName.trim()
        }
    });

    if (error) {
        alert("Could not update your profile.");
        console.error(error);
        return;
    }

    document.getElementById("profile-name").textContent = newName.trim();

    alert("Your profile has been updated successfully!");
}

// Log out
async function logout() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Something went wrong while logging out.");
        console.error(error);
        return;
    }

    window.location.href = "login.html";
}

// Connect Edit Profile button
const editButton = document.getElementById("edit-profile-button");

if (editButton) {
    editButton.addEventListener("click", editProfile);
}

// Connect Logout button
const logoutButton = document.getElementById("logout-button");

if (logoutButton) {
    logoutButton.addEventListener("click", logout);
}

// Initialize profile page
async function initializeProfile() {
    const user = await loadProfile();

    if (user) {
        await loadFavorites();
    }
}

initializeProfile();