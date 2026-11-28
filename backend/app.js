
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");

const app = express();
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "true"
    ? { rejectUnauthorized: true }
    : undefined
});

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) return res.status(401).json({ error: "Login required" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session" });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await db.query(
      `SELECT id, name, email, role, password_hash
       FROM users WHERE email = $1 AND active = TRUE`,
      [email]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

// Admin dashboard
app.get("/api/admin/dashboard", authenticate, adminOnly,
async (req, res) => {
  try {
    const result = await db.query(`
      SELECT
        COUNT(*) FILTER (WHERE role = 'employee') AS total_employees,
        COUNT(*) FILTER (WHERE role = 'employee' AND active) AS active_employees
      FROM users
    `);

    res.json(result.rows[0]);
  } catch {
    res.status(500).json({ error: "Dashboard unavailable" });
  }
});

// Employee list
app.get("/api/admin/employees", authenticate, adminOnly,
async (req, res) => {
  const result = await db.query(`
    SELECT id, employee_code, name, email, phone, active
    FROM users WHERE role = 'employee'
    ORDER BY name
  `);

  res.json(result.rows);
});

// Configure office geofence
app.put("/api/admin/office", authenticate, adminOnly,
async (req, res) => {
  const { office_name, latitude, longitude, radius_meters } = req.body;

  if (
    !office_name ||
    !Number.isFinite(radius_meters) ||
    radius_meters < 10 ||
    radius_meters > 10000
  ) {
    return res.status(400).json({ error: "Invalid office settings" });
  }

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return res.status(400).json({ error: "Valid office coordinates required" });
  }

  await db.query(`
    INSERT INTO office_settings
      (id, office_name, latitude, longitude, radius_meters)
    VALUES (1, $1, $2, $3, $4)
    ON CONFLICT (id) DO UPDATE SET
      office_name = EXCLUDED.office_name,
      latitude = EXCLUDED.latitude,
      longitude = EXCLUDED.longitude,
      radius_meters = EXCLUDED.radius_meters
  `, [office_name, latitude, longitude, radius_meters]);

  res.json({ message: "Office settings saved" });
});

// Read notifications
app.get("/api/notifications", authenticate, async (req, res) => {
  const result = await db.query(`
    SELECT id, title, message, event_type, read_at, created_at
    FROM notifications
    WHERE recipient_id = $1
    ORDER BY created_at DESC
    LIMIT 100
  `, [req.user.id]);

  res.json(result.rows);
});

// Employee attendance history
app.get("/api/attendance", authenticate, async (req, res) => {
  const result = await db.query(`
    SELECT work_date, check_in, check_out
    FROM attendance
    WHERE employee_id = $1
    ORDER BY work_date DESC
    LIMIT 90
  `, [req.user.id]);

  res.json(result.rows);
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", application: "WorkTrack" });
});

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`WorkTrack API running on port ${port}`);
});
