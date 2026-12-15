async function featureRequest(method = "GET", data = {}) {
const response = await fetch("api/features.php", {
method: method,
credentials: "same-origin",
headers: { "Content-Type": "application/json" },
body: method === "GET" ? undefined : JSON.stringify(data)
});
const result = await response.json();
if (!response.ok || !result.ok) throw new Error(result.error || "Could not load game features.");
return result;
}

async function loadFeatures() {
try {
const data = await featureRequest();
const rewards = document.getElementById("gift-list");
const powerups = document.getElementById("powerup-count");
const story = document.getElementById("story-progress");
if (rewards) rewards.textContent = data.rewards.length ? data.rewards.map(function (gift) { return gift.reward_name; }).join(", ") : "No gifts earned yet.";
if (powerups) powerups.textContent = "Hints: " + data.powerups.hints_left + " | Shuffles: " + data.powerups.shuffle_left;
if (story) story.textContent = "Chapter " + data.story.chapter + " of 5";
const chapters = [
"The North Pole lights begin to fade. You have been invited to help Santa prepare for Christmas.",
"You found the first missing gift. The reindeer are ready to help you search the snowy village.",
"The workshop is covered in snow. Solve another puzzle to help the elves repair the gift machine.",
"The final sleigh route is blocked. Your puzzle skills help clear the way for Santa.",
"The gifts are delivered and Christmas is saved. Thank you for helping the North Pole!"
];
const storyText = document.getElementById("story-text");
if (storyText) storyText.textContent = chapters[Math.min(Number(data.story.chapter) - 1, 4)];
if (data.preferences && data.preferences.theme) {
let theme = data.preferences.theme;
if (theme === "auto") {
const hour = new Date().getHours();
theme = hour >= 18 || hour < 6 ? "night" : "day";
}
document.body.dataset.theme = theme;
const themeSelect = document.getElementById("theme-select");
if (themeSelect) themeSelect.value = data.preferences.theme;
}
} catch (error) {
const status = document.getElementById("feature-message");
if (status) status.textContent = error.message;
}
}

async function usePowerup(type) {
const status = document.getElementById("feature-message");
try {
const result = await featureRequest("POST", { action: "powerup", type: type });
if (type === "hint") {
const board = document.getElementById("puzzle-board");
const tiles = Array.from(board.querySelectorAll("button"));
const empty = tiles.findIndex(function (tile) { return tile.classList.contains("empty"); });
const size = Number(document.getElementById("board-size").value);
const choices = [empty - size, empty + size, empty - 1, empty + 1].filter(function (index) {
if (index < 0 || index >= tiles.length) return false;
const sameRow = Math.floor(index / size) === Math.floor(empty / size);
const sameColumn = index % size === empty % size;
return (sameRow && Math.abs(index - empty) === 1) || (sameColumn && Math.abs(index - empty) === size);
});
if (choices.length) {
const tile = tiles[choices[0]];
tile.classList.add("hint-tile");
setTimeout(function () { tile.classList.remove("hint-tile"); }, 1800);
}
status.textContent = "Hint used! A movable tile is highlighted.";
} else {
document.getElementById("shuffle-button").click();
status.textContent = "Shuffle power-up used!";
}
loadFeatures();
} catch (error) {
status.textContent = error.message;
}
}

document.getElementById("hint-button")?.addEventListener("click", function () { usePowerup("hint"); });
document.getElementById("power-shuffle-button")?.addEventListener("click", function () { usePowerup("shuffle"); });
document.getElementById("theme-select")?.addEventListener("change", async function (event) {
try {
await featureRequest("POST", { action: "theme", theme: event.target.value });
document.body.dataset.theme = event.target.value;
} catch (error) {
document.getElementById("feature-message").textContent = error.message;
}
});
loadFeatures();


let holidayAudio = null;
let holidayTimer = null;
let holidayNote = 0;
const holidayNotes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 783.99, 698.46];

