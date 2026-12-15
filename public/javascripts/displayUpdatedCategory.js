// This shows the topic in the "Current Topic" box on the home page
function updateTopicDisplay(topicName) {
  const currentTopicEl = document.getElementById('currentTopicDisplay');
  if (currentTopicEl && topicName) {
    currentTopicEl.textContent = topicName;
  }
}

// Shows the updated current topic on homepage
document.addEventListener('DOMContentLoaded', () => {
  // Gets the current topic from the server and displays it on the page
  fetch('/users/topic')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.topic) {
        updateTopicDisplay(data.topic);
      }
    })
    .catch((err) => {
      console.error('Failed to fetch current topic:', err);
    });

  // Connects to WebSocket to show updated topic on homepage when changed by admin
  fetch('/port')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data || !data.port) 
            return;

      var HOST;
      if (location.hostname === "localhost") {
        HOST = `ws://${location.hostname}:${data.port}/chat`;
      } else {
        HOST = `wss://${location.hostname}/chat`;
      }

      var  sock = new WebSocket(HOST);
      sock.addEventListener('message', (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'topic' && data.topic) {
            updateTopicDisplay(data.topic);
          }
        } catch (err) {
          console.error('Error in getting topic update:', err);
        }
      });
    })
    .catch((err) => {
      console.error('Error connecting to WebSocket:', err);
    });
});

      
    