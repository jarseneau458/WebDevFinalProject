// the topic the admin has clicked (starts as Sports)
let selectedTopic = 'Sports';


// This runs when the admin clicks a topic card. It highlights the card and saves the topic.
function selectCategory(cardEl) {
      document.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
      cardEl.classList.add('active');
      selectedTopic = cardEl.querySelector('.category-title')?.textContent.trim() ||
    'Sports';
    }

    

// This runs when the admin clicks Change Category. It sends the picked topic to the server
// (POST /users/topic), which changes the topic for everyone.
async function changeCategory(){
  try {
    const res = await fetch('/users/topic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: selectedTopic })
    });
    if (!res.ok) 
      return;

  } catch (err) {
    console.error('Failed to update topic:', err);
  }
}






