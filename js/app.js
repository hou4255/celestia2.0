/* Celestia - live clock, Chinese calendar, five elements, reading, feng shui, journal. */
(function () {
  'use strict';

  /* ------------------------------------------------------------ constants */
  var STEMS = ['\u7532', '\u4E59', '\u4E19', '\u4E01', '\u620A', '\u5DF1', '\u5E9A', '\u8F9B', '\u58EC', '\u7678'];
  var STEM_PINYIN = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
  var BRANCHES = ['\u5B50', '\u4E11', '\u5BC5', '\u536F', '\u8FB0', '\u5DF3', '\u5348', '\u672A', '\u7533', '\u9149', '\u620C', '\u4EA5'];
  var BRANCH_PINYIN = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
  var ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  var ANIMALS_CN = ['\u9F20', '\u725B', '\u864E', '\u5154', '\u9F99', '\u86C7', '\u9A6C', '\u7F8A', '\u7334', '\u9E21', '\u72D7', '\u732A'];
  var ELEMENT_NAMES = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  var ELEMENT_CN = ['\u6728', '\u706B', '\u571F', '\u91D1', '\u6C34'];

  /* Naying (sound) element for each of the 30 stem-branch pairs. */
  var NAYIN = [3, 1, 0, 2, 3, 1, 4, 2, 3, 0, 4, 2, 1, 0, 4, 3, 1, 0, 2, 3, 1, 4, 2, 3, 0, 4, 2, 1, 0, 4];

  var ELEMENT_INFO = [
    { dir: 'East', colour: 'Green', numbers: '3 and 8' },
    { dir: 'South', colour: 'Red', numbers: '2 and 7' },
    { dir: 'Centre / South-West', colour: 'Yellow', numbers: '5 and 10' },
    { dir: 'West', colour: 'White / Silver', numbers: '4 and 9' },
    { dir: 'North', colour: 'Black / Blue', numbers: '1 and 6' }
  ];

  var BRANCH_DIR = ['North', 'North-East', 'North-East', 'East', 'South-East', 'South-East',
                    'South', 'South-West', 'South-West', 'West', 'North-West', 'North-West'];

  var WEEKDAY_CN = ['\u65E5', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D'];

  var SIGNS = [
    [1, 20, 'Aquarius', '\u2652'], [2, 19, 'Pisces', '\u2653'], [3, 21, 'Aries', '\u2648'],
    [4, 20, 'Taurus', '\u2649'], [5, 21, 'Gemini', '\u264A'], [6, 21, 'Cancer', '\u264B'],
    [7, 23, 'Leo', '\u264C'], [8, 23, 'Virgo', '\u264D'], [9, 23, 'Libra', '\u264E'],
    [10, 23, 'Scorpio', '\u264F'], [11, 22, 'Sagittarius', '\u2650'], [12, 22, 'Capricorn', '\u2651']
  ];

  /* --------------------------------------------------------------- helpers */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(list, seed) { return list[seed % list.length]; }

  function dateKey(d) {
    var date = d || new Date();
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function englishDate(d) {
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function shortDate(d) {
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  /* --------------------------------------------------------- calendar math */
  /* 1900-01-01 was day index 10 of the sixty-day cycle (Jia-Xu). */
  var DAY_EPOCH = Date.UTC(1900, 0, 1);
  var DAY_OFFSET = 10;

  function dayCycleIndex(date) {
    var days = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - DAY_EPOCH) / 86400000);
    return (((days + DAY_OFFSET) % 60) + 60) % 60;
  }

  function dayPillar(date) {
    var index = dayCycleIndex(date);
    var stem = index % 10;
    var branch = index % 12;
    return {
      index: index,
      stem: stem,
      branch: branch,
      text: STEMS[stem] + BRANCHES[branch],
      pinyin: STEM_PINYIN[stem] + ' ' + BRANCH_PINYIN[branch],
      element: Math.floor(stem / 2),
      nayin: NAYIN[Math.floor(index / 2)]
    };
  }

  /* The year pillar changes at Li Chun (about 4 February), not on 1 January. */
  function yearPillar(year, month, day) {
    var y = year;
    if (month < 2 || (month === 2 && day < 4)) y -= 1;

    var cycle = (((y - 4) % 60) + 60) % 60;
    var stem = cycle % 10;
    var branch = cycle % 12;

    return {
      year: y,
      cycle: cycle,
      stem: stem,
      branch: branch,
      animal: branch,
      text: STEMS[stem] + BRANCHES[branch],
      element: Math.floor(stem / 2),
      nayin: NAYIN[Math.floor(cycle / 2)]
    };
  }

  function westernSign(month, day) {
    var value = month * 100 + day;
    var out = ['Capricorn', '\u2651'];
    for (var i = 0; i < SIGNS.length; i++) {
      var s = SIGNS[i];
      if (value >= s[0] * 100 + s[1]) out = [s[2], s[3]];
      else break;
    }
    return out;
  }

  function generates(a, b) { return (a + 1) % 5 === b; }
  function overcomes(a, b) { return (a + 2) % 5 === b; }

  function relationOf(dayElement, personalElement) {
    if (dayElement === personalElement) return 'balance';
    if (generates(dayElement, personalElement)) return 'support';
    if (generates(personalElement, dayElement)) return 'drain';
    if (overcomes(dayElement, personalElement)) return 'pressure';
    return 'wealth';
  }

  /* ------------------------------------------------------------- copy data */
  var RELATION_INFO = {
    support: {
      label: 'Day supports you', symbol: '\u751F',
      note: 'Today\u2019s element feeds yours. This is the day to start the thing you keep postponing.',
      good: ['Start something new', 'Make the ask you have been avoiding', 'Open a difficult conversation'],
      avoid: ['Waiting for a better moment', 'Over-planning instead of starting']
    },
    balance: {
      label: 'Same element', symbol: '\u6BD4\u548C',
      note: 'A steady day that matches your own pace. Nothing is pushed, nothing is blocked.',
      good: ['Keep the plan you already made', 'Finish what is half done', 'Routine study and admin'],
      avoid: ['Changing direction for no reason', 'Big decisions made in a hurry']
    },
    drain: {
      label: 'You feed the day', symbol: '\u6CC4',
      note: 'You will give more than you get today. Protect two hours for yourself before the day takes them.',
      good: ['Tidy up and close loose ends', 'Help one person, then stop', 'Rest without apologising'],
      avoid: ['Taking on extra commitments', 'Saying yes in the moment']
    },
    pressure: {
      label: 'Day presses you', symbol: '\u514B',
      note: 'The day pushes against you. Keep promises small and finish rather than start.',
      good: ['Review and repair', 'Small, contained tasks', 'Short conversations'],
      avoid: ['Arguments', 'Large spending', 'Signing anything long']
    },
    wealth: {
      label: 'You control the day', symbol: '\u8D22',
      note: 'In the five-element cycle the thing you control is your wealth. Money and negotiating run well today.',
      good: ['Ask for the number first', 'Collect what is owed', 'Price your own work'],
      avoid: ['Lending without a date', 'Impulse purchases']
    }
  };

  var MOODS = {
    support: {
      morning: ['The day is on your side. Move first and it will keep up.', 'Something you start this morning will carry itself by evening.'],
      evening: ['The push you gave today was worth it. Let it settle.', 'You started something that keeps growing while you sleep.']
    },
    balance: {
      morning: ['Nothing is fighting you today. Use the calm, do not fill it.', 'A day that matches your own pace. Keep it simple.'],
      evening: ['A quiet day is not a wasted one. It held.', 'The day stayed level. That is a result, not a lack of one.']
    },
    drain: {
      morning: ['You will be asked for more than you planned to give. Keep a little back.', 'Give, but set the limit before you start.'],
      evening: ['You spent more energy than you had. Put the rest down now.', 'Tomorrow needs you rested, not finished.']
    },
    pressure: {
      morning: ['The day leans on you. Keep tasks small and replies short.', 'Do not start a fight you do not need to win.'],
      evening: ['It was heavier than it looked. You got through it without making it worse.', 'Let tonight be quiet; the pressure passes with sleep.']
    },
    wealth: {
      morning: ['Money and words run your way today. Ask plainly.', 'A good day to name a price and hold it.'],
      evening: ['You held your ground on something that mattered.', 'A useful day, even if it did not feel dramatic.']
    }
  };

  var TIPS = {
    study: [
      'Put the hardest task in the first ninety minutes, before messages start arriving.',
      'Work in one block of forty minutes with the phone in another room.',
      'Write the task as a sentence you can finish, not a topic you can explore.'
    ],
    people: [
      'Reply to the message you have been leaving unread. Two lines is enough.',
      'Ask one follow-up question instead of giving advice this time.',
      'Tell someone plainly that you appreciated something they did.'
    ],
    rest: [
      'Drink a glass of water before the next coffee. It is not a metaphor.',
      'Take the short walk without headphones.',
      'Go to bed thirty minutes early. It counts.'
    ],
    money: [
      'Look at the statement before you add anything to a basket.',
      'Wait a day on the non-essential purchase.',
      'Cancel one subscription you have not opened this month.'
    ]
  };

  var CATEGORIES = [
    { key: 'study', label: 'Study & Work' },
    { key: 'people', label: 'Relationships' },
    { key: 'rest', label: 'Health & Rest' },
    { key: 'money', label: 'Money' }
  ];
  var CATEGORY_ORDER = CATEGORIES.map(function (c) { return c.key; });

  /* ------------------------------------------------------------ live clock */
  var clockEl = document.getElementById('liveClock');
  var heroDateEl = document.getElementById('heroDate');

  function tickClock() {
    var now = new Date();
    var cn = now.getFullYear() + '\u5E74' + (now.getMonth() + 1) + '\u6708' + now.getDate() +
             '\u65E5 \u661F\u671F' + WEEKDAY_CN[now.getDay()];
    var time = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (clockEl) clockEl.textContent = cn + '  \u00B7  ' + time;
    if (heroDateEl) heroDateEl.textContent = englishDate(now);
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------------------------------------------------------------- profile */
  var PROFILE_KEY = 'celestia.profile';

  function loadProfile() {
    try {
      var raw = localStorage.getItem(PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveProfile(value) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(value)); } catch (e) {}
  }

  var profile = loadProfile();

  /* ------------------------------------------------------------ moon phase */
  var SYNODIC = 29.530588853;
  var MOON_EPOCH = Date.UTC(2000, 0, 6, 18, 14, 0);
  var DAY_MS = 86400000;

  function moonInfo(date) {
    var now = date || new Date();
    var days = (now.getTime() - MOON_EPOCH) / DAY_MS;
    var age = ((days % SYNODIC) + SYNODIC) % SYNODIC;
    var illum = (1 - Math.cos((age / SYNODIC) * 2 * Math.PI)) / 2;
    var toFull = ((SYNODIC / 2) - age + SYNODIC) % SYNODIC;

    var bounds = [
      [1.85, 'New Moon'], [5.54, 'Waxing Crescent'], [9.23, 'First Quarter'], [12.92, 'Waxing Gibbous'],
      [16.61, 'Full Moon'], [20.30, 'Waning Gibbous'], [23.99, 'Last Quarter'], [27.68, 'Waning Crescent'],
      [29.54, 'New Moon']
    ];
    var name = 'New Moon';
    for (var i = 0; i < bounds.length; i++) {
      if (age < bounds[i][0]) { name = bounds[i][1]; break; }
    }

    return {
      age: age,
      illum: illum,
      name: name,
      waxing: age < SYNODIC / 2,
      nextFull: new Date(now.getTime() + toFull * DAY_MS)
    };
  }

  function seasonInfo(monthIndex) {
    if (monthIndex >= 2 && monthIndex <= 4) return { name: 'Spring', note: 'Leo and the Big Dipper are high in the evening sky.' };
    if (monthIndex >= 5 && monthIndex <= 7) return { name: 'Summer', note: 'The Summer Triangle is overhead; Scorpius sits to the south.' };
    if (monthIndex >= 8 && monthIndex <= 10) return { name: 'Autumn', note: 'Cassiopeia and Pegasus take over the evening sky.' };
    return { name: 'Winter', note: 'Orion and the Winter Triangle are at their clearest now.' };
  }

  /* ------------------------------------------------------- reading builder */
  var currentPhase = new Date().getHours() < 18 ? 'morning' : 'evening';

  function buildReading() {
    if (!profile) return null;

    var today = new Date();
    var western = westernSign(profile.month, profile.day);
    var yearInfo = yearPillar(profile.year, profile.month, profile.day);
    var personalElement = yearInfo.nayin;
    var pillar = dayPillar(today);
    var relation = relationOf(pillar.element, personalElement);
    var moon = moonInfo(today);
    var seed = hash(profile.name.toLowerCase() + '|' + dateKey(today) + '|' + relation);

    var energies = CATEGORIES.map(function (cat) {
      var base = 3 + (hash(profile.name + cat.key + dateKey(today)) % 3);
      if (relation === 'support') base += 1;
      if (relation === 'drain') base -= 1;
      if (relation === 'pressure') base -= 1;
      if (relation === 'wealth' && cat.key === 'money') base += 1;
      if (moon.name === 'Full Moon') base += 1;
      if (moon.name === 'New Moon') base -= 1;
      return { key: cat.key, label: cat.label, value: Math.max(1, Math.min(5, base)) };
    });

    var sorted = energies.slice().sort(function (a, b) { return a.value - b.value; });
    var tips = [{ label: 'Today', text: RELATION_INFO[relation].note }];
    sorted.slice(0, 2).forEach(function (cat) {
      tips.push({
        label: cat.label,
        text: pick(TIPS[cat.key], hash(profile.name + cat.key + dateKey(today) + currentPhase))
      });
    });

    return {
      western: western,
      yearInfo: yearInfo,
      personalElement: personalElement,
      dayElement: pillar.element,
      pillar: pillar,
      relation: relation,
      relationInfo: RELATION_INFO[relation],
      mood: pick(MOODS[relation][currentPhase], seed),
      energies: energies,
      tips: tips,
      moon: moon
    };
  }

  /* ---------------------------------------------------------------- render */
  var readingEl = document.getElementById('readingCard');
  var readingEmpty = document.getElementById('readingEmpty');
  var profileRow = document.getElementById('profileRow');
  var readTitle = document.getElementById('readTitle');
  var readSub = document.getElementById('readSub');

  function renderAll() {
    var data = buildReading();
    renderHeroFacts();
    fillSky();

    if (!data) {
      if (readingEl) readingEl.hidden = true;
      if (readingEmpty) readingEmpty.hidden = false;
      if (profileRow) profileRow.hidden = true;
      if (readTitle) readTitle.textContent = 'Enter your details to begin';
      if (readSub) readSub.textContent = 'The reading is built from your own birth data and today\u2019s position of the Moon.';
      renderFengShui(null);
      renderOutlook(null);
      return;
    }

    profileRow.hidden = false;
    readingEl.hidden = false;
    readingEmpty.hidden = true;

    document.getElementById('chipName').textContent = profile.name;
    document.getElementById('chipAnimal').textContent = ANIMALS[data.yearInfo.animal] + ' ' + ANIMALS_CN[data.yearInfo.animal];
    document.getElementById('chipSign').textContent = data.western[0] + ' ' + data.western[1];
    document.getElementById('chipElement').textContent = ELEMENT_NAMES[data.personalElement] + ' ' + ELEMENT_CN[data.personalElement];

    var now = new Date();
    var hour = now.getHours();
    var greeting = hour < 12 ? 'morning' : (hour < 18 ? 'afternoon' : 'evening');
    readTitle.textContent = 'Good ' + greeting + ', ' + profile.name;
    readSub.textContent = englishDate(now) + ' \u00B7 ' + data.moon.name + ' \u00B7 ' +
      Math.round(data.moon.illum * 100) + '% illuminated \u00B7 ' + data.relationInfo.label;

    document.getElementById('rGlyph').textContent = data.western[1] + '\uFE0E';
    document.getElementById('rGreeting').textContent = data.western[0] + ' \u00B7 ' + ANIMALS[data.yearInfo.animal];
    document.getElementById('rMeta').textContent = 'Year pillar ' + data.yearInfo.text + ' \u00B7 ' +
      ELEMENT_NAMES[data.personalElement] + ' \u00B7 day element ' + ELEMENT_NAMES[data.dayElement];
    document.getElementById('rMood').textContent = '\u201C' + data.mood + '\u201D';

    var energyBox = document.getElementById('rEnergy');
    energyBox.innerHTML = '';
    data.energies.slice().sort(function (a, b) {
      return CATEGORY_ORDER.indexOf(a.key) - CATEGORY_ORDER.indexOf(b.key);
    }).forEach(function (item) {
      var box = document.createElement('div');
      box.className = 'energy';
      var label = document.createElement('span');
      label.textContent = item.label;
      var value = document.createElement('strong');
      value.textContent = item.value + '/5';
      var bar = document.createElement('span');
      bar.className = 'bar';
      var fill = document.createElement('i');
      fill.style.width = (item.value * 20) + '%';
      bar.appendChild(fill);
      box.appendChild(label);
      box.appendChild(value);
      box.appendChild(bar);
      energyBox.appendChild(box);
    });

    var list = document.getElementById('rSuggestions');
    list.innerHTML = '';
    data.tips.forEach(function (tip, i) {
      var li = document.createElement('li');
      var num = document.createElement('b');
      num.textContent = '0' + (i + 1);
      var span = document.createElement('span');
      span.textContent = tip.label + ' \u2014 ' + tip.text;
      li.appendChild(num);
      li.appendChild(span);
      list.appendChild(li);
    });

    document.getElementById('rFoot').textContent =
      'Your element ' + ELEMENT_NAMES[data.personalElement] + ' meets today\u2019s ' +
      ELEMENT_NAMES[data.dayElement] + ' (' + data.relationInfo.symbol + '). ' +
      'The moon is ' + data.moon.name.toLowerCase() + ', which shifts the ratings by one point.';

    renderFengShui(data);
    renderOutlook(data);
  }

  /* -------------------------------------------------------------- feng shui */
  function setList(id, items) {
    var ul = document.getElementById(id);
    if (!ul) return;
    ul.innerHTML = '';
    items.forEach(function (line) {
      var li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    });
  }

  function renderFengShui(data) {
    var today = new Date();
    var pillar = dayPillar(today);
    var info = ELEMENT_INFO[pillar.element];
    var yearInfo = yearPillar(today.getFullYear(), today.getMonth() + 1, today.getDate());

    document.getElementById('fsPillar').textContent = pillar.text + ' \u00B7 ' + pillar.pinyin;
    document.getElementById('fsPillarNote').textContent =
      'Element ' + ELEMENT_NAMES[pillar.element] + ' ' + ELEMENT_CN[pillar.element] +
      ' \u00B7 naying ' + ELEMENT_NAMES[pillar.nayin] + ' ' + ELEMENT_CN[pillar.nayin];

    document.getElementById('fsDirection').textContent = info.dir;
    document.getElementById('fsDirectionNote').textContent =
      ELEMENT_NAMES[pillar.element] + ' belongs to the ' + info.dir + '; face this way for the first useful task.';

    document.getElementById('fsColour').textContent = info.colour;
    document.getElementById('fsNumbers').textContent =
      'Numbers ' + info.numbers + ' (Hetu pairing for ' + ELEMENT_NAMES[pillar.element] + ').';

    var clashBranch = (pillar.branch + 6) % 12;
    setList('fsClash', [
      'Clash: ' + ANIMALS[clashBranch] + ' ' + ANIMALS_CN[clashBranch] + ' \u00B7 ' + BRANCH_DIR[clashBranch],
      'Tai Sui: ' + yearInfo.text + ' year \u00B7 ' + BRANCH_DIR[yearInfo.branch],
      'Keep long journeys and openings away from ' + BRANCH_DIR[yearInfo.branch] + ' today.'
    ]);

    var relationEl = document.getElementById('fsRelation');
    var relationNote = document.getElementById('fsRelationNote');

    if (!data) {
      relationEl.textContent = '\u2014';
      relationNote.textContent = 'Fill in your details to compare the day with your element.';
      setList('fsGood', ['Fill in your details first.']);
      setList('fsAvoid', ['Fill in your details first.']);
      return;
    }

    relationEl.textContent = data.relationInfo.label;
    relationEl.title = data.relationInfo.symbol;
    relationNote.textContent = data.relationInfo.note;
    setList('fsGood', data.relationInfo.good);
    setList('fsAvoid', data.relationInfo.avoid);
  }

  /* --------------------------------------------------------------- outlook */
  function renderOutlook(data) {
    var body = document.getElementById('outlookBody');
    if (!body) return;
    body.innerHTML = '';

    if (!data) {
      body.innerHTML = '<tr><td colspan="5" class="muted">Fill in your details to see the week.</td></tr>';
      return;
    }

    for (var i = 1; i <= 7; i++) {
      var date = new Date();
      date.setDate(date.getDate() + i);

      var pillar = dayPillar(date);
      var relation = relationOf(pillar.element, data.personalElement);
      var info = RELATION_INFO[relation];

      var trend = 'flat';
      var arrow = '\u2192 steady';
      if (relation === 'support' || relation === 'wealth') { trend = 'up'; arrow = '\u2191 good'; }
      if (relation === 'drain' || relation === 'pressure') { trend = 'down'; arrow = '\u2193 low'; }

      var tr = document.createElement('tr');

      var tdDate = document.createElement('td');
      tdDate.textContent = shortDate(date) + ' \u00B7 ' + date.toLocaleDateString('en-GB', { weekday: 'short' });

      var thPillar = document.createElement('th');
      thPillar.scope = 'row';
      thPillar.textContent = pillar.text + ' \u00B7 ' + pillar.pinyin;

      var tdElem = document.createElement('td');
      tdElem.textContent = ELEMENT_NAMES[pillar.element] + ' ' + ELEMENT_CN[pillar.element];

      var tdRel = document.createElement('td');
      tdRel.textContent = info.label + ' (' + info.symbol + ')';

      var tdTrend = document.createElement('td');
      var span = document.createElement('span');
      span.className = 'trend-' + trend;
      span.textContent = arrow;
      tdTrend.appendChild(span);

      tr.appendChild(tdDate);
      tr.appendChild(thPillar);
      tr.appendChild(tdElem);
      tr.appendChild(tdRel);
      tr.appendChild(tdTrend);
      body.appendChild(tr);
    }
  }

  function renderHeroFacts() {
    var today = new Date();
    var pillar = dayPillar(today);
    var moon = moonInfo(today);
    var season = seasonInfo(today.getMonth());

    var moonEl = document.getElementById('heroMoon');
    var pillarEl = document.getElementById('heroPillar');
    var seasonEl = document.getElementById('heroSeason');
    if (moonEl) moonEl.textContent = moon.name;
    if (pillarEl) pillarEl.textContent = pillar.text;
    if (seasonEl) seasonEl.textContent = season.name;
  }

  /* ------------------------------------------------------------------ moon */
  var moonCanvas = document.getElementById('moon');

  function drawMoon() {
    if (!moonCanvas) return null;
    var info = moonInfo();
    var ctx = moonCanvas.getContext('2d');
    var size = 260;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    moonCanvas.width = size * dpr;
    moonCanvas.height = size * dpr;
    moonCanvas.style.width = size + 'px';
    moonCanvas.style.height = size + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    var cx = size / 2, cy = size / 2, r = size * 0.42;

    var glow = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.45);
    glow.addColorStop(0, 'rgba(226,236,255,0.22)');
    glow.addColorStop(1, 'rgba(226,236,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2); ctx.fill();

    var body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    body.addColorStop(0, '#fdfefe');
    body.addColorStop(0.6, '#dfe7f2');
    body.addColorStop(1, '#9aa8c0');
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    var craters = [[0.30, 0.25, 0.13], [0.58, 0.18, 0.08], [0.64, 0.44, 0.11],
                   [0.37, 0.57, 0.09], [0.20, 0.50, 0.07], [0.52, 0.68, 0.09]];
    craters.forEach(function (c) {
      var px = cx + (c[0] - 0.5) * 2 * r;
      var py = cy + (c[1] - 0.5) * 2 * r;
      var g = ctx.createRadialGradient(px, py, 1, px, py, c[2] * r);
      g.addColorStop(0, 'rgba(120,134,154,0.45)');
      g.addColorStop(1, 'rgba(160,174,192,0.04)');
      ctx.beginPath(); ctx.arc(px, py, c[2] * r, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
    });
    ctx.restore();

    var dx = 2 * r * info.illum * (info.waxing ? -1 : 1);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.arc(cx + dx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6,8,20,0.95)';
    ctx.fill();
    ctx.restore();

    return info;
  }

  function fillSky() {
    var info = drawMoon() || moonInfo();
    var today = new Date();
    var season = seasonInfo(today.getMonth());

    var set = function (id, value) {
      var el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    set('fAge', info.age.toFixed(1) + ' days');
    set('fIllum', Math.round(info.illum * 100) + '%');
    set('fFull', shortDate(info.nextFull));
    set('fSeason', season.name);
    set('fSeasonNote', season.note);
    set('moonCaption', info.name);
  }

  /* ----------------------------------------------------------- details form */
  var form = document.getElementById('detailsForm');
  var nameInput = document.getElementById('nameInput');
  var yearInput = document.getElementById('yearInput');
  var monthInput = document.getElementById('monthInput');
  var dayInput = document.getElementById('dayInput');
  var detailsHint = document.getElementById('detailsHint');

  function setError(id, message) {
    var el = document.getElementById('err-' + id);
    if (el) el.textContent = message || '';
    var input = document.getElementById(id + 'Input');
    var box = input ? input.closest('.field') : null;
    if (box) box.classList.toggle('has-error', !!message);
  }

  function daysInMonth(year, month) {
    if (!year || !month) return 31;
    return new Date(year, month, 0).getDate();
  }

  function validate() {
    var ok = true;

    var name = nameInput.value.trim();
    if (!name) { setError('name', 'Please enter your name.'); ok = false; }
    else if (name.length > 30) { setError('name', 'Keep it under 30 characters.'); ok = false; }
    else setError('name', '');

    var year = parseInt(yearInput.value, 10);
    if (!year) { setError('year', 'Please enter your birth year.'); ok = false; }
    else if (year < 1920 || year > 2025) { setError('year', 'Enter a year between 1920 and 2025.'); ok = false; }
    else setError('year', '');

    var month = parseInt(monthInput.value, 10);
    if (!month) { setError('month', 'Please choose a month.'); ok = false; }
    else setError('month', '');

    var day = parseInt(dayInput.value, 10);
    if (!day) { setError('day', 'Please enter the day.'); ok = false; }
    else if (month && year && day > daysInMonth(year, month)) {
      setError('day', 'That month only has ' + daysInMonth(year, month) + ' days.');
      ok = false;
    } else if (day < 1 || day > 31) { setError('day', 'Enter a day between 1 and 31.'); ok = false; }
    else setError('day', '');

    return ok;
  }

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();

      if (!validate()) {
        if (detailsHint) detailsHint.textContent = 'Please fix the fields above.';
        return;
      }

      profile = {
        name: nameInput.value.trim(),
        year: parseInt(yearInput.value, 10),
        month: parseInt(monthInput.value, 10),
        day: parseInt(dayInput.value, 10)
      };
      saveProfile(profile);

      if (detailsHint) detailsHint.textContent = 'Saved on this device.';
      renderAll();

      var target = document.getElementById('readingCard');
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    document.getElementById('clearBtn').addEventListener('click', function () {
      profile = null;
      try { localStorage.removeItem(PROFILE_KEY); } catch (e) {}
      form.reset();
      ['name', 'year', 'month', 'day'].forEach(function (id) { setError(id, ''); });
      if (detailsHint) detailsHint.textContent = 'Cleared.';
      renderAll();
    });
  }

  if (profile) {
    nameInput.value = profile.name || '';
    yearInput.value = profile.year || '';
    monthInput.value = profile.month || '';
    dayInput.value = profile.day || '';
  }

  /* ---------------------------------------------------------- phase toggle */
  Array.prototype.forEach.call(document.querySelectorAll('[data-phase]'), function (button) {
    button.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('[data-phase]'), function (b) {
        b.classList.remove('is-active');
      });
      button.classList.add('is-active');
      currentPhase = button.getAttribute('data-phase');
      renderAll();
    });
  });

  /* --------------------------------------------------------------- journal */
  var journalForm = document.getElementById('journalForm');
  var noteInput = document.getElementById('noteInput');
  var journalList = document.getElementById('journalList');
  var journalEmpty = document.getElementById('journalEmpty');
  var entryCount = document.getElementById('entryCount');
  var saveHint = document.getElementById('saveHint');

  function readEntries() {
    try { return JSON.parse(localStorage.getItem('celestia.journal') || '[]'); } catch (e) { return []; }
  }

  function renderJournal() {
    var entries = readEntries();
    journalList.innerHTML = '';

    if (!entries.length) {
      journalList.appendChild(journalEmpty);
      journalEmpty.hidden = false;
      entryCount.textContent = '0';
      return;
    }

    entryCount.textContent = String(entries.length);
    entries.slice().reverse().forEach(function (entry) {
      var li = document.createElement('li');
      var time = document.createElement('time');
      time.textContent = entry.date;
      var p = document.createElement('p');
      p.style.margin = '0';
      p.textContent = entry.text;
      li.appendChild(time);
      li.appendChild(p);
      journalList.appendChild(li);
    });
  }

  if (journalForm) {
    journalForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var text = noteInput.value.trim();

      if (!text) {
        saveHint.textContent = 'Write a line first.';
        saveHint.classList.remove('is-ok');
        return;
      }

      var entries = readEntries();
      entries.push({ date: englishDate(new Date()), text: text });
      try { localStorage.setItem('celestia.journal', JSON.stringify(entries)); } catch (e) {}

      noteInput.value = '';
      saveHint.textContent = 'Saved on this device.';
      saveHint.classList.add('is-ok');
      renderJournal();

      setTimeout(function () {
        saveHint.textContent = '';
        saveHint.classList.remove('is-ok');
      }, 2600);
    });
  }

  /* ----------------------------------------------------------------- start */
  renderAll();
  renderJournal();

  Array.prototype.forEach.call(document.querySelectorAll('[data-phase]'), function (b) {
    b.classList.toggle('is-active', b.getAttribute('data-phase') === currentPhase);
  });

  var currentDay = dateKey(new Date());
  setInterval(function () {
    if (dateKey(new Date()) !== currentDay) {
      currentDay = dateKey(new Date());
      renderAll();
    }
  }, 60000);

  /* ------------------------------------------------------------- nav menu */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');
  var topbar = document.getElementById('topbar');

  if (nav && navToggle) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  window.addEventListener('scroll', function () {
    if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 20);
  }, { passive: true });

  /* --------------------------------------------------------- starfield */
  var canvas = document.getElementById('stars');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  var stars = [];
  var width = 0, height = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var pointer = { x: 0.5, y: 0.5 };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = null;

  function build() {
    var rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var count = Math.min(280, Math.round((width * height) / 5000));
    stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.2,
        a: Math.random() * 0.6 + 0.15,
        speed: Math.random() * 0.8 + 0.2,
        phase: Math.random() * Math.PI * 2,
        depth: Math.random() * 0.8 + 0.2,
        warm: Math.random() > 0.85
      });
    }
  }

  var t = 0;

  function draw() {
    t += 0.016;
    ctx.clearRect(0, 0, width, height);

    var glow = ctx.createRadialGradient(width * 0.72, height * 0.22, 0, width * 0.72, height * 0.22, Math.max(width, height) * 0.72);
    glow.addColorStop(0, 'rgba(167,139,250,0.15)');
    glow.addColorStop(0.5, 'rgba(125,211,252,0.05)');
    glow.addColorStop(1, 'rgba(6,8,20,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var twinkle = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      var x = s.x + (pointer.x - 0.5) * 24 * s.depth;
      var y = s.y + (pointer.y - 0.5) * 16 * s.depth;

      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.warm
        ? 'rgba(243,208,138,' + (s.a * twinkle) + ')'
        : 'rgba(226,236,255,' + (s.a * twinkle) + ')';
      ctx.fill();

      if (s.r > 1.1) {
        var g = ctx.createRadialGradient(x, y, 0, x, y, s.r * 5);
        g.addColorStop(0, 'rgba(200,220,255,' + (0.15 * twinkle) + ')');
        g.addColorStop(1, 'rgba(200,220,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, s.r * 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    raf = requestAnimationFrame(draw);
  }

  function paintStill() {
    ctx.clearRect(0, 0, width, height);
    stars.forEach(function (s) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(226,236,255,' + s.a + ')';
      ctx.fill();
    });
  }

  window.addEventListener('resize', function () {
    build();
    if (reduceMotion) paintStill();
  });
  window.addEventListener('pointermove', function (event) {
    pointer.x = event.clientX / window.innerWidth;
    pointer.y = event.clientY / window.innerHeight;
  }, { passive: true });

  build();
  if (reduceMotion) paintStill(); else draw();

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    } else if (!raf && !reduceMotion) {
      draw();
    }
  });
})();
