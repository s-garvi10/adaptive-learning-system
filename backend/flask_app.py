"""
Python Flask Server for EduAdapt AI (Problem Statement Tech Stack: Flask + MongoDB + TensorFlow + React)
Run with: python -m backend.flask_app
"""

import json
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from database.connection import get_connection, init_db
from .services import (
    format_minutes,
    get_kv,
    record_telemetry,
    set_kv,
    svc_adaptive_state,
    svc_aggregator_resources,
    svc_dashboard,
    svc_health,
    svc_ingest_resource,
    svc_realtime_analytics,
    svc_submit_practice,
)

app = Flask(__name__)
CORS(app)
init_db()


@app.get("/api/health")
def health():
    return jsonify(svc_health())


@app.get("/api/dashboard")
def dashboard():
    return jsonify(svc_dashboard())


@app.get("/api/resources")
@app.get("/api/aggregator/resources")
def aggregator_resources():
    return jsonify(
        svc_aggregator_resources(
            subject=request.args.get("subject"),
            type=request.args.get("type"),
            modality=request.args.get("modality"),
            platform=request.args.get("platform"),
            q=request.args.get("q"),
        )
    )


@app.post("/api/aggregator/ingest")
def aggregator_ingest():
    payload = request.get_json(force=True) or {}
    return jsonify(svc_ingest_resource(payload))


@app.post("/api/resources/<int:resource_id>/bookmark")
def toggle_bookmark(resource_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, bookmarked FROM resources WHERE id = ?", (resource_id,)).fetchone()
        if not row:
            return jsonify({"detail": "Resource not found"}), 404
        new_val = 0 if row["bookmarked"] else 1
        conn.execute("UPDATE resources SET bookmarked = ? WHERE id = ?", (new_val, resource_id))
        conn.commit()
        return jsonify({"id": resource_id, "bookmarked": bool(new_val)})
    finally:
        conn.close()


@app.get("/api/adaptive/state")
def adaptive_state():
    return jsonify(svc_adaptive_state())


@app.get("/api/analytics")
@app.get("/api/analytics/realtime")
def analytics():
    return jsonify(svc_realtime_analytics())


@app.post("/api/telemetry/event")
def telemetry_event():
    payload = request.get_json(force=True) or {}
    conn = get_connection()
    try:
        ev = record_telemetry(
            conn,
            payload.get("eventType", "INTERACTION"),
            payload.get("subject", "General"),
            payload.get("detail", ""),
            payload.get("impact", "Logged"),
        )
        conn.commit()
        return jsonify({"status": "recorded", "event": ev})
    finally:
        conn.close()


@app.get("/api/learning-path")
def learning_path():
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT id, subject, module_order, title, status, score, duration, description "
            "FROM learning_modules ORDER BY subject, module_order"
        ).fetchall()
        grouped = {}
        for r in rows:
            grouped.setdefault(r["subject"], []).append(
                {
                    "id": r["id"],
                    "subject": r["subject"],
                    "order": r["module_order"],
                    "title": r["title"],
                    "status": r["status"],
                    "score": r["score"],
                    "duration": r["duration"],
                    "description": r["description"],
                }
            )
        return jsonify({"subjects": grouped})
    finally:
        conn.close()


@app.post("/api/learning-path/complete")
def complete_module():
    payload = request.get_json(force=True) or {}
    module_id = payload.get("module_id")
    score = max(0, min(100, int(payload.get("score", 90))))
    conn = get_connection()
    try:
        mod = conn.execute("SELECT * FROM learning_modules WHERE id = ?", (module_id,)).fetchone()
        if not mod:
            return jsonify({"detail": "Module not found"}), 404
        conn.execute("UPDATE learning_modules SET status = 'completed', score = ? WHERE id = ?", (score, module_id))
        next_mod = conn.execute(
            "SELECT id FROM learning_modules WHERE subject = ? AND module_order > ? AND status = 'locked' ORDER BY module_order ASC LIMIT 1",
            (mod["subject"], mod["module_order"]),
        ).fetchone()
        if next_mod:
            conn.execute("UPDATE learning_modules SET status = 'current' WHERE id = ?", (next_mod["id"],))
        profile = get_kv(conn, "student_profile")
        profile["lessonsCompleted"] = profile.get("lessonsCompleted", 12) + 1
        profile["overallMastery"] = min(100, profile.get("overallMastery", 78) + 1)
        set_kv(conn, "student_profile", profile)
        record_telemetry(conn, "MODULE_COMPLETE", mod["subject"], f"Completed '{mod['title']}' ({score}%)", "+2% mastery")
        conn.commit()
        return jsonify({"status": "completed", "unlockedModuleId": next_mod["id"] if next_mod else None})
    finally:
        conn.close()


@app.get("/api/progress")
def progress():
    conn = get_connection()
    try:
        return jsonify({
            "student": get_kv(conn, "student_profile"),
            "subjectProgress": get_kv(conn, "subject_progress"),
            "weeklyStudyData": get_kv(conn, "weekly_study"),
            "quizPerformanceData": get_kv(conn, "quiz_performance"),
        })
    finally:
        conn.close()


