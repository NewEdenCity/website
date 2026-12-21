const CityLight = (() => {
  const modes = new Map([
    ['auto', 'Auto'],
    ['daylight', 'Daylight'],
    ['sunset', 'Sunset'],
    ['sundown', 'Sundown'],
    ['night', 'Night'],
  ]);
  const storageKey = 'new-eden:light';
  const clockFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const controls = [];
  let preference;
  let active;

  function scheduledMode(minutes) {
    if (minutes < 6 * 60) return 'night';
    if (minutes < 18 * 60) return 'daylight';
    if (minutes < 18 * 60 + 45) return 'sunset';
    if (minutes < 19 * 60 + 30) return 'sundown';
    return 'night';
  }

  function updateClock() {
    const time = clockFormat.format(new Date());
    const [hour, minute] = time.split(':').map(Number);
    const mode = preference === 'auto' ? scheduledMode(hour * 60 + minute) : preference;
    const changed = mode !== active;
    active = mode;
    document.documentElement.dataset.light = mode;

    const label = modes.get(mode).toUpperCase();
    const status = preference === 'auto' ? label : `${label} PREVIEW`;
    const text = `${status} / ${time}`;
    for (const clock of document.querySelectorAll('[data-city-clock]')) {
      if (clock.textContent !== text) clock.textContent = text;
    }
    if (changed) document.dispatchEvent(new CustomEvent('city-light-change', { detail: mode }));
  }

  function storedMode() {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  function apply(mode, { remember = false, updateUrl = false } = {}) {
    if (!modes.has(mode)) return;
    preference = mode;

    if (remember) {
      try {
        localStorage.setItem(storageKey, mode);
      } catch {
        // Scene links also carry the setting when local storage is unavailable.
      }
    }

    if (updateUrl) {
      try {
        const url = new URL(location.href);
        url.searchParams.set('light', mode);
        history.replaceState(history.state, '', url);
      } catch {
        // A restricted file URL can still pass the setting by link.
      }
    }

    for (const control of controls) control.value = mode;
    for (const link of document.querySelectorAll('a[data-scene-link]')) {
      const url = new URL(link.href);
      url.searchParams.set('light', mode);
      link.href = url.href;
    }
    updateClock();
  }

  const fromLink = new URLSearchParams(location.search).get('light');
  const stored = storedMode();
  apply(modes.has(fromLink) ? fromLink : modes.has(stored) ? stored : 'auto', {
    remember: modes.has(fromLink),
  });

  document.addEventListener('DOMContentLoaded', () => {
    for (const host of document.querySelectorAll('[data-city-light-control]')) {
      const label = document.createElement('label');
      label.className = 'city-light-control';
      label.append('Light');
      const select = document.createElement('select');
      for (const [mode, label] of modes) select.add(new Option(label, mode));
      select.addEventListener('change', () => apply(select.value, { remember: true, updateUrl: true }));
      controls.push(select);
      label.append(select);
      host.append(label);
    }
    apply(preference);
    window.setInterval(updateClock, 15_000);
  });

  window.addEventListener('storage', event => {
    if (event.key === storageKey) apply(event.newValue ?? 'auto', { updateUrl: true });
  });
  window.addEventListener('pageshow', event => {
    const stored = storedMode();
    if (event.persisted && modes.has(stored)) apply(stored, { updateUrl: true });
    else updateClock();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateClock();
  });

  return { get mode() { return active; } };
})();
