/**
 * ==========================================================================
 * سَنَد (Sanad) — محرك صفحة المقالات والأدلة الإرشادية
 * تصفية التصنيفات، البحث الفوري، وتوسيع المقالات التفصيلية
 * ==========================================================================
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const filterButtons = document.querySelectorAll('.filter-pill[data-filter]');
    const searchInput = document.getElementById('articleSearchInput');
    const articleCards = document.querySelectorAll('.article-card');
    const emptyState = document.getElementById('articlesEmptyState');

    let currentFilter = 'all';
    let currentQuery = '';

    function applyFilter() {
      let visibleCount = 0;
      const q = currentQuery.trim().toLowerCase();

      articleCards.forEach((card) => {
        const cat = card.getAttribute('data-category') || '';
        const text = (card.textContent || '').toLowerCase();
        const matchesCat = currentFilter === 'all' || cat === currentFilter;
        const matchesQuery = !q || text.includes(q);
        const show = matchesCat && matchesQuery;

        card.style.display = show ? 'flex' : 'none';
        if (show) visibleCount += 1;
      });

      if (emptyState) {
        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        currentFilter = btn.getAttribute('data-filter') || 'all';
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        currentQuery = e.target.value || '';
        applyFilter();
      });
    }

    document.querySelectorAll('[data-toggle-article]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.article-card');
        if (!card) return;
        const expanded = card.classList.toggle('is-expanded');
        btn.setAttribute('aria-expanded', String(expanded));
        btn.textContent = expanded ? 'طيّ المقال الكامل ▲' : 'قراءة الدليل الكامل ▼';
      });
    });
  });
})();