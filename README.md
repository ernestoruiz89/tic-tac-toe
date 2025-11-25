# Multiplayer Tic-Tac-Toe Game

This project is a real-time, multiplayer Tic-Tac-Toe game. It allows two players to play against each other in a private game room.

## Features

*   Create a private game room with a unique 6-character code.
*   Join a game using the unique room code.
*   Real-time gameplay with moves broadcast to both players.
*   Server-side validation of moves to prevent cheating.
*   Win and draw detection.

## Technologies Used

*   Node.js
*   Express
*   Socket.io
*   HTML
*   CSS
*   JavaScript

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

* Node.js
* npm (or yarn)

### Installation

1. Clone the repo
   ```bash
   git clone <your_repository_url>
   ```
2. Install NPM packages
   ```bash
   npm install
   ```

## Usage

1. Start the server
   ```bash
   npm start
   ```
2. Open your browser and navigate to `http://localhost:3000`

## File Structure

*   `server.js`: The backend server that manages game state and communication.
*   `index.html`: The main HTML file containing the structure for the lobby and game board.
*   `style.css`: Provides the visual styling for the game.
*   `multiplayer.js`: The core of the client-side logic, managing the connection and game state.
*   `game.js`: The entry point for the client-side, connecting the UI elements to the multiplayer logic.
*   `package.json`: Defines server dependencies and how to run the project.

## Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

## License

Distributed under the MIT License. See `LICENSE` for more information.

## Contact

Your Name - your_email@example.com

Project Link: [https://github.com/your_username/your_project](https://github.com/your_username/your_project)
