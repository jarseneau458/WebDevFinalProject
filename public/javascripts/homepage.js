// homepage.js
// Code for the user homepage (homepage.html): picking a topic card to vote for,
// and showing the "You voted for ..." message after voting.

// selectCategory(): runs when you click a topic card (the onclick in homepage.html).
// Highlights the card you clicked and remembers which topic you picked.
function selectCategory(cardEl, topic) {
  document.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
  cardEl.classList.add('active');
  // The cards are just <li>s, not form fields, so clicking one doesn't
  // send anything by itself. We copy the clicked topic into the hidden <input name="topic">
  // in the form, so when Vote is pressed the form sends topic=Music (or whatever you picked)
  // to POST /users/vote.
  document.getElementById('topicInput').value = topic;
}

// after voting, the server sends us back here with ?message=You+voted+for+...
const urlParams = new URLSearchParams(window.location.search);
const message = urlParams.get('message');
if (message) {
  document.getElementById('voteFeedback').textContent = message;
}
