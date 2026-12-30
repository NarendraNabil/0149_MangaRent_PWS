// Ambil elemen HTML yang dibutuhkan
const chatBox = document.getElementById('chat-box');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');

const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const userInfo = document.getElementById('user-info');
const apikeyBar = document.getElementById('apikey-bar');
const apikeyValue = document.getElementById('apikey-value');
const copyApikeyBtn = document.getElementById('copy-apikey-btn');
const regenApikeyBtn = document.getElementById('regen-apikey-btn');

const authDialog = document.getElementById('auth-dialog');
const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const cancelLoginBtn = document.getElementById('cancel-login-btn');

// Tambahkan gelembung pesan ke layar secara aman (pakai textContent, tanpa innerHTML)
function tambahPesan(pengirim, teks) {
  const div = document.createElement('div');
  div.className = `msg ${pengirim}`;
  div.textContent = teks;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  return div;
}

// Perbarui tampilan tombol Login / Keluar berdasarkan sesi di localStorage
function perbaruiStatusLogin() {
  const token = localStorage.getItem('token');
  const nama = localStorage.getItem('user_nama');
  const role = localStorage.getItem('user_role');
  const apiKey = localStorage.getItem('api_key');

  if (token && nama) {
    userInfo.textContent = `${nama} (${role})`;
    userInfo.hidden = false;
    logoutBtn.hidden = false;
    loginBtn.hidden = true;
    apikeyValue.textContent = apiKey || '-';
    apikeyBar.hidden = false;
  } else {
    userInfo.hidden = true;
    logoutBtn.hidden = true;
    loginBtn.hidden = false;
    apikeyBar.hidden = true;
  }
}

// Kirim pesan ke backend POST /api/chat
async function kirimPesan(teks) {
  const pesan = teks.trim();
  if (!pesan) return;

  tambahPesan('user', pesan);
  chatInput.value = '';
  sendBtn.disabled = true;

  const loadingBubble = tambahPesan('bot', 'Sedang mengetik...');

  try {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('token');
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({ message: pesan }),
    });
    const json = await res.json();

    loadingBubble.remove();
    if (res.ok && json.success) {
      tambahPesan('bot', json.data.reply);
    } else {
      tambahPesan('bot', json.message || 'Gagal mendapatkan jawaban dari MangaBot.');
    }
  } catch (err) {
    loadingBubble.remove();
    tambahPesan('bot', 'Tidak dapat terhubung ke server.');
  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

// Event kirim chat
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  kirimPesan(chatInput.value);
});

// Event klik tombol pertanyaan cepat
document.querySelectorAll('.chip').forEach((btn) => {
  btn.addEventListener('click', () => kirimPesan(btn.dataset.prompt));
});

// Event buka & tutup modal Login
loginBtn.addEventListener('click', () => {
  loginError.textContent = '';
  loginForm.reset();
  authDialog.showModal();
});

cancelLoginBtn.addEventListener('click', () => authDialog.close('cancel'));
authDialog.addEventListener('close', () => {
  authDialog.returnValue = '';
});

// Fallback tutup modal saat klik di luar kotak (untuk browser tanpa dukungan closedby)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  authDialog.addEventListener('click', (e) => {
    if (e.target !== authDialog) return;
    const r = authDialog.getBoundingClientRect();
    const diDalam = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!diDalam) authDialog.close('dismiss');
  });
}

// Event submit form Login -> POST /api/auth/login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: loginEmail.value.trim(),
        password: loginPassword.value,
      }),
    });
    const json = await res.json();

    if (!res.ok || !json.success) {
      loginError.textContent = json.message || 'Login gagal.';
      return;
    }

    localStorage.setItem('token', json.data.accessToken);
    localStorage.setItem('user_nama', json.data.user.nama);
    localStorage.setItem('user_role', json.data.user.role);
    localStorage.setItem('api_key', json.data.apiKey || '');
    perbaruiStatusLogin();
    authDialog.close('ok');
    tambahPesan('bot', `Halo ${json.data.user.nama}! Sekarang Anda bisa menanyakan riwayat sewa & wishlist Anda.`);
  } catch (err) {
    loginError.textContent = 'Gagal menghubungi server.';
  }
});

// Event Logout
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user_nama');
  localStorage.removeItem('user_role');
  localStorage.removeItem('api_key');
  perbaruiStatusLogin();
  tambahPesan('bot', 'Anda sudah keluar. Chatbot kembali ke mode tamu.');
});

// Event salin API Key
copyApikeyBtn.addEventListener('click', async () => {
  const key = localStorage.getItem('api_key') || '';
  if (!key) return;
  try {
    await navigator.clipboard.writeText(key);
    copyApikeyBtn.textContent = 'Tersalin!';
    setTimeout(() => { copyApikeyBtn.textContent = 'Salin'; }, 1500);
  } catch (err) {
    copyApikeyBtn.textContent = 'Gagal';
  }
});

// Event buat ulang API Key -> POST /api/auth/api-key/regenerate
regenApikeyBtn.addEventListener('click', async () => {
  const token = localStorage.getItem('token');
  if (!token) return;
  regenApikeyBtn.disabled = true;
  try {
    const res = await fetch('/api/auth/api-key/regenerate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (res.ok && json.success) {
      localStorage.setItem('api_key', json.data.api_key);
      perbaruiStatusLogin();
      tambahPesan('bot', 'API Key baru berhasil dibuat. API Key lama sudah tidak berlaku.');
    }
  } catch (err) {
    tambahPesan('bot', 'Gagal membuat ulang API Key.');
  } finally {
    regenApikeyBtn.disabled = false;
  }
});

// Pesan sambutan awal saat halaman dibuka
perbaruiStatusLogin();
tambahPesan(
  'bot',
  'Halo! Saya MangaBot. Tanyakan daftar komik, stok volume, atau harga sewa. Klik tombol Login jika ingin menanyakan riwayat sewa & wishlist pribadi.'
);
