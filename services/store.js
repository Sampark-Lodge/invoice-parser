var fs = require('fs');
var path = require('path');

var dataDir = path.join(__dirname, '..', 'data');
var feedbackFile = path.join(dataDir, 'feedback.json');

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function loadFeedback() {
  ensureDataDir();
  if (!fs.existsSync(feedbackFile)) {
    return [];
  }
  try {
    var raw = fs.readFileSync(feedbackFile, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function saveFeedback(feedback) {
  ensureDataDir();
  fs.writeFileSync(feedbackFile, JSON.stringify(feedback, null, 2), 'utf8');
}

function getFeedback(id) {
  var all = loadFeedback();
  return all.find(function(f) { return f.id === id; }) || null;
}

function createFeedback(data) {
  var all = loadFeedback();
  var now = new Date().toISOString();
  var item = {
    id: require('uuid').v4(),
    title: data.title,
    description: data.description,
    category: data.category || 'feature',
    status: 'under-review',
    upvotes: 0,
    upvoters: [],
    createdAt: now,
    updatedAt: now,
    adminResponse: ''
  };
  all.unshift(item);
  saveFeedback(all);
  return item;
}

function updateFeedback(id, updates) {
  var all = loadFeedback();
  var idx = all.findIndex(function(f) { return f.id === id; });
  if (idx === -1) return null;
  var item = all[idx];
  if (updates.status) item.status = updates.status;
  if (updates.adminResponse !== undefined) item.adminResponse = updates.adminResponse;
  item.updatedAt = new Date().toISOString();
  all[idx] = item;
  saveFeedback(all);
  return item;
}

function deleteFeedback(id) {
  var all = loadFeedback();
  var idx = all.findIndex(function(f) { return f.id === id; });
  if (idx === -1) return false;
  all.splice(idx, 1);
  saveFeedback(all);
  return true;
}

function upvoteFeedback(id, sessionId) {
  var all = loadFeedback();
  var idx = all.findIndex(function(f) { return f.id === id; });
  if (idx === -1) return null;
  var item = all[idx];
  if (item.upvoters.indexOf(sessionId) !== -1) {
    return { item: item, alreadyUpvoted: true };
  }
  item.upvotes++;
  item.upvoters.push(sessionId);
  item.updatedAt = new Date().toISOString();
  all[idx] = item;
  saveFeedback(all);
  return { item: item, alreadyUpvoted: false };
}

function getStats() {
  var all = loadFeedback();
  return {
    total: all.length,
    underReview: all.filter(function(f) { return f.status === 'under-review'; }).length,
    planned: all.filter(function(f) { return f.status === 'planned'; }).length,
    inProgress: all.filter(function(f) { return f.status === 'in-progress'; }).length,
    completed: all.filter(function(f) { return f.status === 'completed'; }).length,
    declined: all.filter(function(f) { return f.status === 'declined'; }).length
  };
}

module.exports = {
  loadFeedback: loadFeedback,
  saveFeedback: saveFeedback,
  getFeedback: getFeedback,
  createFeedback: createFeedback,
  updateFeedback: updateFeedback,
  deleteFeedback: deleteFeedback,
  upvoteFeedback: upvoteFeedback,
  getStats: getStats
};
