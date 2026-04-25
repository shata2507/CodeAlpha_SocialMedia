const feedEl = document.getElementById('feed');
const composeWrap = document.getElementById('compose-wrap');
const tabsEl = document.getElementById('tabs');

let currentTab = 'all';

function renderCompose() {
  const u = API.user();
  if (!u) {
    composeWrap.innerHTML = `<div class="compose"><p style="color:#6b7280;text-align:center;"><a href="/login.html">Login</a> or <a href="/register.html">sign up</a> to post.</p></div>`;
    return;
  }
  composeWrap.innerHTML = `
    <div class="compose">
      <div class="post-header">
        ${avatarHtml(u)}
        <div class="meta"><div class="username">@${u.username}</div></div>
      </div>
      <form id="compose-form">
        <textarea name="content" placeholder="What's happening?" required maxlength="2000"></textarea>
        <input type="url" name="image" placeholder="Image URL (optional)" style="margin-top:0.5rem;width:100%;padding:0.5rem;border:1px solid var(--border);border-radius:6px;"/>
        <div class="compose-actions">
          <span id="char-count" style="color:#6b7280;font-size:0.85rem;">0 / 2000</span>
          <button class="btn" type="submit">Post</button>
        </div>
      </form>
    </div>
  `;
  const form = document.getElementById('compose-form');
  const textarea = form.querySelector('textarea');
  const counter = document.getElementById('char-count');
  textarea.addEventListener('input', () => {
    counter.textContent = `${textarea.value.length} / 2000`;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = form.content.value.trim();
    const image = form.image.value.trim();
    if (!content) return;
    try {
      await API.post('/api/posts', { content, image });
      form.reset();
      counter.textContent = '0 / 2000';
      load();
    } catch (err) { alert(err.message); }
  });
}

function renderTabs() {
  if (!API.user()) {
    tabsEl.innerHTML = '';
    return;
  }
  tabsEl.innerHTML = `
    <button data-tab="all" class="${currentTab === 'all' ? 'active' : ''}">All Posts</button>
    <button data-tab="following" class="${currentTab === 'following' ? 'active' : ''}">Following</button>
  `;
  tabsEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.tab;
      renderTabs();
      load();
    });
  });
}

async function load() {
  feedEl.innerHTML = '<div class="empty">Loading...</div>';
  try {
    const path = currentTab === 'following' ? '/api/posts?feed=following' : '/api/posts';
    const posts = await API.get(path);
    if (posts.length === 0) {
      feedEl.innerHTML = '<div class="empty">No posts yet. Be the first!</div>';
      return;
    }
    feedEl.innerHTML = posts.map(renderPost).join('');
    attachPostHandlers(feedEl);
  } catch (e) {
    feedEl.innerHTML = `<div class="alert alert-error">${e.message}</div>`;
  }
}

renderCompose();
renderTabs();
load();
