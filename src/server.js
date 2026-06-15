const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const setupSocket = require('./socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (req, res) => {
  res.redirect('/controller');
});

app.get('/controller', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/controller/index.html'));
});

app.get('/display', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/display/index.html'));
});

setupSocket(io);

server.listen(PORT, () => {
  console.log(`Iraira stick MVP running on http://localhost:${PORT}`);
});
