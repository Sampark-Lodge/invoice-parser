var express = require('express');
var { OAuth2Client } = require('google-auth-library');
var router = express.Router();

function getOAuth2Client(req) {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    (req.headers['x-forwarded-proto'] || 'http') + '://' + req.headers.host + '/api/auth/callback'
  );
}

// GET /api/auth/google — redirect to Google consent
router.get('/google', function(req, res) {
  var oauth2Client = getOAuth2Client(req);
  var url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['profile', 'email']
  });
  res.redirect(url);
});

// GET /api/auth/callback — handle Google OAuth callback
router.get('/callback', function(req, res) {
  var oauth2Client = getOAuth2Client(req);
  var code = req.query.code;
  if (!code) {
    return res.status(400).send('Missing authorization code');
  }
  oauth2Client.getToken(code, function(err, tokens) {
    if (err) {
      console.error('Token error:', err);
      return res.status(400).send('Authentication failed');
    }
    oauth2Client.setCredentials(tokens);

    var ticket = oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    ticket.then(function(ticketData) {
      var payload = ticketData.getPayload();
      req.session.user = {
        email: payload.email,
        name: payload.name,
        picture: payload.picture
      };
      req.session.save(function() {
        var redirectUrl = process.env.APP_URL || '/';
        res.redirect(redirectUrl);
      });
    }).catch(function(err) {
      console.error('Verify error:', err);
      res.status(400).send('Verification failed');
    });
  });
});

// GET /api/auth/me — return current user
router.get('/me', function(req, res) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json(req.session.user);
});

// GET /api/auth/logout — destroy session
router.get('/logout', function(req, res) {
  req.session.destroy(function() {
    res.redirect('/');
  });
});

// Middleware: require admin
function requireAdmin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  var adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(function(e) { return e.trim(); });
  if (adminEmails.indexOf(req.session.user.email) === -1) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  next();
}

module.exports = { router: router, requireAdmin: requireAdmin };
