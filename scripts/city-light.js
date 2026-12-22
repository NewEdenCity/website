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
  let minutes;

  function scheduledMode(minutes) {
    if (minutes < 6 * 60) return 'night';
    if (minutes < 18 * 60) return 'daylight';
    if (minutes < 18 * 60 + 45) return 'sunset';
    if (minutes < 19 * 60 + 30) return 'sundown';
    return 'night';
  }

  const moon = document.createElement('canvas');
  moon.width = moon.height = 20;
  const moonContext = moon.getContext('2d');
  let moonIsFull;

  function updateMoonPhase() {
    // Approximate the phase using a reference new moon and the mean synodic month.
    const reference = Date.UTC(2000, 0, 6, 18, 14);
    const angle = ((Date.now() - reference) / (86_400_000 * 29.530588853)) * 2 * Math.PI;
    const sunX = Math.sin(angle);
    const sunZ = -Math.cos(angle);
    const radius = moon.width / 2;
    moonContext.clearRect(0, 0, moon.width, moon.height);
    moonIsFull = true;

    // Project the same sphere for the limb and terminator, leaving its dark side transparent.
    for (let row = 0; row < moon.height; row++) {
      for (let col = 0; col < moon.width; col++) {
        const x = (col + 0.5 - radius) / radius;
        const y = (row + 0.5 - radius) / radius;
        const depthSquared = 1 - x * x - y * y;
        if (depthSquared <= 0) continue;
        const light = x * sunX + Math.sqrt(depthSquared) * sunZ;
        if (light <= 0) {
          moonIsFull = false;
          continue;
        }

        const crater =
          (x + 0.27) ** 2 + (y + 0.24) ** 2 < 0.07 || (x - 0.22) ** 2 + (y - 0.26) ** 2 < 0.04;
        moonContext.fillStyle = light < 0.14 || crater ? '#bdccd8' : '#e8eef0';
        moonContext.fillRect(col, row, 1, 1);
      }
    }

    document.dispatchEvent(new Event('city-moon-change'));
  }

  function addMoonButton(canvas, x, y, isMoonVisible) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'moon-howl';
    button.setAttribute('aria-label', 'Play wolf howl at the full moon');
    button.style.left = `${(x / canvas.width) * 100}%`;
    button.style.top = `${(y / canvas.height) * 100}%`;
    button.style.setProperty('--moon-size', `${(moon.width / canvas.width) * 100}%`);

    const status = document.createElement('span');
    status.className = 'moon-howl-status';
    status.setAttribute('role', 'status');
    let howl;

    function updateButton() {
      button.hidden = !moonIsFull || !isMoonVisible();
      if (button.hidden) status.textContent = '';
    }

    button.addEventListener('click', async () => {
      if (button.hidden) return;
      try {
        if (!howl || howl.error) howl = new Audio('assets/wolf-howl.mp3');
        if (!howl.paused) return;
        status.textContent = '';
        await howl.play();
      } catch {
        if (!button.hidden) status.textContent = 'Wolf howl unavailable.';
      }
    });

    document.addEventListener('city-light-change', updateButton);
    document.addEventListener('city-moon-change', updateButton);
    updateButton();
    canvas.after(button, status);
  }

  function updateClock() {
    const time = clockFormat.format(new Date());
    const [hour, minute] = time.split(':').map(Number);
    const previousMinutes = minutes;
    minutes = hour * 60 + minute;
    const mode = preference === 'auto' ? scheduledMode(minutes) : preference;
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
    else if (previousMinutes !== minutes) document.dispatchEvent(new Event('city-minute-change'));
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

  updateMoonPhase();
  window.setInterval(updateMoonPhase, 60 * 60 * 1000);

  const fromLink = new URLSearchParams(location.search).get('light');
  let followsSharedMode = !modes.has(fromLink);

  function applySharedMode() {
    const stored = storedMode();
    apply(modes.has(stored) ? stored : 'auto');
  }

  if (followsSharedMode) applySharedMode();
  else apply(fromLink);

  document.addEventListener('DOMContentLoaded', () => {
    for (const host of document.querySelectorAll('[data-city-light-control]')) {
      const label = document.createElement('label');
      label.className = 'city-light-control';
      label.append('Light');
      const select = document.createElement('select');
      for (const [mode, label] of modes) select.add(new Option(label, mode));
      select.addEventListener('change', () => {
        followsSharedMode = false;
        apply(select.value, { remember: true, updateUrl: true });
      });
      controls.push(select);
      label.append(select);
      host.append(label);
    }
    apply(preference);
    window.setInterval(updateClock, 15_000);
  });

  window.addEventListener('storage', (event) => {
    if (followsSharedMode && (event.key === storageKey || event.key === null)) applySharedMode();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && followsSharedMode) applySharedMode();
    else updateClock();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateClock();
  });

  return {
    moon,
    addMoonButton,
    get minutes() {
      return minutes;
    },
    get isNight() {
      return active === 'night';
    },
    get mode() {
      return active;
    },
  };
})();
