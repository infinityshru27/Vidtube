import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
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
            <Route path="/upload" element={<Protected loading={authLoading} user={user}><UploadPage /></Protected>} />
            <Route path="/playlists" element={<Protected loading={authLoading} user={user}><PlaylistsPage /></Protected>} />
            <Route path="/subscriptions" element={<Protected loading={authLoading} user={user}><SubscriptionsPage /></Protected>} />
            <Route path="/channel/:username" element={<ChannelPage user={user} />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/watch/:videoId" element={<WatchPage user={user} />} />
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
        {user ? <NavLink to={`/channel/${encodeURIComponent(user.username)}`} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}><span className="nav-icon">◉</span>Your channel</NavLink> : <Link className="nav-link quiet-link" to="/login"><span className="nav-icon">◉</span>Your channel</Link>}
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
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/videos")
      .then(({ data }) => setVideos(data.data?.videos || []))
      .catch((requestError) => setError(getApiError(requestError)))
      .finally(() => setLoading(false));
  }, []);
  return <>
    <PageIntro eyebrow="YOUR WATCH SPACE" title="Home" description="A place for videos worth your time." />
    <div className="feed-toolbar"><span className="feed-filter active-filter">Latest videos</span><span className="connection-state online"><i />Public feed</span></div>
    {loading ? <div className="page-loading"><span className="spinner" /> Loading videos...</div> : error ? <InlineMessage>{error}</InlineMessage> : <VideoGrid videos={videos} emptyMessage="No videos have been published yet." />}
  </>;
}

function VideoGrid({ videos, emptyMessage = "No videos found." }) {
  if (!videos.length) {
    return <div className="simple-empty"><span className="empty-icon">▶</span><h2>{emptyMessage}</h2><p>Published videos will appear here.</p></div>;
  }
  return <div className="video-grid">{videos.map((video) => <VideoCard key={video._id} video={video} />)}</div>;
}

function VideoCard({ video }) {
  const owner = video.owner || {};
  const thumbnail = video.thumbnail || video.thumbanail;
  return <article className="video-card">
    <Link to={`/watch/${video._id}`} className="video-card-thumb">
      {thumbnail ? <img src={thumbnail} alt="" loading="lazy" /> : <span>VIDEO</span>}
      {video.duration > 0 && <small>{formatDuration(video.duration)}</small>}
    </Link>
    <div className="video-card-info">
      <Link to={`/channel/${encodeURIComponent(owner.username || "")}`} className="video-card-avatar"><Avatar user={owner} /></Link>
      <div className="video-card-copy">
        <Link to={`/watch/${video._id}`} className="video-card-title">{video.title || "Untitled video"}</Link>
        {owner.username && <Link to={`/channel/${encodeURIComponent(owner.username)}`} className="video-card-owner">{owner.fullname || owner.username}</Link>}
        <span className="video-card-meta">{Number(video.views || 0).toLocaleString()} views · {formatDate(video.createdAt)}</span>
      </div>
    </div>
  </article>;
}

