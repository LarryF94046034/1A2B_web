const inputs = Array.from(document.querySelectorAll(".digit-input"));
const submitBtn = document.getElementById("submit-btn");
const newGameBtn = document.getElementById("new-game-btn");
const timerEl = document.getElementById("timer");
const bestScoreEl = document.getElementById("best-score");
const historyEl = document.getElementById("history");
const messageEl = document.getElementById("message");

let gameId = null;
let locked = false;
let timerStart = null;
let timerInterval = null;
let elapsedMs = 0;

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatBestScore(scores) {
  const { min_guesses, best_time_seconds } = scores;
  if (min_guesses == null && best_time_seconds == null) {
    return "—";
  }
  const guessesPart = min_guesses != null ? `最少 ${min_guesses} 次` : "最少 —";
  const timePart =
    best_time_seconds != null
      ? `最快 ${formatTime(best_time_seconds * 1000)}`
      : "最快 —";
  return `${guessesPart} / ${timePart}`;
}

function showMessage(text, type = "error") {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
  messageEl.hidden = false;
}

function hideMessage() {
  messageEl.hidden = true;
}

function startTimer() {
  stopTimer();
  timerStart = Date.now();
  elapsedMs = 0;
  timerEl.textContent = "00:00";
  timerInterval = setInterval(() => {
    elapsedMs = Date.now() - timerStart;
    timerEl.textContent = formatTime(elapsedMs);
  }, 200);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  if (timerStart) {
    elapsedMs = Date.now() - timerStart;
  }
}

function getDigits() {
  return inputs.map((input) => input.value.trim());
}

function clearInputs() {
  inputs.forEach((input) => {
    input.value = "";
  });
  inputs[0].focus();
}

function validateGuess(digits) {
  if (digits.some((d) => d === "")) {
    return false;
  }
  if (digits.some((d) => !/^[0-9]$/.test(d))) {
    return false;
  }
  const nums = digits.map(Number);
  return new Set(nums).size === 4;
}

function setLocked(value) {
  locked = value;
  inputs.forEach((input) => {
    input.disabled = value;
  });
  submitBtn.disabled = value;
}

function addHistoryEntry(count, digits, a, b) {
  const item = document.createElement("div");
  item.className = "history-item";

  const countSpan = document.createElement("span");
  countSpan.className = "history-count";
  countSpan.textContent = `第 ${count} 次`;

  const digitsSpan = document.createElement("span");
  digitsSpan.className = "history-digits";
  digitsSpan.textContent = digits.join(" ");

  const resultSpan = document.createElement("span");
  resultSpan.className = "history-result";
  resultSpan.innerHTML =
    `<span class="result-a">${a}A</span> <span class="result-b">${b}B</span>`;

  item.append(countSpan, digitsSpan, resultSpan);
  historyEl.appendChild(item);
  historyEl.scrollTop = historyEl.scrollHeight;
}

async function loadScores() {
  const res = await fetch("/api/scores");
  const scores = await res.json();
  bestScoreEl.textContent = formatBestScore(scores);
}

async function startNewGame() {
  hideMessage();
  historyEl.innerHTML = "";
  clearInputs();
  setLocked(false);

  const res = await fetch("/api/games", { method: "POST" });
  const data = await res.json();
  gameId = data.game_id;

  startTimer();
  await loadScores();
  inputs[0].focus();
}

async function submitGuess() {
  if (locked) return;

  const digits = getDigits();
  if (!validateGuess(digits)) {
    showMessage("請輸入 4 個不重複的數字。", "error");
    return;
  }

  hideMessage();
  const nums = digits.map(Number);

  const res = await fetch(`/api/games/${gameId}/guess`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ digits: nums }),
  });

  if (!res.ok) {
    const err = await res.json();
    showMessage(err.detail || "送出失敗", "error");
    return;
  }

  const result = await res.json();
  addHistoryEntry(result.guess_count, nums, result.a, result.b);
  clearInputs();

  if (result.finished) {
    stopTimer();
    setLocked(true);

    if (result.won) {
      const timeSeconds = elapsedMs / 1000;
      await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guesses: result.guess_count,
          time_seconds: timeSeconds,
        }),
      });
      await loadScores();
      showMessage(
        `恭喜猜中！用了 ${result.guess_count} 次，時間 ${formatTime(elapsedMs)}，答案是 ${result.answer.join("")}`,
        "success"
      );
    } else {
      showMessage(
        `很遺憾，10 次內未猜中。答案是 ${result.answer.join("")}`,
        "failure"
      );
    }
  }
}

inputs.forEach((input, index) => {
  input.addEventListener("input", (e) => {
    const val = e.target.value;
    if (val && !/^[0-9]$/.test(val)) {
      e.target.value = "";
      return;
    }
    if (val && index < inputs.length - 1) {
      inputs[index + 1].focus();
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Backspace" && !input.value && index > 0) {
      inputs[index - 1].focus();
    }
    if (e.key === "Enter") {
      e.preventDefault();
      submitGuess();
    }
  });

  input.addEventListener("focus", () => {
    input.select();
  });
});

submitBtn.addEventListener("click", submitGuess);
newGameBtn.addEventListener("click", startNewGame);

startNewGame();
