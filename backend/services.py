import json
from typing import Dict, List, Optional

from database.connection import ACTIVE_DB_ENGINE, get_connection, get_mongo_db
from ml_engine.adaptive_engine import bkt_update, compute_adaptive_state, irt_ability_update
from ml_engine.aggregator import EXTERNAL_PLATFORMS, rank_resources_for_learner
from ml_engine.analytics_engine import build_telemetry_event, compute_realtime_summary


def get_kv(conn, key: str):
    row = conn.execute("SELECT value FROM kv_store WHERE key = ?", (key,)).fetchone()
    return json.loads(row["value"]) if row else None


def set_kv(conn, key: str, value) -> None:
    conn.execute(
        "INSERT OR REPLACE INTO kv_store (key, value) VALUES (?, ?)",
        (key, json.dumps(value)),
    )
    mdb = get_mongo_db()
    if mdb is not None:
        mdb["kv_store"].update_one({"key": key}, {"$set": {"key": key, "value": value}}, upsert=True)


def record_telemetry(conn, event_type: str, subject: str, detail: str, impact: str = "+1% mastery") -> Dict:
    ev = build_telemetry_event(event_type, subject, detail, impact)
    conn.execute(
        "INSERT INTO telemetry_events (timestamp, event_type, subject, detail, impact) VALUES (?, ?, ?, ?, ?)",
        (ev["timestamp"], ev["eventType"], ev["subject"], ev["detail"], ev["impact"]),
    )
    mdb = get_mongo_db()
    if mdb is not None:
        mdb["telemetry_events"].insert_one(dict(ev))
    return ev


def format_minutes(mins: int) -> str:
    h, m = divmod(max(0, mins), 60)
    if h and m:
        return f"{h}h {m}m"
    if h:
        return f"{h}h"
    return f"{m}m"


def svc_health() -> Dict:
    return {
        "status": "ok",
        "service": "eduadapt-ai-2090",
        "databaseEngine": ACTIVE_DB_ENGINE,
        "modules": ["LearningResourceAggregator", "AdaptiveMLEngine", "RealTimeAnalytics"],
    }


def svc_dashboard() -> Dict:
    conn = get_connection()
    try:
        profile = get_kv(conn, "student_profile")
        performance = get_kv(conn, "performance_data")
        upcoming = get_kv(conn, "upcoming_lessons")
        current_course = get_kv(conn, "current_course")
        subject_progress = get_kv(conn, "subject_progress")

        mins_today = profile.get("studyMinutesToday", 150)
        target_mins = profile.get("studyTargetMinutes", 180)
        remaining_mins = max(0, target_mins - mins_today)

        kpis = [
            {"id": 1, "label": "Learning Streak", "value": str(profile["streak"]), "unit": "days", "icon": "Flame", "trend": "+3 from last week", "trendUp": True},
            {"id": 2, "label": "Lessons Done", "value": str(profile["lessonsCompleted"]), "unit": "today", "icon": "CheckCircle", "trend": f"{max(0, 16 - profile['lessonsCompleted'])} remaining today", "trendUp": True},
            {"id": 3, "label": "Study Time", "value": format_minutes(mins_today), "unit": "today", "icon": "Clock", "trend": f"{remaining_mins} min to reach goal" if remaining_mins > 0 else "Daily goal reached!", "trendUp": True},
            {"id": 4, "label": "Success Rate", "value": f"{profile['successRate']}%", "unit": "this week", "icon": "Star", "trend": "+2% from last week", "trendUp": True},
        ]

        adaptive = compute_adaptive_state(
            mastery=profile.get("overallMastery", 78),
            accuracy=profile.get("successRate", 85),
            study_hours=mins_today / 60.0,
            streak=profile.get("streak", 84),
            theta=profile.get("thetaAbility", 0.42),
            preferred_modality=profile.get("preferredModality", "Visual"),
        )

        return {
            "student": profile,
            "kpis": kpis,
            "performanceData": performance,
            "upcomingLessons": upcoming,
            "currentCourse": current_course,
            "subjectProgress": subject_progress,
            "adaptiveState": adaptive,
            "databaseEngine": ACTIVE_DB_ENGINE,
        }
    finally:
        conn.close()


