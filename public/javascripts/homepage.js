
function selectCategory(cardEl) {
      document.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
      cardEl.classList.add('active');
}



