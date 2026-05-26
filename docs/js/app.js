/* ============================================
   Feedbase — Public Board JavaScript
   ============================================ */

/* --- Session ID Management --- */
function getSessionId() {
  let sessionId = localStorage.getItem('feedbase_session');
  if (!sessionId) {
    sessionId = crypto.randomUUID ? crypto.randomUUID() : generateUUID();
    localStorage.setItem('feedbase_session', sessionId);
  }
  return sessionId;
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

/* --- Relative Time Formatter --- */
function timeAgo(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return diffMin + 'm ago';
  if (diffHour < 24) return diffHour + 'h ago';
  if (diffDay < 7) return diffDay + 'd ago';
  if (diffWeek < 5) return diffWeek + 'w ago';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* --- Toast Notifications --- */
function showToast(message, type) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' toast-error' : type === 'success' ? ' toast-success' : '');
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(function() {
    toast.classList.add('toast-exit');
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 200);
  }, 3500);
}

/* --- Modal Management --- */
function openModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (!overlay) return;
  overlay.classList.remove('closing');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (!overlay) return;
  overlay.classList.add('closing');
  setTimeout(function() {
    overlay.classList.remove('open', 'closing');
    document.body.style.overflow = '';
  }, 200);
}

/* --- API Helper --- */
async function apiFetch(path, options) {
  const opts = options || {};
  const headers = opts.headers || {};
  headers['Content-Type'] = 'application/json';
  headers['X-Session-Id'] = getSessionId();

  const res = await fetch(path, {
    method: opts.method || 'GET',
    headers: headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });

  if (!res.ok) {
    let errMsg = 'Something went wrong';
    try {
      const errData = await res.json();
      errMsg = errData.error || errMsg;
    } catch (e) {
      errMsg = res.statusText || errMsg;
    }
    throw new Error(errMsg);
  }

  return res.json();
}

/* --- Feedback Card Rendering --- */
function renderFeedbackCard(item, index) {
  const staggerClass = 'stagger-' + Math.min((index % 8) + 1, 8);
  const upvoters = item.upvoters || [];
  const sessionId = getSessionId();
  const hasUpvoted = upvoters.indexOf(sessionId) !== -1;

  const card = document.createElement('div');
  card.className = 'feedback-card ' + staggerClass;
  card.setAttribute('data-id', item.id);
  card.setAttribute('data-status', item.status || 'under-review');

  const statusText = item.status ? item.status.replace(/-/g, ' ') : 'Under review';
  const desc = item.description || '';
  const truncatedDesc = desc.length > 150 ? desc.substring(0, 150) + '...' : desc;

  card.innerHTML =
    '<div class="feedback-card-left">' +
      '<button class="btn-upvote' + (hasUpvoted ? ' upvoted' : '') + '" data-id="' + item.id + '" data-upvoted="' + hasUpvoted + '">' +
        '<span class="upvote-arrow">&#8593;</span>' +
        '<span class="upvote-count">' + (item.upvotes || 0) + '</span>' +
      '</button>' +
    '</div>' +
    '<div class="feedback-card-right">' +
      '<div class="feedback-card-top">' +
        '<div>' +
          '<h3 class="feedback-title">' + escapeHtml(item.title || 'Untitled') + '</h3>' +
          '<div class="feedback-desc">' + escapeHtml(truncatedDesc) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="feedback-meta">' +
        '<span class="category-badge ' + (item.category || 'feature') + '">' + (item.category || 'feature') + '</span>' +
        '<span class="status-badge ' + (item.status || 'under-review') + '">' + toTitleCase(statusText) + '</span>' +
        '<span class="feedback-date">' + timeAgo(item.createdAt) + '</span>' +
      '</div>' +
      (item.adminResponse ? '<div class="feedback-card-footer"><span class="admin-response-preview">&#10003; Admin responded</span></div>' : '') +
    '</div>';

  // Upvote click handler
  var upvoteBtn = card.querySelector('.btn-upvote');
  if (upvoteBtn) {
    upvoteBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      handleUpvote(this, item.id);
    });
  }

  return card;
}

