var express = require('express');
var store = require('../services/store');
var router = express.Router();

// GET /api/feedback — list all feedback, sorted by upvotes desc
router.get('/', function(req, res) {
  var all = store.loadFeedback();
  var status = req.query.status;
  if (status) {
    all = all.filter(function(f) { return f.status === status; });
  }
  all.sort(function(a, b) { return b.upvotes - a.upvotes; });
  res.json(all);
});

// GET /api/feedback/:id — single feedback
router.get('/:id', function(req, res) {
  var item = store.getFeedback(req.params.id);
  if (!item) return res.status(404).json({ error: 'Feedback not found' });
  res.json(item);
});

// POST /api/feedback — submit new feedback
router.post('/', function(req, res) {
  var title = (req.body.title || '').trim();
  var description = (req.body.description || '').trim();
  var category = req.body.category || 'feature';

  if (!title || !description) {
    return res.status(400).json({ error: 'Title and description are required' });
  }
  if (title.length > 200) {
    return res.status(400).json({ error: 'Title too long (max 200 chars)' });
  }
  if (['bug', 'feature', 'improvement'].indexOf(category) === -1) {
    category = 'feature'; // normalize
  }

  var item = store.createFeedback({ title: title, description: description, category: category });
  res.status(201).json(item);
});

// POST /api/feedback/:id/upvote — upvote feedback
router.post('/:id/upvote', function(req, res) {
  var sessionId = req.headers['x-session-id'] || req.body.sessionId;
  if (!sessionId) {
    return res.status(400).json({ error: 'Session ID required' });
  }
  var result = store.upvoteFeedback(req.params.id, sessionId);
  if (!result) return res.status(404).json({ error: 'Feedback not found' });
  if (result.alreadyUpvoted) {
    return res.status(409).json({ error: 'Already upvoted', upvotes: result.item.upvotes });
  }
  res.json({ upvotes: result.item.upvotes });
});

// PUT /api/admin/feedback/:id — admin update status/response
router.put('/:id', function(req, res) {
  var item = store.getFeedback(req.params.id);
  if (!item) return res.status(404).json({ error: 'Feedback not found' });

  var updates = {};
  if (req.body.status) {
    var validStatuses = ['under-review', 'planned', 'in-progress', 'completed', 'declined'];
    if (validStatuses.indexOf(req.body.status) === -1) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    updates.status = req.body.status;
  }
  if (req.body.adminResponse !== undefined) {
    updates.adminResponse = req.body.adminResponse;
  }
  var updated = store.updateFeedback(req.params.id, updates);
  res.json(updated);
});

// DELETE /api/admin/feedback/:id — admin delete
router.delete('/:id', function(req, res) {
  var ok = store.deleteFeedback(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Feedback not found' });
  res.json({ deleted: true });
});

module.exports = router;
