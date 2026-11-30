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
        quiz_perf = list(get_kv(conn, "quiz_performance") or [])
        attempts = conn.execute(
            "SELECT subject, score, total, accuracy, created_at FROM practice_attempts ORDER BY id DESC LIMIT 6"
        ).fetchall()
        for idx, a in enumerate(reversed(attempts)):
            quiz_perf.append({"week": f"Live #{idx + 1}", "score": round(a["accuracy"])})
        return jsonify({
            "student": get_kv(conn, "student_profile"),
            "subjectProgress": get_kv(conn, "subject_progress"),
            "weeklyStudyData": get_kv(conn, "weekly_study"),
            "quizPerformanceData": quiz_perf[-8:],
            "recentAttempts": [dict(a) for a in attempts],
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
        _notify_admin(conn, "Ananya Sharma", "Assignment", f"Assignment #{assignment_id} marked {payload['status']}.")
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
    res = svc_submit_practice(payload.get("subject", "All"), answers)
    conn = get_connection()
    try:
        _notify_admin(conn, "Ananya Sharma", "Quiz Score", f"Scored {res['score']}/{res['total']} ({res['accuracy']}%) in {payload.get('subject', 'All')}. θ={res.get('thetaAbility', 0.42)}")
        conn.commit()
    finally:
        conn.close()
    return jsonify(res)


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



STUDENT_CREDENTIALS = {
    "ananya.sharma@student.edu": {"password": "student123", "name": "Ananya Sharma", "id": 1},
    "rohan.mehta@student.edu": {"password": "student123", "name": "Rohan Mehta", "id": 2},
}
STUDENT_TOKENS = set()


def _notify_admin(conn, student_name: str, category: str, message: str) -> None:
    conn.execute(
        "INSERT INTO admin_notifications (student_name, category, message, time_label, is_read) VALUES (?, ?, ?, ?, 0)",
        (student_name, category, message, "Just now"),
    )

ADMIN_TOKENS = set()
ADMIN_CREDENTIALS = {
    "admin@eduadapt.ai": {"password": "admin123", "name": "Aarav Joshi"},
    "aarav.joshi@eduadapt.ai": {"password": "admin123", "name": "Aarav Joshi"},
}


def _require_admin():
    auth = request.headers.get("Authorization", "")
    token = auth.replace("Bearer ", "").strip() if auth.startswith("Bearer ") else request.headers.get("X-Admin-Token", "").strip()
    if not token or token not in ADMIN_TOKENS:
        return False
    return True


def _build_student_detail(s, conn):
    """Build enriched progress & plan breakdown for any student in the directory."""
    is_primary = s["id"] == 1
    if is_primary:
        prof = get_kv(conn, "student_profile") or {}
        plan = get_kv(conn, "student_plan") or {}
        subj_prog = get_kv(conn, "subject_progress") or []
        weekly = get_kv(conn, "weekly_study") or []
        return {
            "id": s["id"],
            "name": prof.get("fullName", s["name"]),
            "email": prof.get("email", s["email"]),
            "progress": s["progress"],
            "mastery": prof.get("overallMastery", s["mastery"]),
            "lastActivity": s["last_activity"],
            "status": s["status"],
            "streak": prof.get("streak", s["streak"]),
            "pace": plan.get("pace", "Balanced"),
            "dailyTargetMinutes": plan.get("dailyTargetMinutes", 180),
            "focusSubjects": plan.get("focusSubjects", ["Mathematics", "Programming"]),
            "goals": plan.get("goals", prof.get("goals", [])),
            "subjectProgress": subj_prog,
            "weeklyStudyData": weekly,
            "weakTopics": ["Organic Functional Groups", "Discriminant Analysis"],
        }
    # Deterministic per-student subject breakdown derived from their mastery/progress
    m = s["mastery"]
    subj_prog = [
        {"subject": "Mathematics", "mastery": min(99, max(25, m + 4)), "lessons": 18, "completed": max(2, round(18 * s["progress"] / 100))},
        {"subject": "Physics", "mastery": min(99, max(25, m - 5)), "lessons": 16, "completed": max(2, round(16 * s["progress"] / 100))},
        {"subject": "Chemistry", "mastery": min(99, max(25, m - 2)), "lessons": 15, "completed": max(2, round(15 * s["progress"] / 100))},
        {"subject": "Programming", "mastery": min(99, max(25, m + 7)), "lessons": 20, "completed": max(2, round(20 * s["progress"] / 100))},
    ]
    weak_topics = [f"{sp['subject']} Core Concepts" for sp in subj_prog if sp["mastery"] < 70] or ["Advanced Problem Solving"]
    return {
        "id": s["id"],
        "name": s["name"],
        "email": s["email"],
        "progress": s["progress"],
        "mastery": s["mastery"],
        "lastActivity": s["last_activity"],
        "status": s["status"],
        "streak": s["streak"],
        "pace": "Relaxed" if s["status"] == "at-risk" else "Balanced" if s["status"] == "needs-attention" else "Intensive",
        "dailyTargetMinutes": 120 if s["status"] == "at-risk" else 180,
        "focusSubjects": [sp["subject"] for sp in sorted(subj_prog, key=lambda x: x["mastery"])[:2]],
        "goals": [f"Reach {min(95, m + 15)}% overall mastery", f"Maintain {max(7, s['streak'] + 5)}-day streak"],
        "subjectProgress": subj_prog,
        "weeklyStudyData": [
            {"day": d, "hours": round(max(0.5, (s["progress"] / 40.0) + (i % 3) * 0.4), 1)}
            for i, d in enumerate(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
        ],
        "weakTopics": weak_topics,
    }


@app.route("/api/student/plan", methods=["GET", "PUT"])
def student_plan():
    conn = get_connection()
    try:
        if request.method == "GET":
            plan = get_kv(conn, "student_plan") or {}
            profile = get_kv(conn, "student_profile") or {}
            guidance_rows = conn.execute(
                "SELECT id, admin_name, message, recommended_pace, recommended_subject, created_at "
                "FROM student_guidance WHERE student_id = 1 ORDER BY id DESC LIMIT 10"
            ).fetchall()
            return jsonify({
                "plan": plan,
                "profile": profile,
                "guidance": [dict(g) for g in guidance_rows],
            })

        data = request.get_json(force=True) or {}
        plan = get_kv(conn, "student_plan") or {}
        for k in ("dailyTargetMinutes", "pace", "preferredSchedule", "preferredModality", "focusSubjects", "weeklyGoalHours", "customNotes", "goals", "modulePriorities"):
            if k in data and data[k] is not None:
                plan[k] = data[k]
        set_kv(conn, "student_plan", plan)

        profile = get_kv(conn, "student_profile") or {}
        if "dailyTargetMinutes" in plan:
            mins = int(plan["dailyTargetMinutes"])
            profile["studyTargetMinutes"] = mins
            profile["studyTarget"] = format_minutes(mins)
        if "preferredModality" in plan:
            profile["preferredModality"] = plan["preferredModality"]
        if "focusSubjects" in plan:
            profile["preferredSubjects"] = plan["focusSubjects"]
        if "preferredSchedule" in plan:
            profile["studySchedule"] = plan["preferredSchedule"]
        if "goals" in plan:
            profile["goals"] = plan["goals"]
        set_kv(conn, "student_profile", profile)

        sett = get_kv(conn, "settings") or {}
        if "dailyTargetMinutes" in plan:
            sett["dailyStudyGoalMinutes"] = int(plan["dailyTargetMinutes"])
        if "preferredModality" in plan:
            sett["preferredModality"] = plan["preferredModality"]
        set_kv(conn, "settings", sett)

        record_telemetry(
            conn,
            "PLAN_UPDATED",
            ", ".join(plan.get("focusSubjects", ["General"])) or "General",
            f"Updated study plan: {plan.get('pace', 'Balanced')} pace, {plan.get('dailyTargetMinutes', 180)}m/day",
            "Plan personalized",
        )
        conn.commit()
        return jsonify({"status": "saved", "plan": plan, "profile": profile})
    finally:
        conn.close()


@app.post("/api/admin/login")
def admin_login():
    import secrets
    payload = request.get_json(force=True) or {}
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""
    cred = ADMIN_CREDENTIALS.get(email)
    if not cred or cred["password"] != password:
        return jsonify({"detail": "Invalid admin email or password"}), 401
    token = secrets.token_hex(24)
    ADMIN_TOKENS.add(token)
    return jsonify({
        "token": token,
        "admin": {"name": cred["name"], "email": email, "role": "admin"},
    })


@app.post("/api/admin/logout")
def admin_logout():
    auth = request.headers.get("Authorization", "")
    token = auth.replace("Bearer ", "").strip() if auth.startswith("Bearer ") else request.headers.get("X-Admin-Token", "").strip()
    ADMIN_TOKENS.discard(token)
    return jsonify({"status": "logged_out"})


@app.get("/api/admin/students")
def admin_students():
    if not _require_admin():
        return jsonify({"detail": "Admin authentication required"}), 401
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM teacher_students ORDER BY id ASC").fetchall()
        students = [_build_student_detail(s, conn) for s in rows]
        guidance_rows = conn.execute("SELECT * FROM student_guidance ORDER BY id DESC LIMIT 30").fetchall()
        avg_m = round(sum(s["mastery"] for s in students) / max(1, len(students)))
        at_risk = sum(1 for s in students if s["status"] == "at-risk")
        return jsonify({
            "kpis": {
                "totalStudents": len(students),
                "averageMastery": avg_m,
                "atRiskCount": at_risk,
                "guidanceSent": conn.execute("SELECT COUNT(*) FROM student_guidance").fetchone()[0],
            },
            "students": students,
            "guidanceHistory": [dict(g) for g in guidance_rows],
        })
    finally:
        conn.close()


@app.post("/api/admin/students/<int:student_id>/guide")
def admin_guide_student(student_id: int):
    if not _require_admin():
        return jsonify({"detail": "Admin authentication required"}), 401
    payload = request.get_json(force=True) or {}
    message = (payload.get("message") or "").strip()
    if not message:
        return jsonify({"detail": "Guidance message is required"}), 400
    rec_pace = (payload.get("recommended_pace") or "").strip()
    rec_subj = (payload.get("recommended_subject") or "").strip()
    admin_name = payload.get("admin_name") or "Aarav Joshi (Admin)"
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, name FROM teacher_students WHERE id = ?", (student_id,)).fetchone()
        if not row:
            return jsonify({"detail": "Student not found"}), 404
        cur = conn.execute(
            "INSERT INTO student_guidance (student_id, student_name, admin_name, message, recommended_pace, recommended_subject) VALUES (?, ?, ?, ?, ?, ?)",
            (student_id, row["name"], admin_name, message, rec_pace, rec_subj),
        )
        if student_id == 1:
            conn.execute(
                "INSERT INTO notifications (title, message, time_label, is_read) VALUES (?, ?, ?, 0)",
                ("New Guidance from Admin", message[:140], "Just now"),
            )
            conn.execute(
                "INSERT INTO messages (sender, role, content, time_label) VALUES (?, ?, ?, ?)",
                (admin_name, "Admin Mentor", message, "Just now"),
            )
        conn.commit()
        return jsonify({
            "status": "sent",
            "guidance": {
                "id": cur.lastrowid,
                "student_id": student_id,
                "student_name": row["name"],
                "admin_name": admin_name,
                "message": message,
                "recommended_pace": rec_pace,
                "recommended_subject": rec_subj,
            },
        })
    finally:
        conn.close()



@app.post("/api/student/login")
def student_login():
    import secrets
    payload = request.get_json(force=True) or {}
    email = (payload.get("email") or "").strip().lower()
    password = payload.get("password") or ""
    cred = STUDENT_CREDENTIALS.get(email)
    if not cred or cred["password"] != password:
        return jsonify({"detail": "Invalid student email or password"}), 401
    token = secrets.token_hex(24)
    STUDENT_TOKENS.add(token)
    return jsonify({
        "token": token,
        "student": {"id": cred["id"], "name": cred["name"], "email": email, "role": "student"},
    })


@app.post("/api/student/logout")
def student_logout():
    auth = request.headers.get("Authorization", "")
    token = auth.replace("Bearer ", "").strip()
    STUDENT_TOKENS.discard(token)
    return jsonify({"status": "logged_out"})


@app.post("/api/student/notify-admin")
def student_notify_admin():
    payload = request.get_json(force=True) or {}
    msg = (payload.get("message") or "").strip()
    if not msg:
        return jsonify({"detail": "Message is required"}), 400
    student_name = payload.get("student_name") or "Ananya Sharma"
    category = payload.get("category") or "Direct Request"
    conn = get_connection()
    try:
        _notify_admin(conn, student_name, category, msg[:240])
        conn.commit()
        return jsonify({"status": "sent"})
    finally:
        conn.close()


@app.get("/api/admin/notifications")
def admin_get_notifications():
    if not _require_admin():
        return jsonify({"detail": "Admin authentication required"}), 401
    conn = get_connection()
    try:
        rows = [dict(r) for r in conn.execute("SELECT * FROM admin_notifications ORDER BY id DESC LIMIT 25").fetchall()]
        return jsonify({"notifications": rows, "unreadCount": sum(1 for r in rows if r["is_read"] == 0)})
    finally:
        conn.close()


@app.post("/api/admin/notifications/read")
def admin_read_notifications():
    if not _require_admin():
        return jsonify({"detail": "Admin authentication required"}), 401
    conn = get_connection()
    try:
        conn.execute("UPDATE admin_notifications SET is_read = 1")
        conn.commit()
        return jsonify({"status": "ok"})
    finally:
        conn.close()


@app.route("/api/admin/questions", methods=["GET", "POST"])
def admin_manage_questions():
    if not _require_admin():
        return jsonify({"detail": "Admin authentication required"}), 401
    conn = get_connection()
    try:
        if request.method == "GET":
            rows = conn.execute("SELECT id, question, subject, difficulty FROM practice_questions ORDER BY id DESC").fetchall()
            return jsonify({"questions": [dict(r) for r in rows]})
        payload = request.get_json(force=True) or {}
        cur = conn.execute(
            "INSERT INTO practice_questions (question, options_json, correct, explanation, subject, difficulty) VALUES (?, ?, ?, ?, ?, ?)",
            (
                payload["question"],
                json.dumps(payload["options"]),
                int(payload.get("correct", 0)),
                payload.get("explanation", "Added by Admin."),
                payload.get("subject", "Mathematics"),
                payload.get("difficulty", "Intermediate"),
            ),
        )
        conn.execute(
            "INSERT INTO notifications (title, message, time_label, is_read) VALUES (?, ?, ?, 0)",
            (f"New {payload.get('subject', 'Mathematics')} Question", payload["question"][:100], "Just now"),
        )
        conn.commit()
        return jsonify({"id": cur.lastrowid, "status": "created"})
    finally:
        conn.close()


@app.post("/api/admin/students")
def admin_add_student():
    if not _require_admin():
        return jsonify({"detail": "Admin authentication required"}), 401
    payload = request.get_json(force=True) or {}
    name = (payload.get("name") or "").strip()
    email = (payload.get("email") or "").strip()
    if not name or not email:
        return jsonify({"detail": "Name and email are required"}), 400
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT INTO teacher_students (name, email, progress, mastery, last_activity, status, streak) VALUES (?, ?, 50, 52, 'Just joined', 'good', 1)",
            (name, email),
        )
        conn.commit()
        return jsonify({"id": cur.lastrowid, "name": name, "email": email})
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
        _notify_admin(conn, payload.get("sender", "Ananya Sharma"), "Student Message", payload["content"][:160])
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
    import os
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 8001)), debug=True)
