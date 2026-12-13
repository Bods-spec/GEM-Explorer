# Database rebuild order (fresh Supabase project only)

1. `database/schema.sql` (already in the repository)
2. `database/booking_schema_migration.sql`
3. `database/booking_rpc_migration.sql` (already installed locally)
4. `database/seed_artifacts.sql` (20 catalogue records)
5. `aya-ai/ai_service/sql/knowledge_base.sql` (already in the repository)
6. Optional: `database/artifact_images_initial.sql` and existing `database/update_artifact_images.sql`, only for available images with appropriate usage rights. Otherwise keep placeholders. Review the original credits and licenses.
7. Configure the fresh Supabase URL and keys in all services and frontend public configuration; set the Gemini key in the Python environment; run `python -m app.ingest --apply` from the configured AI service virtual environment to rebuild the knowledge embeddings.
8. Create a new account and assign an administrator role from the SQL Editor only, using that account's new UUID.

No real user data, existing bookings, saved favorites, or secrets are included in this kit. The existing deployment does not need these SQL files run again. Booking creation was previously demonstrated; modification and cancellation were not fully verified. This kit consolidates the previously supplied scripts and has not been executed against a new Supabase project.
