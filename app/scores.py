import json
from pathlib import Path

SCORES_PATH = Path(__file__).resolve().parent.parent / "data" / "scores.json"

DEFAULT_SCORES = {"min_guesses": None, "best_time_seconds": None}


def _ensure_data_dir() -> None:
    SCORES_PATH.parent.mkdir(parents=True, exist_ok=True)


def load_scores() -> dict:
    _ensure_data_dir()
    if not SCORES_PATH.exists():
        return DEFAULT_SCORES.copy()
    try:
        with SCORES_PATH.open(encoding="utf-8") as f:
            data = json.load(f)
        return {
            "min_guesses": data.get("min_guesses"),
            "best_time_seconds": data.get("best_time_seconds"),
        }
    except (json.JSONDecodeError, OSError):
        return DEFAULT_SCORES.copy()


def _save_scores(scores: dict) -> None:
    _ensure_data_dir()
    temp_path = SCORES_PATH.with_suffix(".tmp")
    with temp_path.open("w", encoding="utf-8") as f:
        json.dump(scores, f, ensure_ascii=False, indent=2)
    temp_path.replace(SCORES_PATH)


def update_scores(guesses: int, time_seconds: float) -> dict:
    scores = load_scores()
    if scores["min_guesses"] is None or guesses < scores["min_guesses"]:
        scores["min_guesses"] = guesses
    if scores["best_time_seconds"] is None or time_seconds < scores["best_time_seconds"]:
        scores["best_time_seconds"] = time_seconds
    _save_scores(scores)
    return scores
