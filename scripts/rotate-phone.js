(() => {
  const isPhone = navigator.userAgentData?.mobile ||
    /\b(?:iPhone|iPod|Android.*Mobile)\b/i.test(navigator.userAgent);
  const phoneInPortrait = matchMedia(
    isPhone
      ? '(orientation: portrait)'
      : '(orientation: portrait) and (max-width: 600px) and (pointer: coarse) and (hover: none)',
  );
  const dismissalKey = 'new-eden-rotate-phone-dismissed';
  let dismissed = false;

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

  function rememberDismissal() {
    dismissed = true;
    try {
      sessionStorage.setItem(dismissalKey, 'true');
    } catch {
      // The prompt can still be dismissed for the current page.
    }
  }

  function updatePrompt() {
    try {
      dismissed ||= sessionStorage.getItem(dismissalKey) === 'true';
    } catch {
      // Storage can be unavailable when browsing local files or blocking site data.
    }
    if (phoneInPortrait.matches && !dismissed) {
      if (!prompt.open) prompt.showModal();
    } else {
      prompt.close();
    }
  }

  prompt.addEventListener('submit', rememberDismissal);
  prompt.addEventListener('cancel', rememberDismissal);
  phoneInPortrait.addEventListener('change', updatePrompt);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) updatePrompt();
  });
  updatePrompt();
})();
