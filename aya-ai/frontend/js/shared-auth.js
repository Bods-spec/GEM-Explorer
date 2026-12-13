
(() => {
    const SUPABASE_URL =
        "https://soyijwicfymzbvsbarpt.supabase.co";

    const SUPABASE_KEY = "sb_publishable_cEIqkZu63Mqzr-6VjDyubg_4NnSSpwA";

    const client = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    window.GEMAuth = {
        isGuest: false,

        async getSession() {
            const { data, error } =
                await client.auth.getSession();

            if (error || !data.session) {
                return null;
            }

            return {
                user: data.session.user,
                accessToken: data.session.access_token,
                expiresAt: data.session.expires_at
            };
        }
    };
})();
