import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import api, { getApiError } from "./api.js";

const menuItems = [
  ["/", "⌂", "Home"],
  ["/history", "◷", "History"],
  ["/playlists", "▤", "Playlists"],
  ["/subscriptions", "◎", "Subscriptions"],
];

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem("vidtube.theme") || "light");
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("vidtube.theme", theme);
  }, [theme]);

  useEffect(() => {
    const clearSession = () => {
      sessionStorage.removeItem("vidtube.accessToken");
      sessionStorage.removeItem("vidtube.refreshToken");
      setUser(null);
    };
    window.addEventListener("vidtube:unauthorized", clearSession);
    return () => window.removeEventListener("vidtube:unauthorized", clearSession);
  }, []);

  useEffect(() => {
    if (!sessionStorage.getItem("vidtube.accessToken")) {
      setAuthLoading(false);
      return;
    }
    api.get("/users/current-user")
      .then(({ data }) => setUser(data.data))
      .catch(() => setUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  const signOut = async () => {
    try {
      await api.post("/users/logout");
    } catch {
      // The local session is cleared even if the server is unreachable.
    }
    sessionStorage.removeItem("vidtube.accessToken");
    sessionStorage.removeItem("vidtube.refreshToken");
    setUser(null);
    navigate("/");
  };

  return (
    <div className="app-shell">
      <Header user={user} theme={theme} onTheme={() => setTheme(theme === "light" ? "dark" : "light")} onSignOut={signOut} />
      <div className="workspace">
        <Sidebar user={user} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage onLogin={setUser} />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/profile" element={<Protected loading={authLoading} user={user}><ProfilePage user={user} onUser={setUser} /></Protected>} />
            <Route path="/history" element={<Protected loading={authLoading} user={user}><HistoryPage /></Protected>} />
            <Route path="/upload" element={<UnavailablePage title="Video upload" endpoint="No video upload route is mounted in the Express app." />} />
            <Route path="/playlists" element={<UnavailablePage title="Playlists" endpoint="Playlist models exist, but no playlist routes or controllers are mounted." />} />
            <Route path="/subscriptions" element={<UnavailablePage title="Subscriptions" endpoint="Subscription models are present, but subscribe/list endpoints are not mounted." />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/watch/:videoId" element={<UnavailablePage title="Video playback" endpoint="There is no video detail or playback endpoint in the current API." />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Header({ user, theme, onTheme, onSignOut }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="Vidtube home">
        <span className="brand-mark">v</span><span>vidtube<span className="brand-period">.</span></span>
      </Link>
      <form className="search-form" onSubmit={(event) => { event.preventDefault(); navigate(`/search?q=${encodeURIComponent(query.trim())}`); }}>
        <span aria-hidden="true">⌕</span>
        <input aria-label="Search videos" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search videos, creators..." />
        <button type="submit">Search</button>
      </form>
      <div className="top-actions">
        <Link className="upload-link" to="/upload"><span aria-hidden="true">＋</span> Create</Link>
        <button className="icon-button theme-button" type="button" title={`Switch to ${theme === "light" ? "dark" : "light"} theme`} onClick={onTheme}>{theme === "light" ? "☾" : "☼"}</button>
        {user ? <><Link className="avatar-link" to="/profile" title="Your profile"><Avatar user={user} /></Link><button className="text-button signout-button" onClick={onSignOut}>Sign out</button></> : <Link className="signin-link" to="/login">Sign in</Link>}
      </div>
    </header>
  );
}

function Sidebar({ user }) {
  return (
    <aside className="sidebar">
      <nav aria-label="Main navigation" className="nav-group">
        {menuItems.map(([to, icon, label]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}><span className="nav-icon">{icon}</span>{label}</NavLink>)}
      </nav>
      <div className="sidebar-divider" />
      <div className="nav-group">
        <span className="nav-caption">YOUR SPACE</span>
        {user ? <NavLink to="/profile" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}><span className="nav-icon">◉</span>Your channel</NavLink> : <Link className="nav-link quiet-link" to="/login"><span className="nav-icon">◉</span>Your channel</Link>}
        <NavLink to="/upload" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}><span className="nav-icon">＋</span>Upload video</NavLink>
      </div>
      <div className="sidebar-footer"><span className="status-dot" /> API-connected features only <span className="footer-version">VIDTUBE / 01</span></div>
    </aside>
  );
}

function Avatar({ user, large = false }) {
  return user?.avatar
    ? <img className={`avatar${large ? " avatar-large" : ""}`} src={user.avatar} alt={`${user.fullname || user.username}'s avatar`} />
    : <span className={`avatar avatar-fallback${large ? " avatar-large" : ""}`}>{(user?.fullname || user?.username || "?").slice(0, 1).toUpperCase()}</span>;
}

function PageIntro({ eyebrow, title, description, action }) {
  return <div className="page-intro"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function HomePage() {
  const [apiStatus, setApiStatus] = useState("checking");
  useEffect(() => { api.get("/healthcheck").then(() => setApiStatus("online")).catch(() => setApiStatus("offline")); }, []);
  return <>
    <PageIntro eyebrow="YOUR WATCH SPACE" title="Home" description="A place for videos worth your time." />
    <div className="feed-toolbar"><span className="feed-filter active-filter">Video feed</span><span className={`connection-state ${apiStatus}`}><i />{apiStatus === "checking" ? "Checking API" : apiStatus === "online" ? "API online" : "API offline"}</span></div>
    <section className="empty-feed" aria-live="polite">
      <div className="empty-art" aria-hidden="true"><div className="art-screen"><span className="art-play">▶</span><i /><i /><i /></div><div className="art-spark spark-one" /><div className="art-spark spark-two" /></div>
      <div className="empty-copy"><span className="eyebrow">FEED NOT CONNECTED</span><h2>There are no videos to show yet.</h2><p>The backend currently has no video feed endpoint. Once one is added, this page can show real videos from your library.</p><Link className="button button-secondary" to="/upload">About video uploads <span aria-hidden="true">↗</span></Link></div>
    </section>
    <div className="home-footnote"><span>WHAT'S CONNECTED</span><p>Sign-in, channel profile, account images, and watch history are available from the current API.</p></div>
  </>;
}

function Protected({ loading, user, children }) {
  const location = useLocation();
  if (loading) return <div className="page-loading"><span className="spinner" /> Loading your account...</div>;
  return user ? children : <Navigate to="/login" state={{ from: location }} replace />;
}

function AuthFrame({ mode, children }) {
  return <div className="auth-layout"><div className="auth-aside"><span className="eyebrow">VIDTUBE / ACCOUNT</span><div className="auth-symbol">v<span>.</span></div><p>Make room for<br />the good stuff.</p><span className="auth-aside-note">Your corner of the video universe.</span></div><section className="auth-panel"><div className="auth-panel-head"><span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</span><h1>{mode === "login" ? "Sign in" : "Create your account"}</h1><p>{mode === "login" ? "Pick up where you left off." : "A few details and you're in."}</p></div>{children}</section></div>;
}

function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const submit = async (event) => {
    event.preventDefault(); setError("");
    if (!form.email.trim() || !form.password) return setError("Enter your email and password.");
    setBusy(true);
    try {
      const { data } = await api.post("/users/login", form);
      sessionStorage.setItem("vidtube.accessToken", data.data.accessToken);
      sessionStorage.setItem("vidtube.refreshToken", data.data.refreshToken);
      onLogin(data.data.user);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusy(false); }
  };
  return <AuthFrame mode="login"><form className="form-stack" onSubmit={submit}>
    <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
    <label>Password<input type="password" autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required /></label>
    {error && <InlineMessage>{error}</InlineMessage>}
    <button className="button button-primary full-button" disabled={busy}>{busy ? "Signing in..." : "Sign in"}<span aria-hidden="true">→</span></button>
    <p className="form-switch">New to Vidtube? <Link to="/register">Create an account</Link></p>
  </form></AuthFrame>;
}

function RegisterPage() {
  const [form, setForm] = useState({ fullname: "", username: "", email: "", password: "" });
  const [avatar, setAvatar] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const navigate = useNavigate();
  const submit = async (event) => {
    event.preventDefault(); setError("");
    if (!form.fullname.trim() || !form.username.trim() || !form.email.trim() || !form.password) return setError("Complete every field.");
    if (form.password.length < 8) return setError("Use a password with at least 8 characters.");
    if (!avatar) return setError("Choose an avatar image. The backend requires one to register.");
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    payload.append("avatar", avatar);
    setBusy(true);
    try { await api.post("/users/register", payload); setCreated(true); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusy(false); }
  };
  return <AuthFrame mode="register"><form className="form-stack" onSubmit={submit}>
    {created ? <div className="success-block"><span className="success-mark">✓</span><h2>Account created</h2><p>Sign in with the email and password you just registered.</p><button className="button button-primary full-button" type="button" onClick={() => navigate("/login")}>Continue to sign in <span aria-hidden="true">→</span></button></div> : <>
      <label>Full name<input autoComplete="name" value={form.fullname} onChange={(event) => setForm({ ...form, fullname: event.target.value })} required maxLength={80} /></label>
      <label>Username<input autoComplete="username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required minLength={3} maxLength={30} /></label>
      <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
      <label>Password<input type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={8} /></label>
      <label className="file-field">Avatar image<input type="file" accept="image/*" onChange={(event) => setAvatar(event.target.files?.[0] || null)} required /><small>{avatar ? avatar.name : "Image file required by the registration API"}</small></label>
      {error && <InlineMessage>{error}</InlineMessage>}
      <button className="button button-primary full-button" disabled={busy}>{busy ? "Creating account..." : "Create account"}<span aria-hidden="true">→</span></button>
      <p className="form-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </>}
  </form></AuthFrame>;
}

function ProfilePage({ user, onUser }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [password, setPassword] = useState({ oldPassword: "", newPassword: "" });
  useEffect(() => {
    if (user?.username) api.get(`/users/c/${encodeURIComponent(user.username)}`).then(({ data }) => setProfile(data.data)).catch((requestError) => setError(getApiError(requestError)));
  }, [user?.username]);
  const updateImage = async (event, field, endpoint) => {
    const file = event.target.files?.[0]; if (!file) return;
    setError(""); setNotice(""); setImageBusy(true);
    const payload = new FormData(); payload.append(field, file);
    try { const { data } = await api.patch(`/users/${endpoint}`, payload); onUser(data.data); setNotice(`${field === "avatar" ? "Avatar" : "Cover image"} updated.`); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setImageBusy(false); event.target.value = ""; }
  };
  const updatePassword = async (event) => {
    event.preventDefault(); setError(""); setNotice("");
    if (password.newPassword.length < 8) return setError("New password must contain at least 8 characters.");
    setPasswordBusy(true);
    try { await api.post("/users/change-password", password); setPassword({ oldPassword: "", newPassword: "" }); setNotice("Password changed successfully."); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setPasswordBusy(false); }
  };
  return <>
    <PageIntro eyebrow="ACCOUNT / CHANNEL" title="Your channel" description="Manage your public channel details and account security." />
    <section className="profile-banner">
      {user.coverImage ? <img className="cover-image" src={user.coverImage} alt="Channel cover" /> : <div className="cover-placeholder"><span>CHANNEL PROFILE</span></div>}
      <div className="profile-identity"><Avatar user={user} large /><div><h2>{profile?.fullname || user.fullname}</h2><p>@{user.username}</p></div><span className="subscriber-count">{profile?.subscribersCount ?? "—"}<small>subscribers</small></span></div>
    </section>
    {(error || notice) && <InlineMessage success={!error}>{error || notice}</InlineMessage>}
    <div className="settings-grid">
      <section className="settings-section"><div className="section-heading"><div><span className="eyebrow">CHANNEL APPEARANCE</span><h2>Images</h2></div><span className="section-index">01</span></div>
        <div className="image-setting"><Avatar user={user} /><div><strong>Profile avatar</strong><small>Shown beside your channel name</small></div><label className="button button-secondary compact-button">{imageBusy ? "Uploading..." : "Change"}<input type="file" accept="image/*" onChange={(event) => updateImage(event, "avatar", "avatar")} disabled={imageBusy} /></label></div>
        <div className="image-setting"><div className="mini-cover">▱</div><div><strong>Cover image</strong><small>Banner at the top of your channel</small></div><label className="button button-secondary compact-button">Change<input type="file" accept="image/*" onChange={(event) => updateImage(event, "coverImage", "cover-image")} disabled={imageBusy} /></label></div>
      </section>
      <section className="settings-section"><div className="section-heading"><div><span className="eyebrow">SECURITY</span><h2>Change password</h2></div><span className="section-index">02</span></div>
        <form className="form-stack compact-form" onSubmit={updatePassword}><label>Current password<input type="password" autoComplete="current-password" value={password.oldPassword} onChange={(event) => setPassword({ ...password, oldPassword: event.target.value })} required /></label><label>New password<input type="password" autoComplete="new-password" minLength={8} value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} required /></label><button className="button button-primary" disabled={passwordBusy}>{passwordBusy ? "Updating..." : "Update password"}<span aria-hidden="true">→</span></button></form>
      </section>
    </div>
    <p className="profile-note">Account name and email updates are not currently available: the backend route is mounted without a leading slash.</p>
  </>;
}

function HistoryPage() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/users/history").then(({ data }) => setVideos(data.data || [])).catch((requestError) => setError(getApiError(requestError))).finally(() => setLoading(false)); }, []);
  return <>
    <PageIntro eyebrow="YOUR LIBRARY" title="Watch history" description="Videos associated with your account's watch history." />
    {loading ? <div className="page-loading"><span className="spinner" /> Loading watch history...</div> : error ? <InlineMessage>{error}</InlineMessage> : videos.length ? <div className="history-list">{videos.map((video) => <HistoryItem key={video._id} video={video} />)}</div> : <div className="simple-empty"><span className="empty-icon">◷</span><h2>Your history is clear.</h2><p>Watched videos will appear here when the backend records them.</p></div>}
  </>;
}

