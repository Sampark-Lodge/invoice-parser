/* ============================================
   Feedbase — Roadmap JavaScript
   ============================================ */

/* --- Session ID (for consistency) --- */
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

/* --- API Helper --- */
async function apiFetch(path) {
  var res = await fetch(path, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Session-Id': getSessionId()
    }
  });
  if (!res.ok) {
    var errMsg = 'Something went wrong';
    try {
      var errData = await res.json();
      errMsg = errData.error || errMsg;
    } catch (e) {
      errMsg = res.statusText || errMsg;
    }
    throw new Error(errMsg);
  }
  return res.json();
}

/* --- Escape HTML --- */
function escapeHtml(str) {
  if (!str) return '';
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/* --- Column Config --- */
var COLUMNS = [
  { key: 'planned', title: 'Planned', icon: '&#128203;' },
  { key: 'in_progress', title: 'In Progress', icon: '&#9881;' },
  { key: 'completed', title: 'Completed', icon: '&#10003;' }
];

/* --- Render Roadmap Item --- */
function renderRoadmapItem(item, index) {
  var stagger = 'stagger-' + Math.min((index % 8) + 1, 8);
  var desc = item.description || '';
  var truncated = desc.length > 100 ? desc.substring(0, 100) + '...' : desc;
  var category = item.category || 'feature';

  var div = document.createElement('div');
  div.className = 'roadmap-item ' + stagger;
  div.innerHTML =
    '<div class="roadmap-item-title">' + escapeHtml(item.title) + '</div>' +
    (truncated ? '<div class="roadmap-item-desc">' + escapeHtml(truncated) + '</div>' : '') +
    '<div class="roadmap-item-meta">' +
      '<span class="category-badge ' + category + '">' + category + '</span>' +
      '<span class="feedback-date">' + (item.upvotes || 0) + ' upvotes</span>' +
    '</div>';

  return div;
}

/* --- Render Column --- */
function renderColumn(col, items) {
  var column = document.createElement('div');
  column.className = 'roadmap-column';

  var header = document.createElement('div');
  header.className = 'roadmap-column-header';
  header.innerHTML =
    '<h3>' + col.icon + ' ' + col.title + '</h3>' +
    '<span class="count">' + items.length + '</span>';

  var body = document.createElement('div');
  body.className = 'roadmap-column-body';

  if (items.length === 0) {
    body.innerHTML =
      '<div class="roadmap-empty">' +
        '<div class="roadmap-empty-icon">' + col.icon + '</div>' +
        '<p>Nothing ' + col.title.toLowerCase() + ' yet</p>' +
      '</div>';
  } else {
    items.forEach(function(item, i) {
      body.appendChild(renderRoadmapItem(item, i));
    });
  }

  column.appendChild(header);
  column.appendChild(body);
  return column;
}

/* --- Fetch & Render --- */
async function loadRoadmap() {
  var container = document.getElementById('roadmapColumns');
  if (!container) return;

  try {
    var data = await apiFetch('/api/roadmap');

    container.innerHTML = '';

    COLUMNS.forEach(function(col) {
      var apiKey = col.key;
      var items = data[apiKey] || [];
      container.appendChild(renderColumn(col, items));
    });
  } catch (err) {
    container.innerHTML =
      '<div class="empty-state" style="grid-column:1/-1">' +
        '<div class="empty-state-icon">!</div>' +
        '<h3>Could not load roadmap</h3>' +
        '<p>' + escapeHtml(err.message) + '</p>' +
        '<button class="btn btn-outline" style="margin-top:var(--space-4)" onclick="location.reload()">Try again</button>' +
      '</div>';
  }
}

/* --- Init --- */
document.addEventListener('DOMContentLoaded', function() {
  getSessionId();
  loadRoadmap();

  // Mobile toggle
  var mobileToggle = document.getElementById('mobileToggle');
  if (mobileToggle) {
    mobileToggle.addEventListener('click', function() {
      document.getElementById('mainNav').classList.toggle('open');
    });
  }
});
