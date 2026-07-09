import random
import uuid
from dataclasses import dataclass

MAX_GUESSES = 10


@dataclass
class GameState:
    answer: list[int]
    guess_count: int = 0
    finished: bool = False
    won: bool = False


_games: dict[str, GameState] = {}


def _generate_answer() -> list[int]:
    return random.sample(range(10), 4)


def _validate_digits(digits: list[int]) -> None:
    if len(digits) != 4:
        raise ValueError("必須輸入 4 個數字")
    if len(set(digits)) != 4:
        raise ValueError("數字不能重複")
    if any(d < 0 or d > 9 for d in digits):
        raise ValueError("數字必須在 0–9 之間")


def calculate_ab(answer: list[int], guess: list[int]) -> tuple[int, int]:
    a = sum(1 for i in range(4) if answer[i] == guess[i])
    answer_remaining = [answer[i] for i in range(4) if answer[i] != guess[i]]
    guess_remaining = [guess[i] for i in range(4) if answer[i] != guess[i]]
    b = sum(1 for d in guess_remaining if d in answer_remaining)
    return a, b


def create_game() -> str:
    game_id = str(uuid.uuid4())
    _games[game_id] = GameState(answer=_generate_answer())
    return game_id


def get_game(game_id: str) -> GameState | None:
    return _games.get(game_id)


def submit_guess(game_id: str, digits: list[int]) -> dict:
    game = _games.get(game_id)
    if game is None:
        raise KeyError("遊戲不存在")
    if game.finished:
        raise ValueError("遊戲已結束")

    _validate_digits(digits)
    game.guess_count += 1
    a, b = calculate_ab(game.answer, digits)

    if a == 4:
        game.finished = True
        game.won = True
    elif game.guess_count >= MAX_GUESSES:
        game.finished = True
        game.won = False

    result = {
        "a": a,
        "b": b,
        "guess_count": game.guess_count,
        "finished": game.finished,
        "won": game.won,
    }
    if game.finished:
        result["answer"] = game.answer
    return result
