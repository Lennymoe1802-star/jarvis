'use strict';
/* JARVIS 2 – läuft komplett im Browser. Nur Wetter und Währungen fragen einen Internetdienst. */
/* ===== ALLE BEFEHLE =====
   In der App: Taste „Alle Befehle“ oder „Hilfe“ eingeben.
   Namen, Orte, Zahlen und Texte in den Beispielen sind frei wählbar.

   NOTIZEN
   - Merke dir: Milch kaufen
   - Suche in Notizen nach Milch
   - Lösche Notiz 1
   - Lösche alle Notizen
   - Meine Notizen

   LISTEN
   - Kaufe Milch, Brot und Eier
   - Setze Butter auf die Einkaufsliste
   - Aufgabe: Müll rausbringen
   - Lösche Einkaufsliste
   - Lösche Aufgaben
   - Einkaufsliste
   - Meine Aufgaben

   TERMINE
   - Termin morgen um 15 Uhr: Zahnarzt
   - Termin am 24.12.: Geschenke
   - Lösche alle Termine
   - Meine Termine
   - Tagesbericht

   TIMER
   - Timer stoppen
   - Pomodoro
   - Timer 5 Minuten
   - Pizza-Timer 12 Minuten
   - Stoppuhr starten
   - Stoppuhr stoppen

   WETTER (INTERNET)
   - Meine Stadt ist Berlin
   - Wetter
   - Wetter in Hamburg
   - Wetter morgen

   ZEIT
   - Uhrzeit in Tokio
   - Wie spät ist es?
   - Wie viele Tage bis Weihnachten?
   - Tage bis 24.12.
   - Welcher Wochentag ist der 24.12.2026?
   - Alter 01.05.2000
   - Kalenderwoche
   - Nächster Feiertag
   - Mondphase
   - Welches Datum ist heute?

   RECHNEN
   - 10 km in Meilen
   - 20 Grad in Fahrenheit
   - 50 Euro in Dollar
   - Was ist 12 mal 8?
   - 15 % von 80
   - Wurzel aus 144
   - Römisch 2026
   - Binär 42

   IPHONE
   - Akku
   - Taschenlampe
   - WLAN
   - Bluetooth
   - Flugmodus
   - Stromsparmodus
   - Dunkelmodus
   - Helligkeit
   - Lautstärke
   - Musik
   - Wecker
   - Kurzbefehl Mein Name
   - Bildschirm anlassen
   - Bildschirm normal
   - Bin ich online?
   - Geräteinfo
   - Kopiere die Antwort

   KONTAKT
   - Rufe 0123456 an
   - SMS an 0123456: Bin gleich da
   - WhatsApp: Bin gleich da
   - Mail: Hallo zusammen

   SUCHEN UND ÖFFNEN
   - Suche auf YouTube nach Iron Man
   - Wikipedia Berlin
   - Suche nach Pizzarezept
   - Route nach Hamburg
   - Übersetze Guten Morgen ins Englische
   - Öffne YouTube
   - Öffne Karten
   - Öffne Fotos

   ZUFALL
   - Würfle
   - Würfle 3
   - Münzwurf
   - Zufallszahl 1 bis 100
   - Passwort 16
   - Entscheide: Pizza oder Nudeln
   - Orakel: Wird heute ein guter Tag?

   SPASS
   - Witz
   - Fakt
   - Motivation
   - Rätsel
   - Quiz
   - Kopfrechnen
   - Zahlenraten
   - Schere

   TEXT
   - Zähle: Das ist ein Satz
   - Rückwärts: Lagerregal
   - Morse: SOS
   - Lies vor: Hallo Welt

   EINSTELLUNGEN
   - Nenne mich Boss
   - Stimme aus
   - Stimme an
   - Sprich schneller
   - Sprich langsamer
   - Sprich normal
   - Farbe rot
   - Farbe gold
   - Farbe blau
   - Datensicherung
   - Alles löschen

   GESPRÄCH
   - Hallo
   - Status
   - Wer bist du?
   - Wie geht es dir?
   - Danke
   - Hilfe
   ===== ENDE BEFEHLE ===== */
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('jarvis-' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('jarvis-' + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem('jarvis-' + k); }
};
const DATA_KEYS = ['notes', 'shopping', 'todos', 'events', 'timers', 'name', 'city', 'voice', 'rate', 'color', 'shortcuts'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const num = n => Number(n.toPrecision(12)).toLocaleString('de-DE', { maximumFractionDigits: 6 });
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let launch = url => { if (/^https:/.test(url)) window.open(url, '_blank', 'noopener'); else location.href = url; };
let lastResponse = '', pending = null, game = null, stopwatch = null, wakeLock = null, audio = null, openPanel = null;

/* ---------- Sprache und Ton ---------- */
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE'; u.rate = store.get('rate', 0.95); u.pitch = 0.82;
  const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith('de'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function unlockAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { }
}
function beep() {
  if (!audio) return;
  for (let i = 0; i < 6; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.35;
    o.frequency.value = i % 2 ? 1175 : 880; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3);
  }
}
/* r: Text oder {t: Text, s: gesprochener Text, links: [{label, url | fn | cmd}], panel} */
function say(r) {
  if (typeof r === 'string') r = { t: r };
  lastResponse = r.s ?? r.t;
  $('response').textContent = r.t;
  const box = $('actions'); box.replaceChildren();
  for (const l of r.links || []) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = l.label;
    b.onclick = () => l.cmd ? handleCommand(l.cmd) : l.fn ? l.fn() : launch(l.url);
    box.append(b);
  }
  if (r.panel !== undefined) { openPanel = r.panel; }
  renderPanel();
  if (store.get('voice', true) && lastResponse) speak(lastResponse);
}

/* ---------- Datum ---------- */
const fmtDate = (d, o = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat('de-DE', o).format(d);
const fmtTime = (d, tz) => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(d);
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
}
const FIXED = { weihnachten: [24, 12], heiligabend: [24, 12], silvester: [31, 12], neujahr: [1, 1], halloween: [31, 10], nikolaus: [6, 12], valentinstag: [14, 2] };
function parseDate(s, past) {
  s = s.trim().toLowerCase();
  const rel = { heute: 0, morgen: 1, 'übermorgen': 2 };
  if (s in rel) return addDays(today(), rel[s]);
  if (s === 'ostern') { const y = today().getFullYear(), e = easter(y); return e >= today() ? e : easter(y + 1); }
  let d, m, y;
  if (FIXED[s]) [d, m] = FIXED[s];
  else {
    const x = s.match(/^(\d{1,2})\.\s?(\d{1,2})\.?\s?(\d{4}|\d{2})?$/); if (!x) return null;
    d = +x[1]; m = +x[2]; if (x[3]) y = x[3].length === 2 ? 2000 + +x[3] : +x[3];
  }
  const make = yy => { const r = new Date(yy, m - 1, d); return r.getMonth() === m - 1 && r.getDate() === d ? r : null; };
  if (y) return make(y);
  for (let yy = today().getFullYear(), i = 0; i < 9; i++) { const r = make(yy + i); if (r && (past || r >= today())) return r; }
  return null;
}
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
function nextHoliday() {
  const list = [], y0 = today().getFullYear();
  for (const y of [y0, y0 + 1]) {
    const e = easter(y);
    list.push([new Date(y, 0, 1), 'Neujahr'], [addDays(e, -2), 'Karfreitag'], [addDays(e, 1), 'Ostermontag'], [new Date(y, 4, 1), 'Tag der Arbeit'],
      [addDays(e, 39), 'Christi Himmelfahrt'], [addDays(e, 50), 'Pfingstmontag'], [new Date(y, 9, 3), 'Tag der Deutschen Einheit'],
      [new Date(y, 11, 25), '1. Weihnachtstag'], [new Date(y, 11, 26), '2. Weihnachtstag']);
  }
  return list.filter(x => x[0] >= today()).sort((a, b) => a[0] - b[0])[0];
}
const inDays = n => n === 0 ? 'heute' : n === 1 ? 'morgen' : 'in ' + n + ' Tagen';

