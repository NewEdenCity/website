document.addEventListener('DOMContentLoaded', () => {
  const controls = document.querySelector('.view-controls');
  const scene = document.body.dataset.district ?? 'atlas';
  const storageKey = 'new-eden:ambience';
  let audio;
  let enabled = false;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Ambience';
  toggle.className = 'ambience-toggle';
  toggle.setAttribute('aria-pressed', 'false');
  const state = document.createElement('span');
  state.textContent = 'Off';
  state.setAttribute('aria-hidden', 'true');
  toggle.append(state);
  controls.insertBefore(toggle, controls.querySelector('#motion'));

  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Play ambience here';
  retry.hidden = true;
  toggle.after(retry);

  const status = document.createElement('span');
  status.className = 'ambience-status';
  status.setAttribute('role', 'status');
  controls.append(status);

  function storedPreference() {
    try {
      return localStorage.getItem(storageKey) === 'on';
    } catch {
      return enabled;
    }
  }

  function stop() {
    const track = audio;
    audio = undefined;
    if (!track) return;
    track.pause();
    track.removeAttribute('src');
    track.load();
  }

  async function play() {
    if (audio) return;
    status.textContent = '';
    const restoreFocus = document.activeElement === retry;
    retry.hidden = true;
    if (restoreFocus) toggle.focus();

    const track = new Audio();
    audio = track;
    track.loop = true;
    track.addEventListener('error', () => fail(track), { once: true });

    try {
      track.src = `assets/ambience/${scene}.mp3`;
      await track.play();
    } catch (error) {
      fail(track, error);
    }
  }

  function fail(track, error) {
    if (audio !== track) return;
    stop();
    retry.hidden = error?.name !== 'NotAllowedError';
    status.textContent = retry.hidden
      ? 'Ambience unavailable. Toggle Ambience off and on to retry.'
      : 'Select Play ambience here to start sound on this page.';
  }

  function syncPlayback() {
    if (enabled && document.hasFocus() && !document.hidden) play();
    else stop();
  }

  function apply(preference) {
    enabled = preference;
    toggle.setAttribute('aria-pressed', String(enabled));
    state.textContent = enabled ? 'On' : 'Off';
    if (!enabled) {
      retry.hidden = true;
      status.textContent = '';
    }
    syncPlayback();
  }

  toggle.addEventListener('click', () => {
    apply(!enabled);
    try {
      localStorage.setItem(storageKey, enabled ? 'on' : 'off');
    } catch {
      // The control still works for the current page when storage is restricted.
    }
  });
  retry.addEventListener('click', syncPlayback);

  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) apply(storedPreference());
  });
  window.addEventListener('focus', syncPlayback);
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) apply(storedPreference());
  });

  apply(storedPreference());
});
