var express = require('express');
var router = express.Router();
/*
// localhost:3000/users/
router.get('/', function(req, res, next) {
  res.send('respond with a resource');
});
*/

// new stuff
var path = require('path');
// Connect to process.env.DATABASE_URL when your app initializes:
// get only Client class from pg package
const Client = require('pg').Client;

// create an instance from Client
const client = new Client({
  connectionString: process.env.DATABASE_URL
});

// connect to the DATABASE_URL
client.connect();

var passport = require('passport');
var bcrypt = require('bcryptjs');

router.get('/logout', function(req, res, next){
  req.logout(function(err) {
    if (err) {
      console.log("unable to logout:", err);
      return next(err);
    }
  });   
  res.redirect('/'); // Successful. redirect to localhost:3000/
});



function loggedIn(req, res, next) {
  if (req.user) {
    next(); // req.user exists, go to the next function (right after loggedIn)
  } else {
    res.redirect('/users/login'); // user doesn't exists redirect to localhost:3000/users/login
  }
}

router.get('/home',loggedIn, function(req, res){
  // req.user: passport middleware adds "user" object to HTTP req object
    
  if (req.user.isadmin === 'admin') {
    return res.sendFile(path.join(__dirname,'..', 'public','homeadmin.html'));
  }
  res.sendFile(path.join(__dirname,'..', 'public','homepage.html'));
});


function notLoggedIn(req, res, next) {
  if (!req.user) {
    next();
  } else {
    let prefer = req.user.prefer;
    res.redirect('/users/home');
  }
}

// localhost:3000/users/login
router.get('/login', notLoggedIn, function(req, res){
  //success is set true in sign up page
  res.sendFile(path.join(__dirname,'..', 'public','login.html'));
});

// localhost:3000/users/login
// authentication locally (not using passport-google, passport-twitter, passport-github...)
router.post('/login',
  passport.authenticate('local', {
    failureRedirect: '/users/login?message=Incorrect+credentials'
  }),
  function(req, res, next) {
    let prefer = req.user.prefer;
    console.log("preferred Name: ", prefer);
    res.redirect('/users/home');
});


router.get('/signup',function(req, res) {
  // If logged in, go to profile page
  if(req.user) {
    let prefer = req.user.prefer;
    if (prefer === undefined ) {
      prefer = req.user.fullname;
    }
    return res.redirect('/users/profile?name='+prefer);
  }
  res.sendFile(path.join(__dirname,'..', 'public','signup.html'));
});

function createUser(req, res, next){
  var salt = bcrypt.genSaltSync(10);
  var password = bcrypt.hashSync(req.body.password, salt);

  client.query('INSERT INTO projectusers (username, password, fullname, prefer) VALUES($1, $2, $3, $4)', [req.body.username, password,req.body.fullname,req.body.prefer], function(err, result) {
    if (err) {
      console.log("unable to query INSERT");
      return next(err); // throw error.
    }
    console.log("User created successfully");
    res.redirect('/users/login?message=We+created+your+account+successfully!');
  });
}

router.post('/signup', function(req, res, next) {
  client.query('SELECT * FROM projectusers WHERE username=$1',[req.body.username], function(err,result){
    if (err) {
      console.log("sql error ");
      next(err); // throw error.
    }
    else if (result.rows.length > 0) {
      console.log("user exists");
      res.redirect('/users/signup?error=User+exists');
    }
    else {
      console.log("no user with that name");
      createUser(req, res, next);
    }
  });
});

router.get('/chatroom', function(req, res, next) {
  res.sendFile(path.join(__dirname,'..', 'public','chatroom.html'));
});

router.get('/profile', function(req, res, next) {
  if(req.user) {
    let prefer = req.user.prefer;
    if (prefer === undefined ) {
      prefer = req.user.fullname;
    }
    return res.sendFile(path.join(__dirname,'..', 'public','profile.html'));
  }
  res.redirect('/users/login?message=Please+login+first');
});

// Get the current active topic
router.get('/topic', function (req, res) {
  const getCurrentTopic = req.app.get('getCurrentTopic');
  const topic = getCurrentTopic ? getCurrentTopic() : 'Sports';
  res.json({ topic });
});

//change the current topic 
router.post('/topic', function (req, res) {
  const { topic } = req.body;
  if (!topic) {
    return res.status(400).json({ error: 'Topic is required' });
  }

  const show = req.app.get('showTopic');
  if (show) {
    show(topic);
  }

  res.json({ topic });
});


router.get('/port', function(req, res, next) {
  console.log(process.env.PORT || 3000);
  res.json({port: process.env.PORT || 3000});
});


module.exports = router;