const canvas = document.getElementById("drawingCanvas");
const context = canvas.getContext("2d");
const colorInput = document.getElementById("brushColor");
const sizeInput = document.getElementById("brushSize");
const sizeValue = document.getElementById("sizeValue");
const undoButton = document.getElementById("undoButton");
const eraserButton = document.getElementById("eraserButton");
const clearButton = document.getElementById("clearButton");
const addButton = document.getElementById("addButton");
const bubbleToggle = document.getElementById("bubbleToggle");
const bubbleLayer = document.getElementById("bubbleLayer");
const creatureLayer = document.getElementById("creatureLayer");
const reefEmpty = document.getElementById("reefEmpty");
const reefCount = document.getElementById("reefCount");
const canvasHint = document.getElementById("canvasHint");
const promptText = document.getElementById("promptText");
const nextPromptButton = document.getElementById("nextPromptButton");

const prompts = [
  "Rainbow – Draw something using every color of the rainbow.",
  "One-Line Drawing – Draw something without lifting your brush or stopping.",
  "Ocean Mammal – Draw an ocean mammal.",
  "Colorful Creation – Use more than 4 different colors.",
  "Under the Sea – Draw something that lives deep underwater.",
  "Tiny Sea Life – Draw the smallest ocean creature you can think of.",
  "Only Blue – Draw something using different shades of blue.",
  "Sandy Surprise – Draw something you might find on the ocean floor.",
  "No Lifting – Draw an ocean creature using only connected lines.",
  "Color Limit – Draw something using only 2 colors.",
  "Ocean Predator – Draw a creature that hunts other sea animals.",
  "Something Silly – Draw a sea creature with a funny expression.",
  "Ocean Pattern – Draw something using dots, stripes, or repeating patterns.",
  "Jellyfish Jam – Draw a jellyfish using at least 3 colors.",
  "Ocean Friends – Draw two or more sea creatures together.",
  "Make It Glow – Draw something that glows underwater.",
  "Your Imagination – Invent your own sea creature!"
];

let currentPromptIndex = -1;
let drawing = false;
let erasing = false;
let strokes = [];
let currentStroke = null;
let creatures = 0;
const swimmingCreatures = [];
let lastSwimFrame = 0;
let bubblesOn = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resizeCanvas() {
  const saved = document.createElement("canvas");
  saved.width = canvas.width;
  saved.height = canvas.height;
  saved.getContext("2d").drawImage(canvas, 0, 0);

  const bounds = canvas.getBoundingClientRect();
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  if (saved.width && saved.height) {
    context.drawImage(saved, 0, 0, saved.width, saved.height, 0, 0, bounds.width, bounds.height);
  }
  redraw();
}

function redraw() {
  const bounds = canvas.getBoundingClientRect();
  context.clearRect(0, 0, bounds.width, bounds.height);
  for (const stroke of strokes) drawStroke(stroke);
  if (currentStroke) drawStroke(currentStroke);
}

function drawStroke(stroke) {
  if (!stroke.points.length) return;
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = stroke.size;
  context.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;

  if (stroke.points.length === 1) {
    const point = stroke.points[0];
    context.beginPath();
    context.arc(point.x, point.y, stroke.size / 2, 0, Math.PI * 2);
    context.fill();
  } else {
    context.beginPath();
    context.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let index = 1; index < stroke.points.length; index++) {
      context.lineTo(stroke.points[index].x, stroke.points[index].y);
    }
    context.stroke();
  }
  context.restore();
}

function getPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

canvas.addEventListener("pointerdown", event => {
  drawing = true;
  canvas.setPointerCapture(event.pointerId);
  currentStroke = {
    color: colorInput.value,
    size: Number(sizeInput.value),
    erase: erasing,
    points: [getPoint(event)]
  };
  redraw();
});

canvas.addEventListener("pointermove", event => {
  if (!drawing || !currentStroke) return;
  currentStroke.points.push(getPoint(event));
  redraw();
});

function finishStroke() {
  if (!drawing || !currentStroke) return;
  drawing = false;
  strokes.push(currentStroke);
  currentStroke = null;
  redraw();
}

canvas.addEventListener("pointerup", finishStroke);
canvas.addEventListener("pointercancel", finishStroke);
canvas.addEventListener("lostpointercapture", finishStroke);

function showNextPrompt() {
  let nextIndex = currentPromptIndex;
  while (prompts.length > 1 && nextIndex === currentPromptIndex) {
    nextIndex = Math.floor(Math.random() * prompts.length);
  }
  currentPromptIndex = nextIndex;
  promptText.textContent = prompts[currentPromptIndex];
}

nextPromptButton.addEventListener("click", showNextPrompt);

sizeInput.addEventListener("input", () => {
  sizeValue.value = sizeInput.value;
  sizeValue.textContent = sizeInput.value;
});

undoButton.addEventListener("click", () => {
  if (strokes.length) {
    strokes.pop();
    redraw();
    canvasHint.textContent = "Last drawing action undone.";
  }
});

eraserButton.addEventListener("click", () => {
  erasing = !erasing;
  eraserButton.setAttribute("aria-pressed", String(erasing));
  eraserButton.textContent = erasing ? "Eraser On" : "Eraser";
  canvas.style.cursor = erasing ? "cell" : "crosshair";
});

