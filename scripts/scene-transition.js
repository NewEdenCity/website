(() => {
  const page = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const arrivalMarker = '#scene-arrival';
  function aim(id) {
    const district = districts.find((d) => d.id === id);
    if (!district) return;
    page.style.setProperty('--focus', district.x + '% ' + district.y + '%');
    page.style.setProperty('--offset', 50 - district.x + '%, ' + (50 - district.y) + '%');
  }
  let departureTimer;

  function clearTravel() {
    delete page.dataset.travel;
  }

  // Set the arrival state in the head so the first frame starts under the veil.
  if (location.hash.startsWith(arrivalMarker)) {
    if (!reducedMotion.matches) {
      page.dataset.travel = 'arriving';
      aim(location.hash.slice(arrivalMarker.length + 1));
    }
    try {
      const current = new URL(location.href);
      current.hash = '';
      history.replaceState(history.state, '', current);
    } catch {
      // The transition still works when the browser restricts local-file history.
    }
  }

  function finishArrival(event) {
    if (event.animationName === 'camera-arrive' && page.dataset.travel === 'arriving') clearTravel();
  }
  document.addEventListener('animationend', finishArrival);
  document.addEventListener('animationcancel', finishArrival);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && page.dataset.travel === 'arriving') clearTravel();
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-scene-link]');
    if (
      !link ||
      reducedMotion.matches ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    const scene = document.querySelector('[data-scene]');
    if (!scene) return;
    event.preventDefault();
    if (page.dataset.travel === 'leaving') return;

    const destination = new URL(link.href);
    const quarter = link.dataset.sceneLink;
    destination.hash = arrivalMarker + '-' + quarter;
    aim(quarter);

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
    departureTimer = setTimeout(navigate, 760);
  });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) clearTravel();
  });
})();
