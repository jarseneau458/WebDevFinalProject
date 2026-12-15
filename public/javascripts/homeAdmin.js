let selectedTopic = 'Sports';


function selectCategory(cardEl) {
      document.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
      cardEl.classList.add('active');
      selectedTopic = cardEl.querySelector('.category-title')?.textContent.trim() ||
    'Sports';
    }

async function changeCategory(){ 
  try {
    const res = await fetch('/users/topic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: selectedTopic })
    });
    if (!res.ok) 
      return;

    //sets the current topic on the page to the selected topic
    const currentTopicEl = document.getElementById('currentTopicDisplay');
    if (currentTopicEl) {
      currentTopicEl.textContent = selectedTopic;
    }
  } catch (err) {
    console.error('Failed to update topic:', err);
  }
}

document.addEventListener('DOMContentLoaded', () => {

  //Gets the current topic from the server and displays it on the page
  fetch('/users/topic')
  //if there isnt an error, then get the topic from the json response 
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      //If data exists and has a topic 
      if (data && data.topic) {
        //update the text with the current topic
        const currentTopicEl = document.getElementById('currentTopicDisplay');
        if (currentTopicEl){
          currentTopicEl.textContent = data.topic;
        }
      }
    })
    .catch((err) => {
      console.error('Failed to fetch current topic:', err);
    });
});