/* ---------- Rechnen ---------- */
function calc(src) {
  let s = src.toLowerCase().replace(/(\d{1,3}(?:\.\d{3})+)(?![\d])/g, m => m.replace(/\./g, '')).replace(/(\d),(\d)/g, '$1.$2')
    .replace(/geteilt durch|dividiert durch|durch|÷|:/g, '/').replace(/multipliziert mit|mal|×|x/g, '*').replace(/plus/g, '+').replace(/minus|–|−/g, '-')
    .replace(/hoch/g, '^').replace(/(?:quadrat)?wurzel (?:aus|von)|√/g, 'r').replace(/(prozent|%)\s*von/g, '/100*').replace(/prozent|%/g, '/100').replace(/\s+/g, '');
  if (!/^[\d.+\-*/^()r]+$/.test(s) || !/\d/.test(s) || !/[+\-*/^r]/.test(s)) return null;
  let i = 0;
  const fail = () => { throw Error('syntax'); };
  const prim = () => {
    if (s[i] === '(') { i++; const v = sum(); if (s[i++] !== ')') fail(); return v; }
    if (s[i] === 'r') { i++; return Math.sqrt(prim()); }
    const m = s.slice(i).match(/^\d+(\.\d+)?|^\.\d+/); if (!m) fail(); i += m[0].length; return +m[0];
  };
  const pow = () => { const b = prim(); if (s[i] === '^') { i++; return b ** unary(); } return b; };
  const unary = () => { if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return pow(); };
  const prod = () => { let v = unary(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], w = unary(); v = o === '*' ? v * w : v / w; } return v; };
  const sum = () => { let v = prod(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], w = prod(); v = o === '+' ? v + w : v - w; } return v; };
  try { const v = sum(); if (i !== s.length) return null; return v; } catch { return null; }
}
const UNITS = {};
const unit = (dim, f, ...names) => names.forEach(n => UNITS[n] = [dim, f, names[0]]);
unit('l', 1, 'Meter', 'm'); unit('l', .01, 'Zentimeter', 'cm'); unit('l', .001, 'Millimeter', 'mm'); unit('l', 1000, 'Kilometer', 'km');
unit('l', 1609.344, 'Meilen', 'Meile', 'mi'); unit('l', .3048, 'Fuß', 'Fuss', 'ft'); unit('l', .0254, 'Zoll', 'inch'); unit('l', .9144, 'Yards', 'Yard');
unit('g', 1, 'Gramm', 'g'); unit('g', 1000, 'Kilogramm', 'kg', 'Kilo'); unit('g', 1e6, 'Tonnen', 'Tonne', 't'); unit('g', 500, 'Pfund'); unit('g', 28.349523125, 'Unzen', 'Unze');
unit('v', 1, 'Liter', 'l'); unit('v', .001, 'Milliliter', 'ml'); unit('v', 3.785411784, 'Gallonen', 'Gallone');
unit('t', 1, 'Sekunden', 'Sekunde', 's'); unit('t', 60, 'Minuten', 'Minute', 'min'); unit('t', 3600, 'Stunden', 'Stunde', 'h'); unit('t', 86400, 'Tage', 'Tag', 'Tagen'); unit('t', 604800, 'Wochen', 'Woche');
unit('s', 1, 'km/h', 'kmh'); unit('s', 1.609344, 'mph'); unit('s', 3.6, 'm/s');
unit('b', 1, 'Megabyte', 'MB'); unit('b', 1000, 'Gigabyte', 'GB'); unit('b', 1e6, 'Terabyte', 'TB');
unit('T', 0, 'Grad Celsius', 'Celsius', 'Grad', '°C', '°', 'C'); unit('T', 1, 'Grad Fahrenheit', 'Fahrenheit', '°F', 'F');
const findUnit = s => { const k = Object.keys(UNITS).find(u => u.toLowerCase() === s.trim().toLowerCase()); return k && UNITS[k]; };
const CURR = { euro: 'EUR', eur: 'EUR', '€': 'EUR', dollar: 'USD', usd: 'USD', '$': 'USD', pfund: 'GBP', 'britische pfund': 'GBP', gbp: 'GBP', franken: 'CHF', chf: 'CHF', yen: 'JPY', lira: 'TRY', zloty: 'PLN', kronen: 'SEK' };
const deNum = s => +s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
async function getJson(url) {
  const ctl = new AbortController(), k = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(k); }
}
function convert(v, from, to) {
  const a = findUnit(from), b = findUnit(to), ca = CURR[from.toLowerCase()], cb = CURR[to.toLowerCase()];
  if (ca && cb) return (async () => {
    if (ca === cb) return 'Das ist dieselbe Währung.';
    try {
      const j = await getJson('https://api.frankfurter.dev/v1/latest?base=' + ca + '&symbols=' + cb);
      return `${num(v)} ${ca} sind etwa ${(v * j.rates[cb]).toLocaleString('de-DE', { maximumFractionDigits: 2 })} ${cb}. Kurs vom ${fmtDate(fromIso(j.date), { day: 'numeric', month: 'long' })}.`;
    } catch { return 'Für Währungen brauche ich Internet. Der Kurs ist gerade nicht erreichbar.'; }
  })();
  if (!a || !b || a[0] !== b[0]) return null;
  let r;
  if (a[0] === 'T') r = a[1] === b[1] ? v : a[1] === 0 ? v * 9 / 5 + 32 : (v - 32) * 5 / 9; else r = v * a[1] / b[1];
  return `${num(v)} ${a[2]} sind ${num(r)} ${b[2]}.`;
}

/* ---------- Listen ---------- */
const LISTS = { shopping: 'Einkaufsliste', todos: 'Aufgaben' };
function addItems(key, text) {
  const items = (key === 'shopping' ? text.split(/\s*,\s*|\s+und\s+/i) : [text]).map(s => s.trim()).filter(Boolean);
  if (!items.length) return 'Was soll ich eintragen?';
  store.set(key, [...store.get(key, []), ...items.map(t => ({ text: cap(t), done: false }))]);
  return { t: `${items.map(cap).join(', ')} ${items.length > 1 ? 'stehen' : 'steht'} jetzt auf ${key === 'shopping' ? 'der Einkaufsliste' : 'der Aufgabenliste'}.`, panel: key };
}
function showList(key) {
  const open = store.get(key, []).filter(x => !x.done);
  return { t: open.length ? `${LISTS[key]}: ${open.map(x => x.text).join(', ')}.` : `${LISTS[key]}: nichts offen.`, panel: key };
}
const confirmDo = (question, fn) => { pending = fn; return { t: question, links: [{ label: 'JA', cmd: 'Ja' }, { label: 'NEIN', cmd: 'Nein' }] }; };
function upcoming() { return store.get('events', []).filter(e => fromIso(e.date) >= today()).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))); }
const eventText = e => `${e.text}, ${inDays(dayDiff(today(), fromIso(e.date)))}${e.time ? ' um ' + e.time + ' Uhr' : ''}`;

/* ---------- Timer ---------- */
function parseDuration(s) {
  let ms = 0;
  for (const m of s.matchAll(/(\d+(?:[.,]\d+)?|eine[rn]?|halbe)\s*(stunden?|std|h|minuten?|min|m|sekunden?|sek|s)(?![a-zäöü])/gi)) {
    const n = /^ein/i.test(m[1]) ? 1 : /halbe/i.test(m[1]) ? .5 : +m[1].replace(',', '.'), u = m[2][0].toLowerCase();
    ms += n * (u === 'h' || /^st/i.test(m[2]) ? 36e5 : u === 'm' ? 6e4 : 1e3);
  }
  return ms;
}
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const durText = ms => { const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return [h && plural(h, 'Stunde', 'Stunden'), m && plural(m, 'Minute', 'Minuten'), r && plural(r, 'Sekunde', 'Sekunden')].filter(Boolean).join(' und ') || '0 Sekunden'; };
function startTimer(ms, label) {
  if (ms < 1000 || ms > 864e5) return 'Nennen Sie mir eine Dauer bis 24 Stunden, zum Beispiel: Timer 5 Minuten.';
  store.set('timers', [...store.get('timers', []), { end: Date.now() + ms, label: label || durText(ms) }]); tick();
  return `${label ? label + ': ' : ''}Timer über ${durText(ms)} läuft. Er meldet sich nur, solange JARVIS geöffnet ist.`;
}
function tick() {
  const all = store.get('timers', []), now = Date.now(), done = all.filter(t => t.end <= now), live = all.filter(t => t.end > now);
  if (done.length) {
    store.set('timers', live); beep();
    say(done.map(t => { const late = now - t.end; return `Timer abgelaufen: ${t.label}${late > 5000 ? ', vor ' + durText(late) : ''}.`; }).join(' '));
  }
  const rows = live.map(t => '⏱ ' + t.label + '  ' + clock(t.end - now));
  if (stopwatch) rows.push('Stoppuhr  ' + clock(now - stopwatch - 999));
  $('running').hidden = !rows.length; $('running').textContent = rows.join('\n');
}

