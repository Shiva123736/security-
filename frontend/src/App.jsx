
import { useState } from "react";
import {
  Fingerprint, LayoutDashboard, Users,
  CalendarCheck, Bell, Settings, LogOut,
  MapPin, ShieldCheck
} from "lucide-react";
import "./style.css";

const API = "http://localhost:5000/api";

export default function App() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [page, setPage] = useState("Dashboard");
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState([]);

  async function login(e) {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch(`${API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setToken(data.token);
      setUser(data.user);
      loadNotifications(data.token);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadNotifications(authToken = token) {
    const response = await fetch(`${API}/notifications`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });

    if (response.ok) setNotifications(await response.json());
  }

  if (!user) {
    return (
      <main className="login">
        <div className="login-card">
          <Fingerprint size={48} color="#3979dc" />
          <h1>WORKTRACK</h1>
          <p>Office Attendance Portal</p>
          <form onSubmit={login}>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button type="submit">Login</button>
          </form>
          {error && <p className="error">{error}</p>}
        </div>
      </main>
    );
  }

  const menus = [
    ["Dashboard", LayoutDashboard],
    ["Employees", Users],
    ["Attendance", CalendarCheck],
    ["Alerts", Bell],
    ["Settings", Settings]
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <h2><Fingerprint /> WORKTRACK</h2>
        <p>{user.role.toUpperCase()} PORTAL</p>

        {menus.map(([name, Icon]) => (
          <button
            key={name}
            className={page === name ? "active" : ""}
            onClick={() => setPage(name)}
          >
            <Icon size={19} /> {name}
          </button>
        ))}

        <button onClick={() => {
          setToken("");
          setUser(null);
          setPassword("");
        }}>
          <LogOut size={19} /> Logout
        </button>
      </aside>

      <main className="content">
        <header>
          <h2>{page}</h2>
          <span>{user.name} · {user.role}</span>
        </header>

        {page === "Dashboard" && (
          <>
            <h1>Welcome, {user.name}</h1>
            <div className="cards">
              <div className="card">
                <Users />
                <h3>Employee Management</h3>
                <p>Manage office employees</p>
              </div>
              <div className="card">
                <CalendarCheck />
                <h3>Attendance</h3>
                <p>View attendance history</p>
              </div>
              <div className="card">
                <MapPin />
                <h3>Office Geofence</h3>
                <p>Monitor the configured office area</p>
              </div>
              <div className="card">
                <ShieldCheck />
                <h3>Security</h3>
                <p>Role-based portal access</p>
              </div>
            </div>
          </>
        )}

        {page === "Alerts" && (
          <>
            <h3>Notifications</h3>
            <button onClick={() => loadNotifications()}>
              Refresh notifications
            </button>
            {notifications.map(n => (
              <div className="card" key={n.id}>
                <b>{n.title}</b>
                <p>{n.message}</p>
                <small>
                  {new Date(n.created_at).toLocaleString()}
                </small>
              </div>
            ))}
          </>
        )}

        {page === "Attendance" && (
          <>
            <h3>My attendance history</h3>
            <button onClick={async () => {
              const r = await fetch(`${API}/attendance`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              const data = await r.json();
              alert(JSON.stringify(data, null, 2));
            }}>
              Load attendance
            </button>
          </>
        )}

        {page === "Employees" && (
          <h3>Employee management</h3>
        )}

        {page === "Settings" && (
          <h3>Office settings</h3>
        )}
      </main>
    </div>
  );
}
