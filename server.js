const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware to parse JSON payloads and serve front-end static files
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize and connect to the SQLite database
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Database connection error:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
    }
});

// Create tables and seed initial candidate data if empty
db.serialize(() => {
    // 1. Create Candidates Table
    db.run(`CREATE TABLE IF NOT EXISTS candidates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        program TEXT NOT NULL,
        photo TEXT NOT NULL
    )`);

    // 2. Create Votes Table (student_id is PRIMARY KEY to ensure one vote per student)
    db.run(`CREATE TABLE IF NOT EXISTS votes (
        student_id TEXT PRIMARY KEY,
        candidate_id INTEGER,
        FOREIGN KEY(candidate_id) REFERENCES candidates(id)
    )`);

    // 3. Seed 3 candidates with local image paths to prevent broken links
    db.get("SELECT COUNT(*) as count FROM candidates", [], (err, row) => {
        if (err) {
            console.error(err.message);
            return;
        }

        if (row.count === 0) {
            const stmt = db.prepare("INSERT INTO candidates (name, program, photo) VALUES (?, ?, ?)");
            
            stmt.run(
                "Sara Alami", 
                "Filière: Développement Informatique. My goal is to upgrade campus Wi-Fi and host monthly MIAGE hackathons!", 
                "/images/1.jpg"
            );
            
            stmt.run(
                "Amine Benjelloun", 
                "Filière: Systèmes & Réseaux. Vote for me to secure 24/7 access to computer labs and updated hardware.", 
                "/images/2.jpg"
            );
            
            stmt.run(
                "Yasmine Tazi", 
                "Filière: Marketing Digital. Focusing on stronger corporate partnerships for premium end-of-year internships!", 
                "/images/3.jpg"
            );
            
            stmt.finalize();
            console.log("Database initialized with 3 candidates.");
        }
    });
});

/**
 * ==========================================
 * PART 2: BACKEND NODE.JS REST API ENDPOINTS
 * ==========================================
 */

// Endpoint 1: Get all candidates
app.get('/api/candidates', (req, res) => {
    db.all("SELECT * FROM candidates", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Endpoint 2: Register a vote
app.post('/api/vote', (req, res) => {
    const { studentId, candidateId } = req.body;

    // Validate request inputs
    if (!studentId || !candidateId) {
        return res.status(400).json({ error: "Missing Student ID or Candidate selection." });
    }

    const stmt = db.prepare("INSERT INTO votes (student_id, candidate_id) VALUES (?, ?)");
    
    stmt.run(studentId, candidateId, function(err) {
        if (err) {
            // Catch SQLite unique constraint error if student already voted
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: "Vous avez déjà voté ! (Chaque étudiant a droit à un seul vote)" });
            }
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Votre vote a été enregistré avec succès !" });
    });
    stmt.finalize();
});

// Endpoint 3: Display results
app.get('/api/results', (req, res) => {
    const query = `
        SELECT c.id, c.name, COUNT(v.student_id) as vote_count 
        FROM candidates c
        LEFT JOIN votes v ON c.id = v.candidate_id
        GROUP BY c.id
    `;
    db.all(query, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Start the Express Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
