// Shared post rendering logic
function renderPost(p) {
  const u = API.user();
  const canDelete = u && u.id === p.user_id;
  return `
    <article class="post" data-post-id="${p.id}">
      <div class="post-header">
        ${avatarHtml(p)}
        <div class="meta">
          <a href="/profile.html?u=${p.username}" class="username">@${p.username}</a>
          <div class="time">${timeAgo(p.created_at)}</div>
        </div>
        ${canDelete ? `<button class="btn-ghost" data-delete-post="${p.id}" title="Delete">&times;</button>` : ''}
      </div>
      <div class="post-content">${escapeHtml(p.content)}</div>
      ${p.image ? `<img class="post-image" src="${p.image}" alt=""/>` : ''}
      <div class="post-actions">
        <button data-like="${p.id}" class="${p.liked ? 'liked' : ''}">
          <svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="${p.liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <span data-like-count="${p.id}">${p.likeCount}</span>
        </button>
        <button data-toggle-comments="${p.id}">
          💬 <span>${p.commentCount}</span>
        </button>
      </div>
      <div class="comments" data-comments="${p.id}" style="display:none;"></div>
    </article>
  `;
}

async function loadComments(postId) {
  const wrap = document.querySelector(`[data-comments="${postId}"]`);
  if (!wrap) return;
  try {
    const comments = await API.get(`/api/comments/post/${postId}`);
    const u = API.user();
    wrap.innerHTML =
      comments
        .map(
          (c) => `
        <div class="comment">
          ${avatarHtml(c, 'sm')}
          <div class="bubble">
            <a href="/profile.html?u=${c.username}" class="username">@${c.username}</a>
            ${escapeHtml(c.content)}
          </div>
        </div>`
        )
        .join('') +
      (u
        ? `<form class="comment-form" data-comment-form="${postId}">
            <input type="text" name="content" placeholder="Add a comment..." required maxlength="1000"/>
            <button class="btn btn-sm" type="submit">Post</button>
          </form>`
        : '<p style="font-size:0.85rem;color:#6b7280;text-align:center;">Login to comment.</p>');

    const form = wrap.querySelector('[data-comment-form]');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const content = form.content.value.trim();
        if (!content) return;
        try {
          await API.post(`/api/comments/post/${postId}`, { content });
          form.reset();
          await loadComments(postId);
        } catch (err) {
          alert(err.message);
        }
      });
    }
  } catch (_) {}
}

function attachPostHandlers(container) {
  container.querySelectorAll('[data-like]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!API.user()) { window.location.href = '/login.html'; return; }
      const id = btn.dataset.like;
      const liked = btn.classList.contains('liked');
      try {
        const result = await (liked ? API.del(`/api/posts/${id}/like`) : API.post(`/api/posts/${id}/like`));
        btn.classList.toggle('liked', result.liked);
        const svg = btn.querySelector('svg');
        svg.setAttribute('fill', result.liked ? 'currentColor' : 'none');
        const countEl = btn.querySelector(`[data-like-count="${id}"]`);
        if (countEl) countEl.textContent = result.likeCount;
      } catch (e) { alert(e.message); }
    });
  });

  container.querySelectorAll('[data-toggle-comments]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleComments;
      const wrap = document.querySelector(`[data-comments="${id}"]`);
      if (!wrap) return;
      if (wrap.style.display === 'none') {
        wrap.style.display = 'block';
        loadComments(id);
      } else {
        wrap.style.display = 'none';
      }
    });
  });

  container.querySelectorAll('[data-delete-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      try {
        await API.del(`/api/posts/${btn.dataset.deletePost}`);
        const card = btn.closest('.post');
        card.parentNode.removeChild(card);
      } catch (e) { alert(e.message); }
    });
  });
}

window.renderPost = renderPost;
window.attachPostHandlers = attachPostHandlers;
