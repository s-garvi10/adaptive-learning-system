import json
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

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

app = FastAPI(title="EduAdapt AI 2090 API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


# ---------- Pydantic Models ----------

class CompleteModuleRequest(BaseModel):
    module_id: int
    score: Optional[int] = 90


class IngestResourceRequest(BaseModel):
    title: str
    subject: str = "Mathematics"
    type: str = "Course"
    duration: str = "20 min"
    difficulty: str = "Intermediate"
    platform: str = "Khan Academy"
    url: str = "https://www.khanacademy.org"
    modality: str = "Visual"
    accessibilityTags: List[str] = ["Captioned"]
    summary: str = ""


class LogStudyRequest(BaseModel):
    subject: str
    minutes: int


class CreateAssignmentRequest(BaseModel):
    title: str
    subject: str
    dueDate: str
    priority: str = "medium"


class UpdateAssignmentRequest(BaseModel):
    status: str
    score: Optional[int] = None
    submissionNote: Optional[str] = None


class PracticeAnswer(BaseModel):
    question_id: int
    selected: int


class PracticeSubmitRequest(BaseModel):
    subject: str = "All"
    answers: List[PracticeAnswer]


class ProfileUpdateRequest(BaseModel):
    fullName: Optional[str] = None
    email: Optional[str] = None
    grade: Optional[str] = None
    bio: Optional[str] = None
    studySchedule: Optional[str] = None
    studyTarget: Optional[str] = None
    preferredModality: Optional[str] = None
    accessibilityNeeds: Optional[List[str]] = None
    goals: Optional[List[str]] = None
    preferredSubjects: Optional[List[str]] = None


class SettingsUpdateRequest(BaseModel):
    adaptiveDifficulty: Optional[str] = None
    dailyStudyGoalMinutes: Optional[int] = None
    preferredModality: Optional[str] = None
    dyslexiaFont: Optional[bool] = None
    highContrast: Optional[bool] = None
    emailNotifications: Optional[bool] = None
    pushNotifications: Optional[bool] = None
    streakReminders: Optional[bool] = None
    weeklyDigest: Optional[bool] = None
    reducedMotion: Optional[bool] = None
    compactMode: Optional[bool] = None


class CreateUserRequest(BaseModel):
    name: str
    email: str
    role: str = "student"


class CreateMessageRequest(BaseModel):
    sender: str = "Ananya Sharma"
    role: str = "Student"
    content: str


class TelemetryEventRequest(BaseModel):
    eventType: str = "INTERACTION"
    subject: str = "General"
    detail: str
    impact: str = "Logged"


# ---------- Health & Dashboard ----------

@app.get("/api/health")
def health():
    return svc_health()


@app.get("/api/dashboard")
def get_dashboard():
    return svc_dashboard()


# ---------- Module 1: Learning Resource Aggregator ----------

@app.get("/api/resources")
@app.get("/api/aggregator/resources")
def get_resources(
    subject: Optional[str] = None,
    type: Optional[str] = None,
    modality: Optional[str] = None,
    platform: Optional[str] = None,
    q: Optional[str] = None,
):
    return svc_aggregator_resources(subject=subject, type=type, modality=modality, platform=platform, q=q)


@app.post("/api/aggregator/ingest")
def ingest_resource(payload: IngestResourceRequest):
    return svc_ingest_resource(payload.dict())


@app.post("/api/resources/{resource_id}/bookmark")
def toggle_bookmark(resource_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, bookmarked FROM resources WHERE id = ?", (resource_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Resource not found")
        new_val = 0 if row["bookmarked"] else 1
        conn.execute("UPDATE resources SET bookmarked = ? WHERE id = ?", (new_val, resource_id))
        conn.commit()
        return {"id": resource_id, "bookmarked": bool(new_val)}
    finally:
        conn.close()


# ---------- Module 2: Adaptive Learning ML Engine ----------

@app.get("/api/adaptive/state")
def get_adaptive_state():
    return svc_adaptive_state()


# ---------- Module 3: Real-Time Analytics & Telemetry ----------

@app.get("/api/analytics")
@app.get("/api/analytics/realtime")
def get_analytics():
    return svc_realtime_analytics()


@app.post("/api/telemetry/event")
def post_telemetry(payload: TelemetryEventRequest):
    conn = get_connection()
    try:
        ev = record_telemetry(conn, payload.eventType, payload.subject, payload.detail, payload.impact)
        conn.commit()
        return {"status": "recorded", "event": ev}
    finally:
        conn.close()


# ---------- Learning Path ----------

@app.get("/api/learning-path")
def get_learning_path():
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT id, subject, module_order, title, status, score, duration, description "
            "FROM learning_modules ORDER BY subject, module_order"
        ).fetchall()
        grouped = {}
        for r in rows:
            subj = r["subject"]
            grouped.setdefault(subj, []).append(
                {
                    "id": r["id"],
                    "subject": subj,
                    "order": r["module_order"],
                    "title": r["title"],
                    "status": r["status"],
                    "score": r["score"],
                    "duration": r["duration"],
                    "description": r["description"],
                }
            )
        return {"subjects": grouped}
    finally:
        conn.close()


