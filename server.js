const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// RDS Database Connection
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

// Initialize Tables & Sample Courses
db.query(`CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  course VARCHAR(100) DEFAULT 'Cloud & DevOps Engineering',
  role VARCHAR(20) DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`);

db.query(`CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  title VARCHAR(100) NOT NULL,
  duration VARCHAR(50) NOT NULL
)`, (err) => {
  if (!err) {
    db.query("SELECT COUNT(*) AS count FROM courses", (err, res) => {
      if (res && res[0].count === 0) {
        db.query(`INSERT INTO courses (code, title, duration) VALUES
          ('AWS-101', 'AWS Solutions Architect & Cloud Basics', '8 Weeks'),
          ('DEV-202', 'CI/CD with Jenkins, Docker & Terraform', '10 Weeks'),
          ('K8S-303', 'Kubernetes Production Deployment', '6 Weeks')`);
      }
    });
  }
});

// 1. Student Registration API
app.post('/api/register', async (req, res) => {
  const { name, email, password, course } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
  const hashedPassword = await bcrypt.hash(password, 8);
  db.query(
    'INSERT INTO students (name, email, password, course) VALUES (?, ?, ?, ?)',
    [name, email, hashedPassword, course || 'AWS Solutions Architect & Cloud Basics'],
    (err, result) => {
      if (err) return res.status(400).json({ error: 'Email already registered or DB error' });
      res.json({ message: 'Registration successful!', id: result.insertId });
    }
  );
});

// 2. Student Login API
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  db.query('SELECT * FROM students WHERE email = ?', [email], async (err, results) => {
    if (err || results.length === 0) return res.status(401).json({ error: 'Invalid email or password' });
    const student = results[0];
    const match = await bcrypt.compare(password, student.password);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ id: student.id, name: student.name, email: student.email, course: student.course, role: student.role });
  });
});

// 3. Update Student Profile API
app.put('/api/students/:id', (req, res) => {
  const { name, course } = req.body;
  db.query('UPDATE students SET name = ?, course = ? WHERE id = ?', [name, course, req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Profile updated successfully!' });
  });
});

// 4. Admin Dashboard: Get All Students & Delete Student
app.get('/api/students', (req, res) => {
  db.query('SELECT id, name, email, course, role, created_at FROM students', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.delete('/api/students/:id', (req, res) => {
  db.query('DELETE FROM students WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Student record deleted' });
  });
});

// 5. Courses API
app.get('/api/courses', (req, res) => {
  db.query('SELECT * FROM courses', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Frontend Single-Page Portal UI
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AWS Cloud Student Management Portal</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f4f6f9; margin: 0; padding: 20px; }
    .container { max-width: 900px; margin: auto; background: #fff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #232f3e; border-bottom: 2px solid #ff9900; padding-bottom: 10px; }
    .tabs { display: flex; gap: 10px; margin-bottom: 20px; }
    .tabs button { padding: 10px 15px; border: none; background: #232f3e; color: #fff; cursor: pointer; border-radius: 4px; }
    .tabs button.active { background: #ff9900; color: #000; font-weight: bold; }
    .section { display: none; }
    .section.active { display: block; }
    input, select { width: 100%; padding: 10px; margin: 8px 0 15px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
    button.submit { background: #28a745; color: #fff; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
    th { background: #232f3e; color: #fff; }
    .msg { padding: 10px; margin-top: 10px; border-radius: 4px; display: none; }
  </style>
</head>
<body>
<div class="container">
  <h1>Student Management Portal (HA AWS 3-Tier)</h1>
  <div class="tabs">
    <button class="active" onclick="showTab('register')">Register</button>
    <button onclick="showTab('login')">Student Login & Profile</button>
    <button onclick="showTab('courses')">Courses</button>
    <button onclick="showTab('admin'); loadAdmin();">Admin Dashboard</button>
  </div>

  <div id="register" class="section active">
    <h3>New Student Registration</h3>
    <input id="r_name" placeholder="Full Name">
    <input id="r_email" type="email" placeholder="Email Address">
    <input id="r_pass" type="password" placeholder="Password">
    <select id="r_course">
      <option>AWS Solutions Architect & Cloud Basics</option>
      <option>CI/CD with Jenkins, Docker & Terraform</option>
      <option>Kubernetes Production Deployment</option>
    </select>
    <button class="submit" onclick="register()">Register Student</button>
    <div id="r_msg" class="msg"></div>
  </div>

  <div id="login" class="section">
    <h3>Student Login</h3>
    <input id="l_email" type="email" placeholder="Email Address">
    <input id="l_pass" type="password" placeholder="Password">
    <button class="submit" onclick="login()">Login</button>
    <div id="profile_box" style="display:none; margin-top:20px; padding:15px; background:#eef5ff; border-radius:6px;">
      <h4>Student Profile</h4>
      <input id="p_id" type="hidden">
      <label>Name:</label><input id="p_name">
      <label>Enrolled Course:</label><input id="p_course">
      <button class="submit" onclick="updateProfile()">Update Profile</button>
    </div>
    <div id="l_msg" class="msg"></div>
  </div>

  <div id="courses" class="section">
    <h3>Available Courses</h3>
    <table><thead><tr><th>Code</th><th>Course Title</th><th>Duration</th></tr></thead><tbody id="course_list"></tbody></table>
  </div>

  <div id="admin" class="section">
    <h3>Administrator Dashboard (All Registered Students)</h3>
    <table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Course</th><th>Action</th></tr></thead><tbody id="student_list"></tbody></table>
  </div>
</div>

<script>
function showTab(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tabs button').forEach(b => b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  event.target.classList.add('active');
  if(id === 'courses') loadCourses();
}
async function register() {
  const res = await fetch('/api/register', { method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ name: r_name.value, email: r_email.value, password: r_pass.value, course: r_course.value }) });
  const data = await res.json();
  r_msg.style.display = 'block'; r_msg.style.background = res.ok ? '#d4edda' : '#f8d7da';
  r_msg.innerText = data.message || data.error;
}
async function login() {
  const res = await fetch('/api/login', { method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ email: l_email.value, password: l_pass.value }) });
  const data = await res.json();
  if(res.ok) {
    profile_box.style.display = 'block'; p_id.value = data.id; p_name.value = data.name; p_course.value = data.course;
    l_msg.style.display = 'none';
  } else {
    l_msg.style.display = 'block'; l_msg.style.background = '#f8d7da'; l_msg.innerText = data.error;
  }
}
async function updateProfile() {
  const res = await fetch('/api/students/' + p_id.value, { method: 'PUT', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ name: p_name.value, course: p_course.value }) });
  const data = await res.json();
  alert(data.message);
}
async function loadCourses() {
  const res = await fetch('/api/courses'); const list = await res.json();
  course_list.innerHTML = list.map(c => '<tr><td>'+c.code+'</td><td>'+c.title+'</td><td>'+c.duration+'</td></tr>').join('');
}
async function loadAdmin() {
  const res = await fetch('/api/students'); const list = await res.json();
  student_list.innerHTML = list.map(s => '<tr><td>'+s.id+'</td><td>'+s.name+'</td><td>'+s.email+'</td><td>'+s.course+'</td><td><button onclick="delStudent('+s.id+')">Delete</button></td></tr>').join('');
}
async function delStudent(id) {
  await fetch('/api/students/' + id, { method: 'DELETE' }); loadAdmin();
}
</script>
</body>
</html>`);
});

const PORT = 80;
app.listen(PORT, '0.0.0.0', () => console.log('Student Management Portal running on port 80'));