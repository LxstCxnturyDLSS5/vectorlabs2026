// Apply the saved theme before painting. Local storage is optional.
(() => {
  const root = document.documentElement;
  try {
    if (localStorage.getItem('hd-mode') === 'light') root.classList.add('light');
  } catch { /* Use the default when storage is blocked. */ }
  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.theme');
    function label() {
      const action = root.classList.contains('light') ? 'Switch to dark mode' : 'Switch to light mode';
      toggle.setAttribute('aria-label', action);
      toggle.title = action;
    }
    label();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const light = root.classList.toggle('light');
      label();
      try { localStorage.setItem('hd-mode', light ? 'light' : 'dark'); }
      catch { /* The theme still works for this page. */ }
      window.dispatchEvent(new Event('themechange'));
    });
  });
})();
