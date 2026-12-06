(() => {
  const apply = (value) => {
    const root = document.documentElement;
    const accent = String(value?.accent || 'default').toLowerCase();
    if (accent === 'default') root.removeAttribute('data-streamverse-accent');
    else root.dataset.streamverseAccent = accent;
    if (value?.density) root.dataset.streamverseDensity = value.density;
    const modalOpacity = Number.isFinite(Number(value?.modalOpacity)) ? Number(value.modalOpacity) : 0.82;
    root.style.setProperty('--streamverse-modal-opacity', String(modalOpacity));
    root.style.setProperty('--streamverse-modal-backdrop-opacity', String(modalOpacity * 0.9));
    root.style.setProperty('--streamverse-updates-backdrop-opacity', String(modalOpacity * 0.78));
    const brightness = Number.isFinite(Number(value?.backgroundBrightness)) ? Number(value.backgroundBrightness) : 1;
    root.style.setProperty('--streamverse-background-overlay', String(Math.max(0.18, Math.min(0.68, 0.75 - brightness * 0.22))));
    const backgrounds = { gta:'background/boobie-gta-6-3840x2160-22299.jpg', spider:'background/spider-man-3840x2160-21603.jpg', brand1:'background/spider-man-brand-3840x2160-26881.jpg', brand2:'background/spider-man-brand-3840x2160-26949.jpg', classic:'background/Spiderman.jpg' };
    if (backgrounds[value?.background]) {
      root.dataset.streamverseBackground = value.background;
      root.style.setProperty('--streamverse-user-background', `url("${backgrounds[value.background]}")`);
      if (document.body) {
        document.body.style.setProperty(
          'background-image',
          `linear-gradient(180deg, rgb(8 8 11 / var(--streamverse-background-overlay)), rgba(8, 8, 11, .72)), url("${backgrounds[value.background]}")`,
          'important'
        );
      }
    } else {
      root.removeAttribute('data-streamverse-background');
      root.style.removeProperty('--streamverse-user-background');
      document.body?.style.removeProperty('background-image');
    }
    root.classList.toggle('streamverse-reduce-motion', value?.reduceMotion === true);
    root.dataset.streamverseAutoplay = value?.autoplay === true ? 'true' : 'false';
  };
  try {
    const value = JSON.parse(localStorage.getItem('streamverse:customization') || '{}');
    const root = document.documentElement;
    apply(value);
  } catch (_) {}
  window.addEventListener('storage', (event) => {
    if (event.key !== 'streamverse:customization') return;
    try { apply(JSON.parse(event.newValue || '{}')); } catch (_) { apply({}); }
  });
})();
