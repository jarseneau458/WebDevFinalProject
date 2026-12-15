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

  } catch (err) {
    console.error('Failed to update topic:', err);
  }
}






