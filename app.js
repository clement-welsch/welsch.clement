const filters = [...document.querySelectorAll('[data-filter]')];
const projects = document.querySelectorAll('[data-category]');
const filterLinks = document.querySelectorAll('[data-keep-filter]');
const params = new URLSearchParams(location.search);
const filterParam = params.get('filter');
const projectReturns = document.querySelectorAll('[data-project-return]');
const projectHome = document.querySelector('[data-project-home]');

if (projectHome) {
  const language = params.get('lang') === 'en' ? 'en' : 'fr';
  projectReturns.forEach(link => {
    const currentLanguage = link.dataset.projectReturn === language;
    link.hidden = !currentLanguage;
    if (currentLanguage) {
      const home = new URL(link.href);
      home.hash = '';
      projectHome.href = home.href;
    }
  });
}

function setFilterLinks(filter) {
  filterLinks.forEach(link => {
    const target = new URL(link.href);
    if (['games', 'software', 'ai'].includes(filter)) {
      target.searchParams.set('filter', filter);
    } else {
      target.searchParams.delete('filter');
    }
    link.href = target.href;
  });
}

function applyFilter(selected) {
  filters.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
  projects.forEach(project => {
    project.hidden = selected.dataset.filter !== 'all' && project.dataset.category !== selected.dataset.filter;
  });
  setFilterLinks(selected.dataset.filter);
}

filters.forEach(button => button.addEventListener('click', () => applyFilter(button)));
const initialFilter = filters.find(button => button.dataset.filter === filterParam);
if (initialFilter) {
  applyFilter(initialFilter);
} else {
  setFilterLinks(filterParam);
}
