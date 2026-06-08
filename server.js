const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite Database
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) console.error(err.message);
    console.log('Connected to the SQLite database.');
});

// Create Tables & Seed Data
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS candidates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        program TEXT NOT NULL,
        photo TEXT NOT NULL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS votes (
        student_id TEXT PRIMARY KEY,
        candidate_id INTEGER,
        FOREIGN KEY(candidate_id) REFERENCES candidates(id)
    )`);

    // Check if candidates exist, if not, add mock data
    db.get("SELECT COUNT(*) as count FROM candidates", [], (err, row) => {
        if (row.count === 0) {
            const stmt = db.prepare("INSERT INTO candidates (name, program, photo) VALUES (?, ?, ?)");
            stmt.run("Alice Vance", "Digitalizing campus life & greener spaces.", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150");
            stmt.run("Bob Marley", "Upgrading lab hardware & 24/7 library access.", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150");
            stmt.run("Charlie King", "More sports tournaments & cultural events.", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150");
            stmt.finalize();
        }
    });
});

// 1. API: Get all candidates
app.get('/api/candidates', (req, res) => {
    db.all("SELECT * FROM candidates", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 2. API: Register a vote
app.post('/api/vote', (req, res) => {
    const { studentId, candidateId } = req.body;

    if (!studentId || !candidateId) {
        return res.status(400).json({ error: "Missing Student ID or Candidate selection." });
    }

    // Attempt to insert vote (student_id is PRIMARY KEY, enforcing single vote)
    const stmt = db.prepare("INSERT INTO votes (student_id, candidate_id) VALUES (?, ?)");
    stmt.run(studentId, candidateId, function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: "You have already cast your vote!" });
            }
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Vote successfully registered!" });
    });
    stmt.finalize();
});

// 3. API: Show results
app.get('/api/results', (req, res) => {
    const query = `
        SELECT c.id, c.name, COUNT(v.student_id) as vote_count 
        FROM candidates c
        LEFT JOIN votes v ON c.id = v.candidate_id
        GROUP BY c.id
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});