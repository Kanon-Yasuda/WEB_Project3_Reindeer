const board = document.getElementById("puzzle-board");
const sizeSelect = document.getElementById("board-size");
const imageSelect = document.getElementById("image-mode");

const movesDisplay = document.getElementById("moves");
const timerDisplay = document.getElementById("timer");
const message = document.getElementById("game-message");

const shuffleButton = document.getElementById("shuffle-button");
const resetButton = document.getElementById("reset-button");
const hintButton = document.getElementById("hint-button");

let size = 4;
let tiles = [];
let originalTiles = [];
let moves = 0;
let seconds = 0;
let timer = null;
let started = false;
let finished = false;

const pictures = {
    tree: `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">
    <rect width="500" height="500" fill="lightblue"/>
    <circle cx="400" cy="90" r="45" fill="white"/>
    <path d="M250 55 L100 260 H175 L65 390 H435 L325 260 H400 Z" fill="forestgreen"/>
    <rect x="220" y="390" width="60" height="75" fill="darkgreen"/>
    <path d="M250 30 L265 65 L300 65 L273 85 L283 120 L250 98 L217 120 L227 85 L200 65 L235 65 Z" fill="gold"/>
    <circle cx="175" cy="270" r="18" fill="crimson"/>
    <circle cx="320" cy="310" r="18" fill="gold"/>
    <circle cx="250" cy="200" r="18" fill="crimson"/>
    <circle cx="190" cy="350" r="18" fill="gold"/>
    <circle cx="310" cy="240" r="18" fill="crimson"/>
    </svg>`,

    snowman: `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">
    <rect width="500" height="500" fill="lightblue"/>
    <circle cx="90" cy="90" r="35" fill="white"/>
    <circle cx="390" cy="120" r="25" fill="white"/>
    <circle cx="250" cy="350" r="110" fill="white"/>
    <circle cx="250" cy="205" r="75" fill="white"/>
    <circle cx="225" cy="190" r="8" fill="darkgreen"/>
    <circle cx="275" cy="190" r="8" fill="darkgreen"/>
    <path d="M250 205 L285 220 L250 230 Z" fill="crimson"/>
    <path d="M180 140 L320 140 L300 110 L200 110 Z" fill="darkgreen"/>
    <rect x="200" y="80" width="100" height="65" fill="darkgreen"/>
    <path d="M175 270 Q250 310 325 270" stroke="crimson" stroke-width="25" fill="none"/>
    <circle cx="250" cy="325" r="10" fill="darkgreen"/>
    <circle cx="250" cy="370" r="10" fill="darkgreen"/>
    <circle cx="250" cy="415" r="10" fill="darkgreen"/>
    </svg>`,

    reindeer: `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">
    <rect width="500" height="500" fill="lightblue"/>
    <circle cx="90" cy="90" r="35" fill="white"/>
    <circle cx="400" cy="100" r="30" fill="white"/>
    <path d="M190 160 L160 60 L120 30 M160 60 L190 35 M310 160 L340 60 L380 30 M340 60 L310 35" stroke="darkgreen" stroke-width="18" fill="none" stroke-linecap="round"/>
    <ellipse cx="250" cy="290" rx="120" ry="145" fill="gold"/>
    <ellipse cx="250" cy="190" rx="90" ry="85" fill="gold"/>
    <circle cx="220" cy="175" r="12" fill="darkgreen"/>
    <circle cx="280" cy="175" r="12" fill="darkgreen"/>
    <ellipse cx="250" cy="225" rx="25" ry="20" fill="crimson"/>
    <path d="M210 235 Q250 270 290 235" stroke="darkgreen" stroke-width="8" fill="none"/>
    <path d="M180 400 L170 465 M320 400 L330 465" stroke="darkgreen" stroke-width="25"/>
    <path d="M175 465 L145 465 M325 465 L355 465" stroke="crimson" stroke-width="20"/>
    </svg>`
};

let picture = "";

/* MAKE THE PICTURES AVAILABLE TO MULTIPLAYER */

window.getPuzzlePicture = function (image) {
    return pictures[image] || pictures.tree;
};


/* TIMER */

function formatTime(value) {
    const minutes = Math.floor(value / 60);
    const remainingSeconds = value % 60;

    return String(minutes).padStart(2, "0") + ":" +
        String(remainingSeconds).padStart(2, "0");
}

