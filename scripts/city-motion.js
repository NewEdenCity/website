function createCityMotion(draw) {
  const button = document.querySelector('#motion');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const framesPerSecond = 30;
  const interval = 1000 / framesPerSecond;
  let playing = !reducedMotion.matches;
  let ticks = 0;
  let remainder = 0;
  let lastFrame;
  let request;

  function frame(now) {
    if (lastFrame !== undefined) {
      remainder += Math.min(now - lastFrame, 100);
      // Allow for rounding in display timestamps close to a frame boundary.
      const steps = Math.floor((remainder + 0.01) / interval);
      if (steps > 0) {
        remainder -= steps * interval;
        ticks += steps;
        draw(ticks / framesPerSecond);
      }
    }
    lastFrame = now;
    request = requestAnimationFrame(frame);
  }

  function setPlaying(next) {
    playing = next;
    button.textContent = playing ? 'Pause' : 'Play';
    button.classList.toggle('paused', !playing);
    lastFrame = undefined;
    remainder = 0;
    if (playing) request = requestAnimationFrame(frame);
    else if (request !== undefined) cancelAnimationFrame(request);
  }

  button.addEventListener('click', () => setPlaying(!playing));
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches && playing) setPlaying(false);
  });
  setPlaying(playing);

  return {
    get playing() {
      return playing;
    },
    get time() {
      return ticks / framesPerSecond;
    },
  };
}

// Apply service changes between cycles so switching the light never moves a train mid-trip.
function createTrainCycle(dayPeriod, nightPeriod, offset = 0) {
  let start = -offset;
  let period = CityLight.isNight ? nightPeriod : dayPeriod;
  return (time) => {
    while (time >= start + period) {
      start += period;
      period = CityLight.isNight ? nightPeriod : dayPeriod;
    }
    return time - start;
  };
}
