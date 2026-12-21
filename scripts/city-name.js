const CITY_NAME = 'New Eden';

document.addEventListener('DOMContentLoaded', () => {
  for (const element of document.querySelectorAll('[data-city-name]')) {
    element.textContent = element.dataset.cityName.replaceAll('{city}', CITY_NAME);
  }

  for (const [source, attribute] of [
    ['data-city-label', 'aria-label'],
    ['data-city-description', 'content'],
  ]) {
    for (const element of document.querySelectorAll(`[${source}]`)) {
      element.setAttribute(attribute, element.getAttribute(source).replaceAll('{city}', CITY_NAME));
    }
  }
});
