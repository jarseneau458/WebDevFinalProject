// routes/users.js
// All the pages and form actions under localhost:3000/users/...
// login, signup, logout, home (categories page), profile, chatroom, voting and change password.
// Uses passport for logging in, bcrypt to hash passwords, and pg to talk to the projectusers table.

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

// localhost:3000/users/logout
// Logs the user out (passport removes req.user from the session), then goes to the start page
router.get('/logout', function(req, res, next){
  req.logout(function(err) {
    if (err) {
      console.log("unable to logout:", err);
      return next(err);
    }
  });   
  res.redirect('/'); // Successful. redirect to localhost:3000/
});



// Middleware: put loggedIn in front of a route's function to make that page members-only.
// If nobody is logged in, they get sent to the login page instead.
function loggedIn(req, res, next) {
  if (req.user) {
    next(); // req.user exists, go to the next function (right after loggedIn)
  } else {
    res.redirect('/users/login'); // user doesn't exists redirect to localhost:3000/users/login
  }
}

// localhost:3000/users/home
// The categories (voting) page. Admins (isadmin = 'admin' in the database) get homeadmin.html,
// everyone else gets homepage.html.
router.get('/home',loggedIn, function(req, res){
  // req.user: passport middleware adds "user" object to HTTP req object
    
  if (req.user.isadmin === 'admin') {
    return res.sendFile(path.join(__dirname,'..', 'public','homeadmin.html'));
  }
  res.sendFile(path.join(__dirname,'..', 'public','homepage.html'));
});


// Middleware: the opposite of loggedIn. If you're already logged in, skip the login page and go home.
function notLoggedIn(req, res, next) {
  if (!req.user) {
    next();
  } else {
    let prefer = req.user.prefer;
    res.redirect('/users/home');
  }
}

// localhost:3000/users/login
// Shows the login form
router.get('/login', notLoggedIn, function(req, res){
  //success is set true in sign up page
  res.sendFile(path.join(__dirname,'..', 'public','login.html'));
});

// localhost:3000/users/login
// authentication locally (not using passport-google, passport-twitter, passport-github...)
// The login form submits here. passport.authenticate runs the LocalStrategy in app.js, which
// looks up the username and checks the password with bcrypt.
// Wrong -> back to the login page with a message. Right -> the function below runs and goes home.
router.post('/login',
  passport.authenticate('local', {
    failureRedirect: '/users/login?message=Incorrect+credentials'
  }),
  function(req, res, next) {
    let prefer = req.user.prefer;
    console.log("preferred Name: ", prefer);
    res.redirect('/users/home');
});


// localhost:3000/users/signup
// Shows the signup form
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

// Helper used by POST /signup: hashes the password with bcrypt (we never store the real
// password) and INSERTs the new user into the projectusers table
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

// localhost:3000/users/signup
// The signup form submits here. First check the username isn't taken, then call createUser()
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

// localhost:3000/users/chatroom
// Sends the chatroom page. The live chat itself doesn't use routes; it runs over the
// WebSocket server in bin/www (chat.js connects to it).
router.get('/chatroom', function(req, res, next) {
  res.sendFile(path.join(__dirname,'..', 'public','chatroom.html'));
});

// localhost:3000/users/profile
// Profile page (has the Change Password button). Only for logged-in users; this does the
// same job as loggedIn, just written out by hand.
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

// ===== Voting =====
// Whichever topic has the most votes becomes the chatroom topic.

// the only topics you can vote for (the same 3 cards on the homepage)
let topics = ['Sports', 'Music', 'Cars'];

// votes is an object that maps each username to the topic they picked,
// e.g. { alice: 'Music', bob: 'Cars' }. The username is the key, so each person only ever
// has ONE vote; voting again just overwrites their old one. It's kept in memory (not the
// database), so it resets when the server restarts, same as the current topic in bin/www.
let votes = {};

// countVotes(): turns votes  { alice: 'Music', bob: 'Cars', jo: 'Music' }
//               into counts   { Sports: 0, Music: 2, Cars: 1 }
// Start every topic at 0, then loop over every user and add 1 to the topic they voted for.
function countVotes() {
  let counts = {};
  topics.forEach(function(topic) { counts[topic] = 0; });
  for (let username in votes) {
    counts[votes[username]]++;
  }
  return counts;
}

