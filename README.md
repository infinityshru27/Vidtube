# Vidtube

Vidtube is a React and Express video-sharing application backed by MongoDB and Cloudinary.

## Configure the backend

Copy `.env.sample` to `.env` and set your MongoDB connection string, token secrets, Cloudinary credentials, and:

```env
CORS_ORIGIN=http://localhost:5173
```

The backend appends the `vidtube` database name to `MONGODB_URI`.

## Start the application

In the repository root, install dependencies and start the API:

```powershell
npm install
npm start
```

In another terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## Available features

- Account registration, login, and channel profile
- Public video feed, search, playback, and creator channels
- Cloudinary video uploads and video management
- Watch history
- Playlists
- Channel subscriptions and a subscriptions feed
