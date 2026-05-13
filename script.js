let questions = [];
let current = 0;
let score = 0;
let timer;
let timeLeft = 60;
let username = "";
let startTime;

const ws = new WebSocket("ws://192.168.100.28:8080");

// 🔥 DEBUG
ws.onopen = () => console.log("✅ WS CONNECTED");
ws.onerror = (e) => console.log("❌ WS ERROR", e);

// ================= LOAD SOAL =================
async function loadQuestions() {
  const res = await fetch("questions.json");
  questions = await res.json();
}

// ================= START GAME =================
function startGame() {
  username = document.getElementById("username").value;
  if (!username) return alert("Masukkan nama dulu!");

  // 🔥 JOIN KE SERVER (dipindah ke sini)
  ws.send(
    JSON.stringify({
      type: "join",
      name: username,
    }),
  );

  document.getElementById("home").classList.add("hidden");
  document.getElementById("quiz").classList.remove("hidden");

  questions = shuffle(questions);

  const bgm = document.getElementById("bgm");
  bgm.volume = 0.1;
  bgm.play();

  current = 0;
  score = 0;
  startTime = Date.now();

  showQuestion();
}

loadQuestions();

// ================= SHUFFLE =================
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// ================= TAMPIL SOAL =================
function showQuestion() {
  clearInterval(timer);
  timeLeft = 60;

  const q = questions[current];
  document.getElementById("question").innerText = q.question;

  const answersDiv = document.getElementById("answers");
  answersDiv.innerHTML = "";

  let options = q.answers.map((ans, i) => ({
    text: ans,
    correct: i === q.correct,
  }));

  options = shuffle(options);

  options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.innerText = opt.text;
    btn.classList.add("answer-btn");

    btn.onclick = () => {
      document.getElementById("clickSound").play();

      // 🔥 kirim ke server
      ws.send(
        JSON.stringify({
          type: "answer",
          correct: opt.correct,
          time: timeLeft,
        }),
      );

      if (opt.correct) {
        document.getElementById("correctSound").play();
        score += 10 + timeLeft;
      } else {
        document.getElementById("wrongSound").play();
      }

      nextQuestion();
    };

    answersDiv.appendChild(btn);
  });

  document.getElementById("timer").innerText = timeLeft;

  timer = setInterval(() => {
    timeLeft--;
    document.getElementById("timer").innerText = timeLeft;

    if (timeLeft <= 0) {
      nextQuestion();
    }
  }, 1000);
}

// ================= TERIMA DATA SERVER =================
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);

  if (data.type === "leaderboard") {
    updateLeaderboard(data.players);
  }
};

// ================= UPDATE LEADERBOARD =================
function updateLeaderboard(players) {
  const list = document.getElementById("leaderboard");
  list.innerHTML = "";

  const icons = ["👑", "🥈", "🥉"];

  players.sort((a, b) => b.score - a.score);

  players.forEach((p, i) => {
    const li = document.createElement("li");

    li.innerHTML = `
      <span class="text">
        ${icons[i] || ""} #${i + 1} ${p.name} - ${p.score}
      </span>
    `;

    if (i === 0) li.classList.add("rank-1");
    else if (i === 1) li.classList.add("rank-2");
    else if (i === 2) li.classList.add("rank-3");

    list.appendChild(li);
  });
}

// ================= NEXT =================
function nextQuestion() {
  current++;

  if (current >= questions.length) {
    endGame();
  } else {
    showQuestion();
  }
}
async function resetLeaderboard() {
  await fetch("/reset-leaderboard");

  showLeaderboard(); // refresh tampilan
}
// ================= END =================
function endGame() {
  clearInterval(timer);

  document.getElementById("quiz").classList.add("hidden");
  document.getElementById("result").classList.remove("hidden");

  document.getElementById("score").innerText = score;
}

// ================= UI =================
function toggleMusic() {
  const bgm = document.getElementById("bgm");
  bgm.volume = 0.1;

  if (bgm.paused) bgm.play();
  else bgm.pause();
}

function goHome() {
  document.getElementById("result").classList.add("hidden");
  document.getElementById("home").classList.remove("hidden");
}
