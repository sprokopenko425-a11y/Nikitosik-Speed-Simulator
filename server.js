const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' } // разрешает подключаться из локального HTML или другого сайта
});

const players = {};

app.get('/', (req, res) => {
  res.send(`OK! Players online: ${Object.keys(players).length}`);
});

io.on('connection', (socket) => {
  players[socket.id] = {
    id: socket.id,
    x: 0, y: 0, z: 22, facing: 0,
    world: 'greenhill',
    charId: 'green',
    skinId: 'default',
    name: 'Игрок',
    onGround: true,
    flying: false,
    curled: false
  };

  socket.emit('init', { id: socket.id, players });
  socket.broadcast.emit('playerJoined', players[socket.id]);

  // Обновление позиции (15–20 раз в секунду)
  socket.on('state', (data) => {
    const p = players[socket.id];
    if (!p) return;
    Object.assign(p, {
      x: data.x, y: data.y, z: data.z,
      facing: data.facing,
      world: data.world,
      charId: data.charId,
      skinId: data.skinId,
      name: data.name,
      onGround: data.onGround,
      flying: data.flying,
      curled: data.curled
    });
    socket.broadcast.emit('playerUpdate', p);
  });

  // События (телекинез, эмоции, ударная волна)
  socket.on('fx', (fx) => {
    socket.broadcast.emit('fx', { id: socket.id, ...fx });
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('playerLeft', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on :${PORT}`));