const API = {
  token: () => localStorage.getItem('token'),
  setToken: (t) => localStorage.setItem('token', t),
  setUser: (u) => localStorage.setItem('user', JSON.stringify(u)),
  user: () => {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  async request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const t = API.token();
    if (t) headers.Authorization = `Bearer ${t}`;
    const res = await fetch(path, { ...options, headers });
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
    return data;
  },

  get: (p) => API.request(p),
  post: (p, body) => API.request(p, { method: 'POST', body: JSON.stringify(body || {}) }),
  put: (p, body) => API.request(p, { method: 'PUT', body: JSON.stringify(body || {}) }),
  del: (p) => API.request(p, { method: 'DELETE' })
};

function avatarHtml(user, size = '') {
  const cls = size === 'sm' ? 'avatar avatar-sm' : size === 'lg' ? 'avatar avatar-lg' : 'avatar';
  if (user.avatar) {
    return `<img class="${cls}" src="${user.avatar}" alt="${user.username}"/>`;
  }
  const letter = (user.username || '?').charAt(0).toUpperCase();
  return `<div class="${cls}">${letter}</div>`;
}

function timeAgo(iso) {
  const d = new Date(iso + (iso.endsWith('Z') ? '' : 'Z'));
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  if (s < 2592000) return Math.floor(s / 86400) + 'd';
  return d.toLocaleDateString();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.API = API;
window.avatarHtml = avatarHtml;
window.timeAgo = timeAgo;
window.escapeHtml = escapeHtml;
