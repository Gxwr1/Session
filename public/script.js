// Shared client logic for both organizer and attendee pages
let socket = null;

function formatMessageHTML(m) {
  // The 'myName' variable is declared in the HTML pages
  const isMine = m.name === myName;

  if (m.type === 'system') {
    return `<div class="msg system"><div class="meta">${escapeHtml(m.text)} <span class="time">${m.time || ''}</span></div></div>`;
  }

  const cls = ['msg'];
  if (m.isOrganizer) cls.push('organizer');
  if (isMine) cls.push('mine');

  let inner = `<div class="${cls.join(' ')}">`;
  inner += `<div class="meta">${escapeHtml(m.name)} <span class="time">${m.time}</span></div>`;
  if (m.type === 'text') {
    inner += `<div class="text">${escapeHtml(m.text)}</div>`;
  } else if (m.type === 'image') {
    inner += `<div class="text">${m.text ? escapeHtml(m.text) : ''}</div>`;
    inner += `<img src="${m.imageUrl}" class="chat-image" />`;
  }
  inner += `</div>`;
  return inner;
}

function escapeHtml(unsafe) {
    if (!unsafe && unsafe !== 0) return '';
    return String(unsafe)
         .replaceAll('&', '&amp;')
         .replaceAll('<', '&lt;')
         .replaceAll('>', '&gt;')
         .replaceAll('"', '&quot;')
         .replaceAll("'", '&#039;');
}

function connectSocket(name, role, onReady) {
  socket = io();
  socket.on('connect', () => {
    socket.emit('join', { name, role });
    if (onReady) onReady();
  });

  socket.on('chatHistory', (messages) => {
    const container = document.getElementById('messages');
    container.innerHTML = '';
    messages.forEach(m => {
      const html = formatMessageHTML(m);
      container.insertAdjacentHTML('beforeend', html);
    });
    container.scrollTop = container.scrollHeight;
  });

  socket.on('message', (m) => {
    const container = document.getElementById('messages');
    container.insertAdjacentHTML('beforeend', formatMessageHTML(m));
    container.scrollTop = container.scrollHeight;
  });

  socket.on('systemMessage', (m) => {
    const container = document.getElementById('messages');
    container.insertAdjacentHTML('beforeend', `<div class="msg system"><div class="meta">${escapeHtml(m.text)} <span class="time">${m.time || ''}</span></div></div>`);
    container.scrollTop = container.scrollHeight;
  });

  socket.on('users', (list) => {
    const ul = document.getElementById('users');
    if (!ul) return;
    ul.innerHTML = '';
    list.forEach(u => {
      const li = document.createElement('li');
      li.className = 'user';
      if (u.role === 'organizer') {
        li.classList.add('organizer-user');
      }
      li.innerText = u.name;
      ul.appendChild(li);
    });
  });

  socket.on('freezeStatus', (frozen) => {
    updateFreezeUI(!!frozen);
  });

  // The 'frozen' event is no longer sent by the server.
}

function updateFreezeUI(frozen) {
  const inputBox = document.getElementById('msgInput');
  const sendBtn = document.getElementById('sendBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const status = document.getElementById('statusIndicator');
  
  const isOrganizer = !!pauseBtn;

  // Update button text and status indicator
  if (frozen) {
    if (pauseBtn) pauseBtn.innerText = 'Resume Chat';
    if (status) { status.innerText = 'Paused'; status.style.background='#fee2e2'; status.style.color='#991b1b'; }
  } else {
    if (pauseBtn) pauseBtn.innerText = 'Pause Chat';
    if (status) { status.innerText = 'Active'; status.style.background='#eef2ff'; status.style.color='#3730a3'; }
  }

  // Enable/disable controls
  if (isOrganizer) {
    // Organizer inputs are ALWAYS enabled, regardless of the frozen state.
    if (inputBox) inputBox.disabled = false;
    if (sendBtn) sendBtn.disabled = false;
  } else {
    // For attendees, disable inputs when frozen.
    if (inputBox) inputBox.disabled = frozen;
    if (sendBtn) sendBtn.disabled = frozen;
  }
}

async function uploadImageAndSend(file, name) {
  if (!file) return;
  const form = new FormData();
  form.append('image', file);
  try {
    const res = await fetch('/upload', { method: 'POST', body: form });
    const data = await res.json();
    if (data && data.success) {
      // send message with imageUrl
      socket.emit('message', { type: 'image', imageUrl: data.url, text: null });
    } else {
      alert('Upload failed');
    }
  } catch (e) {
    console.error(e);
    alert('Upload failed');
  }
}

// Logic for the new slide-out menu
const menuBtn = document.getElementById('menuBtn');
const usersPanel = document.querySelector('.users-panel');
const menuOverlay = document.getElementById('menuOverlay');

if (menuBtn && usersPanel && menuOverlay) {
  menuBtn.addEventListener('click', () => {
    usersPanel.classList.toggle('open');
    menuOverlay.classList.toggle('hidden');
  });

  menuOverlay.addEventListener('click', () => {
    usersPanel.classList.remove('open');
    menuOverlay.classList.add('hidden');
  });
}