@app.post("/api/learning-path/complete")
def complete_learning_module(payload: CompleteModuleRequest):
    conn = get_connection()
    try:
        mod = conn.execute(
            "SELECT * FROM learning_modules WHERE id = ?", (payload.module_id,)
        ).fetchone()
        if not mod:
            raise HTTPException(status_code=404, detail="Module not found")

        score = max(0, min(100, payload.score or 90))
        conn.execute(
            "UPDATE learning_modules SET status = 'completed', score = ? WHERE id = ?",
            (score, payload.module_id),
        )

        next_mod = conn.execute(
            "SELECT id FROM learning_modules WHERE subject = ? AND module_order > ? AND status = 'locked' "
            "ORDER BY module_order ASC LIMIT 1",
            (mod["subject"], mod["module_order"]),
        ).fetchone()
        if next_mod:
            conn.execute(
                "UPDATE learning_modules SET status = 'current' WHERE id = ?",
                (next_mod["id"],),
            )

        profile = get_kv(conn, "student_profile")
        profile["lessonsCompleted"] = profile.get("lessonsCompleted", 12) + 1
        profile["overallMastery"] = min(100, profile.get("overallMastery", 78) + 1)
        set_kv(conn, "student_profile", profile)

        subj_prog = get_kv(conn, "subject_progress")
        for sp in subj_prog:
            if sp["subject"] == mod["subject"]:
                sp["completed"] = min(sp["lessons"], sp["completed"] + 1)
                sp["mastery"] = min(100, sp["mastery"] + 2)
        set_kv(conn, "subject_progress", subj_prog)

        record_telemetry(
            conn,
            "MODULE_COMPLETE",
            mod["subject"],
            f"Completed '{mod['title']}' with {score}%",
            "+2% subject mastery",
        )
        conn.commit()
        return {"status": "completed", "unlockedModuleId": next_mod["id"] if next_mod else None}
    finally:
        conn.close()


# ---------- Progress ----------

@app.get("/api/progress")
def get_progress():
    conn = get_connection()
    try:
        return {
            "student": get_kv(conn, "student_profile"),
            "subjectProgress": get_kv(conn, "subject_progress"),
            "weeklyStudyData": get_kv(conn, "weekly_study"),
            "quizPerformanceData": get_kv(conn, "quiz_performance"),
        }
    finally:
        conn.close()


@app.post("/api/progress/log-study")
def log_study(payload: LogStudyRequest):
    conn = get_connection()
    try:
        if payload.minutes <= 0:
            raise HTTPException(status_code=400, detail="Minutes must be positive")
        profile = get_kv(conn, "student_profile")
        profile["studyMinutesToday"] = profile.get("studyMinutesToday", 150) + payload.minutes
        profile["studyTimeToday"] = format_minutes(profile["studyMinutesToday"])
        set_kv(conn, "student_profile", profile)

        weekly = get_kv(conn, "weekly_study")
        if weekly:
            weekly[-1]["hours"] = round(weekly[-1]["hours"] + payload.minutes / 60.0, 2)
            set_kv(conn, "weekly_study", weekly)

        record_telemetry(
            conn,
            "STUDY_SESSION",
            payload.subject,
            f"Logged {payload.minutes} min study session",
            f"+{payload.minutes}m",
        )
        conn.commit()
        return {"studyMinutesToday": profile["studyMinutesToday"], "studyTimeToday": profile["studyTimeToday"]}
    finally:
        conn.close()


