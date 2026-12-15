// This asks the server for the vote counts (GET /users/votes)
fetch('/users/votes')
  // check the server answered OK, then read the JSON it sent back
  .then(response => {
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    return response.json();
  })
  // this puts the vote counts on the page
  .then(data => {
    // show the current topic and the total number of votes
    document.getElementById('currentTopicDisplay').textContent = data.topic;
    document.getElementById('totalVotesLabel').textContent = data.total + ' total votes';

    // update each topic's card (Sports, Music, Cars)
    for (let topic in data.counts) {
      let count = data.counts[topic];
      // work out the percentage (0 if nobody has voted yet)
      let pct = data.total > 0 ? Math.round(count * 100 / data.total) : 0;
      // show "1 vote" or "2 votes"
      document.getElementById('count-' + topic).textContent = count + (count === 1 ? ' vote' : ' votes');
      // show the percentage
      document.getElementById('pct-' + topic).textContent = pct + '%';
      // make the bar that wide
      document.getElementById('bar-' + topic).style.width = pct + '%';
    }
  })
  // if anything goes wrong, show the error in the browser console
  .catch(error => {
    console.error('There was a problem with the fetch operation:', error);
  });
