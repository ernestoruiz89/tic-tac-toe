// Game State
let currentPlayer = 'X';
let gameBoard = ['', '', '', '', '', '', '', '', ''];
let gameActive = true;
let scores = {
    X: 0,
    O: 0,
    draws: 0
};

// DOM Elements
const cells = document.querySelectorAll('.cell');
const gameStatus = document.getElementById('gameStatus');
const resetBtn = document.getElementById('resetBtn');
const scoreXDisplay = document.getElementById('scoreX');
const scoreDrawDisplay = document.getElementById('scoreDraw');

// Lobby Elements
const createRoomBtn = document.getElementById('createRoomBtn');
const joinRoomBtn = document.getElementById('joinRoomBtn');
const roomCodeInput = document.getElementById('roomCodeInput');

// Initialize Multiplayer
function initMultiplayer() {
    multiplayerManager = new MultiplayerManager();
    multiplayerManager.connect();

    // Lobby event listeners
    createRoomBtn.addEventListener('click', () => {
        multiplayerManager.createRoom();
    });

    joinRoomBtn.addEventListener('click', () => {
        const code = roomCodeInput.value;
        multiplayerManager.joinRoom(code);
    });

    // Allow Enter key to join room
    roomCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const code = roomCodeInput.value;
            multiplayerManager.joinRoom(code);
        }
    });

    // Reset button in multiplayer mode
    resetBtn.addEventListener('click', () => {
        if (multiplayerManager && multiplayerManager.gameStarted) {
            multiplayerManager.playAgain();
        }
    });
}

// Initialize Cell Click Handlers
function initCells() {
    cells.forEach((cell, index) => {
        cell.addEventListener('click', () => handleCellClick(index));
    });
}

// Handle Cell Click (Multiplayer)
function handleCellClick(index) {
    // If in multiplayer mode
    if (multiplayerManager && multiplayerManager.gameStarted) {
        multiplayerManager.makeMove(index);
    }
}

// Update Score Display
function updateScoreDisplay() {
    if (multiplayerManager && multiplayerManager.playerSymbol) {
        // Show player's wins only
        scoreXDisplay.textContent = scores[multiplayerManager.playerSymbol] || 0;
    } else {
        scoreXDisplay.textContent = scores.X || 0;
    }
    scoreDrawDisplay.textContent = scores.draws || 0;

    // Update player symbol display
    const yourSymbolEl = document.getElementById('yourSymbol');
    if (yourSymbolEl && multiplayerManager && multiplayerManager.playerSymbol) {
        yourSymbolEl.textContent = multiplayerManager.playerSymbol;
        yourSymbolEl.className = 'your-symbol';
        if (multiplayerManager.playerSymbol === 'O') {
            yourSymbolEl.style.color = '#f5576c';
            yourSymbolEl.style.textShadow = '0 0 15px rgba(245, 87, 108, 0.6)';
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initMultiplayer();
    initCells();
    updateScoreDisplay();
});