# ---------- Assignments ----------

@app.get("/api/assignments")
def get_assignments(status: Optional[str] = None, subject: Optional[str] = None):
    conn = get_connection()
    try:
        query = "SELECT * FROM assignments WHERE 1=1"
        params = []
        if status and status != "all":
            query += " AND status = ?"
            params.append(status)
        if subject and subject != "All":
            query += " AND subject = ?"
            params.append(subject)
        query += " ORDER BY id ASC"
        rows = conn.execute(query, params).fetchall()
        return {
            "assignments": [
                {
                    "id": r["id"],
                    "title": r["title"],
                    "subject": r["subject"],
                    "dueDate": r["due_date"],
                    "status": r["status"],
                    "score": r["score"],
                    "priority": r["priority"],
                    "submissionNote": r["submission_note"],
                }
                for r in rows
            ]
        }
    finally:
        conn.close()


@app.post("/api/assignments")
def create_assignment(payload: CreateAssignmentRequest):
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT INTO assignments (title, subject, due_date, status, priority) VALUES (?, ?, ?, 'pending', ?)",
            (payload.title, payload.subject, payload.dueDate, payload.priority),
        )
        conn.commit()
        return {"id": cur.lastrowid, "status": "created"}
    finally:
        conn.close()


@app.patch("/api/assignments/{assignment_id}")
def update_assignment(assignment_id: int, payload: UpdateAssignmentRequest):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id FROM assignments WHERE id = ?", (assignment_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Assignment not found")
        conn.execute(
            "UPDATE assignments SET status = ?, score = COALESCE(?, score), submission_note = COALESCE(?, submission_note) WHERE id = ?",
            (payload.status, payload.score, payload.submissionNote, assignment_id),
        )
        conn.commit()
        return {"id": assignment_id, "status": payload.status}
    finally:
        conn.close()


# ---------- Practice Quiz ----------

@app.get("/api/practice/questions")
def get_practice_questions(subject: Optional[str] = None, difficulty: Optional[str] = None):
    conn = get_connection()
    try:
        query = "SELECT * FROM practice_questions WHERE 1=1"
        params = []
        if subject and subject != "All":
            query += " AND subject = ?"
            params.append(subject)
        if difficulty and difficulty != "All":
            query += " AND difficulty = ?"
            params.append(difficulty)
        rows = conn.execute(query, params).fetchall()
        return {
            "questions": [
                {
                    "id": r["id"],
                    "question": r["question"],
                    "options": json.loads(r["options_json"]),
                    "correct": r["correct"],
                    "explanation": r["explanation"],
                    "subject": r["subject"],
                    "difficulty": r["difficulty"],
                }
                for r in rows
            ]
        }
    finally:
        conn.close()


@app.post("/api/practice/submit")
def submit_practice(payload: PracticeSubmitRequest):
    if not payload.answers:
        raise HTTPException(status_code=400, detail="No answers submitted")
    return svc_submit_practice(payload.subject, [a.dict() for a in payload.answers])


# ---------- Profile & Settings ----------

@app.get("/api/profile")
def get_profile():
    conn = get_connection()
    try:
        return {"profile": get_kv(conn, "student_profile")}
    finally:
        conn.close()


@app.put("/api/profile")
def update_profile(payload: ProfileUpdateRequest):
    conn = get_connection()
    try:
        profile = get_kv(conn, "student_profile")
        data = payload.dict(exclude_none=True)
        for k, v in data.items():
            profile[k] = v
        if "fullName" in data and data["fullName"]:
            profile["name"] = data["fullName"].split()[0]
        set_kv(conn, "student_profile", profile)
        conn.commit()
        return {"profile": profile}
    finally:
        conn.close()


