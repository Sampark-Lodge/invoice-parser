/* ============================================
   Feedbase — Admin Dashboard JavaScript
   ============================================ */

/* --- Session ID (for API consistency) --- */
function getSessionId() {
  var s = localStorage.getItem('feedbase_session');
  if (!s) {
    s = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
    localStorage.setItem('feedbase_session', s);
  }
  return s;
}

/* --- Toast --- */
function showToast(message, type) {
  var container = document.getElementById('toastContainer');
  if (!container) return;
  var toast = document.createElement('div');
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

/* --- API Helper --- */
async function apiFetch(path, options) {
  var opts = options || {};
  var headers = opts.headers || {};
  headers['Content-Type'] = 'application/json';
  headers['X-Session-Id'] = getSessionId();

  var res = await fetch(path, {
    method: opts.method || 'GET',
    headers: headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'include'
  });

  if (!res.ok) {
    var errMsg = 'Something went wrong';
    try {
      var errData = await res.json();
      errMsg = errData.error || errMsg;
    } catch (e) {
      errMsg = res.statusText || errMsg;
    }
    if (res.status === 401) {
      window.location.href = '/login.html';
      return;
    }
    throw new Error(errMsg);
  }

  return res.json();
}

/* --- State --- */
var allFeedback = [];
var currentUser = null;

/* --- Auth Check --- */
async function checkAuth() {
  try {
    currentUser = await apiFetch('/api/auth/me');
    if (currentUser && currentUser.email) {
      showAdminUI();
    } else {
      window.location.href = '/login.html';
    }
  } catch (e) {
    window.location.href = '/login.html';
  }
}

/* --- Show Admin UI --- */
function showAdminUI() {
  // Show hidden sections
  document.getElementById('adminHeader').style.display = '';
  document.getElementById('adminStats').style.display = '';
  document.getElementById('adminControls').style.display = '';
  document.getElementById('adminTableWrap').style.display = '';
  document.getElementById('adminLoading').style.display = 'none';

  // User info
  var name = currentUser.name || currentUser.email;
  var avatar = currentUser.picture || '';

  document.getElementById('adminNameDisplay').textContent = name;
  document.getElementById('adminName').textContent = name;
  document.getElementById('adminUserInfo').style.display = 'flex';

  var avatars = document.querySelectorAll('#adminAvatar, #adminAvatarLarge');
  avatars.forEach(function(img) {
    if (avatar) {
      img.src = avatar;
      img.alt = name;
    }
  });

  // Greeting
  var hour = new Date().getHours();
  var greeting = 'day';
  if (hour < 12) greeting = 'morning';
  else if (hour < 17) greeting = 'afternoon';
  else greeting = 'evening';
  document.getElementById('greetingTime').textContent = greeting;

  // Hide login, show logout
  document.getElementById('loginBtn').style.display = 'none';
  document.getElementById('logoutBtn').style.display = '';

  // Load data
  loadFeedback();
}

/* --- Load Feedback --- */
async function loadFeedback() {
  try {
    allFeedback = await apiFetch('/api/feedback');
    renderAdminTable();
    updateStats();
  } catch (err) {
    showToast('Failed to load feedback: ' + err.message, 'error');
  }
}

/* --- Update Stats --- */
function updateStats() {
  var total = allFeedback.length;
  var underReview = allFeedback.filter(function(f) { return (f.status || 'under-review') === 'under-review'; }).length;
  var planned = allFeedback.filter(function(f) { return f.status === 'planned'; }).length;
  var inProgress = allFeedback.filter(function(f) { return f.status === 'in-progress'; }).length;
  var completed = allFeedback.filter(function(f) { return f.status === 'completed'; }).length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statUnderReview').textContent = underReview;
  document.getElementById('statPlanned').textContent = planned;
  document.getElementById('statInProgress').textContent = inProgress;
  document.getElementById('statCompleted').textContent = completed;
}

/* --- Render Admin Table --- */
function renderAdminTable() {
  var tbody = document.getElementById('adminTableBody');
  if (!tbody) return;

  var filter = document.getElementById('adminFilter').value;
  var sort = document.getElementById('adminSort').value;

  var items = allFeedback.slice();

  // Filter
  if (filter !== 'all') {
    items = items.filter(function(f) {
      return (f.status || 'under-review') === filter;
    });
  }

  // Sort
  items.sort(function(a, b) {
    if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
    if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
    if (sort === 'most-upvotes') return (b.upvotes || 0) - (a.upvotes || 0);
    if (sort === 'least-upvotes') return (a.upvotes || 0) - (b.upvotes || 0);
    return 0;
  });

  if (items.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="6" style="text-align:center;padding:var(--space-8);color:var(--color-text-tertiary)">' +
        'No feedback items found' +
      '</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  items.forEach(function(item) {
    var tr = document.createElement('tr');
    var status = item.status || 'under-review';
    var category = item.category || 'feature';
    var statusText = status.replace(/-/g, ' ');
    statusText = statusText.replace(/\b\w/g, function(c) { return c.toUpperCase(); });

    tr.innerHTML =
      '<td>' +
        '<div class="admin-feedback-title">' + escapeHtml(item.title) + '</div>' +
        '<div class="admin-feedback-desc">' + escapeHtml((item.description || '').substring(0, 100)) + '</div>' +
      '</td>' +
      '<td><span class="category-badge ' + category + '">' + category + '</span></td>' +
      '<td style="font-weight:var(--font-weight-semibold)">' + (item.upvotes || 0) + '</td>' +
      '<td>' +
        '<select class="admin-status-select" data-id="' + item.id + '">' +
          '<option value="under-review"' + (status === 'under-review' ? ' selected' : '') + '>Under review</option>' +
          '<option value="planned"' + (status === 'planned' ? ' selected' : '') + '>Planned</option>' +
          '<option value="in-progress"' + (status === 'in-progress' ? ' selected' : '') + '>In progress</option>' +
          '<option value="completed"' + (status === 'completed' ? ' selected' : '') + '>Completed</option>' +
          '<option value="declined"' + (status === 'declined' ? ' selected' : '') + '>Declined</option>' +
        '</select>' +
      '</td>' +
      '<td>' +
        '<div class="admin-response-area">' +
          '<textarea data-id="' + item.id + '" placeholder="Write a response...">' + escapeHtml(item.adminResponse || '') + '</textarea>' +
          '<div class="response-actions">' +
            '<button class="btn btn-primary btn-sm btn-save-response" data-id="' + item.id + '">Save</button>' +
          '</div>' +
        '</div>' +
      '</td>' +
      '<td>' +
        '<div class="admin-actions">' +
          '<button class="btn btn-danger btn-sm btn-delete" data-id="' + item.id + '" data-title="' + escapeHtml(item.title) + '">Delete</button>' +
        '</div>' +
      '</td>';

    tbody.appendChild(tr);
  });
}

