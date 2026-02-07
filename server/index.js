const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',');
const io = new Server(server, {
  cors: { origin: allowedOrigins }
});

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Vote-Speicher (in-memory, optional: JSON-Datei für Persistenz)
let votes = { maedchen: 0, junge: 0 };

function berechneQuoten() {
  const gesamt = votes.maedchen + votes.junge;
  if (gesamt === 0) {
    return { maedchen: 0, junge: 0, gesamt: 0 };
  }
  return {
    maedchen: Math.round((votes.maedchen / gesamt) * 1000) / 10,
    junge: Math.round((votes.junge / gesamt) * 1000) / 10,
    gesamt
  };
}

// REST API
app.get('/api/votes', (req, res) => {
  res.json({ votes, quoten: berechneQuoten() });
});

app.post('/api/vote', (req, res) => {
  const { choice } = req.body; // 'maedchen' oder 'junge'
  if (choice !== 'maedchen' && choice !== 'junge') {
    return res.status(400).json({ error: 'Ungültige Wahl' });
  }
  votes[choice]++;
  const quoten = berechneQuoten();
  io.emit('votes-update', { votes, quoten });
  res.json({ votes, quoten });
});

// Socket.io: Live-Updates an alle verbundenen Clients
io.on('connection', (socket) => {
  socket.emit('votes-update', { votes, quoten: berechneQuoten() });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server läuft auf http://localhost:${PORT}`);
});