function formatDuration(duration) {
  const seconds = Math.max(0, Math.floor(Number(duration) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "Recently";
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
  const loadHistory = () => api.get("/users/history")
    .then(({ data }) => setVideos(data.data || []))
    .catch((requestError) => setError(getApiError(requestError)))
    .finally(() => setLoading(false));
  useEffect(() => { loadHistory(); }, []);
  const removeVideo = async (videoId) => {
    try {
      await api.delete(`/users/history/${videoId}`);
      setVideos((current) => current.filter((video) => video._id !== videoId));
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };
  const clearHistory = async () => {
    try {
      await api.delete("/users/history");
      setVideos([]);
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };
  return <>
    <PageIntro eyebrow="YOUR LIBRARY" title="Watch history" description="Videos you have watched." action={videos.length > 0 && <button className="button button-secondary" onClick={clearHistory}>Clear history</button>} />
    {error && <InlineMessage>{error}</InlineMessage>}
    {loading ? <div className="page-loading"><span className="spinner" /> Loading watch history...</div> : videos.length ? <div className="history-list">{videos.map((video) => <HistoryItem key={video._id} video={video} onRemove={removeVideo} />)}</div> : <div className="simple-empty"><span className="empty-icon">◷</span><h2>Your history is clear.</h2><p>Videos you play while signed in will appear here.</p></div>}
  </>;
}

function HistoryItem({ video, onRemove }) {
  const thumb = video.thumbnail || video.thumbanail;
  return <article className="history-item"><Link to={`/watch/${video._id}`} className="history-thumb">{thumb ? <img src={thumb} alt="" /> : <span>VIDEO</span>}<small>{Number.isFinite(video.duration) ? formatDuration(video.duration) : ""}</small></Link><div className="history-details"><Link to={`/watch/${video._id}`} className="history-title">{video.title || "Untitled video"}</Link><p>{video.owner?.fullname || "Vidtube creator"} · {Number(video.views || 0).toLocaleString()} views</p><p className="history-description">{video.description || ""}</p></div><span className="history-date">{formatDate(video.createdAt)}</span><button className="text-button history-remove" type="button" onClick={() => onRemove(video._id)}>Remove</button></article>;
}

function SearchPage() {
  const [params] = useSearchParams();
  const query = params.get("q") || "";
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get(`/videos/search?q=${encodeURIComponent(query)}`)
      .then(({ data }) => { if (active) setVideos(data.data?.videos || []); })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query]);
  return <>
    <PageIntro eyebrow="DISCOVER" title="Search" description={query ? `Results for “${query}”` : "Find your next watch."} />
    {error && <InlineMessage>{error}</InlineMessage>}
    {loading ? <div className="page-loading"><span className="spinner" /> Searching videos...</div> : <VideoGrid videos={videos} emptyMessage={query ? "No videos matched your search." : "No videos are available yet."} />}
  </>;
}

function UploadPage() {
  const [form, setForm] = useState({ title: "", description: "" });
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get("/videos/mine")
      .then(({ data }) => { if (active) setVideos(data.data?.videos || []); })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!videoFile || !thumbnail) {
      setError("Choose both a video file and a thumbnail image.");
      return;
    }

    const payload = new FormData();
    payload.append("title", form.title);
    payload.append("description", form.description);
    payload.append("videoFile", videoFile);
    payload.append("thumbnail", thumbnail);
    setBusy(true);
    try {
      await api.post("/videos", payload);
      setForm({ title: "", description: "" });
      setVideoFile(null);
      setThumbnail(null);
      event.target.reset();
      setNotice("Video uploaded successfully.");
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  };

  const refresh = () => setReload((value) => value + 1);
  return <>
    <PageIntro eyebrow="YOUR STUDIO" title="Upload video" description="Publish a video to your channel." />
    {(error || notice) && <InlineMessage success={!error}>{error || notice}</InlineMessage>}
    <section className="settings-section upload-panel">
      <form className="form-stack" onSubmit={submit}>
        <label>Video title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={120} required /></label>
        <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={5000} rows={4} /></label>
        <label>Video file<input type="file" accept="video/*" onChange={(event) => setVideoFile(event.target.files?.[0] || null)} required /></label>
        <label>Thumbnail image<input type="file" accept="image/*" onChange={(event) => setThumbnail(event.target.files?.[0] || null)} required /></label>
        <button className="button button-primary" disabled={busy}>{busy ? "Uploading..." : "Upload video"}</button>
      </form>
    </section>
    <section className="studio-videos">
      <div className="section-heading"><div><span className="eyebrow">YOUR CONTENT</span><h2>Manage videos</h2></div></div>
      {loading ? <div className="page-loading"><span className="spinner" /> Loading your videos...</div> : videos.length ? videos.map((video) => <ManageVideo key={video._id} video={video} onChange={refresh} />) : <p className="muted-copy">Your uploaded videos will appear here.</p>}
    </section>
  </>;
}

function ManageVideo({ video, onChange }) {
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api.patch(`/videos/${video._id}`, { title, description });
      onChange();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  };
  const togglePublished = async () => {
    setBusy(true);
    setError("");
    try {
      await api.patch(`/videos/${video._id}`, { isPublished: !video.isPublished });
      onChange();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${video.title}" permanently?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/videos/${video._id}`);
      onChange();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  };
  return <article className="manage-video">
    <Link className="manage-video-thumb" to={`/watch/${video._id}`}>
      {video.thumbnail ? <img src={video.thumbnail} alt="" /> : <span>VIDEO</span>}
    </Link>
    <div className="manage-video-fields">
      <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} /></label>
      <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={2} /></label>
      {error && <InlineMessage>{error}</InlineMessage>}
      <div className="manage-video-actions">
        <span className="video-card-meta">{video.isPublished ? "Published" : "Unlisted"} · {Number(video.views || 0).toLocaleString()} views</span>
        <button className="button button-secondary compact-button" onClick={save} disabled={busy}>Save</button>
        <button className="button button-secondary compact-button" onClick={togglePublished} disabled={busy}>{video.isPublished ? "Unpublish" : "Publish"}</button>
        <button className="button danger-button compact-button" onClick={remove} disabled={busy}>Delete</button>
      </div>
    </div>
  </article>;
}

