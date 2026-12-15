const matchStatus = document.getElementById("match-status");
const matchBoard = document.getElementById("match-board");
const matchInfo = document.getElementById("match-info");
let currentMatchId = null;
let pollTimer = null;

async function api(url, options = {}) {
const response = await fetch(url, {
credentials: "same-origin",
headers: { "Content-Type": "application/json" },
 ...options
});
const data = await response.json();
if (!response.ok || !data.ok) throw new Error(data.error || "Request failed.");
return data;
}

async function findMatch() {
const settings = {
board_size: Number(document.getElementById("match-size").value),
image_mode: document.getElementById("match-mode").value,
competition: document.getElementById("competition-type").value
};
try {
const result = await api("api/match.php?action=join", {
method: "POST", body: JSON.stringify(settings)
});
currentMatchId = result.match_id;
matchStatus.textContent = result.status === "waiting"
? "Waiting for another player..."
: "Opponent found! Match started.";
if (pollTimer) clearInterval(pollTimer);
pollTimer = setInterval(refreshMatch, 1200);
refreshMatch();
} catch (error) {
matchStatus.textContent = error.message;
}
}

async function refreshMatch() {
if (!currentMatchId) return;
try {
const result = await api("api/match.php?action=status&id=" + currentMatchId);
const m = result.match;
matchStatus.textContent = m.status === "waiting" ? "Waiting for an opponent..."
: m.status === "finished" ? "Match finished."
: "Match in progress.";
matchInfo.textContent =
`${m.player_one} vs ${m.player_two || "Waiting"} | Moves: ${m.moves_one} - ${m.moves_two}`;
if (m.status === "finished" && pollTimer) clearInterval(pollTimer);
if (m.board && matchBoard) {
matchBoard.textContent = m.board.map(v => v === 0 ? " " : v).join(" | ");
}
} catch (error) {
matchStatus.textContent = error.message;
}
}

async function submitMatchMove(from, to, elapsedSeconds) {
if (!currentMatchId) return;
try {
await api("api/match_move.php", {
method: "POST",
body: JSON.stringify({
match_id: currentMatchId, from, to, elapsed: elapsedSeconds
})
});
await refreshMatch();
} catch (error) {
matchStatus.textContent = error.message;
}
}

document.getElementById("find-match")?.addEventListener("click", findMatch);