/* ---------- Kurzbefehle (iPhone-Systemfunktionen) ---------- */
const SHORTCUTS = {
  Akku: ['Suchen Sie nach „Batterie“ und fügen Sie die Aktion für den Batteriestatus hinzu', 'Suchen Sie nach „sprechen“ und fügen Sie darunter die Aktion zum Vorlesen von Text hinzu'],
  Taschenlampe: ['Suchen Sie nach „Taschenlampe“ und stellen Sie die Aktion auf Umschalten'],
  WLAN: ['Suchen Sie nach „WLAN“ und wählen Sie die Aktion zum Ein- und Ausschalten'],
  Bluetooth: ['Suchen Sie nach „Bluetooth“ und wählen Sie die Aktion zum Ein- und Ausschalten'],
  Flugmodus: ['Suchen Sie nach „Flugmodus“ und stellen Sie die Aktion auf Umschalten'],
  Stromsparmodus: ['Suchen Sie nach „Stromsparmodus“ und stellen Sie die Aktion auf Umschalten'],
  Dunkelmodus: ['Suchen Sie nach „Erscheinungsbild“ und stellen Sie die Aktion auf Umschalten'],
  Helligkeit: ['Suchen Sie nach „Helligkeit“ und wählen Sie „Jedes Mal fragen“ als Wert'],
  Lautstärke: ['Suchen Sie nach „Lautstärke“ und wählen Sie „Jedes Mal fragen“ als Wert'],
  Musik: ['Suchen Sie nach „Wiedergabe“ und wählen Sie Wiedergabe/Pause'],
  Wecker: ['Suchen Sie nach „Wecker“ und wählen Sie die Aktion zum Erstellen, mit „Jedes Mal fragen“ als Uhrzeit']
};
const runShortcut = name => launch('shortcuts://run-shortcut?name=' + encodeURIComponent(name));
function system(key) {
  const name = 'JARVIS ' + key, ready = store.get('shortcuts', []);
  if (ready.includes(key)) { runShortcut(name); return { t: `Ich starte den Kurzbefehl „${name}“.`, links: [{ label: 'ANLEITUNG', fn: () => say(guide(key)) }] }; }
  return guide(key);
}
function guide(key) {
  const name = 'JARVIS ' + key, steps = ['Öffnen Sie die App „Kurzbefehle“ und tippen Sie auf +', ...SHORTCUTS[key], `Nennen Sie den Kurzbefehl genau: ${name}`, 'Kommen Sie hierher zurück und tippen Sie auf „Eingerichtet“'];
  return {
    t: `${key}: iOS lässt Web-Apps hier nicht direkt heran. Mit einem Kurzbefehl geht es. Einmalig einrichten:\n` + steps.map((s, i) => `${i + 1}. ${s}.`).join('\n'),
    s: `${key} geht nur über einen Kurzbefehl. Die Anleitung steht auf dem Bildschirm.`,
    links: [{ label: 'KURZBEFEHLE ÖFFNEN', url: 'shortcuts://' }, { label: 'EINGERICHTET', fn: () => { store.set('shortcuts', [...new Set([...store.get('shortcuts', []), key])]); say(`Verstanden. Ab jetzt startet „${key}“ den Kurzbefehl direkt.`); } }]
  };
}
async function battery() {
  if (!navigator.getBattery) return system('Akku');
  const b = await navigator.getBattery();
  return `Der Akku steht bei ${Math.round(b.level * 100)} Prozent und ${b.charging ? 'wird geladen' : 'wird nicht geladen'}.`;
}

