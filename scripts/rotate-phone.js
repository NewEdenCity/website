(() => {
  const phoneInPortrait = matchMedia(
    '(orientation: portrait) and (max-width: 600px) and (pointer: coarse) and (hover: none)',
  );
  const prompt = document.createElement('dialog');
  prompt.className = 'rotate-phone';
  prompt.setAttribute('aria-labelledby', 'rotate-phone-title');
  prompt.setAttribute('aria-describedby', 'rotate-phone-description');
  prompt.innerHTML = `
    <div class="rotate-phone-icon" aria-hidden="true"></div>
    <h2 id="rotate-phone-title">Rotate your phone</h2>
    <p id="rotate-phone-description">Turn your phone sideways for a wider view of New Eden.</p>
    <form method="dialog">
      <button type="submit" autofocus>Continue in portrait</button>
    </form>
  `;
  document.body.append(prompt);

  function updatePrompt() {
    if (phoneInPortrait.matches) {
      if (!prompt.open) prompt.showModal();
    } else {
      prompt.close();
    }
  }

  phoneInPortrait.addEventListener('change', updatePrompt);
  updatePrompt();
})();
