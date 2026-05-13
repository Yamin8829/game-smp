const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const fs = require("fs");
const path = require("path");
const app = express();
app.use(express.static("public"));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let rooms = {};

// 🔑 room code
function generateCode() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}
app.get("/api/words", (req, res) => {
  try {
    const filePath = path.join(__dirname, "data", "words.json");

    const file = fs.readFileSync(filePath, "utf-8");

    const data = JSON.parse(file);

    res.json(data);
  } catch (err) {
    console.log("❌ WORD ERROR:", err);

    res.status(500).json({
      error: "Gagal load words.json",
    });
  }
});
// 💾 SAVE LEADERBOARD GLOBAL
function saveLeaderboard(game, player) {
  const filePath = `public/leaderboard_${game}.json`;

  let data = [];

  try {
    const file = fs.readFileSync(filePath, "utf-8");

    if (file.trim() !== "") {
      data = JSON.parse(file);
    }
  } catch (err) {
    console.log("⚠️ File leaderboard baru dibuat");
    data = [];
  }

  // cek player sudah ada
  const existing = data.find((p) => p.name === player.name);

  if (existing) {
    // update jika score lebih tinggi
    if (player.score > existing.score) {
      Object.assign(existing, player);
    }
  } else {
    data.push(player);
  }

  // sort ranking
  data.sort((a, b) => b.score - a.score);

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");

  console.log(`💾 SAVE ${game}: OK`);
}

// 📡 broadcast room
function broadcast(room) {
  const data = {
    type: "update",
    players: room.players.map((p) => ({
      name: p.name,
      score: p.score,
    })),
  };

  room.players.forEach((p) => {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(JSON.stringify(data));
    }
  });
}

// ================= CONNECTION =================
wss.on("connection", (ws) => {
  console.log("🔌 CLIENT CONNECTED");

  ws.on("message", (msg) => {
    try {
      const data = JSON.parse(msg.toString());
      console.log("📩 MASUK:", data);

      // ================= CREATE ROOM =================
      if (data.type === "create_room") {
        const code = generateCode();

        rooms[code] = {
          players: [],
        };

        ws.room = code;

        ws.send(
          JSON.stringify({
            type: "room_created",
            code,
          }),
        );
      }

      // ================= JOIN =================
      if (data.type === "join") {
        const room = rooms[data.code];
        if (!room) return;

        const player = {
          name: data.name,
          score: 0,
          ws,
        };

        ws.room = data.code;
        room.players.push(player);

        console.log("👤 JOIN:", data.name);

        broadcast(room);
      }

      // ================= ANSWER =================
      if (data.type === "answer") {
        const room = rooms[ws.room];
        if (!room) return;

        const player = room.players.find((p) => p.ws === ws);
        if (!player) return;

        if (data.correct) {
          player.score += 10 + (data.time || 0);
        }

        broadcast(room);
      }

      // ================= FINISH =================

      if (data.type === "finish") {
        console.log("🏁 FINISH:", data);

        saveLeaderboard(data.game, {
          name: data.name,
          class: data.class,
          score: data.score,
          corect: data.correct,
          time: data.time,
          room: data.room,
          wordsFound: data.wordsFound,
          totalWords: data.totalWords,

          bonusTime: data.bonusTime,

          mode: data.mode,

          timeUsed: data.timeUsed,
        });
      }
    } catch (err) {
      console.log("❌ ERROR PARSE:", err);
    }
  });

  ws.on("close", () => {
    console.log("❌ CLIENT DISCONNECTED");

    for (const code in rooms) {
      rooms[code].players = rooms[code].players.filter((p) => p.ws !== ws);
    }
  });
});
app.get("/reset-leaderboard", (req, res) => {
  fs.writeFileSync("public/leaderboard.json", JSON.stringify([], null, 2));

  res.json({ success: true });
});

// ================= START =================
server.listen(8080, "0.0.0.0", () => {
  console.log("🚀 Server jalan di http://localhost:8080");
});
