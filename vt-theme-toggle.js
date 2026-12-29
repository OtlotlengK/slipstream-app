(() => {
  if (window.__VT_THEME_TOGGLE__) return;
  window.__VT_THEME_TOGGLE__ = true;
  const KEY = 'vt_theme_preference_v1';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'vt-theme-toggle';
  button.setAttribute('aria-live','polite');
  button.addEventListener('click', () => {
    const next = document.documentElement.dataset.vtTheme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (_) {}
    document.documentElement.dataset.vtThemePreference = next;
    document.documentElement.dataset.vtTheme = next;
    update();
  });
  function update() {
    const dark = document.documentElement.dataset.vtTheme === 'dark';
    button.textContent = dark ? '☀' : '☾';
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    button.title = dark ? 'Light mode' : 'Dark mode';
  }
  function mount() { document.body.appendChild(button); update(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true}); else mount();
})();