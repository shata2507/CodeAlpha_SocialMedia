const params = new URLSearchParams(location.search);
const username = params.get('u');
const headerEl = document.getElementById('profile-header');
const postsEl = document.getElementById('profile-posts');

if (!username) {
  headerEl.innerHTML = '<div class="alert alert-error">Missing username.</div>';
}

async function load() {
  try {
    const profile = await API.get(`/api/users/${username}`);
    const me = API.user();
    const isMe = me && me.username === profile.username;

    headerEl.innerHTML = `
      ${avatarHtml(profile, 'lg')}
      <div style="flex:1;">
        <h2>@${profile.username}</h2>
        <p style="color:#6b7280;margin:0.5rem 0;">${escapeHtml(profile.bio) || 'No bio yet.'}</p>
        <div class="profile-stats">
          <div><strong>${profile.postCount}</strong> posts</div>
          <div><strong>${profile.followers}</strong> followers</div>
          <div><strong>${profile.following}</strong> following</div>
        </div>
      </div>
      <div>
        ${isMe
          ? `<button class="btn btn-outline" id="edit-btn">Edit Profile</button>`
          : me
          ? `<button class="btn ${profile.isFollowing ? 'btn-outline' : ''}" id="follow-btn" data-id="${profile.id}">${profile.isFollowing ? 'Following' : 'Follow'}</button>`
          : ''}
      </div>
    `;

    if (isMe) {
      document.getElementById('edit-btn').addEventListener('click', () => editProfile(profile));
    } else if (me) {
      document.getElementById('follow-btn').addEventListener('click', toggleFollow);
    }

    const posts = await API.get('/api/posts?user=' + encodeURIComponent(username));
    if (posts.length === 0) {
      postsEl.innerHTML = '<div class="empty">No posts yet.</div>';
    } else {
      postsEl.innerHTML = posts.map(renderPost).join('');
      attachPostHandlers(postsEl);
    }
  } catch (e) {
    headerEl.innerHTML = `<div class="alert alert-error">${e.message}</div>`;
  }
}

async function toggleFollow() {
  const btn = document.getElementById('follow-btn');
  const id = btn.dataset.id;
  const isFollowing = btn.textContent.trim() === 'Following';
  try {
    await (isFollowing ? API.del(`/api/users/${id}/follow`) : API.post(`/api/users/${id}/follow`));
    load();
  } catch (e) { alert(e.message); }
}

function editProfile(profile) {
  const newBio = prompt('Update your bio:', profile.bio || '');
  if (newBio === null) return;
  const newAvatar = prompt('Avatar URL (leave blank for default):', profile.avatar || '');
  if (newAvatar === null) return;
  API.put('/api/users/me', { bio: newBio, avatar: newAvatar })
    .then(() => load())
    .catch((e) => alert(e.message));
}

if (username) load();
