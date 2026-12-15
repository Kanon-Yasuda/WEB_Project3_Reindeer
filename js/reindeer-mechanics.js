const puzzleBoard = document.getElementById("puzzle-board");

function getEmptyTile() {
const tiles = Array.from(puzzleBoard.querySelectorAll("button"));
return { tiles: tiles, empty: tiles.findIndex(function (tile) { return tile.classList.contains("empty"); }) };
}

function getMoves() {
const boardSize = Number(document.getElementById("board-size").value);
const state = getEmptyTile();
const empty = state.empty;
const row = Math.floor(empty / boardSize);
const column = empty % boardSize;
const moves = [];
if (row > 0) moves.push("ArrowUp");
if (row < boardSize - 1) moves.push("ArrowDown");
if (column > 0) moves.push("ArrowLeft");
if (column < boardSize - 1) moves.push("ArrowRight");
return moves;
}

function sendPuzzleKey(key) {
document.dispatchEvent(new KeyboardEvent("keydown", { key: key, bubbles: true }));
}

function highlightMovableTiles() {
if (!puzzleBoard) return;
const state = getEmptyTile();
state.tiles.forEach(function (tile) { tile.classList.remove("movable-tile"); });
getMoves().forEach(function (key) {
const state = getEmptyTile();
const empty = state.empty;
const size = Number(document.getElementById("board-size").value);
let index = empty;
if (key === "ArrowUp") index -= size;
if (key === "ArrowDown") index += size;
if (key === "ArrowLeft") index -= 1;
if (key === "ArrowRight") index += 1;
if (state.tiles[index]) state.tiles[index].classList.add("movable-tile");
});
}

function relayShuffle() {
const directions = getMoves();
if (!directions.length) return;
const horizontal = directions.filter(function (key) { return key === "ArrowLeft" || key === "ArrowRight"; });
const vertical = directions.filter(function (key) { return key === "ArrowUp" || key === "ArrowDown"; });
const options = horizontal.length ? horizontal : vertical;
const direction = options[Math.floor(Math.random() * options.length)];
let count = 0;
for (let i = 0; i < 4; i++) {
if (!getMoves().includes(direction)) break;
sendPuzzleKey(direction);
count++;
}
document.getElementById("game-message").textContent = "Relay shuffle moved " + count + " tiles in a row or column.";
highlightMovableTiles();
}

function chainReaction() {
let count = 0;
for (let i = 0; i < 3; i++) {
const moves = getMoves();
if (!moves.length) break;
const direction = moves[Math.floor(Math.random() * moves.length)];
sendPuzzleKey(direction);
count++;
}
document.getElementById("game-message").textContent = "Chain reaction completed " + count + " legal moves.";
highlightMovableTiles();
}

document.getElementById("relay-button")?.addEventListener("click", relayShuffle);
document.getElementById("chain-button")?.addEventListener("click", chainReaction);

if (puzzleBoard && window.MutationObserver) {
const boardObserver = new MutationObserver(highlightMovableTiles);
boardObserver.observe(puzzleBoard, { childList: true, subtree: true });
}
document.getElementById("board-size")?.addEventListener("change", highlightMovableTiles);
highlightMovableTiles();