/* --- Event: Status Change --- */
function handleStatusChange(select) {
  var id = select.getAttribute('data-id');
  var status = select.value;

  updateStatus(id, status);
}

async function updateStatus(id, status) {
  try {
    await apiFetch('/api/admin/feedback/' + id, {
      method: 'PUT',
      body: { status: status }
    });
    showToast('Status updated', 'success');
    loadFeedback(); // refresh
  } catch (err) {
    showToast('Failed to update status: ' + err.message, 'error');
  }
}

/* --- Event: Save Response --- */
function handleSaveResponse(btn) {
  var id = btn.getAttribute('data-id');
  var textarea = document.querySelector('.admin-response-area textarea[data-id="' + id + '"]');
  if (!textarea) return;
  var response = textarea.value.trim();

  updateResponse(id, response);
}

async function updateResponse(id, response) {
  try {
    await apiFetch('/api/admin/feedback/' + id, {
      method: 'PUT',
      body: { adminResponse: response }
    });
    showToast('Response saved', 'success');
  } catch (err) {
    showToast('Failed to save response: ' + err.message, 'error');
  }
}

/* --- Event: Delete --- */
var deleteTargetId = null;

function handleDelete(btn) {
  deleteTargetId = btn.getAttribute('data-id');
  var title = btn.getAttribute('data-title');
  // Set modal message
  var msg = document.querySelector('#deleteModal .modal-body p');
  if (msg) {
    msg.textContent = 'Are you sure you want to delete "' + title + '"? This action cannot be undone.';
  }
  openDeleteModal();
}

function openDeleteModal() {
  var overlay = document.getElementById('deleteModal');
  overlay.classList.remove('closing');
  overlay.classList.add('open');
}

function closeDeleteModal() {
  var overlay = document.getElementById('deleteModal');
  overlay.classList.add('closing');
  setTimeout(function() {
    overlay.classList.remove('open', 'closing');
    deleteTargetId = null;
  }, 200);
}

async function confirmDelete() {
  if (!deleteTargetId) return;
  try {
    await apiFetch('/api/admin/feedback/' + deleteTargetId, {
      method: 'DELETE'
    });
    showToast('Feedback deleted', 'success');
    closeDeleteModal();
    loadFeedback();
  } catch (err) {
    showToast('Failed to delete: ' + err.message, 'error');
    closeDeleteModal();
  }
}

/* --- Utility --- */
function escapeHtml(str) {
  if (!str) return '';
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/* --- Init --- */
document.addEventListener('DOMContentLoaded', function() {
  getSessionId();

  // Auth check loads everything
  checkAuth();

  // Filter/Sort change
  document.getElementById('adminFilter').addEventListener('change', renderAdminTable);
  document.getElementById('adminSort').addEventListener('change', renderAdminTable);

  // Event delegation for dynamic content
  document.getElementById('adminTableBody').addEventListener('change', function(e) {
    if (e.target.classList.contains('admin-status-select')) {
      handleStatusChange(e.target);
    }
  });

  document.getElementById('adminTableBody').addEventListener('click', function(e) {
    var btn = e.target.closest('.btn-save-response');
    if (btn) {
      e.preventDefault();
      handleSaveResponse(btn);
    }

    var delBtn = e.target.closest('.btn-delete');
    if (delBtn) {
      e.preventDefault();
      handleDelete(delBtn);
    }
  });

  // Delete modal
  document.getElementById('deleteCancel').addEventListener('click', closeDeleteModal);
  document.getElementById('deleteModalClose').addEventListener('click', closeDeleteModal);
  document.getElementById('deleteConfirm').addEventListener('click', confirmDelete);
  document.getElementById('deleteModal').addEventListener('click', function(e) {
    if (e.target === this) closeDeleteModal();
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeDeleteModal();
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', async function() {
    try {
      await fetch('/api/auth/logout', { method: 'GET', credentials: 'include' });
      window.location.href = '/login.html';
    } catch (e) {
      window.location.href = '/login.html';
    }
  });

  // Mobile toggle
  document.getElementById('mobileToggle').addEventListener('click', function() {
    document.getElementById('mainNav').classList.toggle('open');
  });
});
