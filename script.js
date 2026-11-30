const canvas = document.getElementById("portrait");
const ctx = canvas.getContext("2d", { alpha: false });

const imageInput = document.getElementById("imageInput");
const emptyState = document.getElementById("emptyState");
const dropZone = document.getElementById("dropZone");

const pixelInput = document.getElementById("pixelSize");
const asciiInput = document.getElementById("asciiSize");
const compareInput = document.getElementById("compareRange");

const asciiToggle = document.getElementById("asciiToggle");
const glowToggle = document.getElementById("glowToggle");
const scanToggle = document.getElementById("scanToggle");

const sampleCanvas = document.createElement("canvas");
const sampleCtx = sampleCanvas.getContext("2d", {
  willReadFrequently: true
});

const image = new Image();

let imageLoaded = false;
let isPlaying = true;
let selectedTheme = "cyber";
let elapsedTime = 0;
let lastTime = 0;
let lastFrameTime = 0;

const characters = " .,:;irsXA253hMHGS#9B&@";

const themes = {
  cyber: {
    glowA: [45,245,235],
    glowB: [255,70,190],
    tint: [0,0,0],
    mix: 0
  },
  sunset: {
    glowA: [255,185,80],
    glowB: [255,70,125],
    tint: [255,92,52],
    mix: 0.13
  },
  ocean: {
    glowA: [65,225,255],
    glowB: [55,100,255],
    tint: [25,110,205],
    mix: 0.14
  },
  violet: {
    glowA: [220,130,255],
    glowB: [105,75,255],
    tint: [145,65,220],
    mix: 0.14
  },
  mono: {
    glowA: [230,238,248],
    glowB: [130,145,165],
    tint: [125,135,150],
    mix: 0.62
  }
};

const particles = Array.from({length:75}, () => ({
  x: Math.random(),
  y: Math.random(),
  size: Math.random() * 2 + 0.4,
  speed: Math.random() * 0.00012 + 0.00004,
  phase: Math.random() * 6.28
}));

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (imageLoaded) {
    drawFrame(elapsedTime, true);
  } else {
    drawEmpty();
  }
}

window.addEventListener("resize", resizeCanvas);

function drawCover(targetCtx, width, height) {
  const scale = Math.max(
    width / image.width,
    height / image.height
  );

  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;

  targetCtx.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight
  );
}

function drawEmpty() {
  ctx.fillStyle = "#05080e";
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
}

function applyTheme(r, g, b, theme) {
  const amount = theme.mix;

  return [
    r * (1 - amount) + theme.tint[0] * amount,
    g * (1 - amount) + theme.tint[1] * amount,
    b * (1 - amount) + theme.tint[2] * amount
  ];
}

