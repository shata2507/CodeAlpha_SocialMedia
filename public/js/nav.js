function renderNav() {
  const nav = document.getElementById('nav-links');
  if (!nav) return;
  const user = API.user();
  nav.innerHTML = user
    ? `
      <a href="/index.html">Home</a>
      <a href="/profile.html?u=${user.username}">Profile</a>
      <a href="#" id="logout-link">Logout</a>
    `
    : `
      <a href="/index.html">Home</a>
      <a href="/login.html">Login</a>
      <a href="/register.html" class="btn btn-sm">Sign up</a>
    `;
  const logout = document.getElementById('logout-link');
  if (logout) {
    logout.addEventListener('click', (e) => {
      e.preventDefault();
      API.logout();
      window.location.href = '/index.html';
    });
  }

  const searchInput = document.getElementById('user-search');
  const results = document.getElementById('search-results');
  if (searchInput) {
    let t;
    searchInput.addEventListener('input', () => {
      clearTimeout(t);
      const q = searchInput.value.trim();
      if (!q) { results.innerHTML = ''; return; }
      t = setTimeout(async () => {
        try {
          const users = await API.get('/api/users/search?q=' + encodeURIComponent(q));
          results.innerHTML = users
            .map((u) => `<a href="/profile.html?u=${u.username}">${avatarHtml(u, 'sm')}<span>@${u.username}</span></a>`)
            .join('') || '<div style="padding:0.6rem 0.8rem;color:#6b7280;">No users found</div>';
        } catch (_) {}
      }, 200);
    });
    document.addEventListener('click', (e) => {
      if (!searchInput.contains(e.target) && !results.contains(e.target)) {
        results.innerHTML = '';
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', renderNav);
window.renderNav = renderNav;