/* ---------- Wetter ---------- */
const WMO = c => c === 0 ? 'klar' : c <= 2 ? 'leicht bewölkt' : c === 3 ? 'bedeckt' : c <= 48 ? 'neblig' : c <= 57 ? 'Nieselregen' : c <= 67 ? 'Regen' : c <= 77 ? 'Schneefall' : c <= 82 ? 'Regenschauer' : c <= 86 ? 'Schneeschauer' : 'Gewitter';
async function weather(city, tomorrow) {
  city = city || store.get('city', '');
  if (!city) return 'Für welche Stadt? Sagen Sie zum Beispiel: Wetter in Berlin. Mit „Meine Stadt ist Berlin“ merke ich sie mir.';
  try {
    const g = await getJson('https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&name=' + encodeURIComponent(city));
    if (!g.results?.length) return `Ich finde keinen Ort namens ${city}.`;
    const p = g.results[0];
    const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=2`);
    const i = tomorrow ? 1 : 0, d = w.daily, r = Math.round;
    const day = `${r(d.temperature_2m_min[i])} bis ${r(d.temperature_2m_max[i])} Grad, Regenrisiko ${d.precipitation_probability_max[i] ?? 0} Prozent`;
    return tomorrow ? `Morgen in ${p.name}: ${WMO(d.weather_code[1])}, ${day}.`
      : `${p.name}: aktuell ${r(w.current.temperature_2m)} Grad, gefühlt ${r(w.current.apparent_temperature)}, ${WMO(w.current.weather_code)}, Wind ${r(w.current.wind_speed_10m)} km/h. Heute ${day}. Sonnenaufgang ${d.sunrise[0].slice(11)}, Sonnenuntergang ${d.sunset[0].slice(11)} Uhr.`;
  } catch { return 'Für das Wetter brauche ich Internet. Der Wetterdienst ist gerade nicht erreichbar.'; }
}

/* ---------- Texte ---------- */
const JOKES = ['Was ist orange und geht über die Berge? Eine Wanderine.', 'Was macht ein Pirat am Computer? Er drückt die Enter-Taste.', 'Was liegt am Strand und spricht undeutlich? Eine Nuschel.', 'Wie nennt man einen Bumerang, der nicht zurückkommt? Stock.', 'Treffen sich zwei Magnete. Sagt der eine: Was soll ich heute bloß anziehen?', 'Was ist grün und klopft an die Tür? Ein Klopfsalat.', 'Warum können Geister so schlecht lügen? Weil man durch sie hindurchsieht.', 'Was sagt ein großer Stift zum kleinen Stift? Wachs mal, Stift.', 'Es gibt 10 Arten von Menschen: die, die Binär verstehen, und die anderen.', 'Was ist braun und fährt einen verschneiten Hang hinunter? Ein Snowbrot.'];
const FACTS = ['Ein Tag auf der Venus dauert länger als ein Jahr auf der Venus.', 'Oktopusse haben drei Herzen und blaues Blut.', 'Honig kann bei richtiger Lagerung extrem lange haltbar bleiben.', 'Botanisch gesehen ist die Banane eine Beere, die Erdbeere aber nicht.', 'Licht braucht von der Sonne zur Erde gut acht Minuten.', 'Der Eiffelturm wird im Sommer durch die Wärme einige Zentimeter höher.', 'Wombats hinterlassen würfelförmigen Kot.', 'Schall ist im Wasser mehr als viermal so schnell wie in der Luft.', 'Auf dem Jupiter dauert ein Tag nur etwa zehn Stunden.', 'Kolibris können rückwärts fliegen.'];
const MOTIVATION = ['Fangen Sie klein an, aber fangen Sie an.', 'Ein schlechter Tag ist nur ein Tag, kein schlechtes Leben.', 'Sie müssen nicht alles schaffen. Nur den nächsten Schritt.', 'Fortschritt ist besser als Perfektion.', 'Auch der Anzug wurde nicht beim ersten Versuch fertig.', 'Pausen gehören zum Plan.'];
const RIDDLES = [['Was hat Städte, aber keine Häuser, und Flüsse, aber kein Wasser?', 'eine Landkarte'], ['Was wird nasser, je mehr es trocknet?', 'ein Handtuch'], ['Was hat einen Hals, aber keinen Kopf?', 'eine Flasche'], ['Was gehört Ihnen, aber andere benutzen es öfter als Sie?', 'Ihr Name'], ['Je mehr man davon wegnimmt, desto größer wird es. Was ist das?', 'ein Loch'], ['Was hat viele Zähne, kann aber nicht beißen?', 'ein Kamm']];
const QUIZ = [['Wie heißt die Hauptstadt von Australien?', 'canberra'], ['Welcher Planet ist der größte im Sonnensystem?', 'jupiter'], ['Wie viele Bundesländer hat Deutschland?', '16'], ['Welches chemische Element hat das Symbol O?', 'sauerstoff'], ['Wie heißt der längste Fluss, der durch Deutschland fließt?', 'donau'], ['In welchem Jahr fiel die Berliner Mauer?', '1989'], ['Wie viele Beine hat eine Spinne?', '8'], ['Wie heißt die Hauptstadt von Kanada?', 'ottawa'], ['Welches Tier ist das größte der Erde?', 'blauwal'], ['Wie viele Spieler einer Fußballmannschaft stehen zu Beginn auf dem Feld?', '11']];
const CITIES = { london: 'Europe/London', 'new york': 'America/New_York', 'los angeles': 'America/Los_Angeles', tokio: 'Asia/Tokyo', peking: 'Asia/Shanghai', sydney: 'Australia/Sydney', dubai: 'Asia/Dubai', istanbul: 'Europe/Istanbul', moskau: 'Europe/Moscow', paris: 'Europe/Paris', berlin: 'Europe/Berlin', madrid: 'Europe/Madrid', rom: 'Europe/Rome', chicago: 'America/Chicago', bangkok: 'Asia/Bangkok', delhi: 'Asia/Kolkata', 'rio de janeiro': 'America/Sao_Paulo', kairo: 'Africa/Cairo', seoul: 'Asia/Seoul', athen: 'Europe/Athens' };
const APPS = { youtube: 'https://www.youtube.com/', instagram: 'https://www.instagram.com/', tiktok: 'https://www.tiktok.com/', netflix: 'https://www.netflix.com/', spotify: 'https://open.spotify.com/', google: 'https://www.google.com/', wikipedia: 'https://de.wikipedia.org/', amazon: 'https://www.amazon.de/', chatgpt: 'https://chatgpt.com/', claude: 'https://claude.ai/', whatsapp: 'whatsapp://', karten: 'https://maps.apple.com/', mail: 'mailto:', nachrichten: 'sms:', kalender: 'calshow://', fotos: 'photos-redirect://', kurzbefehle: 'shortcuts://', musik: 'music://' };
const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 'ä': '.-.-', 'ö': '---.', 'ü': '..--', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const roman = n => [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((o, [v, r]) => { while (n >= v) { o += r; n -= v; } return o; }, '');
const COLORS = { blau: 0, 'grün': 310, lila: 70, pink: 120, rot: 160, gold: 205 };
const go = (text, url) => { launch(url); return { t: text, links: [{ label: 'ÖFFNEN', url }] }; };
const q = encodeURIComponent;
const who = () => { const n = store.get('name', ''); return n ? ', ' + n : ''; };
const greeting = () => { const h = new Date().getHours(); return (h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend') + who(); };
function mathTask() { const k = pick(['+', '-', '*']), a = k === '*' ? rnd(2, 12) : rnd(10, 99), b = k === '*' ? rnd(2, 12) : rnd(2, 60); return { type: 'answer', sol: String(k === '+' ? a + b : k === '-' ? a - b : a * b), q: `Was ist ${a} ${{ '+': 'plus', '-': 'minus', '*': 'mal' }[k]} ${b}?`, next: mathTask }; }
function quizTask() { const x = pick(QUIZ); return { type: 'answer', sol: x[1], q: x[0], next: quizTask }; }
const startGame = g => { game = g; return g.q; };
function briefing() {
  const ev = upcoming().filter(e => dayDiff(today(), fromIso(e.date)) <= 1), td = store.get('todos', []).filter(x => !x.done), sh = store.get('shopping', []).filter(x => !x.done);
  return `${greeting()}. Heute ist ${fmtDate(new Date())}, es ist ${fmtTime(new Date())} Uhr. ` + (ev.length ? 'Termine: ' + ev.map(eventText).join('; ') + '. ' : 'Keine Termine heute oder morgen. ') + (td.length ? `Offene Aufgaben: ${td.map(x => x.text).join(', ')}. ` : 'Keine offenen Aufgaben. ') + (sh.length ? `${plural(sh.length, 'Artikel', 'Artikel')} auf der Einkaufsliste.` : '');
}

/* ---------- Befehle: erste passende Zeile gewinnt, null = weitersuchen ---------- */
const C = [];
const on = (cat, ex, re, fn) => C.push({ cat, ex, re, fn });
on('Notizen', ['Merke dir: Milch kaufen'], /^(?:merke? dir|speichere|notiere|notiz)(?:\s*[:,]\s*|\s+|$)(.*)$/i, m => {
  if (!m[1]) return 'Bitte nennen Sie zuerst, was ich speichern soll.';
  store.set('notes', [...store.get('notes', []), { text: m[1], created: new Date().toISOString() }]);
  return { t: 'Verstanden. Ich habe die Notiz auf diesem Gerät gespeichert.', panel: 'notes' };
});
on('Notizen', ['Suche in Notizen nach Milch'], /^suche in (?:den |meinen )?notizen nach (.+)$/i, m => { const r = store.get('notes', []).filter(n => n.text.toLowerCase().includes(m[1].toLowerCase())); return r.length ? 'Gefunden: ' + r.map(n => n.text).join('; ') + '.' : 'Keine passende Notiz gefunden.'; });
on('Notizen', ['Lösche Notiz 1'], /^(?:lösche|entferne) notiz (?:nummer |nr\.? ?)?(\d+)$/i, m => { const n = store.get('notes', []), x = n.splice(m[1] - 1, 1)[0]; if (!x) return 'Diese Notiz gibt es nicht.'; store.set('notes', n); return { t: `Notiz gelöscht: ${x.text}.`, panel: 'notes' }; });
on('Notizen', ['Lösche alle Notizen'], /^(?:lösche|entferne).*(?:notizen|gedächtnis)$/i, () => confirmDo('Wirklich alle Notizen löschen?', () => { store.del('notes'); return 'Alle Notizen wurden gelöscht.'; }));
on('Notizen', ['Meine Notizen'], /^(?:was hast du (?:dir )?(?:gespeichert|gemerkt)|(?:zeige? )?(?:mir )?(?:alle |meine |die )*notizen)$/i, () => { const n = store.get('notes', []); return { t: n.length ? 'Folgendes ist gespeichert: ' + n.map((x, i) => `${i + 1}. ${x.text}`).join('. ') + '.' : 'Es sind noch keine Notizen gespeichert.', panel: 'notes' }; });

on('Listen', ['Kaufe Milch, Brot und Eier'], /^(?:kaufe?|einkaufen:)\s+(.+)$/i, m => addItems('shopping', m[1]));
on('Listen', ['Setze Butter auf die Einkaufsliste'], /^(?:setze?|schreibe?|pack)?\s*(.+?) auf (?:die|meine) einkaufsliste$/i, m => addItems('shopping', m[1]));
on('Listen', ['Aufgabe: Müll rausbringen'], /^(?:neue )?(?:aufgabe|to-?do)(?:\s*:\s*|\s+)(.+)$/i, m => addItems('todos', m[1]));
on('Listen', ['Lösche Einkaufsliste', 'Lösche Aufgaben'], /^(?:lösche|leere) (?:die |meine |alle )?(einkaufsliste|aufgaben)$/i, m => { const k = /eink/i.test(m[1]) ? 'shopping' : 'todos'; return confirmDo(`${LISTS[k]} wirklich leeren?`, () => { store.del(k); return 'Erledigt. Die Liste ist leer.'; }); });
on('Listen', ['Einkaufsliste', 'Meine Aufgaben'], /^(?:zeige? )?(?:mir )?(?:meine |die )?(einkaufsliste|aufgaben|to-?dos?)$/i, m => showList(/eink/i.test(m[1]) ? 'shopping' : 'todos'));

on('Termine', ['Termin morgen um 15 Uhr: Zahnarzt', 'Termin am 24.12.: Geschenke'], /^(?:neuer )?termin (?:am )?(heute|morgen|übermorgen|\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?)(?: um (\d{1,2})(?:[:.](\d{2}))?(?: ?uhr)?)?\s*:?\s+(.+)$/i, m => {
  const d = parseDate(m[1]); if (!d || +m[2] > 23 || +m[3] > 59) return 'Dieses Datum oder diese Uhrzeit gibt es nicht.';
  const e = { date: iso(d), time: m[2] ? m[2].padStart(2, '0') + ':' + (m[3] || '00') : '', text: cap(m[4]) };
  store.set('events', [...store.get('events', []), e]);
  return { t: `Termin gespeichert: ${eventText(e)}. Ich kann Sie nicht von selbst erinnern, zeige ihn aber im Tagesbericht.`, panel: 'events' };
});
on('Termine', ['Lösche alle Termine'], /^lösche (?:alle |meine )*termine$/i, () => confirmDo('Wirklich alle Termine löschen?', () => { store.del('events'); return 'Alle Termine wurden gelöscht.'; }));
on('Termine', ['Meine Termine'], /^(?:zeige? )?(?:mir )?(?:meine |alle |die )*termine$/i, () => { const e = upcoming(); return { t: e.length ? 'Ihre Termine: ' + e.map(eventText).join('; ') + '.' : 'Keine anstehenden Termine.', panel: 'events' }; });
on('Termine', ['Tagesbericht'], /^(?:tagesbericht|briefing|was steht (?:heute )?an)$/i, briefing);

on('Timer', ['Timer stoppen'], /^(?:timer (?:stopp?en?|löschen|aus|abbrechen)|stoppe? (?:den |alle )?timer)$/i, () => { store.del('timers'); tick(); return 'Alle Timer wurden gestoppt.'; });
on('Timer', ['Pomodoro'], /^pomodoro$/i, () => startTimer(25 * 6e4, 'Konzentrationszeit'));
on('Timer', ['Timer 5 Minuten', 'Pizza-Timer 12 Minuten'], /^(?:stelle? |starte? )?(?:einen |den )?(?:([a-zäöüß]+)-)?timer\b(.*)$/i, m => startTimer(parseDuration(m[2]), m[1] && cap(m[1])));
on('Timer', ['Stoppuhr starten', 'Stoppuhr stoppen'], /^(?:(?:starte?|stoppe?) (?:die )?)?stoppuhr(?: \w+)?$/i, (m, s) => {
  if (/stoppen|^stoppe? |anhalten|aus$/i.test(s)) { if (!stopwatch) return 'Die Stoppuhr läuft nicht.'; const t = Date.now() - stopwatch; stopwatch = null; tick(); return `Gestoppt bei ${(t / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Sekunden${t >= 6e4 ? ', also ' + durText(t) : ''}.`; }
  stopwatch = Date.now(); tick(); return 'Die Stoppuhr läuft.';
});

on('Wetter (Internet)', ['Meine Stadt ist Berlin'], /^(?:meine stadt ist|ich wohne in) (.+)$/i, m => { store.set('city', m[1]); return `Verstanden. Ihre Stadt ist ${m[1]}. Sagen Sie einfach „Wetter“.`; });
on('Wetter (Internet)', ['Wetter', 'Wetter in Hamburg', 'Wetter morgen'], /^(?:wie (?:ist|wird) )?(?:das )?wetter( morgen)?(?: heute)?(?: in (.+?))?( morgen)?(?: heute)?$/i, m => weather(m[2], !!(m[1] || m[3])));

on('Zeit', ['Uhrzeit in Tokio'], /^(?:wie spät ist es|uhrzeit|wie viel uhr ist es) in (.+)$/i, m => { const z = CITIES[m[1].toLowerCase()]; return z ? `In ${cap(m[1])} ist es ${fmtTime(new Date(), z)} Uhr.` : `Für ${m[1]} kenne ich die Zeitzone nicht. Ich kenne: ${Object.keys(CITIES).map(cap).join(', ')}.`; });
on('Zeit', ['Wie spät ist es?'], /wie spät|^uhrzeit|wie viel uhr/i, () => `Es ist ${fmtTime(new Date())} Uhr.`);
on('Zeit', ['Wie viele Tage bis Weihnachten?', 'Tage bis 24.12.'], /^(?:wie viele |wie lange (?:noch )?)?(?:tage )?(?:noch )?bis (?:zum |zu )?(.+)$/i, m => { const d = parseDate(m[1]); if (!d) return null; const n = dayDiff(today(), d); return n < 0 ? `Das war vor ${plural(-n, 'Tag', 'Tagen')}.` : n === 0 ? 'Das ist heute.' : `Noch ${plural(n, 'Tag', 'Tage')} bis ${fmtDate(d)}.`; });
on('Zeit', ['Welcher Wochentag ist der 24.12.2026?'], /^welcher (?:wochen)?tag (?:ist|war) (?:der |am )?([\d. ]+\d\.?)$/i, (m, s) => { const d = parseDate(m[1], true) || parseDate(m[1] + '.', true); return d ? `Der ${fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' })} ist ein ${fmtDate(d, { weekday: 'long' })}.` : 'Dieses Datum gibt es nicht.'; });
on('Zeit', ['Alter 01.05.2000'], /^(?:alter|geboren am) (\d{1,2}\.\d{1,2}\.\d{4})$/i, m => { const d = parseDate(m[1]), t = today(); if (!d || d > t) return 'Dieses Datum passt nicht.'; let a = t.getFullYear() - d.getFullYear(); if (new Date(t.getFullYear(), d.getMonth(), d.getDate()) > t) a--; return `${plural(a, 'Jahr', 'Jahre')} alt, das sind ${num(dayDiff(d, t))} Tage.`; });
on('Zeit', ['Kalenderwoche'], /kalenderwoche|^kw$/i, () => `Wir sind in Kalenderwoche ${isoWeek(new Date())}.`);
on('Zeit', ['Nächster Feiertag'], /feiertag/i, () => { const [d, n] = nextHoliday(); return `Nächster bundesweiter Feiertag: ${n}, ${fmtDate(d)}, ${inDays(dayDiff(today(), d))}.`; });
on('Zeit', ['Mondphase'], /mondphase|^mond$/i, () => { const a = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588853 + 29.530588853) % 29.530588853; return `Ungefähre Mondphase: ${['Neumond', 'zunehmende Sichel', 'erstes Viertel', 'zunehmender Mond', 'Vollmond', 'abnehmender Mond', 'letztes Viertel', 'abnehmende Sichel'][Math.round(a / 29.530588853 * 8) % 8]}.`; });
on('Zeit', ['Welches Datum ist heute?'], /^(?:welches datum.*|datum|heute|welcher tag(?: ist (?:heute|es))?|welchen tag haben wir(?: heute)?)$/i, () => `Heute ist ${fmtDate(new Date())}.`);

on('Rechnen', ['10 km in Meilen', '20 Grad in Fahrenheit', '50 Euro in Dollar'], /^(?:wie viel (?:sind|ist) |was sind |rechne )?(-?[\d.,]+)\s*(.+?) (?:in|nach|zu) (.+)$/i, m => convert(deNum(m[1]), m[2], m[3]));
on('Rechnen', ['Was ist 12 mal 8?', '15 % von 80', 'Wurzel aus 144'], /\d/, (m, s) => { const v = calc(s.replace(/^(?:was (?:ist|sind|ergibt)|wie ?viel (?:ist|sind|ergibt)|berechne|rechne)\s+/i, '').replace(/\s*=$/, '')); return v === null ? null : Number.isFinite(v) ? `Das Ergebnis ist ${num(v)}.` : 'Das lässt sich nicht berechnen.'; });
on('Rechnen', ['Römisch 2026'], /^römisch (\d+)$/i, m => +m[1] > 0 && +m[1] < 4000 ? `${m[1]} ist römisch ${roman(+m[1])}.` : 'Das geht nur von 1 bis 3999.');
on('Rechnen', ['Binär 42'], /^binär (\d{1,15})$/i, m => `${m[1]} ist binär ${(+m[1]).toString(2)}.`);

on('iPhone', ['Akku'], /akku|batterie/i, battery);
on('iPhone', ['Taschenlampe', 'WLAN', 'Bluetooth', 'Flugmodus', 'Stromsparmodus', 'Dunkelmodus', 'Helligkeit', 'Lautstärke', 'Musik', 'Wecker'], /^(?:(?:schalte?|stelle?|mache?|starte?|spiele?) )?(?:das |die |den |einen )?(taschenlampe|wlan|wi-?fi|bluetooth|flugmodus|stromsparmodus|dunkelmodus|helligkeit|lautstärke|musik|wecker)(?: .*)?$/i, m => { const k = m[1].toLowerCase(); return system(/^wi/.test(k) ? 'WLAN' : Object.keys(SHORTCUTS).find(x => x.toLowerCase() === k)); });
on('iPhone', ['Kurzbefehl Mein Name'], /^(?:starte? )?kurzbefehl (.+)$/i, m => { runShortcut(m[1]); return `Ich starte den Kurzbefehl „${m[1]}“.`; });
on('iPhone', ['Bildschirm anlassen', 'Bildschirm normal'], /^bildschirm (anlassen|an|normal|aus)$/i, async m => {
  if (/normal|aus/i.test(m[1])) { await wakeLock?.release(); wakeLock = null; return 'Der Bildschirm darf wieder von selbst ausgehen.'; }
  try { wakeLock = await navigator.wakeLock.request('screen'); return 'Der Bildschirm bleibt an, solange JARVIS geöffnet ist.'; } catch { return 'Das lässt dieses Gerät gerade nicht zu.'; }
});
on('iPhone', ['Bin ich online?'], /^(?:bin ich online|internet(?:verbindung)?)$/i, () => navigator.onLine ? 'Das Gerät meldet eine Netzwerkverbindung.' : 'Sie sind offline. Die meisten Funktionen gehen trotzdem.');
on('iPhone', ['Geräteinfo'], /^(?:geräteinfo|gerät|speicherplatz)$/i, async () => { const e = await navigator.storage?.estimate?.().catch(() => null); return `${isIOS ? 'iPhone oder iPad' : 'Anderes Gerät'}, Bildschirm ${screen.width} mal ${screen.height} Punkte, Sprache ${navigator.language}, ${navigator.onLine ? 'online' : 'offline'}${e?.usage != null ? `, JARVIS belegt ${num(Math.round(e.usage / 1e4) / 100)} MB` : ''}.`; });
on('iPhone', ['Kopiere die Antwort'], /^kopiere?(?: (?:die |das |letzte )*(?:antwort)?)?$/i, async () => { try { await navigator.clipboard.writeText(lastResponse); return 'Die letzte Antwort ist kopiert.'; } catch { return 'Kopieren ist gerade nicht möglich.'; } });

on('Kontakt', ['Rufe 0123456 an'], /^(?:rufe?|anrufen|wähle) ([+\d][\d /-]{2,})(?: an)?$/i, m => go(`Ich öffne den Anruf an ${m[1].trim()}.`, 'tel:' + m[1].replace(/[^\d+]/g, '')));
on('Kontakt', ['SMS an 0123456: Bin gleich da'], /^sms an ([+\d][\d /-]{2,}):\s*(.+)$/i, m => go('Ich öffne die Nachricht. Senden müssen Sie selbst.', `sms:${m[1].replace(/[^\d+]/g, '')}&body=${q(m[2])}`));
on('Kontakt', ['WhatsApp: Bin gleich da'], /^(?:schreibe? )?whatsapp:\s*(.+)$/i, m => go('Ich öffne WhatsApp. Empfänger wählen und senden müssen Sie selbst.', 'https://wa.me/?text=' + q(m[1])));
on('Kontakt', ['Mail: Hallo zusammen'], /^(?:schreibe? (?:eine )?)?e?-?mail:\s*(.+)$/i, m => go('Ich öffne eine neue Mail.', 'mailto:?body=' + q(m[1])));

on('Suchen und öffnen', ['Suche auf YouTube nach Iron Man'], /^(?:suche? (?:auf|bei) youtube nach|youtube) (.+)$/i, m => go(`YouTube-Suche: ${m[1]}.`, 'https://www.youtube.com/results?search_query=' + q(m[1])));
on('Suchen und öffnen', ['Wikipedia Berlin'], /^(?:wikipedia|wer (?:ist|war)|was ist ein(?:e)?) (.+)$/i, m => go(`Ich suche ${m[1]} bei Wikipedia.`, 'https://de.wikipedia.org/w/index.php?search=' + q(m[1])));
on('Suchen und öffnen', ['Suche nach Pizzarezept'], /^(?:suche?(?: im internet)?(?: nach)?|google) (.+)$/i, m => go(`Ich suche im Internet nach ${m[1]}.`, 'https://www.google.com/search?q=' + q(m[1])));
on('Suchen und öffnen', ['Route nach Hamburg'], /^(?:route|navigiere?|weg|bring mich) (?:nach|zu[mr]?) (.+)$/i, m => go(`Route nach ${m[1]}.`, 'https://maps.apple.com/?daddr=' + q(m[1])));
on('Suchen und öffnen', ['Übersetze Guten Morgen ins Englische'], /^übersetze? (.+?) (?:ins?|auf) (englische?|französische?|spanische?|italienische?|türkische?|polnische?)$/i, m => go('Ich öffne die Übersetzung.', `https://translate.google.com/?sl=de&tl=${{ en: 'en', fr: 'fr', sp: 'es', it: 'it', 'tü': 'tr', po: 'pl' }[m[2].slice(0, 2).toLowerCase()]}&text=${q(m[1])}&op=translate`));
on('Suchen und öffnen', ['Öffne YouTube', 'Öffne Karten', 'Öffne Fotos'], /^(?:öffne|starte?) (.+)$/i, m => { const k = m[1].toLowerCase().replace(/^(?:die |den |das )/, ''); return APPS[k] ? go(`Ich öffne ${cap(k)}.`, APPS[k]) : `Das kann ich nicht öffnen. Ich kenne: ${Object.keys(APPS).map(cap).join(', ')}.`; });

on('Zufall', ['Würfle', 'Würfle 3'], /^(?:würf(?:le|el|eln))(?: (?:mit )?(\d+)(?: würfeln?)?)?$/i, m => { const n = Math.min(Math.max(+m[1] || 1, 1), 20), r = Array.from({ length: n }, () => rnd(1, 6)); return n === 1 ? `Sie haben eine ${r[0]} gewürfelt.` : `Gewürfelt: ${r.join(', ')}. Summe ${r.reduce((a, b) => a + b)}.`; });
on('Zufall', ['Münzwurf'], /münz/i, () => pick(['Kopf.', 'Zahl.']));
on('Zufall', ['Zufallszahl 1 bis 100'], /^zufallszahl(?: (?:von |zwischen )?(\d{1,9}) (?:bis|und) (\d{1,9}))?$/i, m => { const a = +(m[1] ?? 1), b = +(m[2] ?? 100); return `Die Zufallszahl ist ${rnd(Math.min(a, b), Math.max(a, b))}.`; });
on('Zufall', ['Passwort 16'], /^(?:neues |sicheres )?passwort(?: (\d+))?$/i, m => {
  const n = Math.min(Math.max(+m[1] || 16, 8), 64), A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!#%+-=?'; let p = '';
  while (p.length < n) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 256 - 256 % A.length) p += A[x % A.length]; }
  return { t: p, s: 'Das Passwort steht auf dem Bildschirm. Ich speichere es nicht.', links: [{ label: 'KOPIEREN', fn: () => navigator.clipboard?.writeText(p) }] };
});
on('Zufall', ['Entscheide: Pizza oder Nudeln'], /^entscheide:?\s+(.+ oder .+)$/i, m => `Ich empfehle: ${cap(pick(m[1].split(/\s*,\s*|\s+oder\s+/i).filter(Boolean)))}.`);
on('Zufall', ['Orakel: Wird heute ein guter Tag?'], /^orakel/i, () => pick(['Ja, eindeutig.', 'Eher nicht.', 'Sehr wahrscheinlich.', 'Fragen Sie später noch einmal.', 'Meine Berechnungen sagen nein.', 'Alle Anzeichen sprechen dafür.']));

on('Spaß', ['Witz'], /witz/i, () => pick(JOKES));
on('Spaß', ['Fakt'], /^(?:fakt|wusstest du|erzähl.* fakt|unnützes wissen)/i, () => pick(FACTS));
on('Spaß', ['Motivation'], /motivation|motiviere/i, () => pick(MOTIVATION));
on('Spaß', ['Rätsel'], /^rätsel$/i, () => { const x = pick(RIDDLES); pending = null; game = { type: 'riddle', sol: x[1] }; return { t: x[0], links: [{ label: 'LÖSUNG', cmd: 'Lösung' }] }; });
on('Spaß', ['Quiz', 'Kopfrechnen'], /^(quiz|kopfrechnen)$/i, m => startGame(/quiz/i.test(m[1]) ? quizTask() : mathTask()) + ' Mit „Stopp“ beenden Sie das Spiel.');
on('Spaß', ['Zahlenraten'], /^zahlenraten$/i, () => startGame({ type: 'guess', sol: rnd(1, 100), n: 0, q: 'Ich denke an eine Zahl von 1 bis 100. Raten Sie.' }));
on('Spaß', ['Schere'], /^(schere|stein|papier)$/i, m => { const o = ['schere', 'stein', 'papier'], a = o.indexOf(m[1].toLowerCase()), b = rnd(0, 2); return `Ich nehme ${cap(o[b])}. ${a === b ? 'Unentschieden.' : (a - b + 3) % 3 === 1 ? 'Sie gewinnen.' : 'Ich gewinne.'}`; });

on('Text', ['Zähle: Das ist ein Satz'], /^zähle(?: wörter)?:\s*(.+)$/i, m => `${plural(m[1].trim().split(/\s+/).length, 'Wort', 'Wörter')} und ${m[1].length} Zeichen.`);
on('Text', ['Rückwärts: Lagerregal'], /^rückwärts:\s*(.+)$/i, m => [...m[1]].reverse().join(''));
on('Text', ['Morse: SOS'], /^morse:?\s+(.+)$/i, m => ({ t: [...m[1].toLowerCase()].map(c => c === ' ' ? '/' : MORSE[c] || '').filter(Boolean).join(' '), s: 'Der Morsecode steht auf dem Bildschirm.' }));
on('Text', ['Lies vor: Hallo Welt'], /^(?:lies vor|sage?|sprich):?\s+(?!schneller|langsamer|normal)(.+)$/i, m => m[1]);

on('Einstellungen', ['Nenne mich Boss'], /^(?:nenne? mich|ich heiße|mein name ist) (.+)$/i, m => { store.set('name', m[1]); return `Sehr wohl, ${m[1]}.`; });
on('Einstellungen', ['Stimme aus', 'Stimme an'], /^stimme (an|aus|ein)$/i, m => { const v = !/aus/i.test(m[1]); store.set('voice', v); if (!v) window.speechSynthesis?.cancel(); return v ? 'Die Stimme ist eingeschaltet.' : 'Die Stimme ist ausgeschaltet.'; });
on('Einstellungen', ['Sprich schneller', 'Sprich langsamer', 'Sprich normal'], /^sprich (schneller|langsamer|normal)$/i, m => { const r = store.get('rate', .95), k = m[1].toLowerCase(); store.set('rate', k === 'normal' ? .95 : Math.min(1.6, Math.max(.6, +(r + (k === 'schneller' ? .15 : -.15)).toFixed(2)))); return 'So klingt die neue Geschwindigkeit.'; });
on('Einstellungen', ['Farbe rot', 'Farbe gold', 'Farbe blau'], /^farbe (.+)$/i, m => { const k = m[1].toLowerCase(); if (!(k in COLORS)) return `Ich kenne: ${Object.keys(COLORS).map(cap).join(', ')}.`; store.set('color', k); applyColor(); return `Die Farbe ist jetzt ${cap(k)}.`; });
on('Einstellungen', ['Datensicherung'], /^(?:datensicherung|sicherung|backup)$/i, () => ({ t: 'Die Sicherung enthält Notizen, Listen, Termine und Einstellungen. Sie ist nicht verschlüsselt.', links: [{ label: 'SICHERN', fn: backup }, { label: 'LADEN', fn: () => $('file').click() }] }));
on('Einstellungen', ['Alles löschen'], /^(?:alles löschen|lösche alles|zurücksetzen)$/i, () => confirmDo('Wirklich alle Daten und Einstellungen von JARVIS löschen?', () => { DATA_KEYS.forEach(store.del); applyColor(); tick(); return 'Alle Daten wurden gelöscht.'; }));

on('Gespräch', ['Hallo'], /^(?:hallo|hi|hey|moin|servus|guten (?:tag|morgen|abend)|gute nacht)\b/i, () => `${greeting()}. JARVIS ist einsatzbereit. Was kann ich für Sie tun?`);
on('Gespräch', ['Status'], /^(?:status|systemstatus|statusbericht)$/i, () => `Alle Systeme laufen. ${navigator.onLine ? 'Online' : 'Offline'}, ${plural(store.get('timers', []).length, 'Timer', 'Timer')} aktiv, ${plural(store.get('notes', []).length, 'Notiz', 'Notizen')}, ${plural(store.get('todos', []).filter(x => !x.done).length, 'offene Aufgabe', 'offene Aufgaben')}.`);
on('Gespräch', ['Wer bist du?'], /^(?:wer bist du|was bist du)$/i, () => 'Ich bin JARVIS, Ihr persönlicher Assistent. Ich arbeite mit festen Befehlen, nicht mit einer echten KI.');
on('Gespräch', ['Wie geht es dir?'], /^wie geht(?:'?s| es dir)/i, () => 'Alle Systeme arbeiten im grünen Bereich. Danke der Nachfrage.');
on('Gespräch', ['Danke'], /^(?:danke|vielen dank)/i, () => `Gern geschehen${who()}.`);
on('Gespräch', ['Hilfe'], /^(?:hilfe|befehle|was kannst du(?: alles)?)$/i, () => { $('help').showModal(); return 'Hier sind alle Befehle. Tippen Sie einen an.'; });

/* ---------- Ablauf ---------- */
function answerGame(cmd) {
  const g = game, s = cmd.toLowerCase();
  if (/^(?:stopp?|ende|aufhören|abbrechen)$/.test(s)) { game = null; return 'Spiel beendet.'; }
  if (g.type === 'riddle') { if (/^(?:lösung|auflösung)$/.test(s)) { game = null; return `Die Lösung: ${g.sol}.`; } if (s.includes(g.sol.split(' ').pop().toLowerCase())) { game = null; return 'Richtig! Sehr gut.'; } return null; }
  if (g.type === 'guess') {
    if (!/^\d+$/.test(s)) return null; g.n++; const v = +s;
    if (v === g.sol) { game = null; return `Richtig! Es war die ${g.sol}. Sie haben ${plural(g.n, 'Versuch', 'Versuche')} gebraucht.`; }
    return v < g.sol ? 'Meine Zahl ist größer.' : 'Meine Zahl ist kleiner.';
  }
  const isNum = /^-?\d+$/.test(g.sol);
  if (isNum && !/^-?\d+$/.test(s)) return null;
  if (!isNum && C.some(c => c.re.test(cmd))) return null;
  const ok = isNum ? +s === +g.sol : s.includes(g.sol), nx = g.next(); game = nx;
  return `${ok ? 'Richtig!' : 'Leider falsch. Richtig ist ' + cap(g.sol) + '.'} Nächste Frage: ${nx.q}`;
}
let seq = 0;
async function handleCommand(raw) {
  const cmd = raw.trim().replace(/^(?:hey |ok |hallo )?jarvis[,:!]?\s+/i, '').replace(/\s*[?!]+$/, '').replace(/([^\d])\.$/, '$1').trim();
  if (!cmd) return;
  const my = ++seq; unlockAudio(); $('command').value = ''; $('status').textContent = 'BEFEHL VERARBEITET';
  setTimeout(() => { if (my === seq) $('status').textContent = 'SYSTEM BEREIT'; }, 1800);
  let r = null;
  if (pending) { const f = pending; pending = null; if (/^(?:ja|jo|ok|okay|bestätigen)$/i.test(cmd)) r = f(); else if (/^(?:nein|nö|abbrechen)$/i.test(cmd)) r = 'In Ordnung, nichts wurde geändert.'; }
  if (r === null && game) r = answerGame(cmd);
  for (let i = 0; r === null && i < C.length; i++) { const m = cmd.match(C[i].re); if (m) r = C[i].fn(m, cmd) ?? null; }
  if (r === null) r = { t: 'Diesen Befehl kenne ich noch nicht. Sagen Sie „Hilfe“ für alle Befehle.', links: [{ label: 'HILFE', cmd: 'Hilfe' }, { label: 'IM INTERNET SUCHEN', url: 'https://www.google.com/search?q=' + q(cmd) }] };
  if (typeof r?.then === 'function') {
    if (store.get('voice', true)) speak(' ');   // iOS: Sprachausgabe noch während des Tippens freischalten
    $('response').textContent = 'Einen Moment …'; $('actions').replaceChildren();
    r = await r; if (my !== seq) return;
  }
  say(r);
}

/* ---------- Anzeige ---------- */
function renderPanel() {
  const p = $('panel'), key = openPanel; p.hidden = !key; if (!key) return;
  const titles = { notes: 'NOTIZEN', shopping: 'EINKAUFSLISTE', todos: 'AUFGABEN', events: 'TERMINE' };
  $('panelTitle').textContent = titles[key]; const ul = $('panelList'); ul.replaceChildren();
  const items = store.get(key, []);
  if (key === 'events') items.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  items.forEach((x, i) => {
    const li = document.createElement('li'), t = document.createElement('button'), d = document.createElement('button');
    const check = key === 'shopping' || key === 'todos';
    t.type = d.type = 'button'; t.className = 'item' + (x.done ? ' done' : ''); d.className = 'del';
    t.textContent = check ? (x.done ? '☑ ' : '☐ ') + x.text : key === 'events' ? `${fmtDate(fromIso(x.date), { day: '2-digit', month: '2-digit', year: 'numeric' })}${x.time ? ' ' + x.time : ''} – ${x.text}` : `${i + 1}. ${x.text}`;
    if (check) { t.setAttribute('aria-pressed', !!x.done); t.onclick = () => { x.done = !x.done; store.set(key, items); renderPanel(); }; } else t.disabled = true;
    d.textContent = '✕'; d.setAttribute('aria-label', x.text + ' löschen'); d.onclick = () => { items.splice(i, 1); store.set(key, items); renderPanel(); };
    li.append(t, d); ul.append(li);
  });
  if (!items.length) { const li = document.createElement('li'); li.textContent = 'Noch leer.'; ul.append(li); }
}
function applyColor() { document.documentElement.style.setProperty('--hue', COLORS[store.get('color', 'blau')] + 'deg'); }
async function backup() {
  const data = {}; DATA_KEYS.forEach(k => { const v = store.get(k, null); if (v !== null) data[k] = v; });
  const f = new File([JSON.stringify({ app: 'jarvis', data }, null, 1)], `jarvis-sicherung-${iso(new Date())}.json`, { type: 'application/json' });
  if (isIOS && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function restore(text) {
  const str = v => typeof v === 'string', list = f => v => Array.isArray(v) && v.every(x => x && f(x));
  const ok = {
    notes: list(x => str(x.text)), shopping: list(x => str(x.text)), todos: list(x => str(x.text)), timers: list(x => Number.isFinite(x.end) && str(x.label)),
    events: list(x => str(x.text) && str(x.time) && /^\d{4}-\d\d-\d\d$/.test(x.date)), name: str, city: str, voice: v => typeof v === 'boolean',
    rate: v => v >= .6 && v <= 1.6, color: v => v in COLORS, shortcuts: v => Array.isArray(v) && v.every(k => k in SHORTCUTS)
  };
  let j; try { j = JSON.parse(text); } catch { }
  if (j?.app !== 'jarvis' || !j.data || DATA_KEYS.some(k => k in j.data && !ok[k](j.data[k]))) return say('Das ist keine gültige JARVIS-Sicherung.');
  say(confirmDo('Sicherung laden? Die jetzigen Daten werden dabei ersetzt.', () => { DATA_KEYS.forEach(k => k in j.data ? store.set(k, j.data[k]) : store.del(k)); applyColor(); tick(); return 'Die Sicherung wurde geladen.'; }));
}
function buildHelp() {
  const box = $('helpList');
  for (const cat of [...new Set(C.map(c => c.cat))]) {
    const h = document.createElement('h2'); h.textContent = cat; const d = document.createElement('div'); d.className = 'chips';
    for (const ex of C.filter(c => c.cat === cat).flatMap(c => c.ex)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = ex; b.onclick = () => { $('help').close(); $('command').value = ex; $('command').focus(); }; d.append(b); }
    box.append(h, d);
  }
}
function initMic() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('mic'); if (!R) return;
  b.hidden = false; let rec = null;
  b.onclick = () => {
    unlockAudio(); if (rec) { rec.stop(); return; }
    window.speechSynthesis?.cancel(); rec = new R(); rec.lang = 'de-DE'; b.classList.add('rec'); $('status').textContent = 'ICH HÖRE ZU';
    rec.onresult = e => handleCommand(e.results[0][0].transcript);
    rec.onerror = e => { if (e.error !== 'aborted') say('Das Mikrofon ist hier nicht nutzbar. Tippen Sie ins Textfeld und nehmen Sie die Diktiertaste der Tastatur.'); };
    rec.onend = () => { rec = null; b.classList.remove('rec'); if ($('status').textContent === 'ICH HÖRE ZU') $('status').textContent = 'SYSTEM BEREIT'; };
    try { rec.start(); } catch { rec.onerror({}); rec.onend(); }
  };
}
$('commandForm').addEventListener('submit', e => { e.preventDefault(); handleCommand($('command').value); });
document.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => handleCommand(b.dataset.cmd));
document.querySelectorAll('[data-fill]').forEach(b => b.onclick = () => { $('command').value = b.dataset.fill; $('command').focus(); });
$('speak').onclick = () => speak(lastResponse);
$('stop').onclick = () => { window.speechSynthesis?.cancel(); $('status').textContent = 'STIMME GESTOPPT'; };
$('panelClose').onclick = () => { openPanel = null; renderPanel(); };
$('panelClean').onclick = () => { if (openPanel === 'shopping' || openPanel === 'todos') store.set(openPanel, store.get(openPanel, []).filter(x => !x.done)); renderPanel(); };
$('helpClose').onclick = () => $('help').close();
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(await f.text()); };
const net = () => { $('offline').textContent = navigator.onLine ? 'ONLINE' : 'OFFLINE'; };
addEventListener('online', net); addEventListener('offline', net); net();
lastResponse = `${greeting()}. JARVIS ist einsatzbereit. Wie kann ich Ihnen helfen?`; $('response').textContent = lastResponse;
applyColor(); buildHelp(); initMic(); tick(); setInterval(tick, 250);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