// generated by AI
// localhost:3000/users/vote
// The Vote button on homepage.html submits here. req.body.topic comes from the hidden
// <input name="topic"> in the form. loggedIn makes sure we know who is voting (req.user.username).
router.post('/vote', loggedIn, function(req, res, next) {
  let topic = req.body.topic;
  // only accept one of our 3 topics (someone could send a fake form with anything in it)
  if (!topics.includes(topic)) {
    return res.redirect('/users/home?message=Please+pick+a+topic');
  }
  votes[req.user.username] = topic; // voting again replaces your old vote
  console.log(req.user.username, "voted for", topic);

  // Find the topic with the most votes.
  // Start with the current topic as the "winner", then check each topic: if it has MORE votes
  // (not equal), it becomes the new winner. Because it has to be strictly more, a tie keeps
  // the current topic. "|| 0" is there in case the current topic isn't one of the 3
  // (counts[winner] would be undefined, so we treat it as 0 votes).
  let counts = countVotes();
  let winner = req.app.locals.getTopic();
  topics.forEach(function(t) {
    if (counts[t] > (counts[winner] || 0)) {
      winner = t;
    }
  });
  // req.app.locals is a shared storage spot on the Express app. The current
  // topic and the WebSocket server live in bin/www, not in this file, so bin/www puts two
  // functions there for us: getTopic() reads the topic, setTopic() changes it AND instantly
  // tells everyone in the chatroom. We only call setTopic() if the winner actually changed.
  if (winner !== req.app.locals.getTopic()) {
    req.app.locals.setTopic(winner);
  }
  // send them back to the homepage with a message (same ?message= trick as the login page)
  res.redirect('/users/home?message=You+voted+for+' + topic);
});

// localhost:3000/users/votes
// Sends the vote standings as JSON, for example
//   { topic: 'Music', counts: { Sports: 0, Music: 2, Cars: 1 }, total: 3 }
// votes.js (on both home pages) fetches this to fill in the vote bars and the current topic.
// total = how many people voted = how many usernames (keys) are in the votes object.
router.get('/votes', loggedIn, function(req, res, next) {
  res.json({ topic: req.app.locals.getTopic(), counts: countVotes(), total: Object.keys(votes).length });
});

// ===== Change Password =====
// localhost:3000/users/changePassword
// Shows the change password form (Profile page -> Change Password button)
router.get('/changePassword', loggedIn, function(req, res, next) {
  res.sendFile(path.join(__dirname,'..', 'public','changePassword.html'));
});

// localhost:3000/users/changePassword
// The form submits here with 3 fields (the name="" attributes in changePassword.html):
//   current = current password, password = new password, password2 = new password again
// Steps: 1) check the current password  2) check the two new ones match  3) hash it and UPDATE
router.post('/changePassword', loggedIn, function(req, res, next) {
  let username = req.user.username;

  // Read the password from the DB (not the session) so it's always the latest one.
  // req.user is a copy saved when you logged in, so if you already changed your password
  // once without logging out, req.user would still have the OLD password.
  client.query('SELECT * FROM projectusers WHERE username = $1', [username], function(err, result) {
    if (err) {
      console.log("unable to query SELECT");
      return next(err);
    }
    // bcrypt.compareSync checks what they typed against the hashed password in the database
    // (a hash can't be turned back into the password, it can only be compared)
    if (result.rows.length === 0 || !bcrypt.compareSync(req.body.current, result.rows[0].password)) {
      console.log("current password does not match");
      return res.redirect('/users/changePassword?message=Current+password+does+not+match');
    }
    if (req.body.password !== req.body.password2) {
      console.log("new passwords are not the same");
      return res.redirect('/users/changePassword?message=The+two+new+passwords+are+not+the+same');
    }

    // hash the new password the same way signup does, then save it over the old one
    var salt = bcrypt.genSaltSync(10);
    var newPassword = bcrypt.hashSync(req.body.password, salt);
    client.query('UPDATE projectusers SET password = $1 WHERE username = $2', [newPassword, username], function(err, result) {
      if (err) {
        console.log("unable to query UPDATE");
        return next(err);
      }
      console.log("Password changed for", username);
      res.redirect('/users/changePassword?message=You+successfully+changed+your+password');
    });
  });
});


// localhost:3000/users/port
// Returns the server's port number as JSON. Same as /port in index.js (chat.js uses that one).
router.get('/port', function(req, res, next) {
  console.log(process.env.PORT || 3000);
  res.json({port: process.env.PORT || 3000});
});


module.exports = router;