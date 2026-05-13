let grid = [];
let words = [];
let gridSize = 15;
let elapsedTime = 0;
let foundWords = new Set();
let selectedCells = [];
let isSelecting = false;

let timerInterval = null;
let timeLeft = 180;

let gameMode = "relax"; // relax | timer

let playerName = "";
let playerClass = "";

const ws = new WebSocket(`ws://${window.location.hostname}:8080`);

// ============================
// LOAD WORDS
// ============================
async function loadWords() {
  try {
    const res = await fetch("/api/words");
    const data = await res.json();

    words = data.words;
    gridSize = data.size || 15;
  } catch (err) {
    words = ["KOMPUTER", "ALGORITMA", "JAVASCRIPT", "SERVER", "DATABASE"];
  }
}
async function showLeaderboard(game = "wordsearch") {
  try {
    const res = await fetch(`/leaderboard_${game}.json`);

    const data = await res.json();

    const list = document.getElementById("leaderboard");

    list.innerHTML = "";

    data.slice(0, 100).forEach((d, i) => {
      const li = document.createElement("li");

      // ranking style
      if (i === 0) li.classList.add("rank-1");
      if (i === 1) li.classList.add("rank-2");
      if (i === 2) li.classList.add("rank-3");

      // medal
      let medal = "";

      if (i === 0) medal = "👑";
      else if (i === 1) medal = "🥈";
      else if (i === 2) medal = "🥉";

      li.innerHTML = `
        <span class="text">
          ${medal} #${i + 1}
          ${d.name}
          - 
          ${d.score}
        </span>

        ${i === 0 ? '<div class="shine"></div>' : ""}
      `;

      list.appendChild(li);
    });
  } catch (err) {
    console.log("❌ Leaderboard error:", err);
  }
}

// ============================
// GRID
// ============================
function createEmptyGrid() {
  grid = Array(gridSize)
    .fill()
    .map(() => Array(gridSize).fill(""));
}

function shuffle(array) {
  return array.sort(() => Math.random() - 0.5);
}

// ============================
// PLACE WORDS
// ============================
function placeWords() {
  const directions = [
    [0, 1],
    [1, 0],
    // [1, 1],
    // [1, -1],
  ];

  shuffle(words);

  words.forEach((word) => {
    let placed = false;
    let attempts = 0;

    while (!placed && attempts < 200) {
      attempts++;

      const dir = directions[Math.floor(Math.random() * directions.length)];

      const row = Math.floor(Math.random() * gridSize);
      const col = Math.floor(Math.random() * gridSize);

      if (canPlaceWord(word, row, col, dir)) {
        placeWord(word, row, col, dir);
        placed = true;
      }
    }
  });
}

function canPlaceWord(word, row, col, dir) {
  for (let i = 0; i < word.length; i++) {
    const r = row + i * dir[0];
    const c = col + i * dir[1];

    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) {
      return false;
    }

    if (grid[r][c] !== "" && grid[r][c] !== word[i]) {
      return false;
    }
  }

  return true;
}

function placeWord(word, row, col, dir) {
  for (let i = 0; i < word.length; i++) {
    const r = row + i * dir[0];
    const c = col + i * dir[1];

    grid[r][c] = word[i];
  }
}

function fillRandomLetters() {
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      if (grid[i][j] === "") {
        grid[i][j] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
      }
    }
  }
}

// ============================
// RENDER
// ============================
function renderGrid() {
  const container = document.getElementById("grid");

  container.innerHTML = "";

  container.style.gridTemplateColumns = `repeat(${gridSize}, 38px)`;

  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      const cell = document.createElement("div");

      cell.className = "cell";
      cell.textContent = grid[i][j];

      cell.dataset.row = i;
      cell.dataset.col = j;

      cell.addEventListener("mousedown", startSelection);

      cell.addEventListener("mouseover", selectCell);

      cell.addEventListener("mouseup", endSelection);

      container.appendChild(cell);
    }
  }
}

// ============================
// SELECT WORD
// ============================
function startSelection(e) {
  isSelecting = true;
  selectedCells = [];

  selectCell(e);
}

function selectCell(e) {
  if (!isSelecting) return;

  const cell = e.target;

  if (!selectedCells.includes(cell)) {
    cell.classList.add("selected");
    selectedCells.push(cell);
  }
}

function endSelection() {
  isSelecting = false;

  checkWord();

  selectedCells.forEach((cell) => {
    cell.classList.remove("selected");
  });

  selectedCells = [];
}

// ============================
// CHECK WORD
// ============================
function checkWord() {
  let word = selectedCells.map((cell) => cell.textContent).join("");

  let reverseWord = word.split("").reverse().join("");

  if (words.includes(word) || words.includes(reverseWord)) {
    const foundWord = words.includes(word) ? word : reverseWord;

    if (!foundWords.has(foundWord)) {
      foundWords.add(foundWord);

      markFoundCells();
      updateWordList();
      updateProgress();

      // ========================
      // AUTO FINISH
      // ========================
      if (foundWords.size === words.length) {
        finishGame();
      }
    }
  }
}

