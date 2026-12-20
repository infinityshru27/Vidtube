# Vidtube

## 1. Project Name and Description

Vidtube is a MERN-stack video-sharing project. The current application includes an Express/Mongoose backend with user-account routes and a React/Vite frontend. Video feed, video management, search, playback, comments, likes, playlists, and subscriptions are not currently implemented as working end-to-end features.

## 2. Features and Functionality

Implemented in the current code:

- User registration with a required avatar upload, email/password login, logout, and access-token refresh routes.
- Authenticated current-user and channel-profile routes.
- Authenticated avatar and cover-image updates and password change routes.
- A watch-history route and corresponding frontend page; the backend handler currently has a missing `mongoose` import and is not verified to work.
- React navigation, light/dark theme toggle, loading/error states, and a healthcheck indicator.

The frontend includes forms or navigation for some workflows, but the current backend does not expose video, comment, like, playlist, subscription, or search APIs. Those screens identify the missing backend support instead of displaying invented data.

## 3. Technologies Used

- Frontend: React 18, Vite 6, React Router 7, Axios, and CSS.
- Backend: Node.js, Express 4, Mongoose 8, MongoDB, JWT, bcrypt, Multer, Cloudinary, CORS, and cookie-parser.
- Package manifests: repository root for the backend and `frontend/` for the frontend.

## 4. Application Architecture

The browser app is served by Vite and calls the API through Axios. Requests use the configured API base URL, cookies, and a bearer access token when present. Express applies CORS, JSON/urlencoded parsing, static-file serving, and cookie parsing before mounting the healthcheck and user routers. Controllers use Mongoose models and shared async/error/response utilities. User images are staged with Multer and uploaded to Cloudinary.

The current backend does not mount routers for the media-related models. The architecture therefore does not yet provide a complete video-sharing workflow.

## 5. Project Folder Structure

```text
Vidtube/
|-- frontend/
|   |-- src/                 React app, API client, and styles
|   |-- index.html
|   |-- vite.config.js
|   |-- package.json
|   `-- .env.example
|-- public/temp/             Multer temporary upload directory
|-- src/
|   |-- controllers/         Healthcheck and user controllers
|   |-- db/                  Mongoose connection
|   |-- middlewares/         Auth, error handling, and Multer
|   |-- models/              User and intended media schemas
|   |-- routes/              Healthcheck and user routes
|   |-- utils/               API wrappers, async handler, Cloudinary
|   |-- app.js               Express middleware and route mounting
|   `-- index.js             Environment loading, DB connection, listener
|-- .env.sample              Backend environment template
|-- .gitignore
|-- package.json
`-- README.md
```

## 6. Database Design and Integration

The backend connects to MongoDB with Mongoose. `src/constants.js` sets the database name to `vidtube`; `src/db/index.js` appends that name to `MONGODB_URI`.

The User schema stores username, email, full name, avatar/cover URLs, password, refresh token, and watch-history video references. Video, Comment, Like, Playlist, Subscription, and Tweet model files indicate intended relationships, but several have schema/import/field-name errors and are not backed by mounted API routes. Do not treat those models as verified persistence functionality.

## 7. API Documentation

All routes are mounted under `/api/v1`. `JWT` means the route is protected by `verifyJWT`.

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/healthcheck/` | No | Returns an application health response; does not verify MongoDB health. |
| POST | `/users/register` | No | Multipart form; requires `fullname`, `username`, `email`, `password`, and `avatar`. |
| POST | `/users/login` | No | Requires email and password; returns user and tokens and sets cookies. |
| POST | `/users/refresh-token` | No | Accepts refresh token from cookie or request body. |
| POST | `/users/logout` | JWT | Clears refresh-token state and auth cookies. |
| POST | `/users/change-password` | JWT | Accepts `oldPassword` and `newPassword`. |
| GET | `/users/current-user` | JWT | Returns the authenticated user. |
| GET | `/users/c/:username` | JWT | Returns channel profile and subscription counts. |
| PATCH | `/users/update-account` | Intended JWT | Controller exists, but route is declared without a leading slash and may not match this URL. |
| PATCH | `/users/avatar` | JWT | Multipart field `avatar`. |
| PATCH | `/users/cover-image` | JWT | Multipart field `coverImage`. |
| GET | `/users/history` | JWT | Handler currently references `mongoose` without importing it. |

There are no mounted endpoints for video feed/upload/detail/playback, search, comments, likes, playlists, or subscriptions.

## 8. Prerequisites

- Node.js and npm.
- A reachable MongoDB deployment and database credentials.
- A Cloudinary account and credentials for registration/avatar/cover uploads.
- Browser access to the Vite development server and backend API.

## 9. Setup and Installation Instructions

From the repository root, create a local backend `.env` from `.env.sample` and fill in local configuration. In a separate terminal, create `frontend/.env` from `frontend/.env.example` if the default API URL needs to be changed. Do not commit either `.env` file.

Install backend dependencies from the repository root:

```sh
npm install
```

Install frontend dependencies:

```sh
cd frontend
npm install
```

