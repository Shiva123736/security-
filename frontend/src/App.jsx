cat > src/App.jsx <<'EOF'
import { useEffect, useState } from "react";
import {
  Fingerprint, Users, CalendarCheck,
  Bell, MapPin, Settings
} from "lucide-react";
import "./style.css";

export default function App() {
  const [data, setData] = useState({
    employees: 0,
    present: 0,
    absent: 0,
    outside: 0
  });

  useEffect(() => {
    fetch("/api/dashboard")
      .then(r => r.json())
      .then(setData)
      .catch(console.error);
  }, []);

  return (
    <div className="app">
      <aside>
        <h2><Fingerprint /> WORKTRACK</h2>
        <p>OFFICE ATTENDANCE</p>
        <nav>
          <div><CalendarCheck /> Dashboard</div>
          <div><Users /> Employees</div>
          <div><MapPin /> Location Tracking</div>
          <div><Bell /> Notifications</div>
          <div><Settings /> Settings</div>
        </nav>
      </aside>

      <main>
        <h1>Attendance Dashboard</h1>
        <p>Welcome to WorkTrack Company</p>

        <section className="cards">
          {[
            ["Total Employees", data.employees],
            ["Present Today", data.present],
            ["Absent Today", data.absent],
            ["Outside Office", data.outside]
          ].map(([name, value]) => (
            <article key={name}>
              <h3>{name}</h3>
              <strong>{value}</strong>
            </article>
          ))}
        </section>

        <article className="welcome">
          <Fingerprint size={42} />
          <h2>WorkTrack is ready!</h2>
          <p>
            Your office attendance management
            portal is running.
          </p>
          <p>Biometric and GPS integrations are pending.</p>
        </article>
      </main>
    </div>
  );
}
EOF
