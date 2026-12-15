const matchStatus = document.getElementById("match-status");
const matchBoard = document.getElementById("match-board");
const matchInfo = document.getElementById("match-info");

let currentMatchId = null;
let pollTimer = null;

async function api(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json"
        },
        ...options
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not complete the request.");
    }

    return data;
}

async function findMatch() {
    matchStatus.textContent = "Searching for another player...";
    matchInfo.textContent = "";
    matchBoard.textContent = "";

    const settings = {
        board_size: Number(document.getElementById("match-size").value),
        image_mode: document.getElementById("match-mode").value,
        competition: document.getElementById("competition-type").value
    };

    try {
        const result = await api("api/match.php?action=join", {
            method: "POST",
            body: JSON.stringify(settings)
        });

        currentMatchId = result.match_id;

        if (pollTimer) {
            clearInterval(pollTimer);
        }

        matchStatus.textContent =
            result.status === "waiting"
                ? "Waiting for another player..."
                : "Opponent found! Match started.";

        await refreshMatch();

        pollTimer = setInterval(refreshMatch, 1200);

    } catch (error) {
        matchStatus.textContent = "Multiplayer error: " + error.message;
    }
}

async function refreshMatch() {
    if (!currentMatchId) return;

    try {
        const result = await api(
            "api/match.php?action=status&id=" + currentMatchId
        );

        const match = result.match;

        matchStatus.textContent =
            match.status === "waiting"
                ? "Waiting for an opponent..."
                : match.status === "finished"
                    ? "Match finished."
                    : "Match in progress.";

        matchInfo.textContent =
            `${match.player_one} vs ${match.player_two || "Waiting"}`;

        if (match.board && matchBoard) {
            matchBoard.textContent =
                match.board.map(value => value === 0 ? "Empty" : value).join(" | ");
        }

        if (match.status === "finished" && pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }

    } catch (error) {
        matchStatus.textContent = "Multiplayer error: " + error.message;

        if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }
    }
}

document.getElementById("find-match").addEventListener("click", findMatch);