def svc_aggregator_resources(
    subject: Optional[str] = None,
    type: Optional[str] = None,
    modality: Optional[str] = None,
    platform: Optional[str] = None,
    q: Optional[str] = None,
) -> Dict:
    conn = get_connection()
    try:
        profile = get_kv(conn, "student_profile")
        strong_weak = get_kv(conn, "strong_weak_topics") or {}
        weak_topics = [w["topic"] for w in strong_weak.get("weak", [])]

        query = "SELECT * FROM resources WHERE 1=1"
        params = []
        if subject and subject != "All":
            query += " AND subject = ?"
            params.append(subject)
        if type and type != "All":
            query += " AND type = ?"
            params.append(type)
        if modality and modality != "All":
            query += " AND modality = ?"
            params.append(modality)
        if platform and platform != "All":
            query += " AND platform = ?"
            params.append(platform)
        if q:
            query += " AND (LOWER(title) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(summary) LIKE ? OR LOWER(platform) LIKE ?)"
            like = f"%{q.lower()}%"
            params.extend([like, like, like, like])

        rows = conn.execute(query, params).fetchall()
        items = [
            {
                "id": r["id"],
                "title": r["title"],
                "subject": r["subject"],
                "type": r["type"],
                "duration": r["duration"],
                "difficulty": r["difficulty"],
                "rating": r["rating"],
                "views": r["views"],
                "bookmarked": bool(r["bookmarked"]),
                "summary": r["summary"],
                "platform": r["platform"],
                "url": r["url"],
                "modality": r["modality"],
                "accessibilityTags": json.loads(r["accessibility_tags"] or "[]"),
            }
            for r in rows
        ]

        ranked = rank_resources_for_learner(
            items,
            preferred_modality=profile.get("preferredModality", "Visual"),
            accessibility_needs=profile.get("accessibilityNeeds", []),
            weak_topics=weak_topics,
        )
        return {"resources": ranked, "platforms": EXTERNAL_PLATFORMS}
    finally:
        conn.close()


def svc_ingest_resource(payload: Dict) -> Dict:
    conn = get_connection()
    try:
        tags = json.dumps(payload.get("accessibilityTags", ["Captioned"]))
        cur = conn.execute(
            "INSERT INTO resources (title, subject, type, duration, difficulty, rating, views, bookmarked, summary, platform, url, modality, accessibility_tags) "
            "VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?, ?)",
            (
                payload["title"],
                payload.get("subject", "Mathematics"),
                payload.get("type", "Course"),
                payload.get("duration", "20 min"),
                payload.get("difficulty", "Intermediate"),
                float(payload.get("rating", 4.7)),
                payload.get("summary", "External educational resource aggregated via API."),
                payload.get("platform", "Khan Academy"),
                payload.get("url", "https://www.khanacademy.org"),
                payload.get("modality", "Visual"),
                tags,
            ),
        )
        record_telemetry(
            conn,
            "AGGREGATOR_INGEST",
            payload.get("subject", "Mathematics"),
            f"Aggregated '{payload['title']}' from {payload.get('platform', 'External')}",
            "Library expanded",
        )
        conn.commit()
        return {"id": cur.lastrowid, "status": "ingested"}
    finally:
        conn.close()


def svc_adaptive_state() -> Dict:
    conn = get_connection()
    try:
        profile = get_kv(conn, "student_profile")
        state = compute_adaptive_state(
            mastery=profile.get("overallMastery", 78),
            accuracy=profile.get("successRate", 85),
            study_hours=profile.get("studyMinutesToday", 150) / 60.0,
            streak=profile.get("streak", 84),
            theta=profile.get("thetaAbility", 0.42),
            preferred_modality=profile.get("preferredModality", "Visual"),
        )
        state["bktMastery"] = profile.get("bktMastery", {})
        return state
    finally:
        conn.close()


