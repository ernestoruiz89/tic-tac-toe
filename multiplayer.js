// Multiplayer.js - Gestión de multijugador con Socket.io
class MultiplayerManager {
    constructor() {
        this.socket = null;
        this.roomCode = null;
        this.playerSymbol = null;
        this.isMyTurn = false;
        this.gameStarted = false;
        this.opponentConnected = false;
    }

    // Conectar al servidor
    connect() {
        // Conectar al servidor usando la misma URL desde donde se cargó la página
        // Esto permite que funcione tanto con localhost como con la IP de la red
        this.socket = io(window.location.origin);

        this.setupSocketListeners();
        this.showLobby();
    }

    // Configurar listeners de Socket.io
    setupSocketListeners() {
        // Sala creada
        this.socket.on('roomCreated', (data) => {
            this.roomCode = data.roomCode;
            this.playerSymbol = data.playerSymbol;
            this.isMyTurn = (this.playerSymbol === 'X');

            this.showWaitingRoom();
            this.updateRoomInfo();
        });

        // Sala unida
        this.socket.on('roomJoined', (data) => {
            this.roomCode = data.roomCode;
            this.playerSymbol = data.playerSymbol;
            this.isMyTurn = (this.playerSymbol === 'X');

            this.updateRoomInfo();
        });

        // Juego iniciado
        this.socket.on('gameStart', (data) => {
            this.gameStarted = true;
            this.opponentConnected = true;

            this.hideLobby();
            this.showGame();
            this.updateTurnIndicator(data.currentPlayer);

            // Mostrar notificación
            showNotification('¡Oponente conectado! El juego comienza', 'success');
        });

        // Movimiento realizado
        this.socket.on('moveMade', (data) => {
            // Actualizar tablero
            gameBoard[data.index] = data.player;

            // Actualizar celda en UI
            const cell = cells[data.index];
            cell.textContent = data.player;
            cell.classList.add('taken', `player-${data.player.toLowerCase()}`);

            // Actualizar turno
            currentPlayer = data.currentPlayer;
            this.isMyTurn = (currentPlayer === this.playerSymbol);

            if (data.gameActive) {
                this.updateTurnIndicator(data.currentPlayer);
            }

            // Verificar si hay ganador o empate
            if (data.winner) {
                gameActive = false;

                if (data.winner === 'draw') {
                    handleDrawMultiplayer();
                } else {
                    handleWinMultiplayer(data.winner, data.board);
                }
            }
        });

        // Jugador desconectado
        this.socket.on('playerDisconnected', () => {
            this.opponentConnected = false;
            this.gameStarted = false;

            showNotification('Oponente desconectado', 'warning');

            // Mostrar mensaje
            gameStatus.textContent = '⚠️ Oponente desconectado';
            gameStatus.className = 'game-status';

            // Deshabilitar juego
            gameActive = false;
        });

        // Juego reseteado
        this.socket.on('gameReset', (data) => {
            resetGameState();
            currentPlayer = data.currentPlayer;
            this.isMyTurn = (currentPlayer === this.playerSymbol);
            this.updateTurnIndicator(data.currentPlayer);

            showNotification('Nueva partida iniciada', 'success');
        });

        // Error
        this.socket.on('error', (data) => {
            showNotification(data.message, 'error');
        });
    }

    // Mostrar lobby
    showLobby() {
        document.getElementById('lobbyScreen').style.display = 'flex';
        document.getElementById('gameScreen').style.display = 'none';
    }

    // Ocultar lobby
    hideLobby() {
        document.getElementById('lobbyScreen').style.display = 'none';
        document.getElementById('gameScreen').style.display = 'flex';
    }

    // Mostrar sala de espera
    showWaitingRoom() {
        document.getElementById('lobbyOptions').style.display = 'none';
        document.getElementById('waitingRoom').style.display = 'block';
    }

    // Mostrar juego
    showGame() {
        document.getElementById('waitingRoom').style.display = 'none';
        document.getElementById('gameScreen').style.display = 'flex';
    }

    // Actualizar información de sala
    updateRoomInfo() {
        document.getElementById('roomCodeDisplay').textContent = this.roomCode;
        document.getElementById('playerSymbolDisplay').textContent = this.playerSymbol;
    }

    // Actualizar indicador de turno
    updateTurnIndicator(currentTurnPlayer) {
        const turnIndicator = document.getElementById('turnIndicator');

        if (currentTurnPlayer === this.playerSymbol) {
            turnIndicator.textContent = '🟢 Tu turno';
            turnIndicator.className = 'turn-indicator my-turn';
        } else {
            turnIndicator.textContent = '🔴 Turno del oponente';
            turnIndicator.className = 'turn-indicator opponent-turn';
        }
    }

    // Crear sala
    createRoom() {
        this.socket.emit('createRoom');
    }

    // Unirse a sala
    joinRoom(code) {
        const roomCode = code.trim().toUpperCase();

        if (roomCode.length !== 6) {
            showNotification('El código debe tener 6 caracteres', 'error');
            return;
        }

        this.socket.emit('joinRoom', roomCode);
    }

    // Realizar movimiento
    makeMove(index) {
        // Validar que sea el turno del jugador
        if (!this.isMyTurn) {
            showNotification('No es tu turno', 'warning');
            return false;
        }

        // Validar que el juego esté activo
        if (!gameActive) {
            return false;
        }

        // Validar que la celda esté vacía
        if (gameBoard[index] !== '') {
            return false;
        }

        // Emitir movimiento al servidor
        this.socket.emit('makeMove', {
            roomCode: this.roomCode,
            index: index,
            player: this.playerSymbol
        });

        return true;
    }

    // Jugar de nuevo
    playAgain() {
        this.socket.emit('playAgain', this.roomCode);
    }
}

// Instancia global
let multiplayerManager = null;

// Funciones auxiliares

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

function handleWinMultiplayer(winner, board) {
    gameStatus.textContent = winner === multiplayerManager.playerSymbol
        ? '¡Ganaste! 🎉'
        : 'Perdiste 😢';
    gameStatus.classList.add('winner');

    // Encontrar y resaltar celdas ganadoras
    const winConditions = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    for (let condition of winConditions) {
        const [a, b, c] = condition;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            cells[a].classList.add('winning');
            cells[b].classList.add('winning');
            cells[c].classList.add('winning');
            break;
        }
    }

    // Actualizar puntuación local
    if (winner === multiplayerManager.playerSymbol) {
        scores[winner]++;
        updateScoreDisplay();
    }
}

function handleDrawMultiplayer() {
    gameStatus.textContent = '¡Empate! 🤝';
    gameStatus.classList.add('draw');

    scores.draws++;
    updateScoreDisplay();
}

function resetGameState() {
    gameBoard = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;

    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('taken', 'player-x', 'player-o', 'winning');
    });

    gameStatus.textContent = '';
    gameStatus.className = 'game-status';
}

// Copiar código de sala
function copyRoomCode() {
    const roomCode = document.getElementById('roomCodeDisplay').textContent;
    navigator.clipboard.writeText(roomCode).then(() => {
        showNotification('Código copiado al portapapeles', 'success');
    });
}