clearButton.addEventListener("click", () => {
  strokes = [];
  currentStroke = null;
  redraw();
  canvasHint.textContent = "The drawing area is clear. Start a new creature!";
});

addButton.addEventListener("click", () => {
  if (!strokes.length && !currentStroke) {
    canvasHint.textContent = "Draw something first, then add it to your reef.";
    return;
  }

  const drawingImage = document.createElement("canvas");
  drawingImage.width = canvas.width;
  drawingImage.height = canvas.height;
  const drawingContext = drawingImage.getContext("2d");
  drawingContext.drawImage(canvas, 0, 0);

  const creature = document.createElement("img");
  creature.className = "reef-creature";
  creature.src = drawingImage.toDataURL("image/png");
  creature.alt = "A sea creature drawn and added to the reef";
  creature.draggable = false;

  creatureLayer.appendChild(creature);
  const layerWidth = creatureLayer.clientWidth;
  const layerHeight = creatureLayer.clientHeight;
  const creatureWidth = creature.offsetWidth;
  const creatureHeight = creatureWidth * (canvas.height / canvas.width);
  const x = creatureWidth + Math.random() * Math.max(0, layerWidth - creatureWidth * 2);
  const y = creatureHeight + Math.random() * Math.max(0, layerHeight - creatureHeight * 2);
  const angle = Math.random() * Math.PI * 2;
  const speed = 22 + Math.random() * 22;

  creature.style.left = `${x}px`;
  creature.style.top = `${y}px`;
  creature.style.transform = `rotate(${Math.random() * 24 - 12}deg)`;
  swimmingCreatures.push({
    element: creature,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    width: creatureWidth,
    height: creatureHeight,
    turnIn: 1 + Math.random() * 2.5
  });

  creatures++;
  reefEmpty.classList.add("is-hidden");
  reefCount.textContent = `${creatures} ${creatures === 1 ? "creature" : "creatures"} in your reef`;
  canvasHint.textContent = "Your creature has joined the reef! You can draw another one.";
  strokes = [];
  currentStroke = null;
  redraw();
});


function swimCreatures(timestamp) {
  if (!lastSwimFrame) lastSwimFrame = timestamp;
  const delta = Math.min((timestamp - lastSwimFrame) / 1000, 0.04);
  lastSwimFrame = timestamp;
  const boundsWidth = creatureLayer.clientWidth;
  const boundsHeight = creatureLayer.clientHeight;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion) {
    for (const swimmer of swimmingCreatures) {
      swimmer.turnIn -= delta;
      if (swimmer.turnIn <= 0) {
        const speed = 22 + Math.random() * 22;
        const currentAngle = Math.atan2(swimmer.vy, swimmer.vx) + (Math.random() - 0.5) * 1.5;
        swimmer.vx = Math.cos(currentAngle) * speed;
        swimmer.vy = Math.sin(currentAngle) * speed;
        swimmer.turnIn = 1 + Math.random() * 2.5;
      }

      swimmer.x += swimmer.vx * delta;
      swimmer.y += swimmer.vy * delta;
      const maxX = Math.max(0, boundsWidth - swimmer.width);
      const maxY = Math.max(0, boundsHeight - swimmer.height);

      if (swimmer.x <= 0 || swimmer.x >= maxX) {
        swimmer.x = Math.max(0, Math.min(maxX, swimmer.x));
        swimmer.vx *= -1;
      }
      if (swimmer.y <= 0 || swimmer.y >= maxY) {
        swimmer.y = Math.max(0, Math.min(maxY, swimmer.y));
        swimmer.vy *= -1;
      }

      const direction = Math.atan2(swimmer.vy, swimmer.vx) * 180 / Math.PI;
      swimmer.element.style.left = `${swimmer.x}px`;
      swimmer.element.style.top = `${swimmer.y}px`;
      swimmer.element.style.transform = `rotate(${Math.max(-18, Math.min(18, direction * 0.18))}deg)`;
    }
  }

  requestAnimationFrame(swimCreatures);
}

function makeBubbles() {
  for (let index = 0; index < 30; index++) {
    const bubble = document.createElement("span");
    bubble.className = "bubble";
    bubble.style.left = `${Math.random() * 100}%`;
    bubble.style.setProperty("--bubble-size", `${9 + Math.random() * 19}px`);
    bubble.style.setProperty("--bubble-time", `${7 + Math.random() * 8}s`);
    bubble.style.setProperty("--bubble-delay", `${Math.random() * -15}s`);
    bubble.style.setProperty("--bubble-drift", `${Math.round(Math.random() * 110 - 55)}px`);
    bubbleLayer.appendChild(bubble);
  }
}

function setBubbleState(isOn) {
  bubblesOn = isOn;
  bubbleLayer.classList.toggle("is-off", !bubblesOn);
  bubbleToggle.textContent = bubblesOn ? "Bubbles: On" : "Bubbles: Off";
  bubbleToggle.setAttribute("aria-pressed", String(bubblesOn));
}

bubbleToggle.addEventListener("click", () => setBubbleState(!bubblesOn));

makeBubbles();
requestAnimationFrame(swimCreatures);
setBubbleState(bubblesOn);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