function WatchPage({ user }) {
  const { videoId } = useParams();
  const [video, setVideo] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const tracked = useRef(false);

  useEffect(() => {
    tracked.current = false;
    setVideo(null);
    setLoading(true);
    setError("");
    setNotice("");
    api.get(`/videos/${videoId}`)
      .then(({ data }) => setVideo(data.data))
      .catch((requestError) => setError(getApiError(requestError)))
      .finally(() => setLoading(false));
    if (user) {
      api.get("/playlists").then(({ data }) => setPlaylists(data.data || [])).catch(() => setPlaylists([]));
    }
  }, [videoId, user]);

  const recordView = async () => {
    if (tracked.current) return;
    tracked.current = true;
    try {
      await api.post(`/videos/${videoId}/views`);
      setVideo((current) => current ? { ...current, views: current.views + 1 } : current);
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };

  const addToPlaylist = async () => {
    if (!selectedPlaylist) return;
    setError("");
    setNotice("");
    try {
      await api.post(`/playlists/${selectedPlaylist}/videos/${videoId}`);
      setNotice("Video added to playlist.");
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };

  if (loading) return <div className="page-loading"><span className="spinner" /> Loading video...</div>;
  if (error && !video) return <InlineMessage>{error}</InlineMessage>;
  if (!video) return <div className="simple-empty"><h2>Video not found.</h2><Link className="inline-link" to="/">Back to home</Link></div>;

  const owner = video.owner || {};
  return <section className="watch-page">
    <video className="video-player" src={video.videoFile} poster={video.thumbnail} controls playsInline onPlay={recordView}>
      Your browser does not support video playback.
    </video>
    <h1 className="watch-title">{video.title}</h1>
    <div className="watch-meta">
      <span>{Number(video.views || 0).toLocaleString()} views · {formatDate(video.createdAt)}</span>
      {owner.username && <Link to={`/channel/${encodeURIComponent(owner.username)}`} className="channel-inline"><Avatar user={owner} /><span><strong>{owner.fullname || owner.username}</strong><small>@{owner.username}</small></span></Link>}
      {owner._id && <SubscribeButton channelId={owner._id} user={user} />}
    </div>
    {video.description && <p className="watch-description">{video.description}</p>}
    {error && <InlineMessage>{error}</InlineMessage>}
    {notice && <InlineMessage success>{notice}</InlineMessage>}
    {user && playlists.length > 0 && <div className="playlist-add-row">
      <label>Add to playlist<select value={selectedPlaylist} onChange={(event) => setSelectedPlaylist(event.target.value)}><option value="">Choose a playlist</option>{playlists.map((playlist) => <option key={playlist._id} value={playlist._id}>{playlist.name}</option>)}</select></label>
      <button className="button button-secondary" onClick={addToPlaylist} disabled={!selectedPlaylist}>Add</button>
    </div>}
    {user && playlists.length === 0 && <Link className="inline-link" to="/playlists">Create a playlist to save this video</Link>}
  </section>;
}

function SubscribeButton({ channelId, user }) {
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isOwnChannel = user?._id === channelId;

  useEffect(() => {
    setSubscribed(false);
    setError("");
    if (!user || isOwnChannel) return;
    api.get(`/subscriptions/${channelId}/status`)
      .then(({ data }) => setSubscribed(Boolean(data.data?.isSubscribed)))
      .catch((requestError) => setError(getApiError(requestError)));
  }, [channelId, isOwnChannel, user]);

  if (isOwnChannel) return null;
  if (!user) return <Link className="button button-primary compact-button" to="/login">Sign in to subscribe</Link>;

  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      if (subscribed) await api.delete(`/subscriptions/${channelId}`);
      else await api.post(`/subscriptions/${channelId}`);
      setSubscribed(!subscribed);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  };
  return <span className="subscribe-control"><button className={`button ${subscribed ? "button-secondary" : "button-primary"} compact-button`} onClick={toggle} disabled={busy}>{busy ? "..." : subscribed ? "Subscribed" : "Subscribe"}</button>{error && <small>{error}</small>}</span>;
}

function ChannelPage({ user }) {
  const { username } = useParams();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      api.get(`/users/c/${encodeURIComponent(username)}`),
      api.get(`/videos/channel/${encodeURIComponent(username)}`),
    ])
      .then(([profileResponse, videosResponse]) => {
        if (!active) return;
        setChannel(profileResponse.data.data);
        setVideos(videosResponse.data.data?.videos || []);
      })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [username]);

  if (loading) return <div className="page-loading"><span className="spinner" /> Loading channel...</div>;
  if (error) return <InlineMessage>{error}</InlineMessage>;
  if (!channel) return null;
  return <>
    <section className="public-channel">
      {channel.coverImage ? <img className="cover-image" src={channel.coverImage} alt="" /> : <div className="cover-placeholder"><span>CHANNEL</span></div>}
      <div className="profile-identity"><Avatar user={channel} large /><div><h2>{channel.fullname}</h2><p>@{channel.username}</p></div><span className="subscriber-count">{channel.subscribersCount}<small>subscribers</small></span>{user?._id === channel._id ? <Link className="button button-secondary compact-button" to="/profile">Edit channel</Link> : <SubscribeButton channelId={channel._id} user={user} />}</div>
    </section>
    <PageIntro eyebrow="CHANNEL VIDEOS" title="Videos" description={`${videos.length} published video${videos.length === 1 ? "" : "s"}`} />
    <VideoGrid videos={videos} emptyMessage="This channel has not published videos yet." />
  </>;
}