@app.post("/api/progress/log-study")
def log_study():
    payload = request.get_json(force=True) or {}
    mins = int(payload.get("minutes", 0))
    subject = payload.get("subject", "Mathematics")
    if mins <= 0:
        return jsonify({"detail": "Minutes must be positive"}), 400
    conn = get_connection()
    try:
        profile = get_kv(conn, "student_profile")
        profile["studyMinutesToday"] = profile.get("studyMinutesToday", 150) + mins
        profile["studyTimeToday"] = format_minutes(profile["studyMinutesToday"])
        set_kv(conn, "student_profile", profile)
        record_telemetry(conn, "STUDY_SESSION", subject, f"Logged {mins} min study session", f"+{mins}m")
        conn.commit()
        return jsonify({"studyMinutesToday": profile["studyMinutesToday"], "studyTimeToday": profile["studyTimeToday"]})
    finally:
        conn.close()


@app.get("/api/assignments")
def get_assignments():
    conn = get_connection()
    try:
        status = request.args.get("status")
        query = "SELECT * FROM assignments WHERE 1=1"
        params = []
        if status and status != "all":
            query += " AND status = ?"
            params.append(status)
        rows = conn.execute(query + " ORDER BY id ASC", params).fetchall()
        return jsonify({
            "assignments": [
                {"id": r["id"], "title": r["title"], "subject": r["subject"], "dueDate": r["due_date"], "status": r["status"], "score": r["score"], "priority": r["priority"], "submissionNote": r["submission_note"]}
                for r in rows
            ]
        })
    finally:
        conn.close()


@app.post("/api/assignments")
def create_assignment():
    payload = request.get_json(force=True) or {}
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT INTO assignments (title, subject, due_date, status, priority) VALUES (?, ?, ?, 'pending', ?)",
            (payload["title"], payload["subject"], payload["dueDate"], payload.get("priority", "medium")),
        )
        conn.commit()
        return jsonify({"id": cur.lastrowid, "status": "created"})
    finally:
        conn.close()


@app.patch("/api/assignments/<int:assignment_id>")
def update_assignment(assignment_id: int):
    payload = request.get_json(force=True) or {}
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE assignments SET status = ?, score = COALESCE(?, score), submission_note = COALESCE(?, submission_note) WHERE id = ?",
            (payload["status"], payload.get("score"), payload.get("submissionNote"), assignment_id),
        )
        conn.commit()
        return jsonify({"id": assignment_id, "status": payload["status"]})
    finally:
        conn.close()


@app.get("/api/practice/questions")
def practice_questions():
    conn = get_connection()
    try:
        subject = request.args.get("subject")
        query = "SELECT * FROM practice_questions WHERE 1=1"
        params = []
        if subject and subject != "All":
            query += " AND subject = ?"
            params.append(subject)
        rows = conn.execute(query, params).fetchall()
        return jsonify({
            "questions": [
                {"id": r["id"], "question": r["question"], "options": json.loads(r["options_json"]), "correct": r["correct"], "explanation": r["explanation"], "subject": r["subject"], "difficulty": r["difficulty"]}
                for r in rows
            ]
        })
    finally:
        conn.close()


@app.post("/api/practice/submit")
def practice_submit():
    payload = request.get_json(force=True) or {}
    answers = payload.get("answers", [])
    if not answers:
        return jsonify({"detail": "No answers submitted"}), 400
    return jsonify(svc_submit_practice(payload.get("subject", "All"), answers))


@app.route("/api/profile", methods=["GET", "PUT"])
def profile():
    conn = get_connection()
    try:
        if request.method == "GET":
            return jsonify({"profile": get_kv(conn, "student_profile")})
        data = request.get_json(force=True) or {}
        prof = get_kv(conn, "student_profile")
        for k, v in data.items():
            if v is not None:
                prof[k] = v
        if data.get("fullName"):
            prof["name"] = data["fullName"].split()[0]
        set_kv(conn, "student_profile", prof)
        conn.commit()
        return jsonify({"profile": prof})
    finally:
        conn.close()


@app.route("/api/settings", methods=["GET", "PUT"])
def settings():
    conn = get_connection()
    try:
        if request.method == "GET":
            return jsonify({"settings": get_kv(conn, "settings")})
        data = request.get_json(force=True) or {}
        sett = get_kv(conn, "settings")
        for k, v in data.items():
            if v is not None:
                sett[k] = v
        set_kv(conn, "settings", sett)
        conn.commit()
        return jsonify({"settings": sett})
    finally:
        conn.close()