function HistoryItem({ video }) {
  const thumb = video.thumbnail || video.thumbanail;
  return <article className="history-item"><Link to={`/watch/${video._id}`} className="history-thumb">{thumb ? <img src={thumb} alt="" /> : <span>VIDEO</span>}<small>{Number.isFinite(video.duration) ? `${Math.floor(video.duration / 60)}:${String(Math.floor(video.duration % 60)).padStart(2, "0")}` : ""}</small></Link><div className="history-details"><Link to={`/watch/${video._id}`} className="history-title">{video.title || "Untitled video"}</Link><p>{video.owner?.fullname || "Vidtube creator"} · {Number(video.views || 0).toLocaleString()} views</p><p className="history-description">{video.description || ""}</p></div><span className="history-date">{video.createdAt ? new Date(video.createdAt).toLocaleDateString() : ""}</span></article>;
}

function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get("q") || "";
  return <><PageIntro eyebrow="DISCOVER" title="Search" description={query ? `Results for “${query}”` : "Find your next watch."} /><div className="notice-panel"><span className="notice-symbol">⌕</span><div><span className="eyebrow">SEARCH API NOT AVAILABLE</span><h2>{query ? "Search is not connected yet." : "Search needs a backend endpoint."}</h2><p>The current Express app has no video search route. Your search was not sent to a made-up endpoint.</p></div></div></>;
}

function UnavailablePage({ title, endpoint }) {
  return <><PageIntro eyebrow="FEATURE STATUS" title={title} description="This part of the interface is waiting on backend support." /><div className="notice-panel"><span className="notice-symbol">＋</span><div><span className="eyebrow">NOT CONNECTED</span><h2>This feature is not available yet.</h2><p>{endpoint}</p><Link className="inline-link" to="/">Back to home <span aria-hidden="true">→</span></Link></div></div></>;
}

function InlineMessage({ children, success = false }) {
  return <div className={`inline-message${success ? " success-message" : ""}`} role={success ? "status" : "alert"}>{children}</div>;
}

export default App;