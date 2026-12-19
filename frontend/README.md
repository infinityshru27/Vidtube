# Vidtube frontend

React + Vite frontend for the existing Express API. Start the backend on port 8000, set its `CORS_ORIGIN` to `http://localhost:5173`, then run `npm install` and `npm run dev` from this directory. Copy `.env.example` to `.env` to override the API base URL.

## Connected backend features

- Account registration (an avatar image is required by the API), login, logout, access-token refresh, and current-user lookup.
- Authenticated channel profile, avatar and cover updates, password changes, and watch history.
- Health check at startup/home.

JWT access and refresh tokens are kept in `sessionStorage`; requests also send cookies. A `401` response triggers the existing refresh-token route once, then clears the local session if refresh fails.

## Not exposed by the current backend

The Express app mounts only healthcheck and user routers. Video feed, video upload/detail/playback, search, comments, likes, playlists, and subscription routes are not available, so the frontend reports these as unsupported rather than sending guessed requests. Playlist and subscription models exist but have no mounted routes/controllers. Account name/email update is also not wired because the current route is declared without a leading slash.

The registration controller accepts a `coverImage` upload field but reads `cover`; this frontend sends only the required avatar to avoid triggering that mismatch.