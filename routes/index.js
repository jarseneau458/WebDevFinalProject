// routes/index.js
// Routes at the top level of the site (localhost:3000/...): the start page and /port.

var express = require('express');
var router = express.Router();
var path = require('path');


/* GET home page. */
// localhost:3000/
// This route never actually runs: express.static in app.js finds public/index.html first
// and sends that, so the start page is just that HTML file.
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Express' });
});


// localhost:3000/port
// Returns the server's port number as JSON, e.g. { port: 3000 }.
// chat.js asks for this so it can build the WebSocket address (ws://localhost:3000/chat).
// On Render there's no port in the address, so chat.js uses wss://<site>/chat instead.
router.get('/port', function(req, res, next) {
  console.log(process.env.PORT || 3000);
  res.json({port: process.env.PORT || 3000});
});

module.exports = router;