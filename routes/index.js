var express = require('express');
var router = express.Router();
var path = require('path');


/* GET home page. */
// localhost:3000/
// This never actually runs, because public/index.html gets sent first
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Express' });
});


// localhost:3000/port
// This sends the port number as JSON (the chat uses it to connect to the WebSocket)
router.get('/port', function(req, res, next) {
  console.log(process.env.PORT || 3000);
  res.json({port: process.env.PORT || 3000});
});

module.exports = router;