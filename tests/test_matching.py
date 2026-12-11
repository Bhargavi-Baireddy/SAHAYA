"""Small standalone checks for the volunteer scoring logic used in app.main."""
import math

def score(distance_km, skill_score, active_tasks):
    proximity = max(0, 100 - min(distance_km, 10) * 10)
    load = max(0, 100 - active_tasks * 25)
    return round(.45 * proximity + .35 * skill_score + .20 * load, 1)

def test_closer_skilled_volunteer_scores_well():
    assert score(0.5, 100, 0) > score(4.0, 35, 1)

def test_distance_is_capped():
    assert score(10, 100, 0) == score(15, 100, 0)