function PlaylistsPage() {
  const [playlists, setPlaylists] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    api.get("/playlists")
      .then(({ data }) => { if (active) setPlaylists(data.data || []); })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const create = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/playlists", form);
      setForm({ name: "", description: "" });
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  };
  const removeVideo = async (playlistId, videoId) => {
    try {
      await api.delete(`/playlists/${playlistId}/videos/${videoId}`);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };
  const deletePlaylist = async (playlistId) => {
    try {
      await api.delete(`/playlists/${playlistId}`);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };

  return <>
    <PageIntro eyebrow="YOUR LIBRARY" title="Playlists" description="Create collections and save videos from the watch page." />
    {error && <InlineMessage>{error}</InlineMessage>}
    <form className="playlist-create form-stack" onSubmit={create}>
      <label>Playlist name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={80} required /></label>
      <label>Description<input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={500} /></label>
      <button className="button button-primary" disabled={busy}>{busy ? "Creating..." : "Create playlist"}</button>
    </form>
    {loading ? <div className="page-loading"><span className="spinner" /> Loading playlists...</div> : playlists.length ? <div className="playlist-list">{playlists.map((playlist) => <section className="playlist-panel" key={playlist._id}>
      <div className="playlist-heading"><div><h2>{playlist.name}</h2><p>{playlist.description || "No description"} · {playlist.videos.length} videos</p></div><button className="button danger-button compact-button" onClick={() => deletePlaylist(playlist._id)}>Delete playlist</button></div>
      {playlist.videos.length ? playlist.videos.map((video) => <HistoryItem key={video._id} video={video} onRemove={(videoId) => removeVideo(playlist._id, videoId)} />) : <p className="muted-copy">Open a video and use “Add to playlist” to save it here.</p>}
    </section>)}</div> : <div className="simple-empty"><h2>No playlists yet.</h2><p>Create one above, then save videos from their watch pages.</p></div>}
  </>;
}

function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([api.get("/subscriptions"), api.get("/subscriptions/feed")])
      .then(([subscriptionsResponse, videosResponse]) => {
        if (!active) return;
        setSubscriptions(subscriptionsResponse.data.data || []);
        setVideos(videosResponse.data.data || []);
      })
      .catch((requestError) => { if (active) setError(getApiError(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);
  const unsubscribe = async (channelId) => {
    try {
      await api.delete(`/subscriptions/${channelId}`);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  };
  return <>
    <PageIntro eyebrow="YOUR NETWORK" title="Subscriptions" description="Channels you follow and their latest videos." />
    {error && <InlineMessage>{error}</InlineMessage>}
    {loading ? <div className="page-loading"><span className="spinner" /> Loading subscriptions...</div> : <>
      {subscriptions.length > 0 && <div className="channel-list">{subscriptions.map(({ channel }) => channel && <div className="channel-list-item" key={channel._id}><Link to={`/channel/${encodeURIComponent(channel.username)}`}><Avatar user={channel} /><span><strong>{channel.fullname}</strong><small>@{channel.username}</small></span></Link><button className="button button-secondary compact-button" onClick={() => unsubscribe(channel._id)}>Unsubscribe</button></div>)}</div>}
      <PageIntro eyebrow="RECENTLY PUBLISHED" title="Latest videos" />
      {subscriptions.length ? <VideoGrid videos={videos} emptyMessage="Your subscribed channels have no published videos yet." /> : <div className="simple-empty"><h2>No subscriptions yet.</h2><p>Visit a creator’s channel and subscribe to see their new videos here.</p><Link className="button button-secondary" to="/">Explore videos</Link></div>}
    </>}
  </>;
}

function InlineMessage({ children, success = false }) {
  return <div className={`inline-message${success ? " success-message" : ""}`} role={success ? "status" : "alert"}>{children}</div>;
}

export default App;