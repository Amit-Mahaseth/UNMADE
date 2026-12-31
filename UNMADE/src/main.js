import { Machine } from "./machine.js";
import { words, palettes } from "./palette.js";

const canvas = document.querySelector("#stage");
const machine = new Machine(canvas);
const modeNames = ["ORBIT", "DRIFT", "SHARD", "VORTEX", "WEAVE"];
const modeButtons = [...document.querySelectorAll(".mode-btn")];
const wordSelect = document.querySelector("#word-select");
const currentWord = document.querySelector("#current-word");
const status = document.querySelector("#status");
const energy = document.querySelector("#energy");
const energyOutput = document.querySelector("#energy-output");
const pauseButton = document.querySelector("#pause-btn");
const toast = document.querySelector("#toast");
const dialog = document.querySelector("#help-dialog");
const ideaState = document.querySelector("#idea-state");
const ideaNote = document.querySelector("#idea-note");
const ideaNotes = [
  "The idea is still asking to become something.",
  "A loose possibility is moving away from certainty.",
  "The old shape is breaking so another can appear.",
  "The idea has collapsed inward. Keep searching.",
  "Separate thoughts are finding a shared thread."
];

words.forEach((word, index) => {
  const option = document.createElement("option");
  option.value = index;
  option.textContent = word;
  wordSelect.append(option);
});

Object.entries(palettes).forEach(([key, palette]) => {
  const button = document.createElement("button");
  button.className = "swatch";
  button.dataset.palette = key;
  button.title = palette.name;
  button.setAttribute("aria-label", `Use ${palette.name} palette`);
  button.style.setProperty("--swatch-a", palette.accent);
  button.style.setProperty("--swatch-b", palette.paper);
  button.addEventListener("click", () => {
    machine.setPalette(key);
    document.querySelectorAll(".swatch").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    showToast(`${palette.name.toUpperCase()} PALETTE`);
  });
  document.querySelector("#palette-options").append(button);
});
document.querySelector(".swatch").classList.add("active");

function syncMode() {
  modeButtons.forEach((button, index) => button.classList.toggle("active", index === machine.mode));
  status.textContent = `LIVE / ${modeNames[machine.mode]}`;
  ideaState.textContent = [
    "QUESTIONING / OPEN", "DRIFTING / UNRESOLVED", "BREAKING / RECOMBINING",
    "COLLAPSING / SEARCHING", "WEAVING / CONNECTING"
  ][machine.mode];
  ideaNote.textContent = ideaNotes[machine.mode];
}

function syncWord() {
  currentWord.textContent = words[machine.wordIndex];
  wordSelect.value = machine.wordIndex;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1800);
}

modeButtons.forEach(button => button.addEventListener("click", () => {
  machine.setMode(Number(button.dataset.mode));
  syncMode();
  showToast(`${modeNames[machine.mode]} MODE`);
}));

document.querySelector("#next-word").addEventListener("click", () => {
  machine.nextWord();
  syncWord();
});
wordSelect.addEventListener("change", () => {
  machine.setWord(Number(wordSelect.value));
  syncWord();
});

energy.addEventListener("input", () => {
  const value = Number(energy.value);
  machine.setEnergy(value / 100);
  energyOutput.textContent = `${value}%`;
});

pauseButton.addEventListener("click", () => {
  machine.togglePause();
  pauseButton.innerHTML = machine.paused ? "<span>▶</span> RESUME" : "<span>Ⅱ</span> PAUSE";
  status.textContent = machine.paused ? "PAUSED" : `LIVE / ${modeNames[machine.mode]}`;
});

document.querySelector("#reset-btn").addEventListener("click", () => {
  machine.reset();
  syncMode();
  syncWord();
  showToast("SYSTEM REBUILT");
});

document.querySelector("#fullscreen-btn").addEventListener("click", async () => {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
  else await document.exitFullscreen();
});

document.querySelector("#save-btn").addEventListener("click", () => {
  machine.exportPng();
  showToast("ARTWORK SAVED");
});

document.querySelector("#help-btn").addEventListener("click", () => dialog.showModal());
document.querySelector("#close-help").addEventListener("click", () => dialog.close());
document.querySelector("#begin-btn").addEventListener("click", () => dialog.close());

canvas.addEventListener("pointerdown", event => machine.pointerDown(event));
window.addEventListener("pointermove", event => machine.pointerMove(event));
window.addEventListener("pointerleave", () => machine.pointer.active = false);
window.addEventListener("keydown", event => {
  machine.keyDown(event);
  syncMode();
  syncWord();
  if (event.code === "KeyP") {
    pauseButton.innerHTML = machine.paused ? "<span>▶</span> RESUME" : "<span>Ⅱ</span> PAUSE";
    status.textContent = machine.paused ? "PAUSED" : `LIVE / ${modeNames[machine.mode]}`;
  }
});
window.addEventListener("resize", () => machine.resize());

machine.start();
syncMode();
syncWord();