function updateTimer() {
    timerDisplay.textContent = formatTime(seconds);
}

function startTimer() {
    if (started || finished) return;

    started = true;

    timer = setInterval(function () {
        seconds++;
        updateTimer();
    }, 1000);
}

function stopTimer() {
    clearInterval(timer);
    timer = null;
}


/* CHECK IF THE PUZZLE IS SOLVED */

function solved() {
    for (let i = 0; i < tiles.length - 1; i++) {
        if (tiles[i] !== i + 1) {
            return false;
        }
    }

    return tiles[tiles.length - 1] === 0;
}


/* DISPLAY THE PUZZLE */

function renderBoard() {
    board.innerHTML = "";

    board.style.gridTemplateColumns =
        "repeat(" + size + ", 1fr)";

    picture = "url('data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(pictures[imageSelect.value]) + "')";

    tiles.forEach(function (tile, index) {
        const button = document.createElement("button");

        button.className = "puzzle-tile";

        if (tile === 0) {
            button.classList.add("empty");
            button.disabled = true;
            button.setAttribute("aria-label", "Empty space");

        } else {
            const pictureIndex = tile - 1;

            const row = Math.floor(pictureIndex / size);
            const column = pictureIndex % size;

            button.style.backgroundImage = picture;

            button.style.backgroundSize =
                (size * 100) + "% " + (size * 100) + "%";

            button.style.backgroundPosition =
                (column / (size - 1) * 100) + "% " +
                (row / (size - 1) * 100) + "%";

            button.setAttribute("aria-label", "Move tile " + tile);

            button.addEventListener("click", function () {
                moveTile(index);
            });
        }

        board.appendChild(button);
    });
}


/* MOVE A TILE */

function moveTile(index) {
    if (finished) return;

    const empty = tiles.indexOf(0);

    const row = Math.floor(index / size);
    const column = index % size;

    const emptyRow = Math.floor(empty / size);
    const emptyColumn = empty % size;

    const distance =
        Math.abs(row - emptyRow) +
        Math.abs(column - emptyColumn);

    if (distance !== 1) return;

    startTimer();

    tiles[empty] = tiles[index];
    tiles[index] = 0;

    moves++;

    movesDisplay.textContent = moves;

    renderBoard();

    if (solved()) {
        finishGame();
    }
}


/* CREATE A SOLVABLE SHUFFLE */

function shuffleBoard() {
    let empty = tiles.indexOf(0);
    let previous = -1;

    for (let i = 0; i < size * size * 30; i++) {
        const row = Math.floor(empty / size);
        const column = empty % size;

        let choices = [];

        if (row > 0) choices.push(empty - size);
        if (row < size - 1) choices.push(empty + size);
        if (column > 0) choices.push(empty - 1);
        if (column < size - 1) choices.push(empty + 1);

        choices = choices.filter(function (choice) {
            return choice !== previous;
        });

        const next =
            choices[Math.floor(Math.random() * choices.length)];

        tiles[empty] = tiles[next];
        tiles[next] = 0;

        previous = empty;
        empty = next;
    }

    if (solved()) {
        shuffleBoard();
    }
}


/* START A NEW PUZZLE */

function newGame() {
    stopTimer();

    size = Number(sizeSelect.value);

    tiles = [];

    for (let i = 1; i < size * size; i++) {
        tiles.push(i);
    }

    tiles.push(0);

    shuffleBoard();

    originalTiles = [...tiles];

    moves = 0;
    seconds = 0;
    started = false;
    finished = false;

    movesDisplay.textContent = moves;

    updateTimer();

    message.textContent = "Good luck! Solve the puzzle!";

    renderBoard();
}


/* RESET THE CURRENT PUZZLE */

function resetGame() {
    stopTimer();

    tiles = [...originalTiles];

    moves = 0;
    seconds = 0;
    started = false;
    finished = false;

    movesDisplay.textContent = moves;

    updateTimer();

    message.textContent = "Puzzle reset!";

    renderBoard();
}


/* HINT POWER-UP */