/* --- Upvote Handler --- */
async function handleUpvote(btn, id) {
  if (btn.classList.contains('upvoted')) return;

  try {
    const data = await apiFetch('/api/feedback/' + id + '/upvote', { method: 'POST' });
    btn.classList.add('upvoted');
    btn.setAttribute('data-upvoted', 'true');
    var countSpan = btn.querySelector('.upvote-count');
    if (countSpan) countSpan.textContent = data.upvotes || 0;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* --- Fetch & Render Feedback --- */
let allFeedback = [];
let currentFilter = 'all';

async function fetchFeedback() {
  const grid = document.getElementById('feedbackGrid');
  if (!grid) return;

  try {
    const data = await apiFetch('/api/feedback');
    allFeedback = data;
    renderFeedback(currentFilter);
  } catch (err) {
    showToast('Failed to load feedback', 'error');
    grid.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-state-icon">!</div>' +
        '<h3>Could not load feedback</h3>' +
        '<p>' + escapeHtml(err.message) + '</p>' +
        '<button class="btn btn-outline" style="margin-top:var(--space-4)" onclick="location.reload()">Try again</button>' +
      '</div>';
  }
}

function renderFeedback(filter) {
  const grid = document.getElementById('feedbackGrid');
  if (!grid) return;

  currentFilter = filter || 'all';

  var filtered = allFeedback;
  if (currentFilter !== 'all') {
    filtered = allFeedback.filter(function(item) {
      return (item.status || 'under-review') === currentFilter;
    });
  }

  // Update count
  var countEl = document.getElementById('feedbackCount');
  if (countEl) {
    countEl.textContent = filtered.length + ' ' + (filtered.length === 1 ? 'item' : 'items');
  }

  if (filtered.length === 0) {
    grid.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-state-icon">&#9998;</div>' +
        '<h3>No feedback yet</h3>' +
        '<p>' + (currentFilter === 'all' ? 'Be the first to submit feedback!' : 'No items with this status.') + '</p>' +
      '</div>';
    return;
  }

  grid.innerHTML = '';
  filtered.forEach(function(item, i) {
    grid.appendChild(renderFeedbackCard(item, i));
  });
}

/* --- Submit Feedback --- */
async function submitFeedback() {
  const title = document.getElementById('feedbackTitle').value.trim();
  const description = document.getElementById('feedbackDesc').value.trim();
  const category = document.getElementById('feedbackCategory').value;

  if (!title) {
    showToast('Please enter a title', 'error');
    document.getElementById('feedbackTitle').focus();
    return;
  }
  if (!description) {
    showToast('Please enter a description', 'error');
    document.getElementById('feedbackDesc').focus();
    return;
  }

  var submitBtn = document.getElementById('modalSubmit');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    await apiFetch('/api/feedback', {
      method: 'POST',
      body: { title: title, description: description, category: category }
    });

    closeModal('submitModal');
    showToast('Feedback submitted successfully!', 'success');

    // Reset form
    document.getElementById('feedbackForm').reset();

    // Refresh
    await fetchFeedback();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit feedback';
  }
}

/* --- Utility: Escape HTML --- */
function escapeHtml(str) {
  if (!str) return '';
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

function toTitleCase(str) {
  return str.replace(/\b\w/g, function(c) { return c.toUpperCase(); });
}

/* --- Check Auth (show avatar if logged in) --- */
async function checkAuth() {
  try {
    const user = await apiFetch('/api/auth/me');
    if (user && user.email) {
      var loginBtn = document.getElementById('loginBtn');
      var getStartedBtn = document.getElementById('getStartedBtn');
      if (loginBtn) {
        loginBtn.href = '/admin.html';
        loginBtn.textContent = 'Dashboard';
      }
      if (getStartedBtn) {
        getStartedBtn.href = '/admin.html';
        getStartedBtn.textContent = 'Go to dashboard';
      }
    }
  } catch (e) {
    // Not logged in — show default buttons
  }
}

/* --- Init --- */
document.addEventListener('DOMContentLoaded', function() {
  // Session ID
  getSessionId();

  // Load feedback
  fetchFeedback();

  // Auth check
  checkAuth();

  // Filter buttons
  var filterBar = document.getElementById('filterBar');
  if (filterBar) {
    filterBar.addEventListener('click', function(e) {
      var btn = e.target.closest('.filter-btn');
      if (!btn) return;

      filterBar.querySelectorAll('.filter-btn').forEach(function(b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      renderFeedback(btn.getAttribute('data-filter'));
    });
  }

  // Submit modal trigger
  var heroSubmitBtn = document.getElementById('heroSubmitBtn');
  var submitBtn = document.getElementById('submitBtn');

  if (heroSubmitBtn) {
    heroSubmitBtn.addEventListener('click', function() { openModal('submitModal'); });
  }
  if (submitBtn) {
    submitBtn.addEventListener('click', function() { openModal('submitModal'); });
  }

  // Modal close
  var modalClose = document.getElementById('modalClose');
  var modalCancel = document.getElementById('modalCancel');
  if (modalClose) modalClose.addEventListener('click', function() { closeModal('submitModal'); });
  if (modalCancel) modalCancel.addEventListener('click', function() { closeModal('submitModal'); });

  // Close modal on overlay click
  var submitModal = document.getElementById('submitModal');
  if (submitModal) {
    submitModal.addEventListener('click', function(e) {
      if (e.target === submitModal) closeModal('submitModal');
    });
  }

  // Escape key closes modal
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeModal('submitModal');
    }
  });

  // Submit form
  var modalSubmit = document.getElementById('modalSubmit');
  if (modalSubmit) {
    modalSubmit.addEventListener('click', submitFeedback);
  }

  // Enter in title field submits (shift+enter in textarea for newline)
  var feedbackForm = document.getElementById('feedbackForm');
  if (feedbackForm) {
    feedbackForm.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && e.target.id === 'feedbackTitle') {
        e.preventDefault();
        document.getElementById('feedbackDesc').focus();
      }
    });
  }

  // Mobile toggle
  var mobileToggle = document.getElementById('mobileToggle');
  if (mobileToggle) {
    mobileToggle.addEventListener('click', function() {
      document.getElementById('mainNav').classList.toggle('open');
    });
  }
});
