document.querySelectorAll('[data-window-rows]').forEach(facade => {
  // W = lit room, S = shaded window, D = dark glass.
  const rows = facade.dataset.windowRows.trim().split(/\s+/);
  const grid = document.createElement('div');
  grid.className = 'window-grid';
  grid.style.setProperty('--floors', rows.length);
  grid.style.setProperty('--bays', rows[0].length);

  for (const pane of rows.join('')) {
    const windowPane = document.createElement('i');
    windowPane.classList.add('window');
    if (pane === 'W') windowPane.classList.add('warm');
    if (pane === 'S') windowPane.classList.add('shaded');
    grid.append(windowPane);
  }
  facade.append(grid);
});