@app.get("/api/settings")
def get_settings():
    conn = get_connection()
    try:
        return {"settings": get_kv(conn, "settings")}
    finally:
        conn.close()


@app.put("/api/settings")
def update_settings(payload: SettingsUpdateRequest):
    conn = get_connection()
    try:
        settings = get_kv(conn, "settings")
        data = payload.dict(exclude_none=True)
        for k, v in data.items():
            settings[k] = v
        set_kv(conn, "settings", settings)

        profile = get_kv(conn, "student_profile")
        if "dailyStudyGoalMinutes" in data:
            profile["studyTargetMinutes"] = data["dailyStudyGoalMinutes"]
            profile["studyTarget"] = format_minutes(data["dailyStudyGoalMinutes"])
        if "preferredModality" in data:
            profile["preferredModality"] = data["preferredModality"]
        set_kv(conn, "student_profile", profile)

        conn.commit()
        return {"settings": settings}
    finally:
        conn.close()


# ---------- Teacher & Admin ----------

@app.get("/api/teacher/dashboard")
def get_teacher_dashboard():
    conn = get_connection()
    try:
        students = conn.execute("SELECT * FROM teacher_students ORDER BY id ASC").fetchall()
        assignments = conn.execute("SELECT * FROM assignments ORDER BY id DESC").fetchall()

        student_list = [
            {
                "id": s["id"],
                "name": s["name"],
                "email": s["email"],
                "progress": s["progress"],
                "mastery": s["mastery"],
                "lastActivity": s["last_activity"],
                "status": s["status"],
                "streak": s["streak"],
                "lastNudged": s["last_nudged"],
            }
            for s in students
        ]

        avg_mastery = round(sum(s["mastery"] for s in student_list) / max(1, len(student_list)))
        at_risk_count = sum(1 for s in student_list if s["status"] == "at-risk")
        active_assignments = sum(1 for a in assignments if a["status"] in ("pending", "overdue"))

        kpis = [
            {"label": "Total Students", "value": str(len(student_list)), "icon": "Users", "trend": "+3 this month"},
            {"label": "Average Performance", "value": f"{avg_mastery}%", "icon": "TrendingUp", "trend": "+5% vs last month"},
            {"label": "Students At Risk", "value": str(at_risk_count), "icon": "AlertTriangle", "trend": f"{at_risk_count} need immediate help", "alert": at_risk_count > 0},
            {"label": "Active Assignments", "value": str(active_assignments), "icon": "ClipboardList", "trend": "Due this week"},
        ]

        return {
            "kpis": kpis,
            "students": student_list,
            "assignments": [
                {
                    "id": a["id"],
                    "title": a["title"],
                    "subject": a["subject"],
                    "dueDate": a["due_date"],
                    "status": a["status"],
                    "priority": a["priority"],
                }
                for a in assignments
            ],
        }
    finally:
        conn.close()


@app.post("/api/teacher/students/{student_id}/nudge")
def nudge_student(student_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, name FROM teacher_students WHERE id = ?", (student_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Student not found")
        conn.execute("UPDATE teacher_students SET last_nudged = datetime('now') WHERE id = ?", (student_id,))
        conn.execute(
            "INSERT INTO notifications (title, message, time_label, is_read) VALUES (?, ?, ?, 0)",
            ("Teacher Check-in Sent", f"Encouragement reminder sent to {row['name']}.", "Just now"),
        )
        conn.commit()
        return {"status": "nudged", "student": row["name"]}
    finally:
        conn.close()


@app.get("/api/admin/dashboard")
def get_admin_dashboard():
    conn = get_connection()
    try:
        stats = get_kv(conn, "admin_stats")
        users = conn.execute("SELECT * FROM admin_users ORDER BY id DESC").fetchall()
        resources_count = conn.execute("SELECT COUNT(*) FROM resources").fetchone()[0]
        stats["totalResources"] = max(stats.get("totalResources", 892), resources_count)
        return {"stats": stats, "users": [dict(u) for u in users]}
    finally:
        conn.close()


