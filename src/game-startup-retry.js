// Run independently of the game module graph. A reload has type "reload",
// so even a permanently broken download cannot trigger a reload loop.
(() => {
  const shell = document.querySelector('.game-startup');
  const pending = () => shell?.isConnected &&
    document.documentElement.dataset.gameStartup === 'pending';
  if (!pending() || performance.getEntriesByType?.('navigation')?.[0]?.type !== 'navigate') return;

  const idleMs = 12000;
  function check() {
    if (!pending() || document.visibilityState !== 'visible' || !navigator.onLine) return;
    // Give slow connections time while scripts are still arriving.
    const now = performance.now();
    const latest = performance.getEntriesByType('resource').reduce((end, item) =>
      /\/src\/[^?]+\.js(?:\?|$)/.test(item.name) ? Math.max(end, item.responseEnd) : end, 0);
    const remaining = idleMs - (now - latest);
    if (remaining > 0) {
      timer = setTimeout(check, remaining);
      return;
    }
    location.reload();
  }
  let timer = setTimeout(check, idleMs);
  const cancel = () => clearTimeout(timer);
  shell.querySelector('a')?.addEventListener('click', cancel, { once: true });
  window.addEventListener('pagehide', cancel, { once: true });
})();