// ============================
// FOUND CELL
// ============================
function markFoundCells() {
  document.querySelectorAll(".cell.selected").forEach((cell) => {
    cell.classList.add("found");
  });
}

// ============================
// WORD LIST
// ============================
function updateWordList() {
  const container = document.getElementById("wordList");

  container.innerHTML = words
    .map(
      (word) => `
      <div class="word-item ${foundWords.has(word) ? "found" : ""}">
        ${word}
      </div>
    `,
    )
    .join("");
}

// ============================
// PROGRESS
// ============================
function updateProgress() {
  document.getElementById("progress").textContent =
    `${foundWords.size}/${words.length}`;
}

// ============================
// TIMER
// ============================
function startTimer() {
  clearInterval(timerInterval);

  // ========================
  // TIMER MODE
  // ========================
  if (gameMode === "timer") {
    timeLeft = 180;

    updateTimerUI();

    timerInterval = setInterval(() => {
      timeLeft--;

      updateTimerUI();

      if (timeLeft <= 0) {
        clearInterval(timerInterval);

        alert("⏰ Waktu habis!");

        finishGame();
      }
    }, 1000);
  }

  // ========================
  // RELAX MODE
  // ========================
  else {
    elapsedTime = 0;

    updateRelaxUI();

    timerInterval = setInterval(() => {
      elapsedTime++;

      updateRelaxUI();
    }, 1000);
  }
}

function updateTimerUI() {
  const minute = Math.floor(timeLeft / 60);

  const second = (timeLeft % 60).toString().padStart(2, "0");

  document.getElementById("timer").textContent = `${minute}:${second}`;
}

// ============================
// GAME MODE
// ============================
function setMode(mode) {
  gameMode = mode;

  document.getElementById("modeText").textContent =
    mode === "timer" ? "⏰ Mode Timer" : "😎 Mode Santai";
}

// ============================
// START GAME
// ============================
async function startNewGame() {
  playerName = document.getElementById("playerName").value.trim();

  playerClass = document.getElementById("playerClass").value.trim();

  // ========================
  // VALIDASI
  // ========================
  if (!playerName) {
    alert("⚠️ Nama harus diisi!");

    document.getElementById("playerName").focus();

    return;
  }

  playerClass = document.getElementById("playerClass").value || "-";

  foundWords.clear();

  clearInterval(timerInterval);

  await loadWords();

  // acak kata
  shuffle(words);

  createEmptyGrid();

  placeWords();

  fillRandomLetters();

  renderGrid();

  updateWordList();

  updateProgress();

  startTimer();
}

// ============================
// FINISH GAME
// ============================
function finishGame() {
  clearInterval(timerInterval);

  // ========================
  // SCORE
  // ========================
  const baseScore = foundWords.size * 10;

  // bonus hanya mode timer
  const timeBonus = gameMode === "timer" ? timeLeft : 0;

  const finalScore = baseScore + timeBonus;

  alert(`
🏆 Game Selesai!

Nama: ${playerName}
Kelas: ${playerClass}

📚 Kata ditemukan:
${foundWords.size}/${words.length}

⭐ Score Kata: ${baseScore}

⏰ Bonus Waktu: ${timeBonus}

🏆 Total Score: ${finalScore}
  `);

  saveScore(finalScore, timeBonus);

  showLeaderboard("wordsearch");
}

// ============================
// SAVE SCORE
// ============================
function saveScore(score, bonusTime = 0) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(
      JSON.stringify({
        type: "finish",

        name: playerName,
        class: playerClass,

        score: score,

        wordsFound: foundWords.size,
        totalWords: words.length,

        bonusTime: bonusTime,

        mode: gameMode,
        game: "wordsearch",

        timeUsed: gameMode === "timer" ? 180 - timeLeft : elapsedTime,
      }),
    );

    console.log("🏆 Score terkirim");
  }
}

// ============================
// RANDOM BUTTON
// ============================
function randomizeBoard() {
  startNewGame();
}

// ============================
// AUTO START
// ============================
window.onload = () => {
  showLeaderboard("wordsearch");
  document.getElementById("btnStart").addEventListener("click", startNewGame);

  document
    .getElementById("btnRandom")
    .addEventListener("click", randomizeBoard);

  document.getElementById("btnRelax").addEventListener("click", () => {
    setMode("relax");
  });

  document.getElementById("btnTimer").addEventListener("click", () => {
    setMode("timer");
  });

  startNewGame();
};
function updateRelaxUI() {
  const minute = Math.floor(elapsedTime / 60);

  const second = (elapsedTime % 60).toString().padStart(2, "0");

  document.getElementById("timer").textContent = `⏱️ ${minute}:${second}`;
}

const nameInput = document.getElementById("playerName");

const startBtn = document.getElementById("btnStart");

nameInput.addEventListener("input", () => {
  startBtn.disabled = !nameInput.value.trim();
});