function playHolidayMusic() {
if (holidayTimer) return;
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
if (!AudioContextClass) {
document.getElementById("feature-message").textContent = "Audio is not supported in this browser.";
return;
}
holidayAudio = new AudioContextClass();
function playNote() {
const oscillator = holidayAudio.createOscillator();
const volume = holidayAudio.createGain();
oscillator.frequency.value = holidayNotes[holidayNote % holidayNotes.length];
oscillator.type = "sine";
volume.gain.setValueAtTime(0.08, holidayAudio.currentTime);
volume.gain.exponentialRampToValueAtTime(0.001, holidayAudio.currentTime + 0.28);
oscillator.connect(volume);
volume.connect(holidayAudio.destination);
oscillator.start();
oscillator.stop(holidayAudio.currentTime + 0.3);
holidayNote++;
}
playNote();
holidayTimer = setInterval(playNote, 350);
document.getElementById("feature-message").textContent = "Holiday music is playing.";
}

function stopHolidayMusic() {
if (holidayTimer) clearInterval(holidayTimer);
holidayTimer = null;
if (holidayAudio) holidayAudio.close();
holidayAudio = null;
document.getElementById("feature-message").textContent = "Holiday music stopped.";
}

document.getElementById("sound-button")?.addEventListener("click", playHolidayMusic);
document.getElementById("stop-sound-button")?.addEventListener("click", stopHolidayMusic);

const gameMessage = document.getElementById("game-message");
if (gameMessage && window.MutationObserver) {
const messageObserver = new MutationObserver(function () {
if (gameMessage.textContent.toLowerCase().includes("solved")) {
gameMessage.classList.add("victory-message");
document.body.dataset.theme = "festive";
featureRequest("POST", { action: "theme", theme: "festive" }).catch(function () {});
setTimeout(function () { gameMessage.classList.remove("victory-message"); }, 2500);
}
});
messageObserver.observe(gameMessage, { childList: true, characterData: true, subtree: true });
}


let sessionStarted = false;
async function startTrackedSession() {
if (sessionStarted) return;
sessionStarted = true;
try {
await fetch("api/session.php", {
method: "POST", credentials: "same-origin",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ action: "start", board_size: Number(document.getElementById("board-size").value), image_mode: document.getElementById("image-mode").value })
});
} catch (error) {
console.log("Session tracking unavailable.");
}
}

document.getElementById("puzzle-board")?.addEventListener("click", startTrackedSession);
document.getElementById("shuffle-button")?.addEventListener("click", abandonTrackedSession);
document.getElementById("puzzle-board")?.addEventListener("keydown", startTrackedSession);
function abandonTrackedSession() {
if (sessionStarted && navigator.sendBeacon) {
const data = new Blob([JSON.stringify({ action: "abandon" })], { type: "application/json" });
navigator.sendBeacon("api/session.php", data);
}
sessionStarted = false;
}

window.addEventListener("beforeunload", abandonTrackedSession);
document.getElementById("board-size")?.addEventListener("change", abandonTrackedSession);
document.getElementById("image-mode")?.addEventListener("change", abandonTrackedSession);


const moveCounter = document.getElementById("moves");
const timerCounter = document.getElementById("timer");
let lastTrackedMoves = "";
if (moveCounter && window.MutationObserver) {
const moveObserver = new MutationObserver(function () {
if (!sessionStarted || moveCounter.textContent === lastTrackedMoves) return;
lastTrackedMoves = moveCounter.textContent;
const parts = timerCounter.textContent.split(":");
const elapsed = Number(parts[0]) * 60 + Number(parts[1]);
fetch("api/session.php", {
method: "POST", credentials: "same-origin",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ action: "update", moves: Number(moveCounter.textContent), time_seconds: elapsed })
}).catch(function () {});
});
moveObserver.observe(moveCounter, { childList: true, characterData: true, subtree: true });
}