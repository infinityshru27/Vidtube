# Vidtube frontend

React and Vite frontend for the Vidtube API.

## Features

- Browse, search, and play published videos
- Upload, edit, publish/unpublish, and delete videos
- Public creator channels and subscriptions
- Watch history with remove and clear actions
- Create playlists and save or remove videos

## Run locally

1. Configure the backend `.env` using the root `.env.sample`. Set `CORS_ORIGIN=http://localhost:5173`, a MongoDB URI, token secrets, and Cloudinary credentials.
2. In the repository root, install backend dependencies and start the API:

   ```powershell
   npm install
   npm start
   ```

3. In a separate terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

4. Open the Vite URL, normally `http://localhost:5173`.

Video uploads require Cloudinary credentials and both a video file and a thumbnail image. Uploads are limited to 512 MB.
