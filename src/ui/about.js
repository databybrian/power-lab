const about = document.getElementById('about');
const main = about.parentElement;
function route() {
  const on = location.hash === '#about';
  about.hidden = !on;
  main.classList.toggle('on-about', on);
  document.querySelector('.tabs-wrap').classList.toggle('about-off', on);
  if (on) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
about.querySelectorAll('[data-about-method]').forEach(b => b.addEventListener('click', () => {
  location.hash = '';
  route();
  document.getElementById('tab-start').click();
  document.querySelector('[data-design-filter="all"]').click();
  document.querySelector(`.method-item-btn[data-method-id="${b.dataset.aboutMethod}"]`).click();
  document.getElementById('method-browser')?.scrollIntoView();
}));
route();

fetch('./config/site.json').then(r => r.json()).then(({ kofi_url: url }) => {
  if (!/^https:\/\/ko-fi\.com\/[A-Za-z0-9_-]+\/?$/.test(url || '')) return;
  const p = document.createElement('p');
  p.className = 'ab-kofi';
  p.innerHTML = `Enjoying Power Lab? <a href="${url}" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>`;
  about.append(p);
}).catch(() => {});
