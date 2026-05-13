let questions = [];
let current = 0;
let score = 0;
let timer;
let answered = false;
let transitioning = false;
let isFinished = false;
let timeLeft = 60;
let correctCount = 0;
let username = "";
let totalTimeUsed = 0;
let answeredCount = 0;
let roomCode = ""; // 🔥 penting kalau pakai room

const ws = new WebSocket("ws://10.49.67.206:8080");
// const ws = new WebSocket("ws://192.168.100.28:8080");
// const ws = new WebSocket("ws://192.168.1.216:8080");

// 🔥 DEBUG
ws.onopen = () => console.log("✅ WS CONNECTED");
ws.onerror = (e) => console.log("❌ WS ERROR", e);

// ================= LOAD SOAL =================
async function loadQuestions() {
  const res = await fetch("questions.json");
  questions = await res.json();
}
loadQuestions();

// ================= START GAME =================
function startGame() {
  totalTimeUsed = 0;
  answeredCount = 0;
  username = document.getElementById("username").value;
  roomCode = document.getElementById("room")?.value || ""; // optional

  if (!username) return alert("Masukkan nama dulu!");

  // 🔥 JOIN KE SERVER
  ws.send(
    JSON.stringify({
      type: "join",
      name: username,
      code: roomCode, // kalau pakai room
    }),
  );

  document.getElementById("home").classList.add("hidden");
  document.getElementById("quiz").classList.remove("hidden");

  questions = shuffle(questions);
  if (loadProgress()) {
    const lanjut = confirm("Ada game sebelumnya. Lanjutkan?");

    if (lanjut) {
      document.getElementById("home").classList.add("hidden");
      document.getElementById("quiz").classList.remove("hidden");

      showQuestion();
      return;
    }

    localStorage.removeItem("quizProgress");
  }
  const bgm = document.getElementById("bgm");
  if (bgm) {
    bgm.volume = 0.3;
    bgm.play().catch(() => {});
  }

  current = 0;
  score = 0;
  correctCount = 0;
  showQuestion();
}

function loadProgress() {
  const saved = localStorage.getItem("quizProgress");

  if (!saved) return false;

  const data = JSON.parse(saved);

  current = data.current || 0;
  score = data.score || 0;
  correctCount = data.correctCount || 0;
  totalTimeUsed = data.totalTimeUsed || 0;
  questions = data.questions || [];

  return true;
}
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");

  toast.innerText = message;

  // warna berdasarkan type
  if (type === "success") {
    toast.style.borderLeft = "4px solid #22c55e";
  } else if (type === "error") {
    toast.style.borderLeft = "4px solid #ef4444";
  } else {
    toast.style.borderLeft = "4px solid #3b82f6";
  }

  toast.classList.remove("hidden");
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
    toast.classList.add("hidden");
  }, 2000);
}
// ================= SHUFFLE =================
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
function saveProgress() {
  const data = {
    current,
    score,
    correctCount,
    totalTimeUsed,
    questions,
  };

  localStorage.setItem("quizProgress", JSON.stringify(data));

  console.log("💾 PROGRESS SAVED", data);
}

// ================= TAMPIL SOAL =================
function showQuestion() {
  clearInterval(timer);
  timeLeft = 60;

  answered = false;
  transitioning = false; // 🔥 reset lock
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
      if (answered || transitioning) return;
      saveProgress();
      clearInterval(timer);
      answered = true;
      transitioning = true;
      // 🔥 disable semua tombol
      btn.style.transform = "scale(0.95)";
      document.querySelectorAll(".answer-btn").forEach((b) => {
        b.style.pointerEvents = "none";
        b.disabled = true;
        b.style.opacity = "0";
        // 🔥 selain yg diklik → hilang
        if (b !== btn) {
          b.style.transition = "0.3s";
          b.style.opacity = "0";
          b.style.transform = "translateX(60px)";

          setTimeout(() => {
            b.style.display = "none";
          }, 600);
        }
      });
      document.getElementById("clickSound")?.play();

      // 🔥 kirim ke server
      ws.send(
        JSON.stringify({
          type: "answer",
          correct: opt.correct,
          time: timeLeft,
        }),
      );
      totalTimeUsed += 60 - timeLeft;
      answeredCount++;
      if (opt.correct) {
        // document.getElementById("correctSound")?.play();
        correctCount++; // 🔥 tambah jawaban benar
        score += 10 + timeLeft;
      } else {
        // document.getElementById("wrongSound")?.play();
      }

      // 🔥 kasih delay aman
      setTimeout(() => {
        // 🔥 extra guard
        if (transitioning) {
          transitioning = false;
          nextQuestion();
        }
      }, 500);
    };
    document.getElementById("correctCount").innerText = correctCount;
    document.getElementById("totalQuestion").innerText = questions.length;

    answersDiv.appendChild(btn);
  });

  document.getElementById("timer").innerText = timeLeft;

  timer = setInterval(() => {
    timeLeft--;
    document.getElementById("timer").innerText = timeLeft;

    if (timeLeft <= 0) {
      clearInterval(timer); // 🔥 penting
      answered = true;
      nextQuestion();
    }
  }, 1000);
}

