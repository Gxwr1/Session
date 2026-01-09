const express = require('express');
const http = require('http');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = require('socket.io')(server);

const PORT = process.env.PORT || 3000;

const uploadsDir = path.join(__dirname, 'res', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ts = Date.now();
    const safe = file.originalname.replace(/\s+/g, '_');
    cb(null, `${ts}_${safe}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only images allowed'));
    }
    cb(null, true);
  }
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/res', express.static(path.join(__dirname, 'res')));

app.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, error: 'No file' });
  const url = `/res/uploads/${req.file.filename}`;
  res.json({ success: true, url });
});

let users = {}; // socketId -> {name, role}
let messages = []; // in-memory messages until server restart
let isFrozen = false; // Chat is open by default

io.on('connection', socket => {
  console.log('socket connected', socket.id);

  socket.on('join', ({ name, role }) => {
    users[socket.id] = { name, role };
    // Send chat history and current state to the new client
    socket.emit('chatHistory', messages);
    io.emit('users', Object.values(users));
    socket.emit('freezeStatus', isFrozen); // Send current freeze state on join
    io.emit('systemMessage', { text: `${name} joined`, time: new Date().toLocaleTimeString() });
  });

  socket.on('message', (msg) => {
    const user = users[socket.id];
    if (!user) return;
    const time = new Date().toLocaleTimeString();

    // Enforce freeze rules for attendees
    if (isFrozen && user.role !== 'organizer') {
      // When frozen, attendees can only send images, not text.
      if (msg.type === 'text') {
        return; // Silently ignore text messages
      }
    }

    const message = {
      name: user.name,
      time,
      type: msg.type || 'text',
      text: msg.text || null,
      imageUrl: msg.imageUrl || null,
      isOrganizer: user.role === 'organizer'
    };
    messages.push(message);
    io.emit('message', message);
  });

  socket.on('toggleFreeze', (val) => {
    const user = users[socket.id];
    // Only an organizer can toggle the freeze state
    if (!user || user.role !== 'organizer') return;
    
    isFrozen = !!val;
    io.emit('freezeStatus', isFrozen);
    io.emit('systemMessage', { text: `Chat ${isFrozen ? 'paused' : 'resumed'} by ${user.name}`, time: new Date().toLocaleTimeString() });
  });

  socket.on('disconnect', () => {
    const u = users[socket.id];
    if (u) {
      delete users[socket.id];
      io.emit('users', Object.values(users));
      io.emit('systemMessage', { text: `${u.name} left`, time: new Date().toLocaleTimeString() });
    }
  });
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
