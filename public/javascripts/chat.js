// randomly select background color (try to avoid darker color because font color is black)
// smaller number means darker color
const pick = function() { return Math.random()*128+128; }

var color = "rgb(" + pick() + "," + pick() + ","+ pick() + ")";

// This shows the topic at the top of the chatroom
const topic = document.getElementById("current-topic");
function displayTopic (topicName) {
  topic.innerText = topicName;
}





// This handles every message from the server. A topic update changes the topic,
// anything else is a chat message that gets added to the list.
function log (event) {
  console.log('Message from server ', event.data);
    // stuff is each message typed by each user
    var stuff = JSON.parse(event);
    // used bullet <li> for each message

   // if it's a topic update, show the new topic and stop here
   if (stuff.type === 'topic') {
    displayTopic(stuff.topic);
    return;
  }
  
    var i = document.createElement('li');
    // concatenate user name with each message
    i.innerText = stuff.user+': '+stuff.message;
    // <li> tag will have background color
    i.style.backgroundColor = stuff.color;
    // each <li> tag will be added continuously
    list.appendChild(i);
}
// This URL is only for front-end websocket API
// https://developer.mozilla.org/en-US/docs/Web/API/WebSocket

// we will need to use same Server-side and Client-side port number
// Note that I am using backticks (`), not single quote(')
// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals
// This asks the server for the port number, then runs success()
let xhttp = new XMLHttpRequest();
xhttp.addEventListener("load",success);
xhttp.open("GET", "/port", true);
xhttp.setRequestHeader("Content-Type", "application/json;charset=UTF-8");
xhttp.send();

// This connects to the chat (WebSocket) and sets up sending and receiving messages
function success(){
  let data = JSON.parse(xhttp.response);
// This will look like ws://localhost:3001/chat OR
// ws://randomSubUrl.herokuapp.com/chat
var HOST;
if (location.hostname === "localhost") {
    HOST = `ws://${location.hostname}:${data.port}/chat`;
} else {
    HOST = `wss://${location.hostname}/chat`;
}
// WebSocket is a builtIn API
var sock = new WebSocket(HOST);

// Register events: open, message
// Fired when a connection with a WebSocket is opened.
sock.addEventListener('open', function () { });
// Fired when data is received through a WebSocket.
sock.addEventListener('message', function receiveMsg(event) { log(event.data); });

// This never actually runs; topic updates come in as normal messages and log() handles them
sock.addEventListener('topic', function receiveTopic(event) {
  let data = JSON.parse(event.data);
  console.log('received topic: %s', data.topic);
  currentTopic = data.topic;
  displayTopic(currentTopic);
});

// Fired when user hit enter key (sending messge)
theForm.addEventListener("submit", function sendMsg(event) {
    // reference: https://www.w3schools.com/jsref/event_preventdefault.asp
    event.preventDefault(); // prevent form default which refreshes the page

    if (user.value.trim() !== "" && user.style.display !== "none") {
        // Register the user
        blah.style.display = "block";
        user.style.display = "none";    // now we know who you are, so block it
        // Enqueues data to be transmitted.
        sock.send(JSON.stringify({
            "user": user.value,
            "message": "Joined the chat",
            "color": color
        }));
    } else if (user.value.trim() === "") {
        // Do nothing until the user name is set
    } else {
        // User types a message
        sock.send(JSON.stringify({
            "user": user.value,
            "message": blah.value,
            "color": color
        }));
        blah.value='';  // after enqueue, empty message text box
    }
    return false;   // prevent form submission
});
}
