async function loadLeaderboard(sort = "wins") {
const target = document.getElementById("leaderboard-table");
if (!target) return;
target.textContent = "Loading...";
try {
const response = await fetch("api/leaderboard.php?sort=" + encodeURIComponent(sort), {
credentials: "same-origin"
});
const data = await response.json();
if (!response.ok || !data.ok) throw new Error(data.error || "Could not load leaderboard.");
target.innerHTML = "";
const table = document.createElement("table");
table.innerHTML = "<thead><tr><th>Player</th><th>Wins</th><th>Matches</th><th>Rating</th><th>Best time</th></tr></thead>";
const body = document.createElement("tbody");
data.players.forEach(player => {
const row = document.createElement("tr");
[player.username, player.matches_won, player.matches_played, player.rating,
player.best_seconds == null ? "-" : player.best_seconds + " sec"].forEach(value => {
const cell = document.createElement("td");
cell.textContent = value;
row.appendChild(cell);
});
body.appendChild(row);
});
table.appendChild(body);
target.appendChild(table);
} catch (error) {
target.textContent = error.message;
}
}
document.getElementById("sort-wins")?.addEventListener("click", () => loadLeaderboard("wins"));
document.getElementById("sort-time")?.addEventListener("click", () => loadLeaderboard("time"));
document.getElementById("sort-rating")?.addEventListener("click", () => loadLeaderboard("rating"));
loadLeaderboard();