const districts = [
  {
    id: 'city-hall',
    name: 'City Hall',
    x: 76,
    y: 34,
    heading: 'Council Square',
    description:
      'A gold clock crowns City Hall above a palm-lined square. Sun banners hang on either side of the council chamber, reflected in a long pool.',
    view: 'Looking northeast',
    detail:
      'The public galleries open onto the shaded arcades. The clock keeps New Eden time, even when you preview a different light. After dark the halls sleep, and only the mayor’s office keeps a light on.',
  },
  {
    id: 'heart',
    name: 'City Heart',
    x: 50,
    y: 52,
    heading: 'The turbine court',
    description:
      'Standing below the sun tower, you can hear the turbines turning behind the arches. Water jets cool the stone plaza where the inner ring meets the tower.',
    view: 'At the center',
    detail:
      'The fins channel hot air upward. The rising air draws cooler air through the turbines at street level.',
  },
  {
    id: 'gardens',
    name: 'West Gardens',
    x: 19,
    y: 52,
    heading: 'Beyond the last villa',
    description:
      'Glasshouses follow the western edge of the city. Date palms shelter rows of flowers and citrus from the wind sweeping in over the dunes.',
    view: 'Looking west',
    detail:
      'The tower is behind you here. Wind turbines mark the boundary between the gardens and the open desert.',
  },
  {
    id: 'high-gardens-a3',
    name: 'High Gardens A3',
    x: 31.12,
    y: 27.5,
    heading: 'A neighborhood in one building',
    description:
      'Twin glass lifts climb past five tiers of penthouse gardens. A broad tree shades the roof, high above the neighboring apartment blocks.',
    view: 'Looking north from an elevated gallery',
    detail:
      'The skybridge meets the tower at the arcade below the penthouses. From here the lower floors disappear beneath the gallery.',
  },
  {
    id: 'south-bank',
    name: 'South Bank',
    x: 46,
    y: 82,
    heading: 'The sun tower',
    description:
      'From the south bank, the city’s crest comes to life. The golden sun rests between the fins of the thermal tower. Below, water spills from the rooftop gardens into the canal.',
    view: 'Looking north',
    detail:
      'Follow the elevated railway to the Canal Quarter, or head inland to the turbines at the City Heart.',
  },
  {
    id: 'canal-quarter',
    name: 'Canal Quarter',
    x: 75,
    y: 66,
    heading: 'The floating market',
    description:
      'Ferries pass the striped awnings of the canal market. Beyond the turquoise domes, the sun tower rises over the inner ring.',
    view: 'Looking northwest',
    detail: 'The market sits on the eastern bend of the canal, where garden produce arrives by boat.',
  },
  {
    id: 'east-marina',
    name: 'East Marina',
    x: 89,
    y: 55,
    heading: 'Homes on the water',
    description:
      'Painted houseboats line the eastern basin. Gangplanks lead to low cabins with flower boxes, rooftop solar panels and curtained windows.',
    view: 'Looking west across the basin',
    detail:
      'The boats rise and fall against their mooring posts. A narrow quay connects their front doors to the rest of the city.',
  },
  {
    id: 'mayors-office',
    name: 'Mayor’s Office',
    x: 82.03,
    y: 47.5,
    hidden: true,
    heading: 'The last light in City Hall',
    description:
      'A brass-trimmed chair sits behind a desk covered in canal plans. The city stretches out below the arched window.',
    view: 'Inside City Hall’s right tower',
    detail:
      'The mayor returns at sundown to mark the canal plans. The book beside them records tomorrow’s water allotments.',
  },
];
document.addEventListener('DOMContentLoaded', () => {
  const map = document.querySelector('[data-scene="atlas"]');
  const current = document.body.dataset.district;
  const nav = document.querySelector('nav');
  for (const d of districts) {
    if (d.id === current) {
      document.querySelector('.brand p').textContent = d.name;
      document.title = d.name + ' · ' + CITY_NAME;
      document.querySelector('canvas').setAttribute('aria-label', d.description);
      const notes = document.querySelector('[data-city-notes]');
      notes.querySelector('h2').textContent = d.heading;
      notes.querySelector('p').textContent = d.description;
      notes.querySelector('strong').textContent = d.view;
      notes.querySelector('.project').append(d.detail);
      continue;
    }
    if (d.hidden || (current === 'mayors-office' && d.id === 'city-hall')) continue;
    const link = document.createElement('a');
    link.href = d.id + '.html';
    link.dataset.sceneLink = d.id;
    link.textContent = d.name;
    nav.append(link);
    if (map) {
      const pin = link.cloneNode(true);
      pin.className = 'pin';
      pin.style.setProperty('--x', d.x + '%');
      pin.style.setProperty('--y', d.y + '%');
      const label = document.createElement('span');
      label.textContent = d.name;
      pin.replaceChildren(label);
      map.append(pin);
      for (const target of [link, pin]) {
        for (const event of ['pointerenter', 'focus'])
          target.addEventListener(event, () => pin.classList.add('active'));
        for (const event of ['pointerleave', 'blur'])
          target.addEventListener(event, () => pin.classList.remove('active'));
      }
    }
  }
});