@app.post("/api/admin/users")
def create_admin_user(payload: CreateUserRequest):
    conn = get_connection()
    try:
        if payload.role not in ("student", "teacher", "admin"):
            raise HTTPException(status_code=400, detail="Invalid role")
        try:
            cur = conn.execute(
                "INSERT INTO admin_users (name, email, role) VALUES (?, ?, ?)",
                (payload.name, payload.email, payload.role),
            )
        except Exception:
            raise HTTPException(status_code=409, detail="A user with that email already exists")

        stats = get_kv(conn, "admin_stats")
        stats["totalUsers"] = stats.get("totalUsers", 0) + 1
        if payload.role == "student":
            stats["totalStudents"] = stats.get("totalStudents", 0) + 1
        elif payload.role == "teacher":
            stats["totalTeachers"] = stats.get("totalTeachers", 0) + 1
        set_kv(conn, "admin_stats", stats)
        conn.commit()
        return {"id": cur.lastrowid, "name": payload.name, "email": payload.email, "role": payload.role}
    finally:
        conn.close()


@app.delete("/api/admin/users/{user_id}")
def delete_admin_user(user_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id FROM admin_users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="User not found")
        conn.execute("DELETE FROM admin_users WHERE id = ?", (user_id,))
        conn.commit()
        return {"deleted": user_id}
    finally:
        conn.close()


# ---------- Navbar Search, Notifications, Messages ----------

@app.get("/api/search")
def global_search(q: str = Query(..., min_length=1)):
    conn = get_connection()
    try:
        like = f"%{q.lower()}%"
        res = conn.execute(
            "SELECT id, title, subject, type FROM resources WHERE LOWER(title) LIKE ? OR LOWER(subject) LIKE ? LIMIT 5",
            (like, like),
        ).fetchall()
        mods = conn.execute(
            "SELECT id, title, subject, status FROM learning_modules WHERE LOWER(title) LIKE ? OR LOWER(subject) LIKE ? LIMIT 5",
            (like, like),
        ).fetchall()
        assigns = conn.execute(
            "SELECT id, title, subject, status FROM assignments WHERE LOWER(title) LIKE ? OR LOWER(subject) LIKE ? LIMIT 5",
            (like, like),
        ).fetchall()
        return {
            "resources": [dict(r) for r in res],
            "modules": [dict(m) for m in mods],
            "assignments": [dict(a) for a in assigns],
        }
    finally:
        conn.close()


@app.get("/api/notifications")
def get_notifications():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 15").fetchall()
        unread = sum(1 for r in rows if r["is_read"] == 0)
        return {"notifications": [dict(r) for r in rows], "unreadCount": unread}
    finally:
        conn.close()


@app.post("/api/notifications/read")
def mark_notifications_read():
    conn = get_connection()
    try:
        conn.execute("UPDATE notifications SET is_read = 1")
        conn.commit()
        return {"status": "ok"}
    finally:
        conn.close()


@app.get("/api/messages")
def get_messages():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 20").fetchall()
        return {"messages": [dict(r) for r in rows]}
    finally:
        conn.close()


@app.post("/api/messages")
def post_message(payload: CreateMessageRequest):
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT INTO messages (sender, role, content, time_label) VALUES (?, ?, ?, ?)",
            (payload.sender, payload.role, payload.content, "Just now"),
        )
        reply = (
            f"Adaptive AI Tutor: Based on your BKT mastery & θ={get_kv(conn, 'student_profile').get('thetaAbility', 0.42)}, "
            f"I matched a tailored drill for '{payload.content[:40]}' in your Practice & Resources tabs."
        )
        conn.execute(
            "INSERT INTO messages (sender, role, content, time_label) VALUES (?, ?, ?, ?)",
            ("EduAdapt AI Tutor", "Adaptive Assistant", reply, "Just now"),
        )
        conn.commit()
        return {"id": cur.lastrowid, "status": "sent"}
    finally:
        conn.close()


# ---------- Optional Static Frontend Serving ----------

DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST_DIR.exists() and (DIST_DIR / "index.html").exists():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")
        candidate = DIST_DIR / full_path
        if full_path and candidate.exists() and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
