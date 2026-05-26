var express = require('express');
var store = require('../services/store');
var router = express.Router();

// GET /api/admin/stats — dashboard stats
router.get('/stats', function(req, res) {
  res.json(store.getStats());
});

// PUT /api/admin/feedback/:id — update status/response
router.put('/feedback/:id', function(req, res) {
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

// DELETE /api/admin/feedback/:id — delete feedback
router.delete('/feedback/:id', function(req, res) {
  var ok = store.deleteFeedback(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Feedback not found' });
  res.json({ deleted: true });
});

module.exports = router;
