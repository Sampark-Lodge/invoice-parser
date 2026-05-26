var express = require('express');
var session = require('express-session');
var path = require('path');
var fs = require('fs');

// Ensure data directory exists
var dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

var app = express();
var PORT = process.env.PORT || 3100;
var APP_URL = process.env.APP_URL || 'http://localhost:' + PORT;

// CORS — allow the app's own origin for session cookies
app.use(function(req, res, next) {
  var origin = req.headers.origin;
  if (origin && origin === APP_URL) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Session-Id');
  }
  if (req.method === 'OPTIONS') { return res.sendStatus(204); }
  next();
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session
var sessSettings = {
  secret: process.env.SESSION_SECRET || 'feedbase-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
};
if (process.env.NODE_ENV === 'production') {
  sessSettings.cookie.secure = true;
  sessSettings.cookie.sameSite = 'none';
}
app.use(session(sessSettings));

// Import routes
var authModule = require('./routes/auth');
var authRoutes = authModule.router;
var requireAdmin = authModule.requireAdmin;
var feedbackRoutes = require('./routes/feedback');
var adminRoutes = require('./routes/admin');
var roadmapRoutes = require('./routes/roadmap');

// Mount public API routes
app.use('/api/auth', authRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/roadmap', roadmapRoutes);

// Mount admin routes (protected)
app.use('/api/admin', requireAdmin, adminRoutes);

// Serve static pages
app.get('/', function(req, res) {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', function(req, res) {
  if (req.session.user) {
    return res.redirect('/admin');
  }
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/admin', function(req, res) {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/pricing', function(req, res) {
  res.sendFile(path.join(__dirname, 'public', 'pricing.html'));
});

app.get('/roadmap', function(req, res) {
  res.sendFile(path.join(__dirname, 'public', 'roadmap.html'));
});

// Start server
app.listen(PORT, function() {
  console.log('Feedbase running on port ' + PORT);
  console.log('Open: http://localhost:' + PORT);
});