## 10. Environment Variables Configuration

Backend variables read by the application:

| Variable | Purpose |
|---|---|
| `PORT` | Backend listener port; defaults to `8000`. |
| `NODE_ENV` | Controls development error details and production cookie `secure` behavior. |
| `CORS_ORIGIN` | Allowed frontend origin; use `http://localhost:5173` for local Vite development. |
| `MONGODB_URI` | MongoDB connection URI. The application appends `/vidtube`; use the template format without a database suffix or query string. |
| `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRY` | Access-token signing secret and lifetime. |
| `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRY` | Refresh-token signing secret and lifetime. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary account configuration for image uploads. |

Frontend variable:

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | API base URL; defaults to `http://localhost:8000/api/v1`. |

Use the placeholder-only templates [`.env.sample`](.env.sample) and [`frontend/.env.example`](frontend/.env.example). Replace placeholders locally; never place real credentials in documentation, screenshots, or source control. The `src/.env.sample` file is empty and is not used by the startup code.

## 11. How to Run the Application

Start the backend from the repository root:

```sh
npm start
```

For backend development with automatic restarts:

```sh
npm run dev
```

In a second terminal, start the frontend:

```sh
cd frontend
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`. The backend normally listens on port `8000`. Ensure `CORS_ORIGIN` matches the browser origin. The backend must connect to MongoDB before it starts listening; an Atlas connection failure prevents the API from starting.

To create a frontend production bundle, run `npm run build` from `frontend/`.

## 12. Screenshots or Demo

The following screenshots are in `docs/` and show the current application UI:

### Watch History

![Vidtube watch history](docs/History.png)

### Playlists

![Vidtube playlists](docs/Playlist.png)

### Channel

![Vidtube channel page](docs/YourChannel.png)

`docs/Home.png` is not embedded because its video thumbnails expose details from a personal government certificate. Redact or replace that screenshot before publishing it. A `docs/demo.mp4` file is present but has not been reviewed frame-by-frame; inspect and redact it for the same kind of personal information before linking it publicly.

## 13. Testing and Validation

- No automated test/spec files are currently present.
- The root `npm test` script is a placeholder that exits with “no test specified”.
- A Vite production build has passed in the development workspace; this verifies bundling only, not API or browser workflows.
- Backend startup has failed in the reported environment because MongoDB Atlas could not be reached. Database operations and end-to-end flows are not verified.

Add tests for authentication, validation, authorization, error responses, uploads, and database operations before claiming those behaviors are tested.

## 14. Known Limitations

- Backend routers for video, comment, like, playlist, subscription, and search features are absent; associated frontend pages are placeholders.
- The password pre-save hook assigns `bcrypt.hash()` without awaiting the promise, so account creation/login may fail.
- `getWatchHistory` references an unimported `mongoose`; the account-update route is declared without a leading slash.
- Refresh-token errors are converted to HTTP 500, and error-status handling in the error middleware has a precedence issue.
- Several media model files contain undefined or misspelled schema references and are not ready for use.
- Registration accepts a `coverImage` Multer field, while the controller reads `cover`.
- Multer has no configured file-size or file-type limits. Temporary uploads are under `public/temp/`, and `public` is served statically.
- Authentication/UI behavior and database persistence have not been verified end to end.

## 15. AI-Assisted Development Experience

GitHub Copilot assisted with frontend scaffolding/integration and repository documentation/security preparation during this development work. Separately, the developer reports using the Code0 extension for debugging, code refactoring, and API creation. No Code0 session export or activity log is included in the repository, so exact prompts, file attribution, and independent verification results are not independently confirmed here. The developer should review and be able to explain each change; automated and end-to-end test evidence remains limited as described above.

## 16. Code0 Development Activities

The following activities are reported by the developer. Confirm the specific Code0 sessions and files, and add the actual independent checks and outcomes before submission.

| Activity | Code0-assisted work reported | Relevant areas to confirm | Independent verification |
|---|---|---|---|
| Debugging | Used Code0 to help debug application issues. | Backend startup, controllers, routes, middleware, and frontend API integration as applicable. | Not recorded in the repository. Add the specific issue, reproduction steps, test/command run, and observed result. |
| Code refactoring | Used Code0 to help refactor code. | Identify the exact source files from the Code0 session or Git diff. | Not recorded in the repository. Explain the behavior-preserving checks performed and their results. |
| API creation | Used Code0 to help create backend APIs. | Route and controller files for the APIs created; verify exact files against the Code0 session. | Not recorded in the repository. List the endpoints exercised, request data, expected response, and actual test result. |

These are developer-reported Code0 activities, not independently evidenced by repository logs. Do not describe the verification items above as completed until you have performed and recorded them.

## Submission Security Note

The current index no longer tracks `.env` or `src/.env`, but local Git history contains commits that affected `.env`. Historical contents were not inspected. Review and sanitize the history before publishing it, and rotate any credentials that may have been real. Also review `tp.txt` and temporary upload assets locally before staging. Repository visibility and credential validity have not been verified.
