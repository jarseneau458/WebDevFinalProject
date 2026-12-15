// This runs when you click a topic card
function selectCategory(cardEl, topic) {
  // unhighlight all the cards, then highlight the one you clicked
  document.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
  cardEl.classList.add('active');
  // put the topic you clicked in the hidden input, so the Vote button sends it
  document.getElementById('topicInput').value = topic;
}

// This shows "You voted for ..." after you vote (the message comes back in the URL)
const urlParams = new URLSearchParams(window.location.search);
const message = urlParams.get('message');
if (message) {
  document.getElementById('voteFeedback').textContent = message;
}
