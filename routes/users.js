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
// This logs the user out and sends them to the start page
router.get('/logout', function(req, res, next){
  req.logout(function(err) {
    if (err) {
      console.log("unable to logout:", err);
      return next(err);
    }
  });   
  res.redirect('/'); // Successful. redirect to localhost:3000/
});



// This checks if someone is logged in. If not, it sends them to the login page.
function loggedIn(req, res, next) {
  if (req.user) {
    next(); // req.user exists, go to the next function (right after loggedIn)
  } else {
    res.redirect('/users/login'); // user doesn't exists redirect to localhost:3000/users/login
  }
}

// localhost:3000/users/home
// This shows the home page. Admins get the admin page, everyone else gets the normal one.
router.get('/home',loggedIn, function(req, res){
  // req.user: passport middleware adds "user" object to HTTP req object
    
  if (req.user.isadmin === 'admin') {
    return res.sendFile(path.join(__dirname,'..', 'public','homeadmin.html'));
  }
  res.sendFile(path.join(__dirname,'..', 'public','homepage.html'));
});


// This is the opposite of loggedIn. If you're already logged in, it skips the login page.
function notLoggedIn(req, res, next) {
  if (!req.user) {
    next();
  } else {
    let prefer = req.user.prefer;
    res.redirect('/users/home');
  }
}

// localhost:3000/users/login
// This shows the login page
router.get('/login', notLoggedIn, function(req, res){
  //success is set true in sign up page
  res.sendFile(path.join(__dirname,'..', 'public','login.html'));
});

// localhost:3000/users/login
// authentication locally (not using passport-google, passport-twitter, passport-github...)
// This handles the login form. Passport checks the username and password (the check is in app.js).
// Wrong password goes back to the login page, right password goes to the home page.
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
// This shows the signup page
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

// This hashes the new password and saves the new user in the database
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
// This handles the signup form. It checks the username isn't taken, then creates the user.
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
// This shows the chatroom page (the chat messages go through the WebSocket in bin/www)
router.get('/chatroom', function(req, res, next) {
  res.sendFile(path.join(__dirname,'..', 'public','chatroom.html'));
});

// localhost:3000/users/profile
// This shows the profile page, but only if you're logged in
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

// localhost:3000/users/topic
// Get the current active topic (displayUpdatedCategory.js uses this to show it on the home pages)
router.get('/topic', function (req, res) {
  const getCurrentTopic = req.app.get('getCurrentTopic');
  const topic = getCurrentTopic ? getCurrentTopic() : 'Sports';
  res.json({ topic });
});

// localhost:3000/users/topic
//change the current topic (the admin's Change Category button sends the new topic here)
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

// the 3 topics people can vote for
let topics = ['Sports', 'Music', 'Cars'];

// This stores each person's vote, like { alice: 'Music', bob: 'Cars' }.
// One vote per person: voting again replaces your old vote.
let votes = {};

// This counts the votes for each topic, like { Sports: 0, Music: 2, Cars: 1 }
function countVotes() {
  // start every topic at 0
  let counts = {};
  topics.forEach(function(topic) { counts[topic] = 0; });
  // go through each person's vote and add 1 to that topic
  for (let username in votes) {
    counts[votes[username]]++;
  }
  return counts;
}

// generated by AI
// localhost:3000/users/vote
// This handles the Vote button. It saves your vote and makes the topic with the most votes
// the new chatroom topic.
router.post('/vote', loggedIn, function(req, res, next) {
  // the topic you picked (from the hidden input on the homepage)
  let topic = req.body.topic;
  // only allow one of the 3 topics
  if (!topics.includes(topic)) {
    return res.redirect('/users/home?message=Please+pick+a+topic');
  }
  votes[req.user.username] = topic; // save your vote (replaces your old one)
  console.log(req.user.username, "voted for", topic);

  // find the topic with the most votes (it needs MORE votes than the current topic to win,
  // so a tie keeps the current topic)
  let counts = countVotes();
  let winner = req.app.locals.getTopic();
  topics.forEach(function(t) {
    if (counts[t] > (counts[winner] || 0)) {
      winner = t;
    }
  });
  // if the winner changed, update the topic and tell everyone in the chatroom (setTopic is in bin/www)
  if (winner !== req.app.locals.getTopic()) {
    req.app.locals.setTopic(winner);
  }
  // go back to the homepage and show "You voted for ..."
  res.redirect('/users/home?message=You+voted+for+' + topic);
});

// localhost:3000/users/votes
// This sends the vote counts as JSON (votes.js uses it to fill in the vote bars)
router.get('/votes', loggedIn, function(req, res, next) {
  res.json({ topic: req.app.locals.getTopic(), counts: countVotes(), total: Object.keys(votes).length });
});

// ===== Change Password =====
// localhost:3000/users/changePassword
// This shows the change password page
router.get('/changePassword', loggedIn, function(req, res, next) {
  res.sendFile(path.join(__dirname,'..', 'public','changePassword.html'));
});

// localhost:3000/users/changePassword
// This handles the change password form. It checks your current password,
// checks the two new passwords match, then saves the new password.
router.post('/changePassword', loggedIn, function(req, res, next) {
  let username = req.user.username;

  // get the user's saved password from the database
  client.query('SELECT * FROM projectusers WHERE username = $1', [username], function(err, result) {
    if (err) {
      console.log("unable to query SELECT");
      return next(err);
    }
    // check the current password is right (bcrypt compares it to the saved hashed password)
    if (result.rows.length === 0 || !bcrypt.compareSync(req.body.current, result.rows[0].password)) {
      console.log("current password does not match");
      return res.redirect('/users/changePassword?message=Current+password+does+not+match');
    }
    // check the two new passwords match
    if (req.body.password !== req.body.password2) {
      console.log("new passwords are not the same");
      return res.redirect('/users/changePassword?message=The+two+new+passwords+are+not+the+same');
    }

    // hash the new password and save it in the database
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
// This sends the port number as JSON (same as /port in index.js)
router.get('/port', function(req, res, next) {
  console.log(process.env.PORT || 3000);
  res.json({port: process.env.PORT || 3000});
});


module.exports = router;