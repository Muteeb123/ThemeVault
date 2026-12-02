# Private theme storage

Uploaded theme archives (ZIP) are stored here by the admin panel (Phase 2).

- This folder is **outside `/public`**, so Next.js never serves it as a static file,
  and no route reads from it yet.
- Files get random names (`<uuid>.zip`); the original name, size and SHA-256 are
  recorded in the `theme_files` table. The storage key never leaves the server.
- A later phase will stream files from here only after a valid, single-use,
  five-minute download token has been verified and consumed.
- Never reference these paths from client code, API responses or HTML.
- Archives are excluded from git (see `.gitignore`). Back this folder up together with the database.
