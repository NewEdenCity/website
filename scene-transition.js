(() => {
  const page = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const arrivalMarker = '#scene-arrival';
  const heartMarker = '#scene-arrival-heart';
  let departureTimer;

  function clearTravel() {
    delete page.dataset.travel;
    delete page.dataset.quarter;
  }

  // Set the arrival state in the head so the first frame starts under the veil.
  if (location.hash === arrivalMarker || location.hash === heartMarker) {
    if (!reducedMotion.matches) {
      page.dataset.travel = 'arriving';
      if (location.hash === heartMarker) page.dataset.quarter = 'heart';
    }
    try {
      const current = new URL(location.href);
      current.hash = '';
      history.replaceState(history.state, '', current);
    } catch {
      // The transition still works when the browser restricts local-file history.
    }
  }

  document.addEventListener('animationend', event => {
    if (event.animationName === 'camera-arrive') clearTravel();
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-scene-link]');
    if (!link || reducedMotion.matches || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const scene = document.querySelector('[data-scene]');
    if (!scene) return;
    event.preventDefault();
    if (page.dataset.travel === 'leaving') return;

    const destination = new URL(link.href);
    const quarter = link.dataset.sceneLink;
    destination.hash = quarter === 'heart' ? heartMarker : arrivalMarker;
    if (quarter === 'heart') page.dataset.quarter = 'heart';

    function navigate() {
      clearTimeout(departureTimer);
      scene.removeEventListener('animationend', depart);
      location.assign(destination);
    }

    function depart(event) {
      if (event.target === scene && event.animationName === 'camera-depart') navigate();
    }

    scene.addEventListener('animationend', depart);
    page.dataset.travel = 'leaving';
    // Fall back to the link if the animation is canceled or styles fail to load.
    departureTimer = setTimeout(navigate, 460);
  });

  window.addEventListener('pageshow', event => {
    if (event.persisted) clearTravel();
  });
})();
