var express = require('express');
var store = require('../services/store');
var router = express.Router();

// GET /api/roadmap — feedback grouped by status
router.get('/', function(req, res) {
  var all = store.loadFeedback();
  var result = {
    planned: all.filter(function(f) { return f.status === 'planned'; }).sort(function(a, b) { return b.upvotes - a.upvotes; }),
    in_progress: all.filter(function(f) { return f.status === 'in-progress'; }).sort(function(a, b) { return b.upvotes - a.upvotes; }),
    completed: all.filter(function(f) { return f.status === 'completed'; }).sort(function(a, b) { return b.upvotes - a.upvotes; })
  };
  res.json(result);
});

module.exports = router;
