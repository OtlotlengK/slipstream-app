/* VynoTap branded page loading state. */
(() => {
  if (window.__VT_LOADER_STARTED__) return;
  window.__VT_LOADER_STARTED__ = true;
  const loader = document.createElement('div');
  loader.className = 'vt-app-loader';
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-live', 'polite');
  loader.innerHTML = '<div class="vt-app-loader__inner"><div class="vt-app-loader__mark" aria-hidden="true">VT</div><div class="vt-app-loader__brand">VYNOTAP</div><div class="vt-app-loader__message">Preparing your workspace</div><div class="vt-app-loader__track" aria-hidden="true"><div class="vt-app-loader__progress"></div></div></div>';
  const mount = () => { if (document.body && !document.querySelector('.vt-app-loader')) document.body.prepend(loader); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true}); else mount();
  window.addEventListener('load', () => setTimeout(() => loader.classList.add('is-ready'), 140));
  setTimeout(() => loader.classList.add('is-ready'), 4500);
})();