// ================= TERIMA DATA SERVER =================
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);

  if (data.type === "leaderboard" || data.type === "update") {
    updateLeaderboard(data.players);
  }

  if (data.type === "room_created") {
    alert("Kode Room: " + data.code);
  }
};
async function showLeaderboard(game = "quiz") {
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
window.onload = () => {
  showLeaderboard();
};
// ================= UPDATE LEADERBOARD =================
function updateLeaderboard(players) {
  const list = document.getElementById("leaderboard");
  list.innerHTML = "";

  const icons = ["👑", "🥈", "🥉"];

  players.sort((a, b) => b.score - a.score);

  players.forEach((p, i) => {
    const li = document.createElement("li");

    if (i === 0) {
      // RANK 1 EKSTREM
      li.classList.add("rank-1");
      li.innerHTML = `
                <span class="text">👑 #1 ${p.name} - ${p.score}</span>
                <div class="shine"></div>
            `;
    } else {
      li.innerHTML = `
                <span class="text">
                    ${i === 1 ? "🥈" : i === 2 ? "🥉" : ""} 
                    #${i + 1} ${p.name} - ${p.score}
                </span>
            `;
      if (i === 1) li.classList.add("rank-2");
      if (i === 2) li.classList.add("rank-3");
    }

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

// ================= END =================
function endGame() {
  if (isFinished) return; // 🔥 cegah spam
  isFinished = true;
  clearInterval(timer);

  document.getElementById("quiz").classList.add("hidden");
  document.getElementById("result").classList.remove("hidden");
  localStorage.removeItem("quizProgress");

  document.getElementById("score").innerText = score;
  const percent = (correctCount / questions.length) * 100;
  document.getElementById("score").innerHTML =
    `Skor: ${score}<br>Benar: ${correctCount}/${questions.length}<br>` +
    `Persentase: ${percent.toFixed(2)}%`;
  showLeaderboard();
  const avgTime =
    answeredCount > 0 ? (totalTimeUsed / answeredCount).toFixed(2) : 0;

  document.getElementById("result").innerHTML += `
    <p>⏱️ Rata-rata waktu: ${avgTime} detik</p>
  `;

  if (ws.readyState === WebSocket.OPEN) {
    ws.send(
      JSON.stringify({
        type: "finish",
        name: username,
        score: score,
        correct: correctCount,
        time: avgTime,
        room: roomCode,
        game: "quiz",
      }),
    );
  } else {
    console.log("❌ WS BELUM CONNECT");
  }
  console.log(score + " " + username);
}
async function resetLeaderboard() {
  showConfirmModal(
    "Yakin mau reset leaderboard? Data akan hilang!",
    async () => {
      await fetch("/reset-leaderboard");
      showLeaderboard();
      showToast("Leaderboard direset 🔥", "success");
    },
  );
}
function showConfirmModal(text, onConfirm) {
  const modal = document.getElementById("confirmModal");
  const confirmText = document.getElementById("confirmText");
  const okBtn = document.getElementById("okBtn");
  const cancelBtn = document.getElementById("cancelBtn");

  confirmText.innerText = text;

  modal.classList.remove("hidden");

  // clear event biar gak numpuk
  okBtn.onclick = () => {
    modal.classList.add("hidden");
    onConfirm();
  };

  cancelBtn.onclick = () => {
    modal.classList.add("hidden");
  };
}
// ================= UI =================
function toggleMusic() {
  const bgm = document.getElementById("bgm");
  if (!bgm) return;

  bgm.volume = 0.4;

  if (bgm.paused) bgm.play().catch(() => {});
  else bgm.pause();
}

function goHome() {
  document.getElementById("result").classList.add("hidden");
  document.getElementById("home").classList.remove("hidden");
}
function showToast(message, type = "info") {
  const toast = document.getElementById("toast");

  toast.innerText = message;

  // warna berdasarkan type
  if (type === "success") {
    toast.style.borderLeft = "4px solid #22c55e";
  } else if (type === "error") {
    toast.style.borderLeft = "4px solid #ef4444";
  } else {
    toast.style.borderLeft = "4px solid #3b82f6";
  }

  toast.classList.remove("hidden");
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
    toast.classList.add("hidden");
  }, 2000);
}
