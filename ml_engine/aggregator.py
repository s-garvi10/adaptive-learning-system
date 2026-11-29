"""
Module 1: Learning Resource Aggregator
Collects, normalizes, and ranks multi-platform educational resources
for diverse student needs (VARK modalities + accessibility attributes).
"""

from typing import Dict, List, Optional

EXTERNAL_PLATFORMS = [
    {"name": "Khan Academy", "url": "https://www.khanacademy.org", "type": "Video & Practice"},
    {"name": "MIT OpenCourseWare", "url": "https://ocw.mit.edu", "type": "University Course"},
    {"name": "NPTEL", "url": "https://nptel.ac.in", "type": "Engineering Lectures"},
    {"name": "freeCodeCamp", "url": "https://www.freecodecamp.org", "type": "Interactive Coding"},
    {"name": "PhET Interactive", "url": "https://phet.colorado.edu", "type": "Kinesthetic Simulation"},
    {"name": "YouTube EDU", "url": "https://www.youtube.com/education", "type": "Visual Explainer"},
]


def rank_resources_for_learner(
    resources: List[Dict],
    preferred_modality: str = "Visual",
    accessibility_needs: Optional[List[str]] = None,
    weak_topics: Optional[List[str]] = None,
) -> List[Dict]:
    """Scores and ranks aggregated resources for a student's diverse learning profile."""
    needs = set(accessibility_needs or [])
    weak = {t.lower() for t in (weak_topics or [])}

    scored = []
    for r in resources:
        score = float(r.get("rating", 4.5)) * 10.0
        if r.get("modality", "").lower() == preferred_modality.lower():
            score += 25.0
        tags = set(r.get("accessibilityTags", []))
        score += len(needs & tags) * 15.0
        title_lower = r.get("title", "").lower()
        if any(w in title_lower for w in weak):
            score += 20.0
        if r.get("bookmarked"):
            score += 5.0
        item = dict(r)
        item["matchScore"] = min(99, round(score))
        scored.append(item)

    scored.sort(key=lambda x: x["matchScore"], reverse=True)
    return scored
