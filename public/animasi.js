// ======================================
// 🌌 GALAXY BACKGROUND ANIMATION
// ======================================

const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");

let width;
let height;

function resizeCanvas() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// ======================================
// ✨ STARS
// ======================================

const stars = [];

for (let i = 0; i < 220; i++) {
  stars.push({
    x: Math.random() * width,
    y: Math.random() * height,

    radius: Math.random() * 2.2,

    speed: Math.random() * 0.3 + 0.05,

    alpha: Math.random(),

    glow: Math.random() * 20 + 10,
  });
}

// ======================================
// 🪐 PLANETS
// ======================================

const planets = [
  {
    x: width * 0.2,
    y: height * 0.3,
    radius: 60,
    color: "#4fc3f7",
    glow: "#00ccff",
    speed: 0.08,
  },

  {
    x: width * 0.75,
    y: height * 0.7,
    radius: 90,
    color: "#ba68c8",
    glow: "#ff00ff",
    speed: -0.05,
  },

  {
    x: width * 0.5,
    y: height * 0.2,
    radius: 40,
    color: "#ffd54f",
    glow: "#ffcc00",
    speed: 0.12,
  },
];

// ======================================
// ☄️ SHOOTING STARS
// ======================================

const meteors = [];

function createMeteor() {
  meteors.push({
    x: Math.random() * width,
    y: -50,

    len: Math.random() * 100 + 80,

    speed: Math.random() * 12 + 8,

    size: Math.random() * 2 + 1,
  });
}

setInterval(createMeteor, 2000);

// ======================================
// 🌌 DRAW
// ======================================

function drawGalaxy() {
  // background fade
  ctx.fillStyle = "rgba(3, 5, 20, 0.25)";
  ctx.fillRect(0, 0, width, height);

  // ======================================
  // ✨ STARS
  // ======================================

  stars.forEach((s) => {
    s.y += s.speed;

    if (s.y > height) {
      s.y = 0;
      s.x = Math.random() * width;
    }

    ctx.beginPath();

    ctx.fillStyle = `rgba(255,255,255,${s.alpha})`;

    ctx.shadowBlur = s.glow;
    ctx.shadowColor = "#ffffff";

    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);

    ctx.fill();
  });

  // ======================================
  // 🪐 PLANETS
  // ======================================

  planets.forEach((p, index) => {
    p.x += p.speed;

    if (p.x > width + 120) p.x = -120;
    if (p.x < -120) p.x = width + 120;

    // glow
    ctx.beginPath();

    ctx.shadowBlur = 40;
    ctx.shadowColor = p.glow;

    const gradient = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.radius);

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.2, p.color);
    gradient.addColorStop(1, "#000000");

    ctx.fillStyle = gradient;

    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);

    ctx.fill();

    // cincin planet
    if (index === 1) {
      ctx.beginPath();

      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 4;

      ctx.ellipse(p.x, p.y, p.radius + 30, p.radius / 2, 0.4, 0, Math.PI * 2);

      ctx.stroke();
    }
  });

  // ======================================
  // ☄️ METEORS
  // ======================================

  meteors.forEach((m, index) => {
    m.x += m.speed;
    m.y += m.speed;

    ctx.beginPath();

    const gradient = ctx.createLinearGradient(
      m.x,
      m.y,
      m.x - m.len,
      m.y - m.len,
    );

    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");

    ctx.strokeStyle = gradient;

    ctx.lineWidth = m.size;

    ctx.shadowBlur = 20;
    ctx.shadowColor = "#ffffff";

    ctx.moveTo(m.x, m.y);

    ctx.lineTo(m.x - m.len, m.y - m.len);

    ctx.stroke();

    if (m.x > width || m.y > height) {
      meteors.splice(index, 1);
    }
  });

  requestAnimationFrame(drawGalaxy);
}

drawGalaxy();

// =========================
// 🖱️ GLOW IKUT MOUSE
// =========================
const glow = document.getElementById("mouseGlow");

document.addEventListener("mousemove", (e) => {
  glow.style.left = e.clientX + "px";
  glow.style.top = e.clientY + "px";
});