function showHint() {
    if (finished) return;

    const empty = tiles.indexOf(0);

    const row = Math.floor(empty / size);
    const column = empty % size;

    let choices = [];

    if (row > 0) choices.push(empty - size);
    if (row < size - 1) choices.push(empty + size);
    if (column > 0) choices.push(empty - 1);
    if (column < size - 1) choices.push(empty + 1);

    let bestIndex = -1;
    let bestDistance = Infinity;

    choices.forEach(function (index) {
        const tile = tiles[index];
        const targetIndex = tile - 1;

        const currentRow = Math.floor(index / size);
        const currentColumn = index % size;

        const targetRow = Math.floor(targetIndex / size);
        const targetColumn = targetIndex % size;

        const distance =
            Math.abs(currentRow - targetRow) +
            Math.abs(currentColumn - targetColumn);

        if (distance < bestDistance) {
            bestDistance = distance;
            bestIndex = index;
        }
    });

    if (bestIndex === -1) return;

    const buttons = board.querySelectorAll(".puzzle-tile");

    buttons.forEach(function (button) {
        button.classList.remove("hint-tile");
    });

    buttons[bestIndex].classList.add("hint-tile");

    message.textContent =
        "Hint: Try moving tile " + tiles[bestIndex] + ".";
}


/* HOLIDAY CELEBRATION */

function showCelebration() {
    const celebration = document.getElementById("celebration");

    if (!celebration) return;

    celebration.classList.remove("show");

    void celebration.offsetWidth;

    celebration.classList.add("show");

    celebration.setAttribute("aria-hidden", "false");

    setTimeout(function () {
        celebration.classList.remove("show");
        celebration.setAttribute("aria-hidden", "true");
    }, 2500);
}


/* SHORT CELEBRATION SOUND */

function playWinSound() {
    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        const audio = new AudioContextClass();

        const notes = [523, 659, 784, 1046];

        notes.forEach(function (frequency, index) {
            const oscillator = audio.createOscillator();
            const volume = audio.createGain();

            oscillator.frequency.value = frequency;
            oscillator.type = "sine";

            oscillator.connect(volume);
            volume.connect(audio.destination);

            const start = audio.currentTime + index * 0.18;

            volume.gain.setValueAtTime(0.15, start);

            volume.gain.exponentialRampToValueAtTime(
                0.001,
                start + 0.3
            );

            oscillator.start(start);
            oscillator.stop(start + 0.3);
        });

        setTimeout(function () {
            audio.close();
        }, 1500);

    } catch (error) {
        // The puzzle still works if audio is unavailable.
    }
}


/* SAVE THE SCORE AND FINISH THE GAME */

async function finishGame() {
    if (finished) return;

    finished = true;

    stopTimer();

    message.textContent =
        "You solved the puzzle! Great job!";

    showCelebration();
    playWinSound();

    try {
        const response = await fetch("api/save_score.php", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                board_size: size,
                image_mode: imageSelect.value,
                moves: moves,
                time_seconds: seconds
            })
        });

        const result = await response.json();

        if (!response.ok) {
            message.textContent += " " +
                (result.error || "Your score could not be saved.");
        } else {
            message.textContent += " Your score was saved!";
        }

    } catch (error) {
        message.textContent += " Your score could not be saved.";
    }
}


/* BUTTONS */

shuffleButton.addEventListener("click", newGame);

resetButton.addEventListener("click", resetGame);

/*
The Hint button is connected to the logged-in power-up
inventory by features.js. This function is also available
if a local hint needs to be used.
*/

window.showPuzzleHint = showHint;


/* CHANGE PUZZLE SETTINGS */

sizeSelect.addEventListener("change", newGame);

imageSelect.addEventListener("change", function () {
    renderBoard();
});


/* KEYBOARD CONTROLS */

document.addEventListener("keydown", function (event) {
    if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "SELECT" ||
        event.target.tagName === "TEXTAREA"
    ) {
        return;
    }

    const empty = tiles.indexOf(0);

    const row = Math.floor(empty / size);
    const column = empty % size;

    let target = -1;

    if (event.key === "ArrowUp" && row > 0) {
        target = empty - size;

    } else if (event.key === "ArrowDown" && row < size - 1) {
        target = empty + size;

    } else if (event.key === "ArrowLeft" && column > 0) {
        target = empty - 1;

    } else if (event.key === "ArrowRight" && column < size - 1) {
        target = empty + 1;
    }

    if (target !== -1) {
        event.preventDefault();
        moveTile(target);
    }
});

newGame();