function drawEffect(targetCtx, width, height, time, scale = 1) {
  const pixel = Number(pixelInput.value) * scale;
  const density = Number(asciiInput.value);

  const cols = Math.max(1, Math.ceil(width / pixel));
  const rows = Math.max(1, Math.ceil(height / pixel));

  sampleCanvas.width = cols;
  sampleCanvas.height = rows;

  sampleCtx.clearRect(0, 0, cols, rows);
  drawCover(sampleCtx, cols, rows);

  const pixels = sampleCtx.getImageData(
    0, 0, cols, rows
  ).data;

  const theme = themes[selectedTheme];

  targetCtx.fillStyle = "#05070d";
  targetCtx.fillRect(0, 0, width, height);

  const scanY =
    (time * 0.045) % (height + 80 * scale) - 40 * scale;

  const fontSize = Math.max(5 * scale, pixel * 0.72 / density);

  targetCtx.textAlign = "center";
  targetCtx.textBaseline = "middle";
  targetCtx.font = `${fontSize}px monospace`;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const index = (y * cols + x) * 4;

      let r = pixels[index];
      let g = pixels[index + 1];
      let b = pixels[index + 2];

      const brightness =
        (r * 0.299 + g * 0.587 + b * 0.114) / 255;

      const wave = Math.sin(x * 0.18 + time * 0.0018) * 0.08;

      const scanBoost = scanToggle.checked
        ? Math.max(0, 1 - Math.abs(y * pixel - scanY) / (35 * scale)) * 0.45
        : 0;

      const boost = 1 + wave + scanBoost;

      [r, g, b] = applyTheme(
        Math.min(255, r * boost),
        Math.min(255, g * boost),
        Math.min(255, b * boost),
        theme
      );

      const px = x * pixel;
      const py = y * pixel;

      targetCtx.fillStyle =
        `rgb(${r|0},${g|0},${b|0})`;

      targetCtx.fillRect(
        px, py,
        pixel - 0.7 * scale,
        pixel - 0.7 * scale
      );

      if (
        asciiToggle.checked &&
        x % density === 0 &&
        y % density === 0
      ) {
        const charIndex = Math.min(
          characters.length - 1,
          Math.floor(brightness * (characters.length - 1))
        );

        const char = characters[charIndex];

        if (char !== " ") {
          targetCtx.fillStyle =
            `rgba(${Math.min(255,r+18)|0},${Math.min(255,g+22)|0},${Math.min(255,b+25)|0},0.84)`;

          targetCtx.fillText(
            char,
            px + pixel / 2,
            py + pixel / 2
          );
        }
      }
    }
  }

  if (glowToggle.checked) {
    const gradient = targetCtx.createLinearGradient(
      0, 0, width, height
    );

    gradient.addColorStop(
      0,
      `rgba(${theme.glowA.join(",")},0.10)`
    );

    gradient.addColorStop(
      0.5,
      `rgba(${theme.glowB.join(",")},0.025)`
    );

    gradient.addColorStop(
      1,
      `rgba(${theme.glowA.join(",")},0.10)`
    );

    targetCtx.fillStyle = gradient;
    targetCtx.fillRect(0, 0, width, height);
  }

  targetCtx.save();
  targetCtx.globalCompositeOperation = "screen";

  for (const p of particles) {
    const x =
      (p.x * width +
      Math.sin(time * p.speed * 8 + p.phase) * 12 * scale +
      width) % width;

    const y =
      ((p.y * height - time * p.speed * 30 * scale) % height + height) % height;

    targetCtx.fillStyle =
      `rgba(${theme.glowA.join(",")},0.2)`;

    targetCtx.fillRect(
      x, y,
      p.size * scale,
      p.size * scale
    );
  }

  targetCtx.restore();

  if (scanToggle.checked) {
    targetCtx.fillStyle = "rgba(255,255,255,0.055)";

    for (let y = 0; y < height; y += 4 * scale) {
      targetCtx.fillRect(0, y, width, scale);
    }
  }
}

function drawFrame(time, force = false) {
  if (!imageLoaded) {
    drawEmpty();
    return;
  }

  if (!isPlaying && !force) time = elapsedTime;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const split = Number(compareInput.value) / 100;

  ctx.save();

  const dpr = canvas.width / width;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#05080e";
  ctx.fillRect(0, 0, width, height);

  // Original image
  drawCover(ctx, width, height);

  // Pixel and ASCII effect
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width * split, height);
  ctx.clip();

  drawEffect(ctx, width, height, time);

  ctx.restore();

  // Comparison divider
  if (split > 0 && split < 1) {
    const x = width * split;

    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 1, 0, 2, height);

    ctx.beginPath();
    ctx.arc(x, height / 2, 15, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }

  ctx.restore();
}

function loadImageFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    alert("Please choose a valid image.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    image.onload = () => {
      imageLoaded = true;
      emptyState.classList.add("hidden");

      elapsedTime = performance.now();
      drawFrame(elapsedTime, true);
    };

    image.src = reader.result;
  };

  reader.readAsDataURL(file);
}

// File upload
imageInput.addEventListener("change", event => {
  const file = event.target.files[0];

  if (file) loadImageFile(file);

  event.target.value = "";
});

// Drag and drop
["dragenter", "dragover"].forEach(type => {
  dropZone.addEventListener(type, event => {
    event.preventDefault();
    dropZone.classList.add("dragging");
  });
});

["dragleave", "drop"].forEach(type => {
  dropZone.addEventListener(type, event => {
    event.preventDefault();
    dropZone.classList.remove("dragging");
  });
});

