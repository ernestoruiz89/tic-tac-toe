const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(express.static(path.join(__dirname)));

// Servir el juego
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Almacenamiento de salas
const rooms = new Map();

// Generar código de sala único
function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Socket.io eventos
io.on('connection', (socket) => {
    console.log(`Usuario conectado: ${socket.id}`);

    // Crear sala
    socket.on('createRoom', () => {
        const roomCode = generateRoomCode();

        rooms.set(roomCode, {
            players: [{
                id: socket.id,
                symbol: 'X'
            }],
            gameState: {
                board: ['', '', '', '', '', '', '', '', ''],
                currentPlayer: 'X',
                gameActive: true,
                winner: null
            },
            lastStarter: 'X' // Track who started to alternate next time
        });

        socket.join(roomCode);
        socket.roomCode = roomCode;
        socket.playerSymbol = 'X';

        socket.emit('roomCreated', {
            roomCode: roomCode,
            playerSymbol: 'X'
        });

        console.log(`Sala creada: ${roomCode} por ${socket.id}`);
    });

    // Unirse a sala
    socket.on('joinRoom', (roomCode) => {
        const room = rooms.get(roomCode);

        if (!room) {
            socket.emit('error', { message: 'Sala no encontrada' });
            return;
        }

        if (room.players.length >= 2) {
            socket.emit('error', { message: 'Sala llena' });
            return;
        }

        room.players.push({
            id: socket.id,
            symbol: 'O'
        });

        socket.join(roomCode);
        socket.roomCode = roomCode;
        socket.playerSymbol = 'O';

        socket.emit('roomJoined', {
            roomCode: roomCode,
            playerSymbol: 'O'
        });

        // Notificar a ambos jugadores que el juego puede comenzar
        io.to(roomCode).emit('gameStart', {
            players: room.players,
            currentPlayer: room.gameState.currentPlayer
        });

        console.log(`Jugador ${socket.id} se unió a sala ${roomCode}`);
    });

    // Realizar movimiento
    socket.on('makeMove', (data) => {
        const { roomCode, index, player } = data;
        const room = rooms.get(roomCode);

        if (!room) {
            socket.emit('error', { message: 'Sala no encontrada' });
            return;
        }

        // Validar turno
        if (room.gameState.currentPlayer !== player) {
            socket.emit('error', { message: 'No es tu turno' });
            return;
        }

        // Validar celda vacía
        if (room.gameState.board[index] !== '') {
            socket.emit('error', { message: 'Celda ocupada' });
            return;
        }

        // Validar juego activo
        if (!room.gameState.gameActive) {
            socket.emit('error', { message: 'Juego terminado' });
            return;
        }

        // Realizar movimiento
        room.gameState.board[index] = player;

        // Verificar ganador
        const winner = checkWinner(room.gameState.board);
        if (winner) {
            room.gameState.winner = winner;
            room.gameState.gameActive = false;
        } else if (!room.gameState.board.includes('')) {
            // Empate
            room.gameState.winner = 'draw';
            room.gameState.gameActive = false;
        } else {
            // Cambiar turno
            room.gameState.currentPlayer = room.gameState.currentPlayer === 'X' ? 'O' : 'X';
        }

        // Emitir movimiento a todos en la sala
        io.to(roomCode).emit('moveMade', {
            index: index,
            player: player,
            currentPlayer: room.gameState.currentPlayer,
            winner: room.gameState.winner,
            gameActive: room.gameState.gameActive,
            board: room.gameState.board
        });

        console.log(`Movimiento en sala ${roomCode}: Jugador ${player} en celda ${index}`);
    });

    // Jugar de nuevo
    socket.on('playAgain', (roomCode) => {
        const room = rooms.get(roomCode);

        if (!room) {
            socket.emit('error', { message: 'Sala no encontrada' });
            return;
        }

        // Alternar jugador inicial
        const nextStarter = room.lastStarter === 'X' ? 'O' : 'X';
        room.lastStarter = nextStarter;

        // Resetear estado del juego con jugador alternado
        room.gameState = {
            board: ['', '', '', '', '', '', '', '', ''],
            currentPlayer: nextStarter,
            gameActive: true,
            winner: null
        };

        // Notificar a todos
        io.to(roomCode).emit('gameReset', {
            currentPlayer: room.gameState.currentPlayer
        });

        console.log(`Juego reseteado en sala ${roomCode}`);
    });

    // Desconexión
    socket.on('disconnect', () => {
        console.log(`Usuario desconectado: ${socket.id}`);

        if (socket.roomCode) {
            const room = rooms.get(socket.roomCode);

            if (room) {
                // Notificar al otro jugador
                socket.to(socket.roomCode).emit('playerDisconnected');

                // Eliminar sala si ambos jugadores se desconectaron
                room.players = room.players.filter(p => p.id !== socket.id);

                if (room.players.length === 0) {
                    rooms.delete(socket.roomCode);
                    console.log(`Sala ${socket.roomCode} eliminada`);
                }
            }
        }
    });
});

// Verificar ganador
function checkWinner(board) {
    const winConditions = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // Filas
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columnas
        [0, 4, 8], [2, 4, 6]              // Diagonales
    ];

    for (let condition of winConditions) {
        const [a, b, c] = condition;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }

    return null;
}

// Iniciar servidor
const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
    console.log(`🎮 Servidor Tic Tac Toe ejecutándose en http://localhost:${PORT}`);
    console.log(`📡 Socket.io listo para conexiones en tiempo real`);
});