@app.get("/api/teacher/dashboard")
def teacher_dashboard():
    conn = get_connection()
    try:
        students = conn.execute("SELECT * FROM teacher_students ORDER BY id ASC").fetchall()
        student_list = [
            {"id": s["id"], "name": s["name"], "email": s["email"], "progress": s["progress"], "mastery": s["mastery"], "lastActivity": s["last_activity"], "status": s["status"], "streak": s["streak"]}
            for s in students
        ]
        avg_m = round(sum(s["mastery"] for s in student_list) / max(1, len(student_list)))
        at_risk = sum(1 for s in student_list if s["status"] == "at-risk")
        return jsonify({
            "kpis": [
                {"label": "Total Students", "value": str(len(student_list)), "icon": "Users", "trend": "+3 this month"},
                {"label": "Average Performance", "value": f"{avg_m}%", "icon": "TrendingUp", "trend": "+5% vs last month"},
                {"label": "Students At Risk", "value": str(at_risk), "icon": "AlertTriangle", "trend": f"{at_risk} need immediate help", "alert": at_risk > 0},
                {"label": "Active Assignments", "value": "3", "icon": "ClipboardList", "trend": "Due this week"},
            ],
            "students": student_list,
        })
    finally:
        conn.close()


@app.post("/api/teacher/students/<int:student_id>/nudge")
def nudge_student(student_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, name FROM teacher_students WHERE id = ?", (student_id,)).fetchone()
        if not row:
            return jsonify({"detail": "Student not found"}), 404
        conn.execute("UPDATE teacher_students SET last_nudged = datetime('now') WHERE id = ?", (student_id,))
        conn.commit()
        return jsonify({"status": "nudged", "student": row["name"]})
    finally:
        conn.close()


@app.get("/api/admin/dashboard")
def admin_dashboard():
    conn = get_connection()
    try:
        return jsonify({
            "stats": get_kv(conn, "admin_stats"),
            "users": [dict(u) for u in conn.execute("SELECT * FROM admin_users ORDER BY id DESC").fetchall()],
        })
    finally:
        conn.close()


@app.post("/api/admin/users")
def admin_create_user():
    payload = request.get_json(force=True) or {}
    conn = get_connection()
    try:
        cur = conn.execute("INSERT INTO admin_users (name, email, role) VALUES (?, ?, ?)", (payload["name"], payload["email"], payload.get("role", "student")))
        conn.commit()
        return jsonify({"id": cur.lastrowid, "name": payload["name"], "email": payload["email"], "role": payload.get("role", "student")})
    finally:
        conn.close()


@app.delete("/api/admin/users/<int:user_id>")
def admin_delete_user(user_id: int):
    conn = get_connection()
    try:
        conn.execute("DELETE FROM admin_users WHERE id = ?", (user_id,))
        conn.commit()
        return jsonify({"deleted": user_id})
    finally:
        conn.close()


@app.get("/api/search")
def search():
    q = (request.args.get("q") or "").strip().lower()
    if not q:
        return jsonify({"resources": [], "modules": [], "assignments": []})
    conn = get_connection()
    try:
        like = f"%{q}%"
        return jsonify({
            "resources": [dict(r) for r in conn.execute("SELECT id, title, subject, type FROM resources WHERE LOWER(title) LIKE ? LIMIT 5", (like,)).fetchall()],
            "modules": [dict(m) for m in conn.execute("SELECT id, title, subject, status FROM learning_modules WHERE LOWER(title) LIKE ? LIMIT 5", (like,)).fetchall()],
            "assignments": [dict(a) for a in conn.execute("SELECT id, title, subject, status FROM assignments WHERE LOWER(title) LIKE ? LIMIT 5", (like,)).fetchall()],
        })
    finally:
        conn.close()


@app.get("/api/notifications")
def notifications():
    conn = get_connection()
    try:
        rows = [dict(r) for r in conn.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 15").fetchall()]
        return jsonify({"notifications": rows, "unreadCount": sum(1 for r in rows if r["is_read"] == 0)})
    finally:
        conn.close()


@app.post("/api/notifications/read")
def notifications_read():
    conn = get_connection()
    try:
        conn.execute("UPDATE notifications SET is_read = 1")
        conn.commit()
        return jsonify({"status": "ok"})
    finally:
        conn.close()


@app.route("/api/messages", methods=["GET", "POST"])
def messages():
    conn = get_connection()
    try:
        if request.method == "GET":
            return jsonify({"messages": [dict(r) for r in conn.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 20").fetchall()]})
        payload = request.get_json(force=True) or {}
        conn.execute("INSERT INTO messages (sender, role, content, time_label) VALUES (?, ?, ?, ?)", (payload.get("sender", "Ananya Sharma"), "Student", payload["content"], "Just now"))
        conn.execute("INSERT INTO messages (sender, role, content, time_label) VALUES (?, ?, ?, ?)", ("EduAdapt AI Tutor", "Adaptive Assistant", f"Adaptive AI Tutor: Matched tailored resources for '{payload['content'][:40]}'.", "Just now"))
        conn.commit()
        return jsonify({"status": "sent"})
    finally:
        conn.close()


DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def serve_spa(path: str):
    if DIST_DIR.exists() and (DIST_DIR / "index.html").exists():
        candidate = DIST_DIR / path
        if path and candidate.exists() and candidate.is_file():
            return send_from_directory(DIST_DIR, path)
        return send_from_directory(DIST_DIR, "index.html")
    return jsonify({"message": "EduAdapt AI Flask API running. Start Vite frontend on port 5173 or build dist/."})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