dropZone.addEventListener("drop", event => {
  const file = event.dataTransfer.files[0];

  if (file) loadImageFile(file);
});

// Pixel size
pixelInput.addEventListener("input", event => {
  document.getElementById("pixelValue").textContent =
    `${event.target.value} px`;

  if (!isPlaying) drawFrame(elapsedTime, true);
});

// ASCII density
asciiInput.addEventListener("input", event => {
  document.getElementById("asciiValue").textContent =
    `${event.target.value}×`;

  if (!isPlaying) drawFrame(elapsedTime, true);
});

// Before and after
compareInput.addEventListener("input", () => {
  document.getElementById("compareValue").textContent =
    `${compareInput.value}%`;

  if (!isPlaying) drawFrame(elapsedTime, true);
});

// Colour themes
document.getElementById("themes").addEventListener("click", event => {
  const button = event.target.closest("[data-theme]");

  if (!button) return;

  selectedTheme = button.dataset.theme;

  document.querySelectorAll(".theme-chip").forEach(chip => {
    chip.classList.toggle("active", chip === button);
  });

  if (!isPlaying) drawFrame(elapsedTime, true);
});

// Effect toggles
[asciiToggle, glowToggle, scanToggle].forEach(input => {
  input.addEventListener("change", () => {
    if (!isPlaying) drawFrame(elapsedTime, true);
  });
});

// Play / Pause
document.getElementById("playButton").addEventListener("click", event => {
  isPlaying = !isPlaying;

  event.target.textContent = isPlaying ? "Ⅱ Pause" : "▶ Play";

  if (isPlaying) {
    lastFrameTime = performance.now();
  } else {
    drawFrame(elapsedTime, true);
  }
});

// Reset
document.getElementById("resetButton").addEventListener("click", () => {
  pixelInput.value = 8;
  asciiInput.value = 1;
  compareInput.value = 100;

  document.getElementById("pixelValue").textContent = "8 px";
  document.getElementById("asciiValue").textContent = "1×";
  document.getElementById("compareValue").textContent = "100%";

  asciiToggle.checked = true;
  glowToggle.checked = true;
  scanToggle.checked = true;

  selectedTheme = "cyber";

  document.querySelectorAll(".theme-chip").forEach(chip => {
    chip.classList.toggle(
      "active",
      chip.dataset.theme === "cyber"
    );
  });

  isPlaying = true;
  document.getElementById("playButton").textContent = "Ⅱ Pause";

  elapsedTime = performance.now();

  if (imageLoaded) drawFrame(elapsedTime, true);
});

// HD PNG Download
document.getElementById("downloadButton").addEventListener("click", () => {
  if (!imageLoaded) {
    alert("Choose a photo first.");
    return;
  }

  const scale = 3;
  const exportCanvas = document.createElement("canvas");

  const width = canvas.clientWidth * scale;
  const height = canvas.clientHeight * scale;

  exportCanvas.width = width;
  exportCanvas.height = height;

  const exportCtx = exportCanvas.getContext("2d");
  const split = Number(compareInput.value) / 100;

  exportCtx.fillStyle = "#05080e";
  exportCtx.fillRect(0, 0, width, height);

  const imageScale = Math.max(
    width / image.width,
    height / image.height
  );

  const drawWidth = image.width * imageScale;
  const drawHeight = image.height * imageScale;

  exportCtx.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight
  );

  exportCtx.save();
  exportCtx.beginPath();
  exportCtx.rect(0, 0, width * split, height);
  exportCtx.clip();

  drawEffect(exportCtx, width, height, elapsedTime, scale);

  exportCtx.restore();

  const link = document.createElement("a");
  link.download = "pixel-ascii-portrait-hd.png";
  link.href = exportCanvas.toDataURL("image/png");
  link.click();
});

// Animation loop
function animate(now) {
  if (isPlaying && imageLoaded) {
    if (!lastFrameTime) lastFrameTime = now;

    elapsedTime += Math.min(now - lastFrameTime, 50);
    lastFrameTime = now;

    if (now - lastTime > 28) {
      drawFrame(elapsedTime);
      lastTime = now;
    }
  } else {
    lastFrameTime = now;
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
resizeCanvas();