import json
import os
import sqlite3
from pathlib import Path
from typing import Optional

DB_PATH = Path(__file__).resolve().parent / "eduadapt.db"
MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB_NAME = os.environ.get("MONGO_DB_NAME", "eduadapt_ai")

_mongo_client = None
_mongo_db = None
ACTIVE_DB_ENGINE = "SQLite"

try:
    from pymongo import MongoClient  # type: ignore
    _client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=600)
    _client.admin.command("ping")
    _mongo_client = _client
    _mongo_db = _client[MONGO_DB_NAME]
    ACTIVE_DB_ENGINE = "MongoDB"
except Exception:
    _mongo_client = None
    _mongo_db = None
    ACTIVE_DB_ENGINE = "SQLite (MongoDB-compatible fallback)"


def get_mongo_db():
    return _mongo_db


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS kv_store (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS learning_modules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            module_order INTEGER NOT NULL,
            title TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('completed', 'current', 'locked')),
            score INTEGER,
            duration TEXT DEFAULT '25 min',
            description TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS resources (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT NOT NULL,
            type TEXT NOT NULL,
            duration TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            rating REAL NOT NULL,
            views INTEGER NOT NULL DEFAULT 0,
            bookmarked INTEGER NOT NULL DEFAULT 0,
            summary TEXT DEFAULT '',
            platform TEXT NOT NULL DEFAULT 'EduAdapt',
            url TEXT NOT NULL DEFAULT 'https://www.khanacademy.org',
            modality TEXT NOT NULL DEFAULT 'Visual',
            accessibility_tags TEXT NOT NULL DEFAULT '["Captioned"]'
        );

        CREATE TABLE IF NOT EXISTS assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT NOT NULL,
            due_date TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('pending', 'submitted', 'overdue', 'completed')),
            score INTEGER,
            priority TEXT NOT NULL CHECK(priority IN ('high', 'medium', 'low')),
            submission_note TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS practice_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            options_json TEXT NOT NULL,
            correct INTEGER NOT NULL,
            explanation TEXT NOT NULL,
            subject TEXT NOT NULL,
            difficulty TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS practice_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            score INTEGER NOT NULL,
            total INTEGER NOT NULL,
            accuracy REAL NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS telemetry_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            event_type TEXT NOT NULL,
            subject TEXT NOT NULL,
            detail TEXT NOT NULL,
            impact TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS teacher_students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            progress INTEGER NOT NULL,
            mastery INTEGER NOT NULL,
            last_activity TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('good', 'needs-attention', 'at-risk')),
            streak INTEGER NOT NULL DEFAULT 0,
            last_nudged TEXT DEFAULT NULL
        );

        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            role TEXT NOT NULL CHECK(role IN ('student', 'teacher', 'admin')),
            status TEXT NOT NULL DEFAULT 'active',
            joined_at TEXT NOT NULL DEFAULT (date('now'))
        );

        CREATE TABLE IF NOT EXISTS admin_notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_name TEXT NOT NULL,
            category TEXT NOT NULL,
            message TEXT NOT NULL,
            time_label TEXT NOT NULL,
            is_read INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            time_label TEXT NOT NULL,
            is_read INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            time_label TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS student_guidance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            student_name TEXT NOT NULL,
            admin_name TEXT NOT NULL DEFAULT 'Admin Mentor',
            message TEXT NOT NULL,
            recommended_pace TEXT DEFAULT '',
            recommended_subject TEXT DEFAULT '',
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        """
    )

    cur.execute("SELECT COUNT(*) FROM kv_store")
    if cur.fetchone()[0] == 0:
        seed_data(cur)

    # Ensure student_plan exists in kv_store for existing databases
    cur.execute("SELECT COUNT(*) FROM kv_store WHERE key = 'student_plan'")
    if cur.fetchone()[0] == 0:
        default_plan = {
            "dailyTargetMinutes": 180,
            "pace": "Balanced",
            "preferredSchedule": "Evenings, 6–9 PM",
            "preferredModality": "Visual",
            "focusSubjects": ["Mathematics", "Programming"],
            "weeklyGoalHours": 21,
            "customNotes": "Focus on Quadratic Equations and Organic Chemistry before mid-terms.",
            "goals": [
                "Score 95%+ in Mathematics",
                "Complete Python course",
                "Improve Chemistry mastery",
            ],
            "modulePriorities": {},
        }
        cur.execute(
            "INSERT INTO kv_store (key, value) VALUES (?, ?)",
            ("student_plan", json.dumps(default_plan)),
        )

    # Ensure initial mentor guidance exists
    cur.execute("SELECT COUNT(*) FROM student_guidance")
    if cur.fetchone()[0] == 0:
        cur.executemany(
            "INSERT INTO student_guidance (student_id, student_name, admin_name, message, recommended_pace, recommended_subject) VALUES (?, ?, ?, ?, ?, ?)",
            [
                (1, "Ananya Sharma", "Aarav Joshi (Admin)", "Great momentum on Programming (91%)! Dedicate 30 extra minutes this week to Chemistry organic functional groups to balance your STEM mastery.", "Balanced", "Chemistry"),
                (3, "Priya Patel", "Aarav Joshi (Admin)", "Let's switch to a Relaxed pace for 1 week and focus on foundational Algebra and Physics kinematics.", "Relaxed", "Mathematics"),
            ],
        )

    conn.commit()
    conn.close()

    # Mirror seed into MongoDB if connected and empty
    if _mongo_db is not None and _mongo_db["kv_store"].count_documents({}) == 0:
        sync_sqlite_to_mongo()


def sync_sqlite_to_mongo() -> None:
    if _mongo_db is None:
        return
    conn = get_connection()
    try:
        for row in conn.execute("SELECT key, value FROM kv_store").fetchall():
            _mongo_db["kv_store"].update_one(
                {"key": row["key"]},
                {"$set": {"key": row["key"], "value": json.loads(row["value"])}},
                upsert=True,
            )
        for table in ("resources", "learning_modules", "assignments", "telemetry_events"):
            rows = [dict(r) for r in conn.execute(f"SELECT * FROM {table}").fetchall()]
            if rows:
                _mongo_db[table].delete_many({})
                _mongo_db[table].insert_many(rows)
    finally:
        conn.close()


def seed_data(cur: sqlite3.Cursor) -> None:
    student_profile = {
        "name": "Ananya",
        "fullName": "Ananya Sharma",
        "email": "ananya.sharma@student.edu",
        "level": "Advanced Learner",
        "grade": "11th Grade",
        "avatar": None,
        "streak": 84,
        "lessonsCompleted": 12,
        "studyTimeToday": "2h 30m",
        "studyMinutesToday": 150,
        "studyTarget": "3h",
        "studyTargetMinutes": 180,
        "successRate": 85,
        "overallMastery": 78,
        "thetaAbility": 0.42,
        "preferredModality": "Visual",
        "accessibilityNeeds": ["Captioned", "Dyslexia-Friendly"],
        "bktMastery": {
            "Mathematics": 0.82,
            "Physics": 0.74,
            "Chemistry": 0.79,
            "Programming": 0.91,
        },
        "joinDate": "January 2024",
        "bio": "Passionate about mathematics and programming. Aiming for engineering entrance exams.",
        "goals": [
            "Score 95%+ in Mathematics",
            "Complete Python course",
            "Improve Chemistry mastery",
        ],
        "preferredSubjects": ["Mathematics", "Programming"],
        "studySchedule": "Evenings, 6–9 PM",
    }

    settings_data = {
        "adaptiveDifficulty": "Auto (AI-Calibrated)",
        "dailyStudyGoalMinutes": 180,
        "preferredModality": "Visual",
        "dyslexiaFont": False,
        "highContrast": False,
        "emailNotifications": True,
        "pushNotifications": True,
        "streakReminders": True,
        "weeklyDigest": True,
        "reducedMotion": False,
        "compactMode": False,
    }

    performance_data = [
        {"category": "Memory", "score": 72},
        {"category": "Progress", "score": 85},
        {"category": "Growth", "score": 68},
        {"category": "Efficiency", "score": 91},
        {"category": "Learning", "score": 78},
        {"category": "Mindset", "score": 82},
    ]

    upcoming_lessons = [
        {"id": 1, "title": "Quadratic Equations", "duration": "25 min", "subject": "Mathematics", "progress": 60},
        {"id": 2, "title": "Newton's Laws", "duration": "30 min", "subject": "Physics", "progress": 30},
        {"id": 3, "title": "Organic Chemistry", "duration": "45 min", "subject": "Chemistry", "progress": 0},
    ]

    current_course = {
        "title": "Quadratic Equations",
        "subject": "Mathematics",
        "mastery": 82,
        "chapter": 20,
        "exercises": 60,
        "completedExercises": 42,
        "timeLeft": "20 min",
    }

    subject_progress = [
        {"subject": "Mathematics", "mastery": 82, "lessons": 24, "completed": 18},
        {"subject": "Physics", "mastery": 74, "lessons": 20, "completed": 14},
        {"subject": "Chemistry", "mastery": 79, "lessons": 22, "completed": 16},
        {"subject": "Programming", "mastery": 91, "lessons": 30, "completed": 28},
    ]

    weekly_study = [
        {"day": "Mon", "hours": 2.5},
        {"day": "Tue", "hours": 3.0},
        {"day": "Wed", "hours": 1.8},
        {"day": "Thu", "hours": 2.2},
        {"day": "Fri", "hours": 3.5},
        {"day": "Sat", "hours": 4.0},
        {"day": "Sun", "hours": 1.5},
    ]

    quiz_performance = [
        {"week": "Wk 1", "score": 72},
        {"week": "Wk 2", "score": 78},
        {"week": "Wk 3", "score": 75},
        {"week": "Wk 4", "score": 82},
        {"week": "Wk 5", "score": 85},
        {"week": "Wk 6", "score": 88},
    ]

    strong_weak_topics = {
        "strong": [
            {"topic": "Python Programming", "score": 96, "subject": "Programming"},
            {"topic": "Data Structures", "score": 89, "subject": "Programming"},
            {"topic": "Mechanics", "score": 91, "subject": "Physics"},
            {"topic": "Linear Equations", "score": 88, "subject": "Mathematics"},
        ],
        "weak": [
            {"topic": "Quadratic Equations", "score": 58, "subject": "Mathematics"},
            {"topic": "Organic Chemistry", "score": 52, "subject": "Chemistry"},
            {"topic": "Thermodynamics", "score": 61, "subject": "Physics"},
            {"topic": "Probability", "score": 65, "subject": "Mathematics"},
        ],
    }

    efficiency_data = [
        {"month": "Apr", "efficiency": 65},
        {"month": "May", "efficiency": 70},
        {"month": "Jun", "efficiency": 68},
        {"month": "Jul", "efficiency": 74},
        {"month": "Aug", "efficiency": 80},
        {"month": "Sep", "efficiency": 78},
        {"month": "Oct", "efficiency": 85},
    ]

    admin_stats = {
        "totalUsers": 2847,
        "totalStudents": 2541,
        "totalTeachers": 186,
        "totalCourses": 120,
        "totalResources": 892,
        "activeToday": 1243,
        "newThisWeek": 87,
    }

    kv_entries = {
        "student_profile": student_profile,
        "settings": settings_data,
        "performance_data": performance_data,
        "upcoming_lessons": upcoming_lessons,
        "current_course": current_course,
        "subject_progress": subject_progress,
        "weekly_study": weekly_study,
        "quiz_performance": quiz_performance,
        "strong_weak_topics": strong_weak_topics,
        "efficiency_data": efficiency_data,
        "admin_stats": admin_stats,
    }

    for k, v in kv_entries.items():
        cur.execute("INSERT INTO kv_store (key, value) VALUES (?, ?)", (k, json.dumps(v)))

    learning_modules = [
        ("Mathematics", 1, "Number Systems", "completed", 95, "20 min", "Rational, irrational, and real number properties."),
        ("Mathematics", 2, "Linear Equations", "completed", 88, "25 min", "Solving systems of linear equations and graphing."),
        ("Mathematics", 3, "Quadratic Equations", "current", None, "25 min", "Factoring, completing the square, discriminant, and Vieta's formulas."),
        ("Mathematics", 4, "Probability", "locked", None, "30 min", "Conditional probability, Bayes' theorem, and distributions."),
        ("Mathematics", 5, "Calculus", "locked", None, "40 min", "Limits, derivatives, and introductory integration."),
        ("Physics", 1, "Mechanics", "completed", 91, "30 min", "Kinematics, vectors, and motion in two dimensions."),
        ("Physics", 2, "Newton's Laws", "current", None, "30 min", "Force diagrams, friction, tension, and equilibrium."),
        ("Physics", 3, "Thermodynamics", "locked", None, "35 min", "Laws of thermodynamics, heat engines, and entropy."),
        ("Physics", 4, "Electromagnetism", "locked", None, "40 min", "Electric fields, Gauss's law, and magnetic induction."),
        ("Chemistry", 1, "Atomic Structure", "completed", 87, "25 min", "Orbitals, quantum numbers, and electron configuration."),
        ("Chemistry", 2, "Chemical Bonding", "completed", 82, "30 min", "Ionic, covalent, VSEPR geometry, and hybridization."),
        ("Chemistry", 3, "Organic Chemistry", "current", None, "45 min", "Functional groups, isomerism, and reaction mechanisms."),
        ("Chemistry", 4, "Electrochemistry", "locked", None, "35 min", "Redox reactions, galvanic cells, and Nernst equation."),
        ("Programming", 1, "Python Basics", "completed", 96, "25 min", "Variables, control flow, functions, and comprehensions."),
        ("Programming", 2, "Data Structures", "completed", 89, "35 min", "Lists, stacks, queues, trees, and hash maps."),
        ("Programming", 3, "Algorithms", "current", None, "40 min", "Sorting, searching, recursion, and dynamic programming."),
        ("Programming", 4, "System Design", "locked", None, "45 min", "Caching, load balancing, and scalable API architecture."),
    ]
    cur.executemany(
        "INSERT INTO learning_modules (subject, module_order, title, status, score, duration, description) VALUES (?, ?, ?, ?, ?, ?, ?)",
        learning_modules,
    )

    resources = [
        ("Quadratic Equations Masterclass", "Mathematics", "Video", "25 min", "Beginner", 4.8, 12400, 1, "Visual walkthrough of factoring, vertex form, and roots.", "Khan Academy", "https://www.khanacademy.org/math/algebra/x2f8bb11595b61c86:quadratic-functions-equations", "Visual", '["Captioned", "Dyslexia-Friendly"]'),
        ("Newton's Laws Interactive Force Lab", "Physics", "Course", "40 min", "Intermediate", 4.9, 14900, 0, "Kinesthetic force-body simulation with real-time friction & acceleration.", "PhET Interactive", "https://phet.colorado.edu/en/simulations/forces-and-motion-basics", "Kinesthetic", '["Interactive Sim", "Screen-Reader Ready"]'),
        ("Organic Chemistry Complete Guide", "Chemistry", "Article", "15 min", "Advanced", 4.7, 5600, 1, "Concise reference on functional groups and reaction pathways.", "MIT OpenCourseWare", "https://ocw.mit.edu/courses/chemistry/", "Reading/Writing", '["Dyslexia-Friendly", "Low-Bandwidth"]'),
        ("Probability & Statistics Lectures", "Mathematics", "Course", "3h 40m", "Intermediate", 4.9, 15200, 0, "Audio-rich university lectures from combinatorics to Bayes' theorem.", "NPTEL", "https://nptel.ac.in", "Auditory", '["Captioned", "Screen-Reader Ready"]'),
        ("Python for Data Science", "Programming", "Course", "5h 20m", "Beginner", 4.8, 22100, 1, "Hands-on NumPy, Pandas, and interactive coding challenges.", "freeCodeCamp", "https://www.freecodecamp.org/learn/data-analysis-with-python/", "Kinesthetic", '["Screen-Reader Ready", "Low-Bandwidth"]'),
        ("Algorithm Design Patterns", "Programming", "Video", "45 min", "Advanced", 4.7, 9800, 0, "Greedy, divide-and-conquer, and dynamic programming templates.", "YouTube EDU", "https://www.youtube.com/education", "Visual", '["Captioned"]'),
        ("Quadratic Equations Practice Set", "Mathematics", "Practice", "30 min", "Intermediate", 4.5, 7300, 0, "20 curated problems targeting discriminant and Vieta's formulas.", "Khan Academy", "https://www.khanacademy.org/math/algebra", "Kinesthetic", '["Dyslexia-Friendly", "Low-Bandwidth"]'),
        ("Thermodynamics Explained", "Physics", "Video", "35 min", "Intermediate", 4.6, 6100, 0, "Intuitive animations of PV diagrams and Carnot efficiency.", "MIT OpenCourseWare", "https://ocw.mit.edu/courses/physics/", "Visual", '["Captioned", "Screen-Reader Ready"]'),
    ]
    cur.executemany(
        "INSERT INTO resources (title, subject, type, duration, difficulty, rating, views, bookmarked, summary, platform, url, modality, accessibility_tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        resources,
    )

    assignments = [
        ("Quadratic Equations Problem Set", "Mathematics", "Oct 10, 2026", "pending", None, "high", ""),
        ("Newton's Laws Application", "Physics", "Oct 12, 2026", "submitted", None, "medium", "Uploaded free-body diagrams for all 5 problems."),
        ("Organic Molecules Identification", "Chemistry", "Oct 8, 2026", "overdue", None, "high", ""),
        ("Data Structures Assignment", "Programming", "Oct 15, 2026", "pending", None, "low", ""),
        ("Linear Algebra Quiz", "Mathematics", "Sep 28, 2026", "completed", 88, "medium", "Completed in 18 minutes."),
        ("Mechanics Problem Set", "Physics", "Sep 20, 2026", "completed", 92, "low", "All derivations verified."),
        ("Python Functions Exercise", "Programming", "Sep 15, 2026", "completed", 95, "low", "Passed 12/12 unit tests."),
    ]
    cur.executemany(
        "INSERT INTO assignments (title, subject, due_date, status, score, priority, submission_note) VALUES (?, ?, ?, ?, ?, ?, ?)",
        assignments,
    )

    questions = [
        ("Solve the quadratic equation: x² + 5x + 6 = 0", ["x = −2 and x = −3", "x = 2 and x = 3", "x = −2 and x = 3", "x = 2 and x = −3"], 0, "Factoring: x² + 5x + 6 = (x + 2)(x + 3) = 0, so x = −2 or x = −3.", "Mathematics", "Intermediate"),
        ("What is the discriminant of 2x² − 4x + 2 = 0?", ["8", "0", "−8", "16"], 1, "Discriminant = b² − 4ac = (−4)² − 4(2)(2) = 16 − 16 = 0.", "Mathematics", "Intermediate"),
        ("Which method best solves x² − 9 = 0?", ["Quadratic formula only", "Difference of squares: (x−3)(x+3) = 0", "Completing the square only", "Graphing only"], 1, "x² − 9 = 0 factors as (x − 3)(x + 3) = 0 using the difference of squares.", "Mathematics", "Beginner"),
        ("For x² + bx + c = 0, the sum of the roots equals:", ["c", "−b", "b", "−c"], 1, "By Vieta's formulas, sum of roots = −b/a = −b when a = 1.", "Mathematics", "Advanced"),
        ("How many real solutions does x² + 4 = 0 have?", ["Two real solutions", "One real solution", "No real solutions", "Infinitely many"], 2, "Discriminant = 0 − 16 = −16 < 0, so there are no real solutions.", "Mathematics", "Intermediate"),
        ("What are the roots of x² − 6x + 9 = 0?", ["x = 3 only (repeated root)", "x = 3 and x = −3", "x = −3 only", "x = 6 and x = −6"], 0, "x² − 6x + 9 = (x − 3)² = 0, so x = 3 is a repeated root.", "Mathematics", "Beginner"),
        ("Using the quadratic formula, the solutions to ax² + bx + c = 0 are:", ["x = (−b ± √(b²+4ac)) / 2a", "x = (b ± √(b²−4ac)) / 2a", "x = (−b ± √(b²−4ac)) / 2a", "x = (b ± √(b²+4ac)) / a"], 2, "The quadratic formula is x = (−b ± √(b² − 4ac)) / 2a.", "Mathematics", "Intermediate"),
        ("If the discriminant b² − 4ac > 0, the equation has:", ["No real solutions", "Exactly one real solution", "Two distinct real solutions", "Infinitely many solutions"], 2, "A positive discriminant means two distinct real roots.", "Mathematics", "Beginner"),
        ("What is the vertex form of a quadratic equation?", ["y = ax² + bx + c", "y = a(x − h)² + k", "y = (x + p)(x + q)", "y = mx + b"], 1, "Vertex form is y = a(x − h)² + k, where (h, k) is the vertex.", "Mathematics", "Intermediate"),
        ("For the equation x² − 5x + 6 = 0, the product of the roots equals:", ["5", "−5", "6", "−6"], 2, "By Vieta's formulas, the product of roots = c/a = 6/1 = 6.", "Mathematics", "Advanced"),
        ("According to Newton's Second Law, force equals:", ["mass × velocity", "mass × acceleration", "velocity / time", "mass / acceleration"], 1, "Newton's Second Law states F = m × a.", "Physics", "Beginner"),
        ("What is the SI unit of work and energy?", ["Watt", "Newton", "Joule", "Pascal"], 2, "Work and energy are measured in Joules (1 J = 1 N·m).", "Physics", "Beginner"),
        ("Which functional group characterizes alcohols?", ["−COOH", "−OH", "−CHO", "−NH2"], 1, "Alcohols contain a hydroxyl (−OH) functional group bonded to a saturated carbon.", "Chemistry", "Beginner"),
        ("What is the average time complexity of binary search on a sorted array?", ["O(n)", "O(log n)", "O(n log n)", "O(1)"], 1, "Binary search halves the search space each step, giving O(log n) time.", "Programming", "Intermediate"),
    ]
    cur.executemany(
        "INSERT INTO practice_questions (question, options_json, correct, explanation, subject, difficulty) VALUES (?, ?, ?, ?, ?, ?)",
        [(q, json.dumps(opts), corr, exp, subj, diff) for q, opts, corr, exp, subj, diff in questions],
    )

    telemetry_events = [
        ("17:02:10", "BKT_UPDATE", "Mathematics", "Quadratic Equations mastery posterior updated to 0.82", "+2% mastery"),
        ("16:48:33", "AGGREGATOR_SYNC", "Physics", "Matched PhET Interactive Force Lab (Kinesthetic)", "98% fit"),
        ("16:30:05", "IRT_CALIBRATION", "Programming", "Ability theta calibrated to +0.42 (Intermediate)", "Optimal challenge"),
    ]
    cur.executemany(
        "INSERT INTO telemetry_events (timestamp, event_type, subject, detail, impact) VALUES (?, ?, ?, ?, ?)",
        telemetry_events,
    )

    teacher_students = [
        ("Ananya Sharma", "ananya.sharma@student.edu", 78, 82, "2 hours ago", "good", 84),
        ("Rohan Mehta", "rohan.mehta@student.edu", 62, 65, "1 day ago", "needs-attention", 12),
        ("Priya Patel", "priya.patel@student.edu", 45, 48, "3 days ago", "at-risk", 2),
        ("Arjun Singh", "arjun.singh@student.edu", 88, 91, "30 min ago", "good", 45),
        ("Kavya Nair", "kavya.nair@student.edu", 71, 74, "5 hours ago", "good", 28),
        ("Dev Kumar", "dev.kumar@student.edu", 55, 58, "2 days ago", "needs-attention", 7),
        ("Shreya Gupta", "shreya.gupta@student.edu", 93, 95, "1 hour ago", "good", 92),
        ("Aditya Roy", "aditya.roy@student.edu", 38, 41, "5 days ago", "at-risk", 0),
    ]
    cur.executemany(
        "INSERT INTO teacher_students (name, email, progress, mastery, last_activity, status, streak) VALUES (?, ?, ?, ?, ?, ?, ?)",
        teacher_students,
    )

    admin_users = [
        ("Ananya Sharma", "ananya.sharma@student.edu", "student", "active", "2024-01-15"),
        ("Rohan Mehta", "rohan.mehta@student.edu", "student", "active", "2024-02-10"),
        ("Priya Patel", "priya.patel@student.edu", "student", "active", "2024-03-04"),
        ("Dr. Meera Iyer", "meera.iyer@eduadapt.ai", "teacher", "active", "2023-08-20"),
        ("Prof. Vikram Rao", "vikram.rao@eduadapt.ai", "teacher", "active", "2023-09-12"),
        ("Aarav Joshi", "aarav.joshi@eduadapt.ai", "admin", "active", "2023-06-01"),
    ]
    cur.executemany(
        "INSERT INTO admin_users (name, email, role, status, joined_at) VALUES (?, ?, ?, ?, ?)",
        admin_users,
    )

    notifications = [
        ("AI Study Recommendation", "Focus 20 min on Quadratic Equations discriminant drills to boost Math mastery to 86%.", "10m ago", 0),
        ("Assignment Due Soon", "Quadratic Equations Problem Set is due on Oct 10, 2026.", "2h ago", 0),
        ("Streak Milestone!", "You've reached an 84-day learning streak. Keep going!", "1d ago", 0),
    ]
    cur.executemany(
        "INSERT INTO notifications (title, message, time_label, is_read) VALUES (?, ?, ?, ?)",
        notifications,
    )

    messages = [
        ("Dr. Meera Iyer", "Physics Mentor", "Great work on your Mechanics Problem Set (92%)! Let's review Newton's Third Law examples tomorrow.", "1h ago"),
        ("EduAdapt AI Tutor", "Adaptive Assistant", "I noticed you aced Linear Equations (88%). Ready for a 5-question Quadratic Equations warm-up?", "3h ago"),
    ]
    cur.executemany(
        "INSERT INTO messages (sender, role, content, time_label) VALUES (?, ?, ?, ?)",
        messages,
    )
