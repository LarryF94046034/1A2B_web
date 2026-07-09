from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app import game, scores

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="1A2B 猜數字遊戲")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class GuessRequest(BaseModel):
    digits: list[int] = Field(..., min_length=4, max_length=4)


class ScoreUpdateRequest(BaseModel):
    guesses: int = Field(..., ge=1, le=10)
    time_seconds: float = Field(..., ge=0)


@app.get("/")
async def index():
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/api/games")
async def create_game():
    game_id = game.create_game()
    return {"game_id": game_id}


@app.post("/api/games/{game_id}/guess")
async def submit_guess(game_id: str, body: GuessRequest):
    try:
        return game.submit_guess(game_id, body.digits)
    except KeyError:
        raise HTTPException(status_code=404, detail="遊戲不存在")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/scores")
async def get_scores():
    return scores.load_scores()


@app.post("/api/scores")
async def update_scores(body: ScoreUpdateRequest):
    return scores.update_scores(body.guesses, body.time_seconds)