def svc_submit_practice(subject: str, answers: List[Dict]) -> Dict:
    conn = get_connection()
    try:
        ids = [a["question_id"] for a in answers]
        placeholders = ",".join("?" for _ in ids)
        rows = conn.execute(
            f"SELECT id, correct, explanation, subject, difficulty FROM practice_questions WHERE id IN ({placeholders})",
            ids,
        ).fetchall()
        key_map = {r["id"]: r for r in rows}

        profile = get_kv(conn, "student_profile")
        theta = float(profile.get("thetaAbility", 0.42))
        bkt_map = profile.get("bktMastery", {"Mathematics": 0.82, "Physics": 0.74, "Chemistry": 0.79, "Programming": 0.91})

        correct_count = 0
        results = []
        for ans in answers:
            q_row = key_map.get(ans["question_id"])
            is_correct = q_row is not None and ans["selected"] == q_row["correct"]
            if is_correct:
                correct_count += 1
            if q_row is not None:
                theta = irt_ability_update(theta, q_row["difficulty"], is_correct)
                q_subj = q_row["subject"]
                bkt_map[q_subj] = bkt_update(bkt_map.get(q_subj, 0.75), is_correct)
            results.append({
                "question_id": ans["question_id"],
                "selected": ans["selected"],
                "correct": q_row["correct"] if q_row else None,
                "is_correct": is_correct,
                "explanation": q_row["explanation"] if q_row else "",
            })

        total = len(answers)
        accuracy = round((correct_count / total) * 100, 1)

        conn.execute(
            "INSERT INTO practice_attempts (subject, score, total, accuracy) VALUES (?, ?, ?, ?)",
            (subject, correct_count, total, accuracy),
        )

        profile["thetaAbility"] = theta
        profile["bktMastery"] = bkt_map
        profile["successRate"] = round((profile.get("successRate", 85) * 0.7) + (accuracy * 0.3))
        set_kv(conn, "student_profile", profile)

        record_telemetry(
            conn,
            "IRT_BKT_QUIZ",
            subject,
            f"Quiz scored {correct_count}/{total} ({accuracy}%). Ability θ → {theta}",
            f"θ={theta}",
        )
        conn.commit()

        adaptive = compute_adaptive_state(
            mastery=profile.get("overallMastery", 78),
            accuracy=profile["successRate"],
            study_hours=profile.get("studyMinutesToday", 150) / 60.0,
            streak=profile.get("streak", 84),
            theta=theta,
            preferred_modality=profile.get("preferredModality", "Visual"),
        )
        return {
            "score": correct_count,
            "total": total,
            "accuracy": accuracy,
            "thetaAbility": theta,
            "bktMastery": bkt_map,
            "adaptiveState": adaptive,
            "results": results,
        }
    finally:
        conn.close()


def svc_realtime_analytics() -> Dict:
    conn = get_connection()
    try:
        profile = get_kv(conn, "student_profile")
        strong_weak = get_kv(conn, "strong_weak_topics")
        efficiency = get_kv(conn, "efficiency_data")
        performance = get_kv(conn, "performance_data")
        subject_progress = get_kv(conn, "subject_progress")
        attempts = [
            dict(a)
            for a in conn.execute(
                "SELECT subject, score, total, accuracy, created_at FROM practice_attempts ORDER BY id DESC LIMIT 10"
            ).fetchall()
        ]
        events = [
            {
                "timestamp": e["timestamp"],
                "eventType": e["event_type"],
                "subject": e["subject"],
                "detail": e["detail"],
                "impact": e["impact"],
            }
            for e in conn.execute(
                "SELECT timestamp, event_type, subject, detail, impact FROM telemetry_events ORDER BY id DESC LIMIT 15"
            ).fetchall()
        ]

        weak_topics = strong_weak.get("weak", [])
        recommendations = [
            {
                "id": idx + 1,
                "topic": w["topic"],
                "subject": w["subject"],
                "currentScore": w["score"],
                "targetScore": 80,
                "action": f"Complete a 15-minute adaptive drill on {w['topic']} to close the {80 - w['score']}% mastery gap.",
            }
            for idx, w in enumerate(weak_topics[:3])
        ]

        adaptive = compute_adaptive_state(
            mastery=profile.get("overallMastery", 78),
            accuracy=profile.get("successRate", 85),
            study_hours=profile.get("studyMinutesToday", 150) / 60.0,
            streak=profile.get("streak", 84),
            theta=profile.get("thetaAbility", 0.42),
            preferred_modality=profile.get("preferredModality", "Visual"),
        )

        realtime = compute_realtime_summary(subject_progress, attempts, events)

        return {
            "strongWeakTopics": strong_weak,
            "efficiencyData": efficiency,
            "performanceData": performance,
            "recommendations": recommendations,
            "recentAttempts": attempts,
            "adaptiveState": adaptive,
            "bktMastery": profile.get("bktMastery", {}),
            "realtime": realtime,
            "databaseEngine": ACTIVE_DB_ENGINE,
        }
    finally:
        conn.close()
