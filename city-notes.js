const notesPreference = 'new-eden:show-city-notes';

document.addEventListener('DOMContentLoaded', () => {
  let visible = true;
  try {
    visible = localStorage.getItem(notesPreference) !== 'hidden';
  } catch {
    // The local page still works when storage is disabled.
  }

  for (const section of document.querySelectorAll('[data-city-notes]')) {
    const button = document.createElement('button');
    button.className = 'city-notes-toggle';
    button.type = 'button';
    button.setAttribute('aria-controls', section.id);
    button.setAttribute('aria-expanded', String(visible));
    button.textContent = visible ? 'Hide notes' : 'Show notes';
    section.hidden = !visible;

    button.addEventListener('click', () => {
      visible = !visible;
      section.hidden = !visible;
      button.setAttribute('aria-expanded', String(visible));
      button.textContent = visible ? 'Hide notes' : 'Show notes';
      try {
        localStorage.setItem(notesPreference, visible ? 'shown' : 'hidden');
      } catch {
        // Keep this session's selection even when storage is unavailable.
      }
    });
    document.querySelector('[data-city-notes-toggle]')?.append(button);
  }
});
