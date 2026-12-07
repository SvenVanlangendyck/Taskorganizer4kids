// Kindertaken (ouder 29/11): tabblad "Taakjes" op de Cockpit. Taakjes voor Jules (5), Lotte (8), Mats (10) en
// Nora (12): vaste taakjes (elke dag / bepaalde dagen / 1× per week / één keer) en keuze-klusjes, elk met eigen
// punten (⭐). Een kind tikt een taakje aan → sterretjes vliegen in zijn potje, geluidje, confetti als alles klaar
// is of er genoeg gespaard is. Taakjes per dagmoment (ochtend / na school / avond / hele dag): enkel zichtbaar op
// hun moment, wat straks komt staat grijs. Winkeltje: beloningen met een prijs; kind spaart (🎯 eigen spaardoel of
// automatisch de eerstvolgende) en koopt zelf → aanvraag, ouder bevestigt "gegeven" of weigert (punten terug).
// Oudermodus (🔒; HA-beheerders zonder pincode, anderen met pincode): taken, winkeltje, kinderen, punten (bonus),
// geschiedenis (ongedaan maken), instellingen (pincode, geluid, dagmomenten, Nest-herinneringen, reservekopie).
// Nest-herinneringen zelf: automatisatie in packages/kindertaken.yaml (leest herinneringen uit dezelfde gegevens).
// Kindscherm met tabs: 📋 Taakjes · 🛍️ Winkeltje (kopen kan zodra er genoeg ⭐ zijn, ook vóór het spaardoel) ·
// 📅 Mijn week (dagkaarten ma–zo met verdiende ⭐ en vaste taakjes, detail per dag, tot 3 weken terug) ·
// 😕 Strafpuntjes (tussen Taakjes en Winkeltje; ouder 30/11: rood bolletje = aantal deze week; gekregen strafpuntjes + de lijst "wat kost een strafpuntje").
// ⏰ Klaar tegen (ouder 30/11): taakje met een uur (wekelijks: ook een dag). X min vooraf pinkt de tegel (en de kaart van
// het kind in het overzicht), na het uur "te laat" in het rood (mag nog); Nest-herinnering Y min vooraf (custom_templates/
// kindertaken.jinja). 😕 Strafpuntjes (oudermodus): lijst met prijzen (bv. boterhammen vergeten −2 ⭐), gaat van het potje af
// (nooit onder 0); het kind ziet het de volgende keer in een venstertje en in 📅 Mijn week. Op het startscherm een eigen vak
// "😕 Strafpuntjes deze week" per kind (ouder 30/11). Bij het kiezen en in het venstertje: triestig wolkje + "wah-wah"-geluid;
// na het geven en bij het kind: animatie (wolkje regent op het potje, sterretjes springen eruit en vallen weg, potje zakt).
// Vrij taakje (ouder 30/11, t.vrij): "Iets anders" — bij aantikken kiest het kind wat het deed (keuzelijst met alle taakjes en
// vroeger beschreven dingen, of zelf typen) en hoeveel sterretjes (1–5); komt in de geschiedenis als "✨ Auto uitgeladen".
// Controle (ouder 30/11): ✔️ op het startscherm (pincode) → ouder keurt de taakjes van vandaag goed (✓) of weigert ze:
// geweigerd = s 'geweigerd', sterretjes terug af, oranje in de lijst, taakje telt niet meer als gedaan.
// Dagen ertussen (ouder 30/11, t.tussen): pas opnieuw te doen als de vorige keer minstens X dagen geleden is (gedeeld: door
// eender wie, anders door het kind zelf); tot dan grijs "⏳ nog X dagen". Combineer met 1× per week + "keer per week" voor bv. max 3×/week.
// Beurtrol (ouder 30/11): gedeelde taakjes ("wie eerst is") worden voorgesteld aan wie het de laatste 14 dagen het minst deed
// (gelijk → wie het langst geleden deed); "👉 Jouw beurt!" bij dat kind, "Beurt van …" bij de anderen — enkel een suggestie,
// iedereen mag het doen. Kinderen met k.weg (oudermodus → Kinderen, blijft tot je het terugzet) slaan de beurt over en
// krijgen geen Nest-herinneringen.
// Volle potjes (ouder 30/11): boven de potjesgrootte vult het grote potje opnieuw met wat erboven zit; elk vol potje staat
// in het klein ernaast (max 3, daarna ×N). Enkel bij een vaste potjesgrootte (niet bij 0 = tot het spaardoel).
// Geluid (ouder 30/11): alles samen max 50 % (master-gain); proficiat = fanfare + applaus bij elke viering.
// Dierengeluid (ouder 30/11): kind openen = 🦁 brul / 🦄 hinniken / 🦋 gefladder / 🐬 dolfijn (WebAudio), max 1×/min per kind.
// Inactief (ouder 30/11): taakjes, beloningen en strafpuntjes met inactief: true zien de kinderen niet (ook de Nest zwijgt
// erover); in de oudermodus uitgegrijsd met knop 👁️/🚫 om aan/uit te zetten.
// Potje (ouder 30/11): vol bij d.potGrootte ⭐ (Instellingen, standaard 100); 0 = vult tot het spaardoel (zoals vroeger).
// Opslag (ouder 01/12), zie packages/kindertaken.yaml:
//   configuratie → sensor.kindertaken_instellingen (attribuut instellingen) via script.kindertaken_instellingen_opslaan
//   puntentelling per kind = DE WAARHEID → sensor.kindertaken_punten_<id> (staat = punten; totaal, wens, weg, versie) via script.kindertaken_punten_opslaan
//   geschiedenis per kind (log, veilig te verwijderen) → sensor.kindertaken_kind_<id> (attribuut stand) via script.kindertaken_kind_opslaan
//   hoofdobject (vrijeTeksten + alles van kinderen zonder eigen sensoren) → sensor.kindertaken (attribuut stand) via script.kindertaken_opslaan
// In de kaart één samengevoegd pakket d; d._v = versie per deel (inst, hoofd, p:<id>, k:<id>), d.versie = som (hertekensleutels).
// _wijzig vergelijkt elk deel met wat er op de server staat en stuurt enkel wat verschilt.
// terug: pad → groot 🏠-knopje links bovenaan het overzicht (ouder 30/11: Jules kan niet tot bij de tabbladen).
//   - type: custom:kindertaken-card      (optioneel terug: /kindertaken/taakjes)
(() => {
  if (customElements.get('kindertaken-card')) return;

  const SENSOR = 'sensor.kindertaken';
  const SENSOR_INST = 'sensor.kindertaken_instellingen';
  const SENSOR_KIND = 'sensor.kindertaken_kind_';
  const SENSOR_PUNTEN = 'sensor.kindertaken_punten_';
  // velden van een kind die bij de puntentelling horen (de rest is configuratie); sleutels van d die niet bij de configuratie horen
  const KIND_STAND = ['punten', 'totaal', 'wens', 'weg'];
  const GEEN_INST = ['log', 'vrijeTeksten', 'versie', '_v', '_kwijt', 'kinderen'];
  const somV = (v) => Object.values(v).reduce((a, b) => a + (+b || 0), 0);
  // vergelijken zonder op de volgorde van sleutels of het versienummer te letten
  const stabiel = (o) => (Array.isArray(o) ? `[${o.map(stabiel).join(',')}]`
    : o && typeof o === 'object' ? `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stabiel(o[k])}`).join(',')}}`
      : JSON.stringify(o === undefined ? null : o));
  const zonderVersie = (o) => (o ? stabiel(Object.assign({}, o, { versie: 0 })) : '');
  const puntDeel = (k, versie) => ({ versie, punten: +k.punten || 0, totaal: +k.totaal || 0, wens: k.wens == null ? null : k.wens, weg: !!k.weg });
  // samengevoegd pakket → delen { inst, hoofd, 'p:<id>': punten, 'k:<id>': geschiedenis }.
  // eigenP/eigenK = ids met een eigen punten-/geschiedenissensor (bestaat in HA); al de rest gaat naar het hoofdobject.
  // Kinderen in het oude hoofdobject die niet meer in de configuratie staan, blijven bewaard (geen dataverlies).
  const splits = (d, eigenP, eigenK, oudHoofd) => {
    const v = d._v || {};
    const delen = {};
    const inst = {};
    Object.keys(d).forEach((k) => { if (!GEEN_INST.includes(k)) inst[k] = d[k]; });
    const hk = {};
    Object.entries((oudHoofd && oudHoofd.kinderen) || {}).forEach(([id, st]) => { if (!eigenP.has(id)) hk[id] = st; });
    inst.kinderen = (d.kinderen || []).map((k) => {
      const c = {}; const st = {};
      Object.keys(k).forEach((a) => { (KIND_STAND.includes(a) ? st : c)[a] = k[a]; });
      if (eigenP.has(k.id)) delen['p:' + k.id] = puntDeel(k, v['p:' + k.id] || 0);
      else hk[k.id] = st;
      if (eigenK.has(k.id)) delen['k:' + k.id] = { versie: v['k:' + k.id] || 0, log: [] };
      return c;
    });
    inst.versie = v.inst || 0;
    const hoofd = { versie: v.hoofd || 0, kinderen: hk, log: [], vrijeTeksten: d.vrijeTeksten || [] };
    // altijd op tijd gesorteerd opslaan (stabiel), zo vergelijkt de server-kopie zuiver
    (d.log || []).map((e, i) => [e, i]).sort((x, y) => ((x[0].ts || 0) - (y[0].ts || 0)) || (x[1] - y[1]))
      .forEach(([e]) => { (delen['k:' + e.k] ? delen['k:' + e.k].log : hoofd.log).push(e); });
    delen.inst = inst;
    delen.hoofd = hoofd;
    return delen;
  };
  // srv: { inst, hoofd, 'p:<id>', 'k:<id>' } zoals op de server (enkel gevulde sensoren, versie > 0; '_leeg:<id>' = puntensensor
  // bestaat maar is leeg). Punten: puntensensor wint, dan (oud formaat) de geschiedenissensor, dan het hoofdobject.
  const voegSamen = (srv) => {
    const inst = srv.inst; const hoofd = srv.hoofd;
    const d = Object.assign({}, inst);
    d._v = {};
    Object.keys(srv).filter((k) => !k.startsWith('_')).forEach((k) => { d._v[k] = (srv[k] && +srv[k].versie) || 0; });
    d._kwijt = [];
    const hk = hoofd.kinderen || {};
    let log = (hoofd.log || []).filter((e) => !srv['k:' + e.k]);
    d.kinderen = (inst.kinderen || []).map((k) => {
      const kk = Object.assign({}, k, hk[k.id] || {});
      const g = srv['k:' + k.id];
      if (g) {
        log = log.concat(g.log || []);
        KIND_STAND.forEach((a) => { if (a in g) kk[a] = g[a]; });
      }
      const p = srv['p:' + k.id];
      if (p) KIND_STAND.forEach((a) => { kk[a] = p[a]; });
      else if (srv['_leeg:' + k.id] && !(g && 'punten' in g) && !hk[k.id]) d._kwijt.push(k.id);
      if (kk.punten == null) { kk.punten = 0; kk.totaal = kk.totaal || 0; }
      return kk;
    });
    d.log = log.map((e, i) => [e, i]).sort((a, b) => (a[0].ts - b[0].ts) || (a[1] - b[1])).map((x) => x[0]);
    d.vrijeTeksten = hoofd.vrijeTeksten || [];
    d.versie = somV(d._v);
    return d;
  };
  const DAGEN_BEWAREN = 21;
  const DAGNAAM = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const EMOJIS = ['\uE101', '\uE102', '\uE103', '🛋️', '💻', '🥪', '🍪', '🌪️', '🧻', '🪥', '🛏️', '🧸', '🎒', '🧹', '🍽️', '🧽', '🫧', '🧺', '🧦', '🌱', '🗑️', '👩‍🍳', '🚗', '👟', '🐶', '🐱', '📚', '🎹', '🛁', '🍎', '🧥', '🚲', '🎨', '✏️', '💤', '🌟', '🎄', '👘', '🛌', '🥱', '🧤', '🧣', '🎽', '👗', '🩳', '🩱', '🧢', '🧼', '🚿', '🪮', '🧴', '🍳', '🥗', '🍌', '🥛', '🪴', '🐕', '🐈', '🐟', '🐹', '📦', '🛒', '🪣', '🪟', '🚪', '🔑', '🎻', '🎸', '🥁', '⚽', '🏊', '📝', '🧮', '📖', '🖍️', '✂️', '🧩', '💡', '🪜', '🧯', '🌧️', '☔', '🛷', '⛄', '🎃'];
  const AVATARS = ['🦁', '🦄', '🦋', '🐬', '🐯', '🐼', '🐸', '🦊', '🐨', '🐙', '🦖', '🐰', '🐶', '🐱', '🦉', '🐝'];

  const ALLE = ['jules', 'lotte', 'mats', 'nora'];
  const MOMENTEN = { dag: ['🕒', 'Hele dag'], ochtend: ['☀️', 'Ochtend'], naschool: ['🎒', 'Na school'], avond: ['🌙', 'Avond'] };
  const MOMENTEN_STANDAARD = () => ({ ochtend: ['06:00', '09:30'], naschool: ['15:00', '18:00'], avond: ['18:00', '21:00'] });
  // standaard-moment van de voorbeeldtaakjes (voor gegevens van vóór de dagmomenten)
  const MOMENT_VOORBEELD = { tanden_ochtend: 'ochtend', bed: 'ochtend', speelgoed: 'avond', boekentas: 'avond', tanden_avond: 'avond' };
  const HERINNERINGEN_STANDAARD = () => ([
    { moment: 'ochtend', tijd: '07:40', aan: true, weekend: false },
    { moment: 'naschool', tijd: '17:30', aan: true, weekend: true },
    { moment: 'avond', tijd: '19:45', aan: true, weekend: true },
  ]);
  const WINKEL_STANDAARD = () => ([
    { id: 'snoepje', naam: 'Snoepje', emoji: '🍬', prijs: 5 },
    { id: 'scherm', naam: '15 min extra schermtijd', emoji: '📱', prijs: 10 },
    { id: 'euro', naam: '1 euro zakgeld', emoji: '💶', prijs: 10 },
    { id: 'laat', naam: 'Half uurtje later naar bed', emoji: '🌙', prijs: 15 },
    { id: 'ijsje', naam: 'Ijsje', emoji: '🍦', prijs: 20 },
    { id: 'eten', naam: 'Zelf het eten kiezen', emoji: '🍕', prijs: 30 },
    { id: 'film', naam: 'Filmavond met popcorn', emoji: '🍿', prijs: 40 },
    { id: 'uitstap', naam: 'Uitstap naar keuze', emoji: '🎢', prijs: 100 },
  ].concat(WINKEL_EXTRA()));
  // extra beloningen (ouder 29/11: ook kleine dingen tussendoor, niet pas als het potje vol is)
  const WINKEL_EXTRA = () => ([
    { id: 'muziek', naam: 'Muziek kiezen in de auto', emoji: '🎵', prijs: 3 },
    { id: 'opblijven5', naam: '5 min langer opblijven', emoji: '⏰', prijs: 3 },
    { id: 'scherm5', naam: '+5 min schermtijd', emoji: '📺', prijs: 4 },
    { id: 'dessert', naam: 'Extra dessertje', emoji: '🍮', prijs: 5 },
    { id: 'schuimbad', naam: 'Bad met veel schuim', emoji: '🫧', prijs: 5 },
    { id: 'opblijven15', naam: '15 min langer opblijven', emoji: '🌛', prijs: 8 },
    { id: 'joker', naam: 'Joker: 1 taakje overslaan', emoji: '🃏', prijs: 8 },
    { id: 'spelletje', naam: 'Spelletje met mama of papa', emoji: '🎲', prijs: 8 },
    { id: 'kamp', naam: 'Kamp bouwen in de living', emoji: '⛺', prijs: 12 },
    { id: 'fietstocht', naam: 'Fietstochtje samen', emoji: '🚴', prijs: 15 },
    { id: 'pannenkoeken', naam: 'Pannenkoeken als ontbijt', emoji: '🥞', prijs: 20 },
    { id: 'logeren', naam: 'Samen slapen bij broer of zus', emoji: '🛏️', prijs: 20 },
    { id: 'vriendje', naam: 'Vriendje laten spelen', emoji: '👫', prijs: 25 },
    { id: 'frietjes', naam: 'Frietjes van de frituur', emoji: '🍟', prijs: 35 },
    { id: 'boek', naam: 'Nieuw boek', emoji: '📚', prijs: 40 },
    { id: 'speelgoed', naam: 'Klein speelgoedje', emoji: '🧸', prijs: 50 },
    { id: 'zwembad', naam: 'Naar het zwembad', emoji: '🏊', prijs: 60 },
  ]);
  // strafpuntjes (ouder 30/11): ⭐ die eraf gaan (0 = enkel een 😕 zonder sterretjes)
  const STRAF_STANDAARD = () => ([
    { id: 'boterhammen', naam: 'Boterhammen vergeten', emoji: '🥪', punten: 1 },
    { id: 'drinkbus', naam: 'Drinkbus of turnzak vergeten', emoji: '🧃', punten: 1 },
    { id: 'slingeren', naam: 'Jas of schoenen laten slingeren', emoji: '🧥', punten: 1 },
    { id: 'scherm', naam: 'Scherm niet op tijd afgegeven', emoji: '📱', punten: 1 },
    { id: 'bedtijd', naam: 'Niet op tijd in bed', emoji: '🛌', punten: 1 },
    { id: 'luisteren', naam: 'Niet geluisterd', emoji: '🙉', punten: 1 },
    { id: 'brutaal', naam: 'Brutaal geantwoord', emoji: '🗣️', punten: 1 },
    { id: 'ruzie', naam: 'Ruzie gemaakt of pijn gedaan', emoji: '😠', punten: 1 },
  ]);
  const STRAF_EMOJIS = ['🥪', '🧃', '🎒', '🧥', '👟', '📱', '🎮', '🛌', '🙉', '🗣️', '😠', '💢', '🍽️', '🧹', '🚪', '⏰', '📚', '🦷', '🤥', '😕'];
  const WINKEL_EMOJIS = ['🍬', '🍭', '🍫', '🍦', '🍿', '🍕', '🍟', '📱', '🎮', '📺', '🎬', '💶', '🌙', '🧸', '📚', '🎨', '⚽', '🏊', '🎢', '🎡', '🐴', '🛝', '🎁', '⭐'];
  const STANDAARD = () => ktStandaard({
    versie: 0,
    pin: '2468',
    geluid: true,
    potGrootte: 100,
    momenten: MOMENTEN_STANDAARD(),
    herinneringen: HERINNERINGEN_STANDAARD(),
    winkel: WINKEL_STANDAARD(),
    straffen: STRAF_STANDAARD(),
    kinderen: [
      { id: 'jules', naam: 'Jules', leeftijd: 5, avatar: '🦁', kleur: '#ff9f1c', wens: null, punten: 0, totaal: 0 },
      { id: 'lotte', naam: 'Lotte', leeftijd: 8, avatar: '🦄', kleur: '#ff5fa2', wens: null, punten: 0, totaal: 0 },
      { id: 'mats', naam: 'Mats', leeftijd: 10, avatar: '🦋', kleur: '#a46bff', wens: null, punten: 0, totaal: 0 },
      { id: 'nora', naam: 'Nora', leeftijd: 12, avatar: '🐬', kleur: '#1ccfb0', wens: null, punten: 0, totaal: 0 },
    ],
    taken: [
      { id: 'tanden_ochtend', naam: 'Tanden poetsen ☀️', emoji: '🪥', punten: 1, soort: 'vast', kinderen: ALLE.slice(), herhaling: 'dagelijks', moment: 'ochtend' },
      { id: 'bed', naam: 'Bed opmaken', emoji: '🛏️', punten: 1, soort: 'vast', kinderen: ALLE.slice(), herhaling: 'dagelijks', moment: 'ochtend' },
      { id: 'speelgoed', naam: 'Speelgoed opruimen', emoji: '🧸', punten: 2, soort: 'vast', kinderen: ['jules', 'lotte'], herhaling: 'dagelijks', moment: 'avond' },
      { id: 'boekentas', naam: 'Boekentas klaarzetten', emoji: '🎒', punten: 1, soort: 'vast', kinderen: ['lotte', 'mats', 'nora'], herhaling: 'dagen', dagen: [0, 1, 2, 3, 4], moment: 'avond' },
      { id: 'kamer', naam: 'Kamer opruimen', emoji: '🧹', punten: 3, soort: 'vast', kinderen: ['mats', 'nora'], herhaling: 'dagen', dagen: [3, 6] },
      { id: 'tanden_avond', naam: 'Tanden poetsen 🌙', emoji: '🪥', punten: 1, soort: 'vast', kinderen: ALLE.slice(), herhaling: 'dagelijks', moment: 'avond' },
      { id: 'tafel', naam: 'Tafel dekken', emoji: '🍽️', punten: 2, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'dagelijks', gedeeld: true },
      { id: 'afruimen', naam: 'Tafel afruimen', emoji: '🧽', punten: 2, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'dagelijks', gedeeld: true },
      { id: 'vaatwas', naam: 'Vaatwasser uitruimen', emoji: '🫧', punten: 3, soort: 'keuze', kinderen: ['lotte', 'mats', 'nora'], herhaling: 'dagelijks', gedeeld: true },
      { id: 'was', naam: 'Was helpen plooien', emoji: '🧺', punten: 3, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'dagelijks' },
      { id: 'sokken', naam: 'Sokken sorteren', emoji: '🧦', punten: 2, soort: 'keuze', kinderen: ['jules', 'lotte'], herhaling: 'dagelijks' },
      { id: 'schoenen', naam: 'Schoenen opruimen', emoji: '👟', punten: 1, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'dagelijks' },
      { id: 'koken', naam: 'Helpen koken', emoji: '👩‍🍳', punten: 3, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'dagelijks' },
      { id: 'planten', naam: 'Planten water geven', emoji: '🌱', punten: 2, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'wekelijks', gedeeld: true },
      { id: 'vuilbak', naam: 'Vuilbakken buiten zetten', emoji: '🗑️', punten: 2, soort: 'keuze', kinderen: ['mats', 'nora'], herhaling: 'wekelijks', gedeeld: true },
      { id: 'auto', naam: 'Auto helpen wassen', emoji: '🚗', punten: 5, soort: 'keuze', kinderen: ALLE.slice(), herhaling: 'wekelijks' },
    ].concat(TAKEN_LEEFTIJD()),
    log: [],
  });
  // ⚙️ kinderen van de opgeslagen gegevens gelijkzetten met sensor.kindertaken_config (Taskorganizer4kids):
  // volgorde/naam/leeftijd uit de config; bestaande gegevens (avatar, kleur, sterren, wens) blijven; een kind dat niet meer
  // in de config staat verdwijnt enkel zonder sterren. Taakjes van verdwenen kinderen gaan naar de kinderen met de dichtste
  // leeftijd (voorbeeldkinderen jules/lotte/mats/nora = 5/8/10/12 j). Geeft true als er iets veranderde.
  function ktKinderenGelijk(d) {
    if (!KT_CFG || !Array.isArray(KT_CFG.kinderen) || !KT_CFG.kinderen.length) return false;
    const KLEUR = ['#ff9f1c', '#ff5fa2', '#a46bff', '#1ccfb0', '#4cc9f0', '#f72585', '#80ed99', '#ffd166'];
    const oud = d.kinderen || [];
    const cfgIds = KT_CFG.kinderen.map((k) => k.id);
    const bezet = new Set(oud.filter((k) => cfgIds.includes(k.id)).flatMap((k) => [k.avatar, k.kleur]));
    const vrij = (lijst, i) => { const x = lijst.find((v) => !bezet.has(v)) || lijst[i % lijst.length]; bezet.add(x); return x; };
    const nieuw = KT_CFG.kinderen.map((c, i) => {
      const o = oud.find((k) => k.id === c.id);
      const basis = o ? {} : { avatar: vrij(AVATARS, i), kleur: vrij(KLEUR, i) };
      return Object.assign({ wens: null, punten: 0, totaal: 0 }, basis, o || {},
        { id: c.id, naam: c.naam || c.id, leeftijd: +c.leeftijd || (o && o.leeftijd) || 8 });
    });
    const blijft = oud.filter((k) => !cfgIds.includes(k.id) && ((+k.punten || 0) > 0 || (+k.totaal || 0) > 0));
    const weg = oud.filter((k) => !cfgIds.includes(k.id) && !blijft.includes(k));
    const voor = JSON.stringify(oud.map((k) => [k.id, k.naam, k.leeftijd]));
    d.kinderen = nieuw.concat(blijft);
    if (weg.length) {
      const PROFIEL = { jules: 5, lotte: 8, mats: 10, nora: 12 };
      const lft = (id) => { const k = weg.find((x) => x.id === id); return k ? (+k.leeftijd || PROFIEL[id] || 8) : null; };
      const dichtst = (a) => nieuw.filter((c) => !oud.some((k) => k.id === c.id))
        .filter((c) => { const l = [5, 8, 10, 12].reduce((b, p) => (Math.abs(p - c.leeftijd) < Math.abs(b - c.leeftijd) ? p : b)); return l === [5, 8, 10, 12].reduce((b, p) => (Math.abs(p - a) < Math.abs(b - a) ? p : b)); })
        .map((c) => c.id);
      (d.taken || []).forEach((t) => {
        const ks = t.kinderen || [];
        const extra = ks.filter((x) => weg.some((k) => k.id === x)).flatMap((x) => dichtst(lft(x)));
        t.kinderen = [...new Set(ks.filter((x) => !weg.some((k) => k.id === x)).concat(extra))];
      });
    }
    return voor !== JSON.stringify(d.kinderen.map((k) => [k.id, k.naam, k.leeftijd]));
  }
  // ⚙️ met sensor.kindertaken_config: eigen kinderen; taakjes voor kinderen die er niet zijn → voor iedereen
  function ktStandaard(d) {
    if (!KT_CFG || !Array.isArray(KT_CFG.kinderen) || !KT_CFG.kinderen.length) return d;
    const KLEUR = ['#ff9f1c', '#ff5fa2', '#a46bff', '#1ccfb0', '#4cc9f0', '#f72585', '#80ed99', '#ffd166'];
    d.kinderen = KT_CFG.kinderen.map((k, i) => ({ id: k.id, naam: k.naam || k.id, leeftijd: +k.leeftijd || 8, avatar: k.avatar || AVATARS[i % AVATARS.length], kleur: k.kleur || KLEUR[i % KLEUR.length], wens: null, punten: 0, totaal: 0 }));
    // elk kind krijgt de standaardtaakjes van het voorbeeldkind met de dichtste leeftijd (5, 8, 10 of 12 jaar)
    const PROFIEL = [[5, 'jules'], [8, 'lotte'], [10, 'mats'], [12, 'nora']];
    const prof = (lft) => PROFIEL.reduce((b, p) => (Math.abs(p[0] - lft) < Math.abs(b[0] - lft) ? p : b))[1];
    const ids = d.kinderen.map((k) => k.id);
    d.taken.forEach((t) => {
      const k = d.kinderen.filter((x) => (t.kinderen || []).includes(prof(x.leeftijd))).map((x) => x.id);
      t.kinderen = k.length ? k : ids.slice();
      if (t.naam === 'Voorlezen aan Jules') t.naam = 'Voorlezen aan een broertje of zusje';
    });
    return d;
  }

  // Uitgebreide lijst per leeftijd (ouder 29/11). Punten ≈ moeite: 1 = paar minuten, 2 = ±5–10 min, 3 = ±15 min,
  // 4–6 = groter werk. 5 j: kleine zelfstandige dingen · 8 j: helpen in huis · 10 j: echte klusjes · 12 j: zelfstandig.
  const L = (id, naam, emoji, punten, soort, kinderen, herhaling, moment, extra) =>
    Object.assign({ id, naam, emoji, punten, soort, kinderen, herhaling, moment }, extra || {});
  const TAKEN_LEEFTIJD = () => [
    // vaste taakjes
    L('aankleden', 'Zelf aankleden', '👕', 1, 'vast', ['jules'], 'dagelijks', 'ochtend'),
    L('wasmand', 'Vuile kleren in de wasmand', '👖', 1, 'vast', ['jules', 'lotte'], 'dagelijks', 'avond'),
    L('bord', 'Eigen bord naar de keuken', '🍲', 1, 'vast', ALLE.slice(), 'dagelijks', 'avond'),
    L('kleren_klaar', 'Kleren voor morgen klaarleggen', '👚', 1, 'vast', ['jules', 'lotte'], 'dagen', 'avond', { dagen: [0, 1, 2, 3, 4] }),
    L('brooddoos_keuken', 'Brooddoos in de keuken zetten', '🥡', 1, 'vast', ['lotte', 'mats', 'nora'], 'dagen', 'naschool', { dagen: [1, 2, 3, 4, 5] }),
    L('huiswerk', 'Huiswerk maken', '✏️', 2, 'vast', ['lotte', 'mats', 'nora'], 'dagen', 'naschool', { dagen: [1, 2, 4] }),
    // vanaf 5 jaar
    L('bestek', 'Bestek op tafel leggen', '🥄', 1, 'keuze', ['jules', 'lotte'], 'dagelijks', 'dag', { gedeeld: true }),
    L('tafel_afvegen', 'Tafel afvegen', '🧻', 1, 'keuze', ['jules', 'lotte'], 'dagelijks', 'dag', { gedeeld: true }),
    L('boekjes', 'Boekjes terug in de kast', '📚', 1, 'keuze', ['jules', 'lotte'], 'dagelijks', 'dag'),
    L('kruimels', 'Kruimels vegen onder de tafel', '🍞', 2, 'keuze', ['jules', 'lotte', 'mats'], 'dagelijks', 'dag', { gedeeld: true }),
    L('tuinspeelgoed', 'Speelgoed uit de tuin binnenzetten', '⚽', 2, 'keuze', ['jules', 'lotte'], 'dagelijks', 'dag', { gedeeld: true }),
    L('boodschappen', 'Boodschappen helpen uitpakken', '🛒', 2, 'keuze', ALLE.slice(), 'dagelijks', 'dag', { gedeeld: true }),
    // vanaf 8 jaar
    L('ontbijt', 'Ontbijt helpen klaarzetten', '🥣', 2, 'keuze', ['lotte', 'mats', 'nora'], 'dagelijks', 'ochtend', { gedeeld: true }),
    L('handdoeken', 'Handdoeken plooien', '🛁', 2, 'keuze', ['lotte', 'mats', 'nora'], 'dagelijks', 'dag'),
    L('lezen', '15 minuutjes lezen', '📕', 2, 'keuze', ['lotte', 'mats'], 'dagelijks', 'dag'),
    L('brooddoos_maken', 'Eigen brooddoos maken', '🥪', 2, 'keuze', ['lotte', 'mats', 'nora'], 'dagen', 'avond', { dagen: [0, 1, 2, 3, 4] }),
    L('fietsen', 'Fietsen in de garage zetten', '🚲', 1, 'keuze', ['lotte', 'mats', 'nora'], 'dagelijks', 'dag'),
    L('vuilbakjes', 'Vuilbakjes in huis leegmaken', '🚮', 2, 'keuze', ['lotte', 'mats', 'nora'], 'wekelijks', 'dag', { gedeeld: true }),
    L('sorteren', 'PMD en papier sorteren', '♻️', 2, 'keuze', ['lotte', 'mats', 'nora'], 'wekelijks', 'dag', { gedeeld: true }),
    L('bladeren', 'Bladeren harken', '🍂', 4, 'keuze', ['lotte', 'mats', 'nora'], 'wekelijks', 'dag', { gedeeld: true }),
    L('voorlezen', 'Voorlezen aan Jules', '📖', 2, 'keuze', ['lotte', 'mats', 'nora'], 'dagelijks', 'dag', { gedeeld: true }),
    // vanaf 10 jaar
    L('inruimen', 'Vaatwasser inruimen', '🍴', 3, 'keuze', ['mats', 'nora'], 'dagelijks', 'dag', { gedeeld: true }),
    L('stofzuigen', 'Eigen kamer stofzuigen', '🌪️', 3, 'keuze', ['mats', 'nora'], 'wekelijks', 'dag'),
    L('was_ophangen', 'Was ophangen of in de droogkast', '🪝', 3, 'keuze', ['mats', 'nora'], 'dagelijks', 'dag', { gedeeld: true }),
    L('lavabo', 'Lavabo poetsen', '🚰', 3, 'keuze', ['mats', 'nora'], 'wekelijks', 'dag'),
    L('bed_verschonen', 'Bed verschonen', '🛌', 4, 'keuze', ['mats', 'nora'], 'wekelijks', 'dag'),
    L('onkruid', 'Onkruid wieden', '🌿', 4, 'keuze', ['mats', 'nora'], 'wekelijks', 'dag', { gedeeld: true }),
    // vanaf 12 jaar
    L('wasmachine', 'Wasmachine vullen en aanzetten', '🌀', 3, 'keuze', ['nora'], 'dagelijks', 'dag'),
    L('bakker', 'Brood halen bij de bakker', '🥖', 3, 'keuze', ['nora'], 'dagelijks', 'dag'),
    L('badkamer', 'Badkamer poetsen', '🚿', 5, 'keuze', ['nora'], 'wekelijks', 'dag'),
    L('dweilen', 'Vloer dweilen', '🪣', 4, 'keuze', ['nora'], 'wekelijks', 'dag'),
    L('ramen', 'Ramen wassen (binnen)', '🪟', 5, 'keuze', ['nora'], 'wekelijks', 'dag'),
    L('zelf_koken', 'Zelf het eten koken (met hulp)', '🍝', 6, 'keuze', ['nora'], 'wekelijks', 'dag'),
  ];

  // ---------- hulpfuncties ----------
  const pad = (n) => String(n).padStart(2, '0');
  const dagKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const weekKey = (d) => { const m = new Date(d); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return 'w' + dagKey(m); };
  const periode = (t, d) => (t.herhaling === 'wekelijks' && !manueel(t) ? weekKey(d) : dagKey(d));
  const gepland = (t, d) => t.herhaling !== 'dagen' || (t.dagen || []).includes(d.getDay());
  const ACTIEF_EVENTS = ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'wheel', 'scroll'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // eigen prentjes (bestaan niet als emoji): een teken uit de privé-zone van Unicode, getekend als SVG (ouder 30/11)
  const EIGEN_ICOON = {
    '\uE101': '<svg class="eico" viewBox="0 0 64 64" aria-label="tafel"><rect x="3" y="19" width="58" height="10" rx="3" fill="#b87333"/><rect x="3" y="19" width="58" height="4" rx="2" fill="#e0a868"/>'
      + '<rect x="9" y="28" width="7" height="31" rx="2" fill="#8e5a2a"/><rect x="48" y="28" width="7" height="31" rx="2" fill="#8e5a2a"/><rect x="16" y="34" width="32" height="4" rx="2" fill="#7a4a22"/></svg>',
    '\uE102': '<svg class="eico" viewBox="0 0 64 64" aria-label="afwas"><circle cx="23" cy="21" r="14" fill="#f4f7fb" stroke="#b9c6d6" stroke-width="3"/><circle cx="23" cy="21" r="7.5" fill="none" stroke="#d5dde8" stroke-width="2"/>'
      + '<rect x="37" y="12" width="21" height="13" rx="3" fill="#ffd23f"/><rect x="37" y="21" width="21" height="6" rx="2" fill="#43a047"/>'
      + '<path d="M5 33h54l-5 21a5 5 0 0 1-5 4H15a5 5 0 0 1-5-4z" fill="#3d8fd1"/><rect x="4" y="30" width="56" height="6" rx="3" fill="#7cc3f2"/>'
      + '<circle cx="13" cy="29" r="4.5" fill="#fff" opacity=".95"/><circle cx="21" cy="27" r="3" fill="#fff" opacity=".9"/><circle cx="45" cy="29" r="4" fill="#fff" opacity=".95"/><circle cx="52" cy="26" r="2.5" fill="#fff" opacity=".85"/><circle cx="32" cy="45" r="2.5" fill="#bfe4ff" opacity=".8"/><circle cx="24" cy="49" r="1.8" fill="#bfe4ff" opacity=".8"/></svg>',
    // handdoek (ouder 02/12: Afwas afdrogen + Handdoeken plooien)
    '\uE103': '<svg class="eico" viewBox="0 0 64 64" aria-label="handdoek"><rect x="4" y="9" width="56" height="5" rx="2.5" fill="#b0bcc8"/><path d="M15 11h34v40H15z" fill="#2f8fcc"/><path d="M15 11h30v44H15z" fill="#4fb3ec"/><path d="M15 11q15 4 30 0v5q-15 4-30 0z" fill="#86d0f5"/><rect x="15" y="40" width="30" height="4" fill="#fff"/><rect x="15" y="46" width="30" height="2" fill="#fff" opacity=".8"/><path d="M17 55v5M21 55v5M25 55v5M29 55v5M33 55v5M37 55v5M41 55v5" stroke="#4fb3ec" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  // kleur van de sterretjes in de geschiedenis (ouder 03/12): gekocht = blauw, verlies (min/straf) = rood, verdiend = geel
  // nog te controleren door een ouder: taakje, of een strafpuntje dat het kind zelf aanduidde (ouder 03/12)
  const teKeuren = (e) => (e.s === 'taak' || (e.s === 'straf' && e.zelf)) && !e.ok;
  // flexibele aankoop (ouder 04/12): het kind kiest hoeveel; prijs = per stuk, het eerste getal in de naam wordt × n ("+5 min schermtijd" × 4 = "+20 min schermtijd")
  const flexNaam = (w, n) => (/\d+/.test(w.naam) ? w.naam.replace(/\d+/, (g) => String(+g * n)) : `${n}× ${w.naam}`);
  const ptKleur = (e) => (e.s === 'aankoop' || e.s === 'inwissel') ? '#5ab4ff' : (+e.p < 0 || e.s === 'straf') ? '#ff7a66' : '#ffd23f';
  const ico = (s) => esc(s).replace(/[\uE101-\uE1FF]/g, (c) => EIGEN_ICOON[c] || '');
  const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const kloon = (o) => JSON.parse(JSON.stringify(o));
  // alfabetisch op naam (nl, hoofdletterongevoelig) — ouderlijsten (ouder 02/12)
  const opNaam = (a, b) => String(a.naam || '').localeCompare(String(b.naam || ''), 'nl', { sensitivity: 'base', numeric: true });
  const minuten = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const bestond = (t, dag) => { const e = new Date(dag); e.setHours(23, 59, 59, 0); return !t.sinds || e.getTime() / 1000 >= t.sinds; };
  const actief = (x) => !x.inactief;
  // 👪 manuele toewijzing (ouder 01/12): ouders kiezen wie (module op het startscherm); 'ouder' = oude schrijfwijze (v54)
  const manueel = (t) => !!t.manueel || t.herhaling === 'ouder';
  const manueelStandaard = (soort, gedeeld, aantalKinderen) => soort === 'keuze' && !!gedeeld && aantalKinderen > 1;
  const voorKind = (w, kid) => !Array.isArray(w.kinderen) || !w.kinderen.length || w.kinderen.includes(kid);
  const sterren = (p) => (p <= 5 ? '⭐'.repeat(p) : `⭐ × ${p}`);
  const mix = (hex, naar, f) => {
    const h = (hex || '#888888').replace('#', '');
    const c = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) || 0);
    return '#' + c.map((v) => pad(Math.round(v + (naar - v) * f).toString(16))).join('');
  };
  const herhalingTekst = (t) => ({
    dagelijks: 'elke dag',
    dagen: (t.dagen || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAGKORT[d]).join(', ') || 'geen dagen',
    wekelijks: '1× per week',
    eenmalig: 'één keer',
    ouder: '👪 toewijzing ouder',
  }[t.herhaling] || t.herhaling);

  // ---------- geluid (Web Audio, geen bestanden nodig) ----------
  // pagina terug zichtbaar (na schermbeveiliging / achtergrond): geluid hervatten (ouder 04/12)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Geluid.ctx && Geluid.ctx.state !== 'running') { const p = Geluid.ctx.resume(); if (p && p.catch) p.catch(() => {}); } });
  window.addEventListener('pointerdown', () => { if (Geluid.ctx && Geluid.ctx.state !== 'running') { const p = Geluid.ctx.resume(); if (p && p.catch) p.catch(() => {}); } }, true);
  const Geluid = {
    aan: true,
    ctx: null,
    _c() {
      if (!this.aan) return null;
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      if (!this.ctx) this.ctx = new A();
      // alles samen hoogstens 50 % (ouder 30/11)
      if (!this.master) { this.master = this.ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ctx.destination); }
      // ouder 04/12: na de foto-schermbeveiliging (dream boven Chrome) stond de AudioContext op 'interrupted' i.p.v.
      // 'suspended' → bleef stil. Alles wat niet 'running' is: hervatten; 'closed' → nieuwe context.
      if (this.ctx.state === 'closed') { this.ctx = new A(); this.master = this.ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ctx.destination); }
      if (this.ctx.state !== 'running') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      return this.ctx;
    },
    toon(f, start, duur, vol, type) {
      const c = this._c();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.value = f;
      const t = c.currentTime + start;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + duur + 0.05);
    },
    pling(i) { const f = 1046.5 * Math.pow(2, ((i || 0) % 8) * 2 / 12); this.toon(f, 0, 0.25, 0.14, 'triangle'); this.toon(f * 1.5, 0.05, 0.3, 0.07); },
    tik() { this.toon(700, 0, 0.07, 0.08, 'triangle'); },
    fanfare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.toon(f, i * 0.13, 0.4, 0.15, 'triangle')); this.toon(1318.5, 0.55, 0.8, 0.13, 'triangle'); this.toon(1046.5, 0.55, 0.8, 0.09, 'triangle'); },
    oeps() { this.toon(494, 0, 0.16, 0.12); this.toon(370, 0.14, 0.3, 0.12); },
    val(i) { const f = 880 * Math.pow(2, -((i || 0) % 8) * 2 / 12); this.toon(f, 0, 0.22, 0.1, 'triangle'); this.toon(f / 2, 0.05, 0.2, 0.05); },
    // ---- dierengeluiden bij het openen van een kind (ouder 30/11), allemaal gemaakt met WebAudio ----
    _ruis(c, duur) {
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * duur), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const bron = c.createBufferSource();
      bron.buffer = b;
      return bron;
    },
    _env(c, g, t, piek, op, duur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(piek, t + op);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    },
    // 🦁 brul: lage zaagtand die zakt + gegrom (tremolo) + ruis
    leeuw() {
      const c = this._c(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(150, t + 0.35); o.frequency.exponentialRampToValueAtTime(60, t + 1.6);
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; fl.Q.value = 6;
      const g = c.createGain(); this._env(c, g, t, 0.28, 0.3, 1.7);
      const trem = c.createOscillator(); trem.frequency.value = 22; const td = c.createGain(); td.gain.value = 0.12; trem.connect(td); td.connect(g.gain);
      const r = this._ruis(c, 1.7); const rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 400; rf.Q.value = 0.8;
      const rg = c.createGain(); this._env(c, rg, t, 0.18, 0.3, 1.6);
      o.connect(fl); fl.connect(g); g.connect(this.master); r.connect(rf); rf.connect(rg); rg.connect(this.master);
      o.start(t); trem.start(t); r.start(t); o.stop(t + 1.8); trem.stop(t + 1.8); r.stop(t + 1.8);
    },
    // 🦄 hinniken: hoge toon met snelle vibrato, stijgt en zakt in stootjes
    paard() {
      const c = this._c(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(650, t); o.frequency.linearRampToValueAtTime(1250, t + 0.18); o.frequency.linearRampToValueAtTime(900, t + 0.6); o.frequency.exponentialRampToValueAtTime(420, t + 1.3);
      const vib = c.createOscillator(); vib.frequency.value = 13; const vd = c.createGain(); vd.gain.value = 90; vib.connect(vd); vd.connect(o.frequency);
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1300; fl.Q.value = 1.5;
      const g = c.createGain(); this._env(c, g, t, 0.22, 0.06, 1.35);
      const trem = c.createOscillator(); trem.frequency.value = 9; const td = c.createGain(); td.gain.value = 0.08; trem.connect(td); td.connect(g.gain);
      o.connect(fl); fl.connect(g); g.connect(this.master);
      o.start(t); vib.start(t); trem.start(t); o.stop(t + 1.4); vib.stop(t + 1.4); trem.stop(t + 1.4);
    },
    // 🦋 fladderen: zacht gefladder (ruis met snelle golf) + hoge belletjes die opstijgen
    vlinder() {
      const c = this._c(); if (!c) return;
      const t = c.currentTime;
      const r = this._ruis(c, 1.1); const rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 2500;
      const rg = c.createGain(); this._env(c, rg, t, 0.06, 0.1, 1.1);
      const am = c.createOscillator(); am.frequency.value = 24; const ad = c.createGain(); ad.gain.value = 0.05; am.connect(ad); ad.connect(rg.gain);
      r.connect(rf); rf.connect(rg); rg.connect(this.master); r.start(t); am.start(t); r.stop(t + 1.15); am.stop(t + 1.15);
      [1568, 1760, 2093, 2349, 2637, 3136].forEach((f, i) => this.toon(f, 0.08 + i * 0.13, 0.22, 0.07, 'sine'));
    },
    // 🐬 dolfijn: klikjes en een fluitje dat op en neer gaat
    dolfijn() {
      const c = this._c(); if (!c) return;
      const t = c.currentTime;
      for (let i = 0; i < 9; i++) {
        const k = this._ruis(c, 0.012); const kf = c.createBiquadFilter(); kf.type = 'bandpass'; kf.frequency.value = 4000; kf.Q.value = 3;
        const kg = c.createGain(); kg.gain.value = 0.35; k.connect(kf); kf.connect(kg); kg.connect(this.master); k.start(t + i * 0.035);
      }
      const o = c.createOscillator(); o.type = 'sine';
      const s = t + 0.38;
      o.frequency.setValueAtTime(1400, s); o.frequency.exponentialRampToValueAtTime(2900, s + 0.18); o.frequency.exponentialRampToValueAtTime(1700, s + 0.34);
      o.frequency.exponentialRampToValueAtTime(3200, s + 0.55); o.frequency.exponentialRampToValueAtTime(1500, s + 0.85);
      const g = c.createGain(); this._env(c, g, s, 0.12, 0.04, 0.9);
      o.connect(g); g.connect(this.master); o.start(s); o.stop(s + 0.95);
    },
    // proficiat: fanfare + applaus (korte ruisstootjes) — bij alles klaar, potje vol, genoeg voor een beloning, gekocht
    proficiat() {
      const c = this._c(); if (!c) return;
      this.fanfare();
      const t = c.currentTime + 0.5;
      for (let i = 0; i < 70; i++) {
        const k = this._ruis(c, 0.03); const kf = c.createBiquadFilter(); kf.type = 'bandpass';
        kf.frequency.value = 1200 + Math.random() * 2200; kf.Q.value = 1.2;
        const kg = c.createGain(); const st = t + Math.random() * 1.8 * Math.pow(Math.random(), 0.6);
        const sterkte = 0.22 * (1 - (st - t) / 2.2);
        kg.gain.setValueAtTime(Math.max(0.02, sterkte), st); kg.gain.exponentialRampToValueAtTime(0.0001, st + 0.03);
        k.connect(kf); kf.connect(kg); kg.connect(this.master); k.start(st);
      }
    },
    dier(avatar) {
      const soort = { '🦁': 'leeuw', '🦄': 'paard', '🐴': 'paard', '🦋': 'vlinder', '🐬': 'dolfijn' }[String(avatar || '').trim()];
      if (soort) this[soort](); else this.tik();
    },
    // strafpuntje: "wah wah wah waaah" (gedempte trombone: zaagtand door een laagdoorlaatfilter, laatste noot met vibrato)
    triest() {
      const c = this._c();
      if (!c) return;
      [[392, 0, 0.42], [370, 0.45, 0.42], [349, 0.9, 0.42], [330, 1.35, 1.25]].forEach(([f, start, duur], i) => {
        const o = c.createOscillator();
        const fl = c.createBiquadFilter();
        const g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.value = f;
        fl.type = 'lowpass';
        fl.frequency.value = 1100;
        fl.Q.value = 4;
        const t = c.currentTime + start;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.13, t + 0.05);
        g.gain.setValueAtTime(0.13, t + duur * 0.7);
        g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
        if (i === 3) {
          const lfo = c.createOscillator();
          const diepte = c.createGain();
          lfo.frequency.value = 6;
          diepte.gain.value = 9;
          lfo.connect(diepte);
          diepte.connect(o.frequency);
          lfo.start(t + 0.2);
          lfo.stop(t + duur + 0.05);
          o.frequency.setValueAtTime(f, t);
          o.frequency.linearRampToValueAtTime(f * 0.94, t + duur);
        }
        o.connect(fl); fl.connect(g); g.connect(this.master);
        o.start(t);
        o.stop(t + duur + 0.05);
      });
    },
  };

  // ---------- potje (SVG) ----------
  const POT = 'M27 36 H93 Q98 36 98 43 Q106 51 106 70 V136 Q106 154 88 154 H32 Q14 154 14 136 V70 Q14 51 22 43 Q22 36 27 36 Z';
  const GOLF = 'M-60 0 Q-45 -5 -30 0 T0 0 T30 0 T60 0 T90 0 T120 0 T150 0 T180 0 V200 H-60 Z';
  const STERPOS = [[30, 12, 5, 10], [62, 24, 4, -8], [90, 14, 5, 20], [44, 40, 6, 0], [80, 52, 4, 15], [26, 66, 5, -12], [60, 80, 6, 8], [92, 92, 4, -20], [38, 102, 5, 5], [74, 112, 5, 12]];
  const sterPad = (x, y, r) => {
    let p = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      p += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1);
    }
    return p + 'Z';
  };
  const potHoogte = (vul) => (vul <= 0 ? 160 : 154 - Math.min(1, vul) * 118);
  const potje = (kind, vul, sleutel, getal) => {
    const id = `${sleutel}-${kind.id}`;
    const k = kind.kleur;
    return `<svg class="potje${vul >= 1 ? ' vol' : ''}" viewBox="0 0 120 160" data-pot="${kind.id}" style="--k:${k}">
      <defs>
        <clipPath id="cp-${id}"><path d="${POT}"/></clipPath>
        <linearGradient id="lg-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(k, 255, 0.45)}"/><stop offset="1" stop-color="${k}"/></linearGradient>
      </defs>
      <path d="${POT}" fill="rgba(255,255,255,.10)"/>
      <g clip-path="url(#cp-${id})">
        <g class="vulling" style="transform:translateY(${potHoogte(vul)}px)">
          <g class="golf"><path d="${GOLF}" fill="url(#lg-${id})"/></g>
          ${STERPOS.map(([x, y, r, d]) => `<path d="${sterPad(x, y, r)}" fill="rgba(255,255,255,.55)" transform="rotate(${d} ${x} ${y})"/>`).join('')}
        </g>
      </g>
      <path d="${POT}" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="3"/>
      <path d="M30 60 Q26 95 30 130" stroke="rgba(255,255,255,.35)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="18" y="20" width="84" height="16" rx="6" fill="${mix(k, 0, 0.3)}" stroke="rgba(255,255,255,.7)" stroke-width="2"/>
      <rect x="30" y="13" width="60" height="9" rx="4" fill="${k}" stroke="rgba(255,255,255,.7)" stroke-width="2"/>
      ${getal == null ? '' : `<text class="potgetal" x="60" y="98" text-anchor="middle" dominant-baseline="central" font-size="${String(getal).length >= 3 ? 26 : 34}"><tspan class="getal">${getal}</tspan><tspan font-size="0.6em" dx="2">⭐</tspan></text>`}
    </svg>`;
  };

  // triestig maar schattig wolkje voor strafpuntjes: wiebelt, traantje, regendruppels
  const TRIEST = () => {
    const wolk = (kleur, dy) => `<g fill="${kleur}" transform="translate(0 ${dy})"><circle cx="62" cy="82" r="30"/><circle cx="98" cy="62" r="38"/>
      <circle cx="138" cy="74" r="32"/><circle cx="160" cy="98" r="22"/><circle cx="42" cy="102" r="22"/><rect x="40" y="88" width="124" height="36" rx="18"/></g>`;
    const drup = (x, v) => `<path class="drup" style="animation-delay:${v}s" d="M${x} 130 q-4 7 0 10 q4 -3 0 -10z" fill="#8fc9ff"/>`;
    return `<svg class="triest" viewBox="0 0 200 185" width="190" height="176" aria-hidden="true">
      <g class="wolk">${wolk('#8f9bd0', 5)}${wolk('#c9d1f2', 0)}
        <path d="M70 79 L88 73" stroke="#3a3f66" stroke-width="4" stroke-linecap="round"/><path d="M112 73 L130 79" stroke="#3a3f66" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="82" cy="92" rx="7" ry="8.5" fill="#2c3157"/><ellipse cx="118" cy="92" rx="7" ry="8.5" fill="#2c3157"/>
        <circle cx="84.5" cy="89" r="2.6" fill="#fff"/><circle cx="120.5" cy="89" r="2.6" fill="#fff"/>
        <ellipse cx="66" cy="106" rx="8" ry="4.5" fill="#ff9ec4" opacity=".65"/><ellipse cx="134" cy="106" rx="8" ry="4.5" fill="#ff9ec4" opacity=".65"/>
        <path d="M88 116 Q100 105 112 116" stroke="#2c3157" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path class="traan" d="M124 99 q-5 8 0 11 q5 -3 0 -11z" fill="#7cc4ff"/></g>
      ${drup(58, 0)}${drup(82, 0.45)}${drup(106, 0.2)}${drup(130, 0.65)}${drup(152, 0.35)}</svg>`;
  };

  const STIJL = `
    :host { display:block; position:relative; overflow:hidden; color:#fff; user-select:none; -webkit-user-select:none;
      min-height: calc(100vh - var(--header-height, 56px));
      font-family: 'Nunito','Baloo 2','Comic Neue','Trebuchet MS','Segoe UI',Roboto,system-ui,sans-serif;
      background: radial-gradient(circle at 20% 0%, #3d2c80 0%, #1c1645 45%, #0d0a22 100%);
      -webkit-tap-highlight-color: transparent; }
    button { font: inherit; color: inherit; cursor: pointer; }
    .hemel { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
    .hemel i { position:absolute; width:3px; height:3px; border-radius:50%; background:#fff; opacity:.5; animation: twinkel 3s ease-in-out infinite; }
    @keyframes twinkel { 50% { opacity:.08; } }
    .main { position:relative; padding: 14px clamp(10px, 2.5vw, 28px) 90px; }
    .laag { position:absolute; inset:0; pointer-events:none; z-index:20; overflow:visible; }
    .vliegster { position:absolute; width:44px; height:44px; font-size:40px; line-height:44px; text-align:center;
      filter: drop-shadow(0 0 8px #ffd23f); }

    /* kop */
    .kop { display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
    .titel .sterknop { cursor:pointer; display:inline-block; padding: 0 6px; margin: 0 -6px; -webkit-tap-highlight-color: transparent; transition: transform .15s; }
    .titel .sterknop:active { transform: scale(1.3) rotate(15deg); }
    .kop .terug { margin-right: 6px; }
    .titel { font-size: clamp(30px, 5vw, 54px); font-weight:900; letter-spacing:.5px;
      background: linear-gradient(90deg,#ffd23f,#ff7eb6,#8fd3ff); -webkit-background-clip:text; background-clip:text; color:transparent; }
    .datum { font-size: clamp(15px, 2vw, 22px); opacity:.8; font-weight:700; }
    .huis { border:none; border-radius:21px; width:83px; height:83px; font-size:44px; flex:none; color:#fff;
      position:fixed; left:22px; bottom:max(6px, calc(90px - 10vh)); z-index:25;  /* ouder 02/12: 10 pct lager */
      background: linear-gradient(160deg, #8fd3ff, #a46bff); box-shadow: 0 6px 16px rgba(0,0,0,.4), inset 0 2px 0 rgba(255,255,255,.4); }
    .huis:active { transform: scale(.92); }
    .stilring { position:fixed; right:22px; bottom:max(12px, calc(96px - 10vh)); width:38px; height:38px; z-index:24; pointer-events:auto; opacity:.55;
      padding: 10px; margin: -10px; box-sizing: content-box; touch-action: none; -webkit-tap-highlight-color: transparent; transition: transform 1.5s linear; }
    .stilring .slot { display:none; position:absolute; inset: 10px; align-items:center; justify-content:center; font-size: 18px; }
    .stilring.vast { opacity: .95; }
    .stilring.vast .voor { stroke: #ffb347; }
    .stilring.vast .slot { display:flex; }
    .stilring.houd { transform: scale(1.8); opacity: 1; }
    .stilring svg { width:100%; height:100%; transform: rotate(-90deg); }
    .stilring circle { fill:none; stroke-width:4; }
    .stilring .achter { stroke: rgba(255,255,255,.15); }
    .stilring .voor { stroke: #8fd3ff; stroke-linecap: round; transition: stroke-dashoffset 1s linear; }
    .hklok { margin-left:auto; font-family: 'Segoe UI','Inter','Helvetica Neue',Roboto,Arial,sans-serif; font-weight:700; color:#4DE07A;
      font-variant-numeric: tabular-nums; letter-spacing:.04em; line-height:1; white-space:nowrap; font-size: clamp(40px, 7.5vw, 84px); }
    .hklok .dp { animation: knipklok 2s steps(1) infinite; }
    @keyframes knipklok { 50% { opacity:.25; } }
    .hklok + .slot { margin-left:0; }
    .kop + .kinderen { margin-top:16px; }
    .slot { margin-left:auto; border:none; background:rgba(255,255,255,.1); border-radius:50%; width:52px; height:52px; font-size:24px; }
    .vraag { font-size: clamp(20px, 3vw, 32px); font-weight:800; margin: 6px 0 16px; }
    .slot { position:relative; }
    .slot .badge { position:absolute; top:-4px; right:-6px; background:#ff5b5b; color:#fff; border-radius:99px; font-size:14px; font-weight:900;
      min-width:22px; height:22px; line-height:22px; padding: 0 4px; box-shadow: 0 2px 6px rgba(0,0,0,.4); }

    /* overzicht */
    .kinderen { display:grid; grid-template-columns: repeat(4, 1fr); gap: clamp(8px, 1.6vw, 18px); }
    @media (max-width: 640px) { .kinderen { grid-template-columns: repeat(2, 1fr); } }
    /* 5–6 kinderen: 3 per rij (staande tablet), 7–8: 4 per rij */
    .kinderen:has(> :nth-child(5)), .rraster:not(.week):has(> :nth-child(5)) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .kinderen:has(> :nth-child(7)), .rraster:not(.week):has(> :nth-child(7)) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .kindkaart { position:relative; border:3px solid var(--k3); border-radius:28px; padding: 14px 8px 16px; text-align:center;
      background: linear-gradient(165deg, var(--k2), var(--k4)); box-shadow: 0 10px 24px rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.25);
      transition: transform .15s; display:flex; flex-direction:column; align-items:center; gap:6px; }
    .kindkaart:active { transform: scale(.95); }
    .kindkaart .avatar { font-size: clamp(44px, 6.5vw, 72px); line-height:1; filter: drop-shadow(0 4px 6px rgba(0,0,0,.35)); animation: zweef 4s ease-in-out infinite; }
    .kindkaart:nth-child(2) .avatar { animation-delay: -1s; } .kindkaart:nth-child(3) .avatar { animation-delay: -2s; } .kindkaart:nth-child(4) .avatar { animation-delay: -3s; }
    @keyframes zweef { 50% { transform: translateY(-6px) rotate(3deg); } }
    .kindkaart .knaam { font-size: clamp(22px, 3.2vw, 34px); font-weight:900; text-shadow: 0 2px 0 rgba(0,0,0,.25); }
    .kindkaart .potje { width: 84%; max-width: 240px; }
    .potrij { display:flex; align-items:flex-end; justify-content:center; gap:4px; width:100%; }
    .kindkaart .potrij > .potje { width: 66%; }
    .kindkop .potrij { width:auto; flex:none; }
    .kleinepotjes { display:flex; flex-direction:column; align-items:center; gap:2px; }
    .kleinepotjes .potje { width: clamp(28px, 4.5vw, 54px) !important; }
    .kleinepotjes b { font-size: clamp(13px, 1.6vw, 18px); font-weight:900; }
    .punten { font-size: clamp(22px, 3vw, 34px); font-weight:900; }
    .doeltekst { font-size: clamp(13px, 1.7vw, 18px); font-weight:700; opacity:.92; line-height:1.2; }
    .bolletjes { display:flex; gap:5px; justify-content:center; flex-wrap:wrap; margin-top:2px; }
    .bolletjes i { width:14px; height:14px; border-radius:50%; background: rgba(255,255,255,.25); }
    .bolletjes i.aan { background:#7dffb5; box-shadow: 0 0 8px #7dffb5; }
    .klaarbadge { font-size: clamp(14px, 1.8vw, 19px); font-weight:900; color:#0f3d24; background: linear-gradient(160deg, #7dffb5, #3ddc84); border-radius:99px; padding: 3px 12px; box-shadow: 0 0 12px rgba(125,255,181,.55); }
    .klaarbadge .beker { display:inline-block; animation: wieg 2.6s ease-in-out infinite; }
    @keyframes wieg { 0%, 70%, 100% { transform: rotate(0) scale(1); } 80% { transform: rotate(-14deg) scale(1.25); } 90% { transform: rotate(12deg) scale(1.25); } }
    .vlam { position:absolute; top:10px; right:12px; font-size: clamp(14px, 1.8vw, 20px); font-weight:900; }
    .feed { margin-top: 22px; background: rgba(255,255,255,.06); border-radius:22px; padding: 12px 16px; }
    .feed h3 { margin:0 0 8px; font-size: 20px; }
    .feedrij { display:flex; align-items:center; gap:10px; font-size: 18px; padding: 5px 0; border-top: 1px solid rgba(255,255,255,.07); }
    .feedrij:first-of-type { border-top:none; }
    .feedrij .p { margin-left:auto; font-weight:900; color:#ffd23f; }
    .feedrij .u { opacity:.55; font-size:14px; min-width:44px; }

    /* potje */
    .potje { overflow:visible; display:block; }
    .potje .potgetal { fill:#fff; font-weight:900; stroke:rgba(0,0,0,.5); stroke-width:4px; paint-order:stroke; stroke-linejoin:round; }
    .potje .vulling { transition: transform 1.3s cubic-bezier(.3,1.35,.5,1); }
    .potje .golf { animation: golf 3s linear infinite; }
    @keyframes golf { to { transform: translateX(-60px); } }
    .potje.vol { animation: gloed 1.6s ease-in-out infinite; }
    @keyframes gloed { 50% { filter: drop-shadow(0 0 14px var(--k)) drop-shadow(0 0 4px #fff); } }
    .potje.schud { animation: schud .6s; }
    @keyframes schud { 20% { transform: rotate(-6deg) scale(1.05); } 45% { transform: rotate(5deg) scale(1.08); } 70% { transform: rotate(-3deg); } }

    /* kindscherm */
    .kindkop { display:flex; align-items:center; gap: clamp(10px, 3vw, 30px); border-radius:30px; padding: 14px 18px;
      background: linear-gradient(165deg, var(--k2), var(--k4)); border:3px solid var(--k3); position:relative; }
    .terug { border:none; background: rgba(0,0,0,.25); border-radius:50%; width:62px; height:62px; font-size:30px; flex:none; align-self:flex-start; }
    .kindkop .potje { width: clamp(120px, 22vw, 210px); flex:none; }
    .kindinfo { display:flex; flex-direction:column; gap:6px; min-width:0; }
    .groot-naam { font-size: clamp(32px, 5.5vw, 60px); font-weight:900; line-height:1; }
    .groot-naam .avatar { display:inline-block; animation: zweef 4s ease-in-out infinite; }
    .teller { font-size: clamp(30px, 5vw, 54px); font-weight:900; }
    .kindinfo .doeltekst { font-size: clamp(16px, 2.3vw, 24px); }
    .kindinfo .vlamtekst { font-size: clamp(15px, 2vw, 21px); font-weight:800; }
    h2 { font-size: clamp(22px, 3.2vw, 32px); margin: 22px 4px 12px; font-weight:900; display:flex; align-items:center; gap:10px; }
    h2 .tel { font-size: .7em; background: rgba(255,255,255,.14); padding: 2px 12px; border-radius: 99px; }
    .raster { display:grid; grid-template-columns: repeat(auto-fill, minmax(clamp(140px, 22vw, 210px), 1fr)); gap: clamp(10px, 1.6vw, 16px); }
    .leeg { font-size: 20px; opacity:.75; padding: 10px 6px; }
    .tegel { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; min-height: 160px;
      padding: 14px 10px; border-radius:26px; border:3px solid rgba(255,255,255,.2); background: rgba(255,255,255,.09);
      box-shadow: 0 6px 16px rgba(0,0,0,.25); transition: transform .15s; }
    .tegel:active { transform: scale(.93); }
    .eico { width:1em; height:1em; vertical-align:-0.14em; display:inline-block; }
    .emovb { font-size:34px; margin-left:10px; display:inline-flex; align-items:center; }
    .tegel .emo { font-size: clamp(48px, 7vw, 66px); line-height:1.05; filter: drop-shadow(0 4px 6px rgba(0,0,0,.35)); }
    .tegel.open .emo { animation: wiebel 3.2s ease-in-out infinite; animation-delay: var(--vertraging, 0s); }
    @keyframes wiebel { 0%, 80%, 100% { transform: rotate(0); } 85% { transform: rotate(-10deg) scale(1.08); } 90% { transform: rotate(9deg) scale(1.08); } 95% { transform: rotate(-4deg); } }
    .tegel .tnaam { font-size: clamp(16px, 2.2vw, 21px); font-weight:800; text-align:center; line-height:1.15; }
    .tegel .sterren { font-size: clamp(15px, 2vw, 19px); letter-spacing:1px; font-weight:900; color:#ffd23f; }
    .tegel .aftel { position:absolute; top:8px; left:0; right:0; margin:0 auto; width:fit-content; font-size:15px; font-weight:900; background:rgba(0,0,0,.35); color:#fff; border-radius:99px; padding:2px 10px; animation: aftelPuls 1s ease-in-out infinite; }
    @keyframes aftelPuls { 50% { transform: scale(1.12); } }
    .tegel .nnk { position:absolute; top:-10px; left:-8px; width:42px; height:42px; border-radius:50%; background:#e53935; color:#fff; font-size:24px; font-weight:900;
      display:flex; align-items:center; justify-content:center; box-shadow:0 3px 8px rgba(0,0,0,.35); touch-action:none; user-select:none; -webkit-user-select:none; z-index:2;
      transition: transform .2s; }
    .tegel .nnk.houd { transform: scale(1.35); box-shadow:0 0 0 4px #fff, 0 3px 12px rgba(0,0,0,.5); }
    .tegel .nnk + .aantal { left:40px; }
    .tegel { user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; }
    .tegel .houdvul { position:absolute; inset:0; border-radius:inherit; pointer-events:none; z-index:1; }
    .tegel.houd { border-color:#fff; box-shadow: 0 0 0 4px rgba(255,255,255,.5), 0 6px 16px rgba(0,0,0,.25); }
    .tegel.nietnodig.klaar { background: linear-gradient(160deg, #6b6b80, #47475a); border:3px solid #ff8a80; }
    .tegel.nietnodig .tnaam { text-decoration: line-through; opacity:.8; }
    .tegel.nietnodig .vink { color:#e53935; }
    .tegel .aantal { position:absolute; top:10px; left:12px; font-size:15px; font-weight:900; background: rgba(0,0,0,.3); border-radius:99px; padding: 1px 9px; }
    .tegel.keuze { border-style: dashed; border-color: var(--k3); }
    .tegel.klaar { background: linear-gradient(160deg, #33c97a, #1b8a52); border:3px solid #8dffc0; }
    .tegel.klaar .emo { opacity:.6; animation:none; }
    .tegel .vink { display:none; position:absolute; top:-10px; right:-8px; width:46px; height:46px; border-radius:50%; background:#fff; color:#1b8a52;
      font-size:30px; font-weight:900; align-items:center; justify-content:center; box-shadow: 0 4px 10px rgba(0,0,0,.35); }
    .tegel.klaar .vink { display:flex; }
    .tegel.net .vink { animation: plop .55s cubic-bezier(.3,1.6,.5,1); }
    @keyframes plop { 0% { transform: scale(0); } 100% { transform: scale(1); } }
    .tegel.hop { animation: hop .6s; }
    @keyframes hop { 30% { transform: scale(1.12) rotate(-3deg); } 60% { transform: scale(.96) rotate(2deg); } }
    .tegel.weg { opacity:.38; filter: grayscale(.85); }
    .tegel.straks { opacity:.45; min-height: 120px; border-style: dotted; }
    .tegel.straks .emo { font-size: clamp(36px, 5vw, 48px); animation:none; }
    .tegel .wanneer { position:absolute; top:10px; left:12px; font-size:14px; font-weight:900; background: rgba(0,0,0,.3); border-radius:99px; padding: 1px 9px; }
    .tegel.prijs { border-color: rgba(255,210,63,.35); }
    .tegel.prijs .sterren { font-size: clamp(18px, 2.4vw, 24px); }
    .tegel.prijs .nog { font-size: 15px; font-weight:800; opacity:.85; }
    .tegel.prijs.kan { border:3px solid #ffd23f; background: linear-gradient(160deg, rgba(255,210,63,.32), rgba(255,143,196,.18)); box-shadow: 0 0 18px rgba(255,210,63,.35); }
    .tegel.prijs.kan .nog { color:#ffd23f; font-size: 18px; opacity:1; }
    .tegel.prijs:not(.kan) .emo { opacity:.75; }
    .tegel .doelvlag { position:absolute; top:-12px; left:50%; transform: translateX(-50%); background:#ff7eb6; color:#fff; border-radius:99px;
      padding: 2px 10px; font-size:14px; font-weight:900; white-space:nowrap; box-shadow: 0 3px 8px rgba(0,0,0,.35); }
    .kindtabs { display:flex; gap:10px; margin: 14px 0 2px; flex-wrap:wrap; }
    .kindtabs button { flex: 1 1 auto; white-space: nowrap; border: 3px solid rgba(255,255,255,.18); background: rgba(255,255,255,.08); border-radius: 20px;
      padding: 12px 10px; font-size: clamp(17px, 2.4vw, 25px); font-weight:900; }
    .kindtabs button.aan { background: linear-gradient(160deg, var(--k2), var(--k4)); border-color: var(--k3); box-shadow: 0 6px 16px rgba(0,0,0,.3); }
    .kindtabs .tel2 { font-size: .7em; background:#ffd23f; color:#3a1450; border-radius:99px; padding: 1px 9px; margin-left: 6px; }
    .kindtabs .tel2.rood { background:#ff5b5b; color:#fff; }
    .tegel.strafknop.gekregen { background: linear-gradient(160deg, rgba(255,91,91,.22), rgba(120,80,200,.15)); }
    .tegel.strafknop.gekregen .nog { font-size: 14px; font-weight:800; opacity:.8; }
    .tegel.strafknop.lijst { min-height: 120px; opacity:.85; }
    .tegel.strafknop.lijst .emo { font-size: clamp(32px, 4.4vw, 44px); }
    .banner.blij { background: linear-gradient(90deg, #7dffb5, #8fd3ff); }
    .weeknav { display:flex; align-items:center; justify-content:space-between; gap:10px; margin: 18px 0 10px; }
    .weeknav .wt { font-size: clamp(20px, 3vw, 28px); font-weight:900; text-align:center; }
    .weeknav .wt small { display:block; font-size: .6em; opacity:.8; }
    .weeknav button { border:none; background: rgba(255,255,255,.12); border-radius:50%; width:56px; height:56px; font-size:26px; }
    .weeknav button:disabled { opacity:.2; }
    .dagen { display:grid; grid-template-columns: repeat(7, 1fr); gap: clamp(5px, 1vw, 10px); }
    .dagkaart { border: 3px solid rgba(255,255,255,.15); background: rgba(255,255,255,.07); border-radius: 18px; padding: 10px 4px;
      display:flex; flex-direction:column; align-items:center; gap:4px; }
    .dagkaart .dn { font-size: clamp(16px, 2.3vw, 22px); font-weight:900; text-transform: uppercase; }
    .dagkaart .dd { font-size: 13px; opacity:.7; }
    .dagkaart .ds { font-size: clamp(16px, 2.2vw, 22px); font-weight:900; color:#ffd23f; }
    .dagkaart .dv { font-size: clamp(14px, 2vw, 20px); font-weight:800; }
    .dagkaart.vandaag { border-color: rgba(255,255,255,.5); }
    .dagkaart.gekozen { background: linear-gradient(160deg, var(--k2), var(--k4)); border-color: var(--k3); transform: translateY(-3px); }
    .dagkaart.toekomst { opacity:.3; }
    .dagkaart.alles .dv { color:#7dffb5; }
    .dagdetail { margin-top: 16px; background: rgba(255,255,255,.06); border-radius: 22px; padding: 14px 16px; }
    .dagdetail h3 { margin: 0 0 10px; font-size: clamp(20px, 3vw, 28px); }
    .mini { display:grid; grid-template-columns: repeat(auto-fill, minmax(clamp(130px, 18vw, 170px), 1fr)); gap: 8px; margin-bottom: 12px; }
    .mini .m { position:relative; border-radius: 16px; padding: 10px 6px; text-align:center; background: rgba(255,255,255,.08); border: 2px solid rgba(255,255,255,.12); }
    .mini .m .e { font-size: 34px; display:block; }
    .mini .m .n { font-size: 15px; font-weight:800; line-height:1.15; display:block; }
    .mini .m .s { position:absolute; top:-8px; right:-6px; width:30px; height:30px; border-radius:50%; font-size:18px; font-weight:900; display:flex; align-items:center; justify-content:center; }
    .mini .m.ok { background: linear-gradient(160deg, #33c97a, #1b8a52); border-color:#8dffc0; }
    .mini .m.ok .s { background:#fff; color:#1b8a52; }
    .mini .m.mis { opacity:.55; }
    .mini .m.mis .s { background:#ff7a66; color:#fff; }
    .mini .m.nog .s { background: rgba(255,255,255,.25); }
    .dagrij { display:flex; align-items:center; gap:10px; font-size: 18px; padding: 6px 0; border-top: 1px solid rgba(255,255,255,.07); }
    .dagrij:first-of-type { border-top: none; }
    .dagrij .p { margin-left:auto; font-weight:900; }
    .kindkaart .winkelvlag { position:absolute; top:10px; left:12px; font-size: clamp(14px, 1.8vw, 20px); font-weight:900; }
    .wachtrij { margin: 0 0 12px; padding: 10px 16px; border-radius: 18px; background: rgba(255,255,255,.1); font-size: 19px; font-weight:800; }
    .tegel .door { font-size:14px; font-weight:800; opacity:.9; }
    .banner { margin: 16px 0 0; padding: 14px 18px; border-radius: 22px; font-size: clamp(20px, 3vw, 28px); font-weight:900; text-align:center;
      background: linear-gradient(90deg, #ffd23f, #ff8fc4); color:#3a1450; box-shadow: 0 6px 18px rgba(0,0,0,.3); animation: plop .5s cubic-bezier(.3,1.5,.5,1); }

    /* klaar tegen: badge bovenaan de tegel, pinken vlak voor het uur, rood als het te laat is */
    .tegel .tegen { position:absolute; top:-13px; left:50%; transform: translateX(-50%); white-space:nowrap; border-radius:99px; padding: 2px 11px;
      font-size:15px; font-weight:900; background:#4b3fa0; border:2px solid rgba(255,255,255,.35); box-shadow: 0 3px 8px rgba(0,0,0,.35); }
    .tegel.pinkt { border-color:#ffd23f; animation: pink 1s ease-in-out infinite; }
    @keyframes pink { 50% { box-shadow: 0 0 0 4px #ffd23f, 0 0 28px #ffd23f; background: rgba(255,210,63,.30); } }
    .tegel .tegen.pinkt { background:#ffd23f; color:#3a1450; border-color:#fff; animation: pinkbadge 1s steps(1) infinite; }
    @keyframes pinkbadge { 50% { background:#ff7eb6; color:#fff; } }
    .tegel.laat { border-color:#ff5b5b; background: rgba(255,91,91,.20); }
    .tegel .tegen.laat { background:#ff5b5b; border-color:#fff; }
    .tegel.klaar.laatklaar { border-color: #ff5b5b; opacity: .85; }
    .laatpil { display:inline-block; margin-top: 6px; padding: 2px 10px; border-radius: 10px; background:#ff5b5b; color:#fff; font-size: clamp(12px, 1.5vw, 15px); font-weight: 900; line-height: 1.25; }
    .laatpil.klein { margin: 0 0 0 6px; padding: 1px 8px; font-size: 13px; vertical-align: middle; }
    .ctrlrij .ctrllaat { display:inline-block; margin-left: 8px; padding: 1px 9px; border-radius: 10px; background:#ff5b5b; color:#fff; font-size: 14px; font-weight: 900; vertical-align: middle; }
    .tegel .laatlabel { display:inline-block; margin-top: 4px; padding: 2px 10px; border-radius: 10px; background:#ff5b5b; color:#fff;
      font-size: 14px; font-weight: 900; line-height: 1.25; text-align:center; }
    .kindkaart.pinkt { animation: pinkkaart 1s ease-in-out infinite; }
    @keyframes pinkkaart { 50% { border-color:#ffd23f; box-shadow: 0 0 0 4px #ffd23f, 0 0 34px #ffd23f; } }
    .kindkaart .alarm { font-size: clamp(13px, 1.7vw, 18px); font-weight:900; background:#ffd23f; color:#3a1450; border-radius:99px; padding: 3px 10px; line-height:1.2; }
    .kindkaart .alarm.laat { background:#ff5b5b; color:#fff; }
    .dagkaart .dstraf { font-size: 14px; font-weight:900; color:#ff9a8a; }

    /* strafpuntjes: triestig wolkje + vak op het startscherm */
    .triest { display:block; margin: -6px auto 4px; overflow:visible; }
    .triest .wolk { animation: wolkzweef 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes wolkzweef { 0%, 100% { transform: translateY(0) rotate(0); } 25% { transform: translateY(3px) rotate(-3deg); } 75% { transform: translateY(3px) rotate(3deg); } }
    .triest .drup { animation: drup 1.1s linear infinite; opacity:0; }
    @keyframes drup { 0% { transform: translateY(0); opacity:0; } 15% { opacity:.9; } 100% { transform: translateY(42px); opacity:0; } }
    .triest .traan { animation: traan 2s ease-in infinite; transform-box: fill-box; transform-origin: top; }
    @keyframes traan { 0%, 25% { transform: translateY(0) scale(.4); opacity:0; } 40% { transform: translateY(0) scale(1); opacity:1; } 100% { transform: translateY(24px); opacity:0; } }
    .strafmodal { position:relative; overflow:visible; }
    .strafscene { position:relative; display:flex; flex-direction:column; align-items:center; margin-bottom: 8px; }
    .strafscene .triest { position:relative; z-index:2; margin-bottom: -44px; }
    .strafscene .potje { width: 130px; position:relative; z-index:1; }
    .strafteller { font-size: 32px; font-weight:900; margin-top: 2px; }
    .strafteller .af { color:#ff7a66; margin-left: 10px; display:inline-block; animation: plop .5s .7s both cubic-bezier(.3,1.6,.5,1); }
    .valster { position:absolute; width:36px; height:36px; font-size:32px; line-height:36px; text-align:center; pointer-events:none; z-index:3;
      filter: drop-shadow(0 0 6px #ffd23f); }
    .strafbak { border: 2px solid rgba(255,122,102,.35); background: rgba(255,122,102,.07); }
    .strafrij { display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size: 18px; padding: 6px 0; border-top: 1px solid rgba(255,255,255,.07); }
    .strafrij:first-of-type { border-top:none; }
    .strafrij .wie { min-width: 110px; }
    .strafchip { background: rgba(255,122,102,.16); border: 1px solid rgba(255,122,102,.4); border-radius: 99px; padding: 3px 12px; font-size: 16px; font-weight:800; }
    .nnbak .nnkop, .toebak .nnkop { cursor:pointer; margin:0; }
    .toebak .nntel { font-size:15px; background: rgba(255,255,255,.15); border-radius:99px; padding: 1px 9px; margin-left:6px; }
    .toerij { display:grid; grid-template-columns: 64px 44px minmax(120px, 1.4fr) minmax(90px, 1fr) 112px 104px minmax(150px, 2.4fr) 64px;
      align-items:center; gap:8px; padding:8px 0; border-top:1px solid rgba(255,255,255,.08); font-size:17px; }
    .toerij.kopr { font-size:13px; opacity:.65; font-weight:800; border-top:none; padding-top:10px; }
    .toerij.nn { opacity:.75; }
    .toebak + .toebak { margin-top: 14px; }
    .toebak .nntel small { font-size:12px; opacity:.75; }
    .toerij.ongepland { opacity:.45; }
    .toerij .toe-laat { font-size:20px; }
    .toerij .toe-plan { font-weight:800; font-size:16px; }
    .toerij .toe-plan.vandaag { color:#7dffb5; }
    .toerij .toe-ex { font-size:14px; background: rgba(255,255,255,.18); border-radius:99px; padding: 1px 8px; margin-left:4px; }
    .toerij .toe-ico { font-size:30px; text-align:center; }
    .toerij .toe-naam { font-weight:800; }
    .toerij .toe-pt { color:#ffd23f; font-weight:900; text-align:center; }
    .toerij .toe-dat small { opacity:.7; }
    .toerij .toe-rest { display:flex; flex-wrap:wrap; gap:6px; }
    .toerij .toe-min { justify-self:start; }
    .toerij button { touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; transition: transform .15s; }
    .toerij button.houd { transform: scale(1.12); box-shadow: 0 0 0 3px rgba(255,255,255,.6); }
    .toerij .toechip { font-size:15px; padding:6px 10px; }
    .toerij .toechip small { opacity:.6; margin-left:4px; }
    .toerij .toechip .toe-av { font-size:26px; line-height:1; vertical-align:-4px; }
    .toerij .toechip.aan { background:#ffd23f; color:#3a1450; border-color:#ffd23f; }
    .toerij .toechip.klaar { background:#2fbf71; color:#fff; border-color:#2fbf71; opacity:1; }
    .toerij .toechip:disabled:not(.klaar) { opacity:.35; }
    .toerij .toechip.buiten:not(.aan):not(.klaar) { background: rgba(255,255,255,.04); border-color: rgba(255,255,255,.15); color: rgba(255,255,255,.45); }
    .toerij .toechip.buiten:not(.aan):not(.klaar) .toe-av { filter: grayscale(1) opacity(.45); }
    .toerij .toe-nn { text-align:center; }
    .tegel .beurtvlag.opdr { background:#7cc4ff; }
    .nnbak .nntel { font-size:15px; background: rgba(255,255,255,.15); border-radius:99px; padding: 1px 9px; margin-left:6px; }
    .nnbak { border: 2px solid rgba(180,180,200,.3); background: rgba(180,180,200,.06); }
    .strafchip.nnchip { background: rgba(180,180,200,.14); border-color: rgba(180,180,200,.35); }
    .strafchip small { opacity:.75; font-weight:700; }

    /* strafpuntjes (oudermodus) */
    .tegel.strafknop { min-height: 130px; border-color: rgba(255,122,102,.45); }
    .tegel.strafknop .emo { font-size: clamp(38px, 5vw, 52px); }
    .tegel.strafknop .sterren { color:#ff9a8a; }
    .tijdrij input[type=number] { font: inherit; font-size:17px; color:#fff; background: rgba(0,0,0,.3); border: 2px solid rgba(255,255,255,.2); border-radius: 10px; padding: 6px 8px; width: 74px; }
    .tijdrij select { font: inherit; font-size:17px; color:#fff; background: rgba(0,0,0,.3); border: 2px solid rgba(255,255,255,.2); border-radius: 10px; padding: 6px 8px; }
    .tijdrij select option { color:#000; }

    /* toast + modal */
    .toast { position:absolute; left:50%; transform: translateX(-50%); bottom: 20px; z-index:30; display:flex; align-items:center; gap:14px;
      background: rgba(20,16,50,.95); border:2px solid rgba(255,255,255,.25); border-radius:99px; padding: 10px 12px 10px 22px; font-size: 20px; font-weight:800;
      box-shadow: 0 8px 24px rgba(0,0,0,.5); white-space:nowrap; animation: toastin .35s ease-out; }
    @keyframes toastin { from { opacity:0; transform: translate(-50%, 24px); } to { opacity:1; transform: translate(-50%, 0); } }
    .toast button { border:none; background: #ff7a66; border-radius:99px; padding: 10px 18px; font-weight:900; font-size:18px; }
    .modalbg { position:absolute; inset:0; z-index:40; background: rgba(5,3,20,.6); display:flex; align-items:flex-start; justify-content:center; padding-top: 18vh; }
    .modal { background: #2a2163; border:3px solid rgba(255,255,255,.25); border-radius: 28px; padding: 24px; max-width: 92%; width: 460px; text-align:center;
      box-shadow: 0 20px 50px rgba(0,0,0,.6); animation: plop .3s; }
    .modal .mtekst { font-size: 24px; font-weight:800; margin-bottom: 18px; line-height:1.3; }
    .modal .mknoppen { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; }
    .knop { border:none; border-radius: 18px; padding: 14px 22px; font-size: 20px; font-weight:900; background: rgba(255,255,255,.14); }
    .knop.ja { background: linear-gradient(90deg, #ffd23f, #ff9f1c); color:#3a1450; }
    .knop.rood { background: #ff5b5b; }
    .knop.klein { padding: 8px 14px; font-size: 16px; border-radius: 12px; }

    /* pincode */
    .pin { max-width: 360px; margin: 30px auto; text-align:center; }
    .pin .stippen { font-size: 40px; letter-spacing: 14px; margin: 10px 0 18px; min-height: 50px; }
    .pin .stippen.fout { animation: schud .5s; color:#ff7a66; }
    .pinraster { display:grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .pinraster button { border:none; height: 74px; border-radius: 20px; font-size: 32px; font-weight:900; background: rgba(255,255,255,.12); }

    /* oudermodus */
    .ouder { max-width: 1000px; margin: 0 auto; }
    .tabs { display:flex; gap:8px; flex-wrap:wrap; margin: 12px 0 16px; }
    .tabs button { border:none; border-radius: 99px; padding: 10px 16px; font-size:17px; font-weight:800; background: rgba(255,255,255,.1); }
    .tabs button.aan { background: #ffd23f; color:#3a1450; }
    .blok { background: rgba(255,255,255,.07); border-radius: 20px; padding: 14px 16px; margin-bottom: 14px; }
    .blok h3 { margin: 0 0 10px; font-size: 20px; }
    .rij { display:flex; align-items:center; gap:10px; padding: 8px 0; border-top: 1px solid rgba(255,255,255,.08); flex-wrap:wrap; font-size:17px; }
    .rij:first-of-type { border-top: none; }
    .rij .em { font-size: 28px; width: 38px; text-align:center; }
    .rij .nm { font-weight:800; flex: 1 1 180px; }
    .rij .sub { opacity:.7; font-size: 14px; display:block; font-weight:600; }
    .rij .acties { display:flex; gap:6px; margin-left:auto; }
    .ib { border:none; background: rgba(255,255,255,.12); border-radius: 12px; min-width: 44px; height: 42px; font-size: 18px; padding: 0 10px; font-weight:800; }
    .veld { display:flex; flex-direction:column; gap:6px; margin-bottom: 12px; font-size: 15px; font-weight:800; opacity:.95; }
    .veld input[type=text], .veld input[type=number], .veld select, textarea, .veld input:not([type]) {
      font: inherit; font-size: 18px; font-weight:700; color:#fff; background: rgba(0,0,0,.3); border: 2px solid rgba(255,255,255,.2); border-radius: 12px; padding: 10px 12px; }
    .veld select option { color:#000; }
    textarea { width: 100%; box-sizing: border-box; min-height: 120px; font-size: 13px; font-family: monospace; }
    .chips { display:flex; gap:8px; flex-wrap:wrap; }
    .chip { border: 2px solid rgba(255,255,255,.25); background: rgba(255,255,255,.06); border-radius: 99px; padding: 8px 14px; font-size: 17px; font-weight:800; }
    .chip.aan { background: #ffd23f; color:#3a1450; border-color:#ffd23f; }
    .emokeuze { display:flex; gap:4px; flex-wrap:wrap; }
    .emokeuze button { border:none; background: rgba(255,255,255,.08); border-radius: 10px; font-size: 24px; width: 44px; height: 44px; }
    .stapper { display:flex; align-items:center; gap:10px; }
    .stapper b { font-size: 24px; min-width: 40px; text-align:center; }
    .kindbewerk { display:grid; grid-template-columns: 70px 1fr 70px; gap: 8px; align-items:end; }
    .kindbewerk .breed { grid-column: 2 / span 2; }
    .tijdrij { display:flex; align-items:center; gap:10px; flex-wrap:wrap; padding: 6px 0; font-size:17px; font-weight:800; }
    .tijdrij input[type=time] { font: inherit; font-size:17px; color:#fff; background: rgba(0,0,0,.3); border: 2px solid rgba(255,255,255,.2); border-radius: 10px; padding: 6px 8px; }
    .tijdrij input[type=checkbox] { width:22px; height:22px; }
    .tijdrij .lbl { min-width: 120px; }
    .verborgen { display:none !important; }
    .tegel.beurt { border:3px solid #ffd23f; box-shadow: 0 0 18px rgba(255,210,63,.45); }
    .tegel .beurtvlag { position:absolute; bottom:-12px; left:50%; transform: translateX(-50%); white-space:nowrap; background:#ffd23f; color:#3a1450;
      border-radius:99px; padding: 2px 11px; font-size:15px; font-weight:900; box-shadow: 0 3px 8px rgba(0,0,0,.35); }
    .tegel .beurtvan { font-size:13px; font-weight:800; opacity:.75; }
    .kindkaart .beurtbadge { font-size: clamp(13px, 1.7vw, 18px); font-weight:900; background:#ffd23f; color:#3a1450; border-radius:99px; padding: 3px 10px; }
    .kindkaart.isweg > :not(.aanwezig) { opacity:.45; filter: grayscale(.7); }
    .kindkaart .aanwezig { font-size: clamp(14px, 1.8vw, 19px); font-weight:900; border-radius:99px; padding: 4px 14px; background: rgba(255,255,255,.18);
      border: 2px solid rgba(255,255,255,.45); box-shadow: 0 2px 6px rgba(0,0,0,.3); }
    .kindkaart .aanwezig { touch-action:none; user-select:none; -webkit-user-select:none; transition: transform .2s; }
    .kindkaart .aanwezig.houd { transform: scale(1.15); }
    .kindkaart .aanwezig.weg { background:#3a3f66; border-color:#8f9bd0; }
    .banner.wegbanner { background: linear-gradient(90deg, #8f9bd0, #c9d1f2); }
    .tegel.isweg { opacity:.4; filter: grayscale(.8); }
    .kindkaart .wegbadge { font-size: clamp(13px, 1.7vw, 18px); font-weight:900; background: rgba(0,0,0,.35); border-radius:99px; padding: 2px 10px; }
    .zoeklijst { display:flex; flex-direction:column; gap:4px; margin-bottom:12px; max-height: 300px; overflow:auto; }
    .zoeklijst button { text-align:left; border:none; border-radius:12px; padding: 10px 14px; font-size:19px; font-weight:800; background: rgba(255,255,255,.1); }
    .zoeklijst button small { float:right; font-size:14px; }
    .slaapblok { text-align:center; padding: 28px 16px; background: linear-gradient(160deg, #1d1b4f, #3a2a7a); }
    .slaapgroot { font-size: 110px; line-height: 1.1; font-weight: 900; }
    .slaapgroot .slaapuur { font-size: 120px; letter-spacing: 2px; }
    .slaapsub { font-size: 26px; font-weight: 800; margin-top: 8px; }
    .slaapweek { display:grid; grid-template-columns: repeat(7, 1fr); gap: 8px; }
    .slaapdag { display:flex; flex-direction:column; align-items:center; gap:4px; padding: 10px 4px; border-radius: 14px; background: rgba(255,255,255,.08); font-size:15px; }
    .slaapdag b { font-size: 22px; }
    .slaapdag small { font-size: 13px; opacity: .8; }
    .slaapsub small { font-size: 19px; opacity: .85; font-weight: 700; }
    .sraster { display:grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin: 14px 0; }
    .skaart { border-radius: 26px; padding: 18px 14px; text-align:center; background: linear-gradient(160deg, var(--k2), var(--k4)); border: 3px solid var(--k3); }
    .skaart .skop { font-size: 28px; font-weight: 900; }
    .skaart .skop small { font-size: 16px; opacity: .7; }
    .skaart .sgroot { font-size: 74px; font-weight: 900; line-height: 1.15; margin-top: 6px; }
    .skaart .ssub { font-size: 24px; font-weight: 800; }
    .skaart .sdetail { font-size: 16px; opacity: .85; margin-top: 8px; }
    .skaart.weg { opacity: .45; filter: grayscale(.8); }
    .skaart.slaapt { opacity: .7; }
    .skaart.nu { animation: snu 2s linear infinite; border-color: #fff; }
    @keyframes snu { 0% { box-shadow: 0 0 26px 6px #ff3b30; } 17% { box-shadow: 0 0 26px 6px #ffcc00; } 33% { box-shadow: 0 0 26px 6px #34c759; }
      50% { box-shadow: 0 0 26px 6px #00e5ff; } 67% { box-shadow: 0 0 26px 6px #2f7bff; } 83% { box-shadow: 0 0 26px 6px #ff2dd4; } 100% { box-shadow: 0 0 26px 6px #ff3b30; } }
    .slaapschema th.nudag, .slaapschema td.nudag { background: rgba(255,210,63,.18); }
    .vakknop { margin-left:auto; border: 3px solid rgba(255,255,255,.25); border-radius: 99px; padding: 8px 14px; font-size: 18px; white-space:nowrap; font-weight: 900; background: rgba(255,255,255,.1); color:#fff; }
    .plusknop { margin-left:auto; }
    .plusknop + .vakknop { margin-left: 0; }
    .pluskeuze { display:grid; grid-template-columns: 1fr; gap: 8px; margin: 14px 0; }
    .vakknop.vak { background: linear-gradient(160deg, #ffb347, #ff6f61); border-color: #ffd23f; }
    .vakknop small { font-size: 14px; opacity: .7; }
    .klokje { margin-left:auto; font-size: 30px; font-weight: 900; }
    .slaapvak { display:flex; flex-direction:column; gap:2px; min-width:0; }
    .slaapvak small { font-size: 12px; opacity: .65; text-align:center; }
    .slaapschema { width:100%; border-collapse: collapse; font-size:16px; text-align:center; }
    .slaapschema th, .slaapschema td { padding: 5px 6px; border-top: 1px solid rgba(255,255,255,.1); }
    .slaapschema tr.nu td { background: rgba(255,210,63,.18); font-weight:800; }
    .rmom { margin-left: 0; padding: 6px 12px; font-size: 17px; }
    .rmom:first-of-type { margin-left: auto; }
    .vertrek { margin: 10px 0 4px; padding: 10px 16px; border-radius: 18px; font-size: 26px; font-weight: 800; text-align:center; background: rgba(255,255,255,.1); }
    .vertrek.groen { background: linear-gradient(160deg, #1f8a4c, #2fbf71); }
    .vertrek.oranje { background: linear-gradient(160deg, #e07b00, #ffb347); animation: rpink 1.2s ease-in-out infinite; }
    .vertrek.rood { background: linear-gradient(160deg, #c62828, #ff5252); }
    .vertrekrij { display: flex; gap: 10px; } .vertrekrij .vertrek { flex: 1; }
    .rraster { display:grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 12px; align-items:start; }
    .rkol { border-radius: 22px; padding: 10px 8px 12px; background: linear-gradient(170deg, var(--k2), var(--k4)); border: 3px solid var(--k3); }
    .rkol.weg { opacity: .4; filter: grayscale(.8); }
    .rkol.alles { box-shadow: 0 0 22px 4px #ffd23f; border-color: #ffd23f; }
    .rkop { font-size: 24px; font-weight: 900; text-align:center; margin-bottom: 8px; }
    .rkop small { display:block; font-size: 15px; opacity: .8; }
    .rfeest { text-align:center; font-size: 20px; font-weight: 900; margin-bottom: 6px; }
    .rflow { display:flex; flex-direction:column; align-items:stretch; }
    /* 📅 stap uit de agenda: cyaanblauwe letters (ouder 03/12) */
    .rstap.ag:not(.nu) .rnaam { color: #4dd9ff; }
    /* 📅 agenda-stap: cyaan rand + zachte gloed die traag ademt (ouder 03/12: lichtjes de aandacht trekken) */
    .rstap.ag:not(.klaar) { border-color: #4dd9ff; animation: agglo 2.6s ease-in-out infinite; }
    .rstap.ag.laat:not(.klaar) { border-color: #ff5252; }
    .rstap.ag.nu.laat:not(.klaar) { animation: rpink 1.2s ease-in-out infinite; }
    @keyframes agglo { 0%, 100% { box-shadow: 0 0 4px 0 rgba(77,217,255,.35); } 50% { box-shadow: 0 0 14px 3px rgba(77,217,255,.75); } }
    .rstap .houdvul { position:absolute; inset:0; border-radius:inherit; pointer-events:none; }
    .rstap.houd { border-color:#fff; box-shadow: 0 0 0 3px rgba(255,255,255,.45); }
    .rstap { position:relative; display:grid; grid-template-columns: 44px 1fr auto; align-items:center; gap: 6px; width:100%; text-align:left; border: 2px solid rgba(255,255,255,.18);
      border-radius: 16px; padding: 7px 8px; background: rgba(0,0,0,.22); color:#fff; font: inherit; cursor:pointer; -webkit-tap-highlight-color: transparent; transition: transform .15s; }
    .rstap:active { transform: scale(.96); }
    .rstap .rico { font-size: 30px; text-align:center; line-height:1; }
    .rstap .rico .eico { width: 34px; height: 34px; }
    .rstap .agvr { position: relative; display: inline-block; }
    .rstap .agvr i { position: absolute; left: 0; right: 0; top: 30%; font-style: normal; font-weight: 900; font-size: .55em; color: #c62828; text-align: center; }
    .rstap .rnaam { font-size: 17px; font-weight: 800; line-height: 1.15; }
    .rstap .rster { display:block; font-size: 12px; opacity: .75; font-weight: 700; }
    .rstap .rtijd { font-size: 15px; font-weight: 800; opacity: .85; text-align: right; }
    .rstap .rstapag { display:block; font-size: 13px; font-weight: 700; color: #4dd9ff; white-space: nowrap; }
    .rstap.nu .rstapag { color: inherit; }
    .rstap .rstapag.tot { font-size: 12px; opacity: .85; }
    .rstap.klaar { opacity: .5; background: rgba(0,0,0,.12); }
    .rstap.klaar .rnaam { text-decoration: line-through; }
    .rstap.nu { background: var(--k3); color: #1b1030; border-color: #fff; transform: scale(1.04); box-shadow: 0 0 16px 2px rgba(255,255,255,.5); padding: 12px 8px; }
    .rstap.nu .rico { font-size: 40px; }
    .rstap.nu .rnaam { font-size: 21px; }
    .rstap.laat { border-color: #ff5252; }
    .rstap.nu.laat { animation: rpink 1.2s ease-in-out infinite; }
    .rstap.laat .rtijd { color: #ff8a80; opacity: 1; }
    .rstap.nu.laat .rtijd { color: #b71c1c; }
    @keyframes rpink { 0%, 100% { box-shadow: 0 0 6px 1px rgba(255,82,82,.4); } 50% { box-shadow: 0 0 22px 6px rgba(255,82,82,.95); } }
    .ragenda { margin-top: 16px; padding: 12px; border-radius: 20px; background: rgba(255,255,255,.07); border: 2px dashed rgba(255,255,255,.25); }
    .ragenda.ai { border-style: solid; border-color: rgba(255,210,63,.4); background: rgba(255,210,63,.07); }
    .aitekst { font-size: 16px; line-height: 1.45; font-weight: 400; color: #b8b8c8; }
    .aitekst .ainaam { font-size: 18px; color: #fff; font-weight: 600; }
    .aitekst b { font-weight: 800; }
    .aitekst.leeg { opacity: .7; font-style: italic; }
    .aits { font-size: 13px; opacity: .6; margin-top: 4px; }
    .aiwijz { margin-top: 10px; font-size: 15px; line-height: 1.4; }
    .aiwijz small { opacity: .7; }
    .ragenda.ouders { border-style: solid; border-color: rgba(143,211,255,.35); background: rgba(143,211,255,.07); }
    .rchip.ouder .ruur { color: #8fd3ff; }
    .ragkop { font-size: 20px; font-weight: 900; margin-bottom: 8px; }
    .ragkop small { font-size: 14px; opacity: .7; font-weight: 700; margin-left: 8px; }
    .rchips { display:flex; flex-direction:column; gap: 6px; }
    /* 👪 ouders: naast elkaar op een rij (wrap), niet onder elkaar (ouder 03/12) */
    .ragenda.ouders .rchips { flex-direction: row; flex-wrap: wrap; justify-content: flex-start; gap: 8px; }
    .ragenda.ouders .rchip { flex: 0 1 auto; margin: 0 !important; width: auto !important; }
    .ragenda.ouders .rchip .ruur { min-width: 0; }
    .rchip { display:flex; align-items:center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: rgba(0,0,0,.3); border: 2px solid rgba(255,255,255,.2);
      font-size: 17px; font-weight: 700; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
    .rbel { font-size: .9em; margin-right: 3px; }
    .aibadge { font-size: .85em; }
    .belknop { margin-left: 0; padding: 6px 12px; font-size: 18px; }
    .belknop small { font-size: 13px; }
    .belknop.draait { animation: draai 1s linear infinite; }
    @keyframes draai { to { transform: rotate(360deg); } }
    .rchip .ruur { min-width: 74px; font-weight: 900; color: #ffd23f; }
    .rchip .rct { flex: 1; }
    .rchip .rx { position: relative; width: 44px; height: 44px; border-radius: 50%; border: 2px solid rgba(255,255,255,.3); background: rgba(255,255,255,.1); color: #fff; font-size: 20px; font-weight: 900; touch-action: none; }
    .rchip .rx.houd { animation: rxvul 2s linear forwards; }
    @keyframes rxvul { from { background: rgba(255,82,82,.15); transform: scale(1); } to { background: #ff5252; transform: scale(1.35); box-shadow: 0 0 18px 4px #ff5252; } }
    .rchip.sleept { opacity: .35; }
    .rchip.ghost { position: absolute; width: 360px; pointer-events: none; z-index: 60; background: #2a2163; border-color: #ffd23f; box-shadow: 0 10px 30px rgba(0,0,0,.6); transform: rotate(-2deg); }
    .rkol.drop { outline: 4px solid #ffd23f; outline-offset: 2px; transform: scale(1.02); }
    .wegctl { margin: 10px 0; display:flex; flex-direction:column; gap: 8px; }
    .wegrij { display:flex; align-items:center; gap: 12px; flex-wrap: wrap; padding: 10px 14px; border-radius: 16px; background: linear-gradient(160deg, #8a5a00, #c98a1a); border: 2px solid #ffd23f; font-size: 18px; }
    .wegrij > span:first-child { flex: 1; min-width: 260px; }
    .wegknop { display:flex; gap: 8px; }
    /* ◀ ▶ vast aan de buitenkanten (ouder 03/12: verspringen niet meer als je naar een andere dag gaat) */
    .rdagbalk { display:flex; align-items:center; justify-content:space-between; gap: 14px; margin: 8px 0 2px; }
    .rdagmidden { flex: 1; display:flex; align-items:center; justify-content:center; gap: 12px; min-width: 0; }
    .rpijl { width: 64px; height: 52px; border-radius: 16px; border: 3px solid rgba(255,255,255,.3); background: rgba(255,255,255,.12); color:#fff; font-size: 26px; font-weight: 900; cursor:pointer; }
    .rpijl:active { transform: scale(.92); background: #ffd23f; color: #3a1450; }
    .rdagtekst { font-size: 26px; font-weight: 900; min-width: 260px; text-align:center; }
    .rdagtekst.ander { color: #ffd23f; }
    .rkop { display:block; width:100%; border:none; background:none; color:inherit; font: inherit; cursor:pointer; padding: 0; }
    /* potje met sterretjes in de kop van elke kolom (ouder 03/12, subtiel) */
    .rkop:not(.klein) { display:flex; align-items:center; gap: 6px; }
    .rkop .rkoptxt { flex: 1; min-width: 0; display:flex; flex-direction:column; align-items:center; line-height: 1.05; }
    .rkop .ravatar { font-size: 46px; line-height: 1; }
    .rkop .rnm { font-size: 28px; font-weight: 900; }
    .rkop .rkal { position:absolute; left: 4px; top: 2px; font-size: 30px; line-height: 1; opacity: .9; }
    .rkop:not(.klein) { position: relative; }
    .rkop .rpot { order: 2; flex: none; width: 80px; opacity: .92; }
    .rkop .rpot .potje { width: 80px; }
    .rkop.klein { font-size: 18px; }
    .rkop.klein small { font-size: 13px; }
    .rweekkop { display:flex; align-items:center; gap: 14px; margin: 10px 0 4px; font-size: 26px; }
    .rweekkop .vakknop { margin-left: 0; }
    .rweekkop .rdagnav { margin-left:auto; display:flex; gap: 8px; }
    .rweekkop .rdagnav button { width: 56px; height: 46px; border-radius: 14px; border: 3px solid rgba(255,255,255,.3); background: rgba(255,255,255,.12); color:#fff; font-size: 22px; font-weight: 900; }
    .rraster.week { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
    .rkol.wk { padding: 8px 4px 10px; border-width: 2px; }
    .rkol.wk.vandaag { border-color: #ffd23f; box-shadow: 0 0 14px 2px rgba(255,210,63,.5); }
    .rstap.klein { grid-template-columns: 26px 1fr; gap: 4px; padding: 5px 5px; border-radius: 12px; margin-bottom: 4px; }
    .rstap.klein .rico { font-size: 20px; }
    .rstap.klein .rico .eico { width: 22px; height: 22px; }
    .rstap.klein .rnaam { font-size: 13px; }
    .rstap.klein .rtijd { grid-column: 2; font-size: 12px; }
    .rplus { display:block; margin: 1px auto; width: 30px; height: 18px; padding: 0; border: none; border-radius: 9px; background: rgba(255,255,255,.14);
      color: rgba(255,255,255,.7); font: inherit; font-size: 16px; font-weight: 900; line-height: 18px; cursor: pointer; -webkit-tap-highlight-color: transparent; }
    .rplus:active { background: #ffd23f; color: #3a1450; transform: scale(1.3); }
    .rinv { display:flex; flex-direction:column; gap: 12px; text-align:left; font-size: 17px; font-weight: 700; }
    .rinv label { display:flex; flex-direction:column; gap: 4px; }
    .rinv select, .rinv input { font: inherit; font-size: 19px; padding: 8px; border-radius: 12px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.3); color:#fff; min-width:0; }
    .rinvrij { display:flex; gap: 8px; align-items:center; }
    .rinvrij .inaam { flex: 1; }
    .rinv .ibig { width: 58px; height: 58px; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(255,255,255,.1); font-size: 32px; padding: 0; color: #fff; }
    .rinv .ibig .eico { width: 40px; height: 40px; }
    .rwanneer { display:flex; gap: 8px; flex-wrap: wrap; }
    .hrij { display:grid; grid-template-columns: 58px 1.2fr 1.2fr 96px 80px 70px 70px auto; gap: 6px; align-items:center; padding: 4px 0; }
    .hrij.kop { font-size: 14px; font-weight: 800; opacity: .8; }
    .hrij input, .hobbyf select, .hobbyf .tijdrij input { font: inherit; font-size: 16px; padding: 6px; border-radius: 10px; border: 2px solid rgba(255,255,255,.25); background: rgba(0,0,0,.25); color:#fff; min-width:0; }
    .hrij .remo { text-align:center; font-size: 22px; }
    .hrij input[type=checkbox] { width: 26px; height: 26px; justify-self: center; }
    .rrij { display:grid; grid-template-columns: 58px minmax(120px, 1.4fr) 118px 118px minmax(150px, 1.2fr) auto; gap: 6px; align-items:center; padding: 4px 0; }
    .rrij input[type=time] { width: 100%; box-sizing: border-box; }
    .rrij input, .rrij select { font: inherit; font-size: 16px; padding: 6px; border-radius: 10px; border: 2px solid rgba(255,255,255,.25); background: rgba(0,0,0,.25); color:#fff; min-width:0; }
    .rrij .remo { text-align:center; font-size: 22px; }
    .rrij .rauto { font-size: 14px; opacity: .8; }
    .rrij .rknop { white-space: nowrap; }
    .slaapdag.nu { background:#ffd23f; color:#3a1450; }
    .slaaptabel { overflow-x:auto; }
    .slaaprij { display:grid; grid-template-columns: 150px repeat(7, minmax(92px, 1fr)) 64px; gap:6px; align-items:center; padding: 6px 0; }
    .slaaprij.kop { font-weight:900; text-align:center; }
    .slaaprij input { font: inherit; font-size:17px; padding: 6px 4px; border-radius: 10px; border: 2px solid rgba(255,255,255,.25); background: rgba(0,0,0,.25); color:#fff; min-width:0; }
    .slaapkind { font-weight:800; font-size:18px; }
    .zoeklijst .sugico { display:inline-block; width:1.3em; text-align:center; }
    .icoonraster { display:grid; grid-template-columns: repeat(auto-fill, minmax(82px, 1fr)); gap:8px; max-height: 62vh; overflow:auto; margin: 12px 0 16px; }
    .icoonraster button { border:none; border-radius:16px; background: rgba(255,255,255,.1); font-size:50px; line-height:1; padding: 12px 0; }
    .icoonraster button.aan { background:#ffd23f; }
    .icoonraster button .eico { width:52px; height:52px; vertical-align:middle; }
    .sterkeuze { display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin-bottom:16px; }
    .sterkeuze button { border:2px solid rgba(255,255,255,.25); background: rgba(255,255,255,.08); border-radius:14px; padding: 8px 8px; font-size:17px; line-height:1.1; min-width:44px; }
    .sterkeuze button.aan { background:#ffd23f; border-color:#ffd23f; transform: scale(1.08); }
    .feedrij.geweigerd { color:#ffb15c; }
    .feedrij.geweigerd .p { color:#ff9f1c; text-decoration: line-through; }
    .feedrij .ok { color:#7dffb5; font-weight:900; }
    .feedkop { display:flex; align-items:center; gap:10px; }
    .feedkop h3 { margin:0 0 8px; }
    .controleknop { margin-left:auto; border:none; border-radius:99px; padding: 8px 16px; font-size:17px; font-weight:900; background: rgba(255,255,255,.14); color:#fff; }
    .controleknop .badge2 { background:#ff9f1c; color:#3a1450; border-radius:99px; padding: 0 8px; margin-left:6px; }
    .ctrlrij { display:flex; align-items:center; gap:10px; padding: 9px 0; border-top: 1px solid rgba(255,255,255,.08); font-size:18px; flex-wrap:wrap; }
    .ctrlrij:first-of-type { border-top:none; }
    .ctrlrij .wat { flex: 1 1 220px; font-weight:800; }
    .ctrlrij .wat small { display:block; opacity:.65; font-weight:600; font-size:14px; }
    .ctrlrij.ok { background: rgba(125,255,181,.07); }
    .ctrlrij.nee { background: rgba(255,159,28,.10); color:#ffb15c; }
    .ctrlrij .ib.groen { background: rgba(51,201,122,.35); }
    .vtabel { overflow-x:auto; padding: 8px 10px; }
    .vrij { display:grid; gap:8px; align-items:center; padding: 6px 0; border-top: 1px solid rgba(255,255,255,.08); }
    .vrij.vkop { border-top:none; font-weight:900; font-size:18px; position:sticky; top:0; }
    .vrij.vkop .vcel { text-align:center; }
    .vsectie { opacity:.7; font-weight:900; margin: 12px 0 2px; }
    .vtaak { display:flex; align-items:center; gap:8px; font-weight:800; font-size:17px; }
    .vtaak small { display:block; font-size:13px; opacity:.7; font-weight:700; }
    .vemo { font-size:26px; }
    .vcel { display:flex; flex-direction:column; align-items:center; gap:3px; border-radius:12px; padding:4px 2px; }
    .vcel.leeg { opacity:.3; font-size:22px; }
    .vcel.ok { background: rgba(51,201,122,.16); }
    .vcel.tc { background: rgba(255,210,63,.14); }
    .vcel.nn { background: rgba(229,57,53,.14); }
    .vcel.ander { opacity:.55; }
    .vinfo { font-size:13px; font-weight:800; opacity:.85; }
    .vknop { display:flex; gap:4px; }
    .vknop .ib { min-width:40px; height:38px; padding:0 6px; }
    .vknop .ib:disabled:not(.aan) { display:none; }
    .vknop .ib.aan:disabled { opacity:1; }
    .vknop .ib.groen.aan { background:#33c97a; }
    .vknop .ib.rood.aan { background:#e53935; }
    .vknop .ib.groen { background: rgba(51,201,122,.35); }
    .vknop .ib.rood { background: rgba(229,57,53,.55); }
    .ctrlrij .ib.rood { background: rgba(229,57,53,.55); }
    .ctrlrij.nn { opacity:.6; }
    .ctrlrij.nn .wat { text-decoration: line-through; }
    .ctrlrij .ib.aan.groen { background:#33c97a; }
    .ctrlrij .ib.aan.oranje { background:#ff9f1c; color:#3a1450; }
    .rij.inactief { opacity:.42; filter: grayscale(.9); }
  `;

  // 😴 Avondschema gezin (ouder 02/12, blad "Avondschema gezin"): per leeftijd [lezen in bed, licht uit] in de week
  // (avond voor een schooldag: zo–do) en in het weekend (vr, za). 18+ = zelfstandig (geen uur). Staat ook in de
  // instellingen (slaapSchema) zodat HA (automation.kindertaken_bedtijd) hetzelfde gebruikt.
  const SLAAP_STANDAARD = {
    4: ['19:10', '19:30', '19:55', '20:15'], 5: ['19:20', '19:40', '20:05', '20:25'], 6: ['19:30', '19:50', '20:15', '20:35'],
    7: ['19:50', '20:00', '20:25', '20:45'], 8: ['19:50', '20:10', '20:35', '20:55'], 9: ['20:00', '20:20', '20:45', '21:05'],
    10: ['20:10', '20:30', '20:55', '21:15'], 11: ['20:20', '20:40', '21:05', '21:25'], 12: ['20:30', '20:50', '21:15', '21:35'],
    13: ['20:45', '21:00', '21:25', '21:50'], 14: ['21:00', '21:15', '21:40', '22:05'], 15: ['21:15', '21:30', '21:55', '22:20'],
    16: ['21:30', '21:45', '22:10', '22:35'], 17: ['21:45', '22:00', '22:25', '22:45'],
  };
  const WEEKEND_AVOND = [5, 6]; // vrijdag- en zaterdagavond (ouder)
  let KIOSK_GEBRUIKER = '';
  let SLAAP_PAD = '/kindertaken/slapen';
  let ROUTINE_PAD = '/kindertaken/routine';
  let TERUG_PAD = '/kindertaken/taakjes';
  let TAAKJES_PAD = '/kindertaken/taakjes';
  let BEDTIJD_SENSOR = 'binary_sensor.ledrand_bedtijd';
  // 🧭 Routine (ouder 02/12): per kind een flow (kolom) per moment. Stap = { id, e, n, tijd, taak?, auto? }; taak = gekoppeld
  // taakje (afvinken = ⭐ zoals in Taakjes), anders een gewone stap (log s 'stap', 0 ⭐). auto: vertrek (d.routine.vertrek),
  // bed / licht (uit het avondschema van 😴 Slapen). enkel = stap enkel als het taakje bestaat en voor dat kind is.
  // d.routines = { kid: { ochtend: [...], naschool: [...], avond: [...] } } (ontbreekt = standaard hieronder);
  // d.routine = { vertrek: '07:45', kiosk: { ochtend, naschool, avond } } (kiosk springt aan, packages/kindertaken_routine.yaml).
  // ouder 02/12: na school en avond samen = één avondroutine (eerst de na-school-stappen, dan de avond)
  const ROUTINE_MOMENTEN = ['ochtend', 'avond'];
  // 💡 lampen per kind (zelfde lijst als automation.kindertaken_licht_uit in packages/kindertaken_bedtijd.yaml):
  // de stap "Licht uit" vinkt het systeem zelf af als ze op dat uur uit zijn (ouder 03/12)
  const KIND_LAMPEN = {};
  // 📅 Hobby's uit de agenda (ouder 02/12): d.agenda = { entiteit: 'calendar.gezin', namen: { kid: 'Juul, …' },
  //   hobbys: [{ id, woord: 'zwemmen', e: '🏊', mee: 'Zwemzak', vertrek: 15 }] }. Afspraak met de naam van een kind in de titel
  //   → stap in de routine van dat kind op het vertrekuur (begin − vertrek min) + 's morgens "🎒 Zwemzak mee" (schooldag).
  //   Kiosk-herinnering: packages/kindertaken_hobby.yaml.
  let AGENDA_STANDAARD = 'calendar.gezin';
  const OUDERS = ['Mama', 'Papa'];
  // ⚙️ Taskorganizer4kids: sensor.kindertaken_config (integratie, attributen kinderen, ouders, lampen, agenda, kiosk_gebruiker,
  // paden, bedtijd_sensor) overschrijft de vaste waarden hierboven. Zonder die sensor blijft alles zoals het was.
  let KT_CFG = null;
  const ktConfig = (h) => {
    const st = h && h.states && h.states['sensor.kindertaken_config'];
    if (!st || st.attributes === KT_CFG) return;
    KT_CFG = st.attributes;
    const a = KT_CFG;
    if (Array.isArray(a.kinderen) && a.kinderen.length) ALLE.splice(0, ALLE.length, ...a.kinderen.map((k) => k.id));
    if (Array.isArray(a.ouders) && a.ouders.length) OUDERS.splice(0, OUDERS.length, ...a.ouders);
    if (a.lampen && typeof a.lampen === 'object') { Object.keys(KIND_LAMPEN).forEach((k) => delete KIND_LAMPEN[k]); Object.assign(KIND_LAMPEN, a.lampen); }
    if (a.agenda) AGENDA_STANDAARD = a.agenda;
    if (a.kiosk_gebruiker !== undefined) KIOSK_GEBRUIKER = a.kiosk_gebruiker || '-';
    if (a.bedtijd_sensor) BEDTIJD_SENSOR = a.bedtijd_sensor;
    const p = a.paden || {};
    if (p.slapen) SLAAP_PAD = p.slapen;
    if (p.routine) ROUTINE_PAD = p.routine;
    if (p.terug) TERUG_PAD = p.terug;
    if (p.taakjes) TAAKJES_PAD = p.taakjes;
  };
  // uur in de titel ("Jules tandarts 16u15" → 16:15; "12u-19u" telt niet)
  const titelUur = (t) => { const m = String(t || '').match(/(^|[^0-9])([01]?\d|2[0-3])u([0-5]\d)?(?![0-9]*\s*-)/i); return m ? `${pad(+m[2])}:${m[3] || '00'}` : ''; };
  // 📅 onduidelijke agenda-items (ouder 02/12): d.agendaRegels = { titel (klein, spaties samen): 'verberg' | [kind-ids] }
  const agendaSleutel = (t) => String(t || '').trim().toLowerCase().replace(/\s+/g, ' ');
  // standaard volgens de titels in de gezinsagenda (ouder 02/12). school = 's morgens "… mee" (schooldag), stil = kiosk zegt niets
  const HOBBY_STANDAARD = () => ([
    { id: 'zwemmen', woord: 'zwemmen', e: '🏊', mee: 'Zwemzak', vertrek: 10 },
    // aan: true = de kleren aantrekken i.p.v. meenemen ("Judopak aan", ouder 03/12)
    { id: 'judo', woord: 'judo', e: '🥋', mee: 'Judopak', vertrek: 10, aan: true },
    { id: 'dans', woord: 'dans', e: '💃', mee: 'Danskleren', vertrek: 10, aan: true },
    { id: 'basic', woord: 'basic', e: '💃', mee: 'Danskleren', vertrek: 10, aan: true },
    { id: 'turnen', woord: 'turnen', e: '🤸', mee: 'Turnkleren', vertrek: 10, aan: true },
    { id: 'chiro', woord: 'chiro', e: '🏕️', mee: 'Chiro-uniform', vertrek: 10, aan: true },
    { id: 'piano', woord: 'piano', e: '🎹', mee: 'Pianoboeken', vertrek: 10 },
    { id: 'cello', woord: 'cello', e: '🎻', mee: 'Cello', vertrek: 10 },
    { id: 'muziek', woord: 'muziek', e: '🎵', mee: '', vertrek: 10 },
    { id: 'woord', woord: 'woord', e: '📝', mee: '', vertrek: 10 },
    { id: 'beeld', woord: 'beeldatelier', e: '🎨', mee: '', vertrek: 10 },
    { id: 'tios', woord: 'tios', e: '🏃', mee: 'Sportzak', vertrek: 10 },
    { id: 'voorwerp', woord: 'voorwerp', e: '🎒', mee: '', vertrek: 0, school: true, stil: true },
    // afspraken (ouder 02/12): in de routine; herinnering zoals de hobby's (ouder 03/12)
    { id: 'tandarts', woord: 'tandarts', e: '🦷', mee: '', vertrek: 10 },
    { id: 'huisarts', woord: 'huisarts', e: '🩺', mee: '', vertrek: 10 },
    { id: 'dokter', woord: 'dokter', e: '🩺', mee: '', vertrek: 10 },
    { id: 'feest', woord: 'feest', e: '🎉', mee: '', vertrek: 10 },
  ]);
  const ROUTINE_TITEL = { ochtend: ['☀️', 'Ochtend'], naschool: ['🎒', 'Na school'], avond: ['🌙', 'Avond'], agenda: ['📅', 'Agenda'] };
  // filters bovenaan 🧭 Routine (ouder 03/12: ook 📅 Agenda = enkel de agenda-items van die dag; standaard in de weekkalender)
  const ROUTINE_FILTERS = ['ochtend', 'avond', 'agenda'];
  const ROUTINE_KIOSK = { weekend: '🏖️ Ochtend zonder school (weekend/vakantie, 1 uur)', ochtend: '☀️ Ochtend (schooldagen)', naschool: '🎒 Na school (schooldagen, avondroutine)', avond: '🌙 Avond (elke dag)' };
  // ochtendTot (ouder 03/12): na de sprong van de ochtend (06:30) blijft de kiosk op 🧭 Routine en het scherm aan tot dit uur
  const ROUTINE_ALG = () => ({ vertrek: '07:45', ochtendTot: '08:30', kiosk: { ochtend: '06:30', weekend: '07:30', naschool: '16:00', avond: '18:00' } });
  // 🔒 vast (ouder 03/12): niet automatisch terugkeren. localStorage kt_vast = { tot: ms (0 = tot je het uitzet), auto }
  const vastNu = () => {
    let v = null; try { v = JSON.parse(localStorage.getItem('kt_vast') || 'null'); } catch (e) { v = null; }
    if (v && v.tot && Date.now() > v.tot) { try { localStorage.removeItem('kt_vast'); } catch (e) { /* */ } return null; }
    return v;
  };
  // 🔓 oudermodus open (ouder 03/12): na een juiste pincode 5 min geen pincode meer (alle tabbladen); ✕/🔒 sluit meteen
  const OUDER_OPEN_MS = 300000;
  const ouderOpen = () => !!window.__ktOuderTot && Date.now() < window.__ktOuderTot;
  const ouderOpenZet = (aan) => { window.__ktOuderTot = aan ? Date.now() + OUDER_OPEN_MS : 0; };
  const vastZet = (v) => { try { if (v) localStorage.setItem('kt_vast', JSON.stringify(v)); else localStorage.removeItem('kt_vast'); } catch (e) { /* */ } };
  const ROUTINE_BASIS = {
    ochtend: [['opstaan', '⏰', 'Opstaan', '06:45'], ['stil', '💤', 'Stil geslapen?', '06:45', 'tmx39frkc34v7', 1], ['aankleden', '👕', 'Aankleden', '06:55', 'aankleden'],
      ['bedop', '🛏️', 'Bed opmaken', '07:00', 'bed'], ['ontbijt', '🥣', 'Ontbijten', '07:05', 'tmx3szjhvf8te'], ['tanden', '🪥', 'Tanden poetsen', '07:25', 'tanden_ochtend'],
      ['boekentas', '🎒', 'Boekentas en brooddoos', '07:35'], ['jas', '👟', 'Schoenen en jas aan', '07:40'], ['vertrek', '🚶', 'Wandelen naar school!', '', null, 0, 'vertrek']],
    naschool: [['vieruurtje', '🍎', 'Vieruurtje', '16:00'], ['boekentas', '🎒', 'Boekentas leeg maken', '16:15', 'boekentas'], ['brooddoos', '🥡', 'Brooddoos in de keuken', '16:15', 'brooddoos_keuken', 1],
      ['huiswerk', '✏️', 'Huiswerk', '16:30', 'huiswerk', 1], ['spelen', '🧸', 'Spelen', '']],
    avond: [['eten', '🍽️', 'Eten', '18:00'], ['bord', '🍲', 'Bord naar de keuken', '18:30', 'bord', 1], ['cello', '🎻', 'Cello oefenen', '18:30', 'cello', 1],
      ['kamer', '🧸', 'Kamer opruimen', '18:45', 'speelgoed', 1], ['pyjama', '🧥', 'Pyjama aandoen', '19:00', 'tmx384qamlz8f'], ['tanden', '🪥', 'Tanden poetsen', '19:00', 'tanden_avond'],
      ['kleren', '👚', 'Kleren klaarleggen voor morgen', '19:10', 'kleren_klaar', 1], ['bed', '📖', 'Lezen in bed', '', null, 0, 'bed'], ['licht', '💡', 'Licht uit', '', null, 0, 'licht']],
  };
  // Bedtijd → kiosk springt naar het tabblad 😴 Slapen van dat kind (ouder 02/12). binary_sensor.ledrand_bedtijd gaat
  // 30 s aan (attribuut kinderen = ids); enkel op de kiosk-gebruiker, waar de kiosk ook is (module laadt op elk dashboard).
  // 💬 melding-dialoog op de kiosk (ouder 03/12): sensor.kindertaken_melding (packages/kindertaken_hobby.yaml) → venster met
  // de tekst en een OK-knop die je 1 s ingedrukt houdt. Enkel gebruiker Kiosk, enkel < 15 min oud, bevestigd = localStorage.
  // 💬 meldingen = [{ key, x (item) of tekst }], oudste eerst. Elke afspraak een eigen kaart met eigen OK (1 s ingedrukt);
  // onder elkaar in piramidevorm: de oudste bovenaan en het grootst, elke volgende kleiner (ouder 03/12)
  const meldingOk = (key) => {
    // bevestigen in HA (sensor.kindertaken_melding.ok, ook voor het wakker houden) + lokaal (meteen weg, ook als HA traag is)
    try { const h = (document.querySelector('home-assistant') || {}).hass; if (h) h.callService('script', 'kindertaken_melding_ok', { key }); } catch (x) { /* */ }
    let ok = []; try { ok = JSON.parse(localStorage.getItem('kt_meldingen_ok') || '[]'); } catch (x) { ok = []; }
    try { localStorage.setItem('kt_meldingen_ok', JSON.stringify(ok.concat([key]).slice(-60))); } catch (x) { /* */ }
  };
  const meldingToon = (lijst) => {
    const keys = lijst.map((m) => m.key).join('|');
    let bg = document.getElementById('kt-melding');
    if (bg && bg.dataset.keys === keys) return;
    if (!lijst.length) { if (bg) bg.remove(); return; }
    const insK = (((document.querySelector('home-assistant') || {}).hass || {}).states || {})['sensor.kindertaken_instellingen'];
    const i = (insK && insK.attributes.instellingen) || {};
    const kidsVan = (wie) => (i.kinderen || []).filter((k) => String(wie || '').split(/,| en /).map((y) => y.trim()).includes(k.naam));
    const kaart = (m, n) => {
      // grootte/dofheid volgen de afstand tot het midden van het scherm (zandloper, zie schaal() hieronder)
      const x = m.x || { titel: m.tekst, wie: '' };
      const sl = String(x.sleutel || '').toLowerCase();
      const hb = sl && ((i.agenda || {}).hobbys || HOBBY_STANDAARD()).find((h) => h.woord && sl.includes(String(h.woord).toLowerCase()));
      const ci = (i.agendaIcoon || {})[sl];
      const icoon = x.e ? x.e : ci && ci !== '?' ? ci : hb ? hb.e : '📅'; // x.e = eigen icoon (bv. 🚿 stap te laat)
      const kids = kidsVan(x.wie);
      const kl = kids[0] && kids[0].kleur;
      const achter = kl ? `linear-gradient(160deg,${mix(kl, 0, 0.15)},${mix(kl, 0, 0.5)})` : 'linear-gradient(160deg,#2b1d6b,#3d2a8c)';
      return `<div class="ktm" data-key="${esc(m.key)}" style="width:100%;margin:0 auto 18px;font-size:26px;scroll-snap-align:center;transform-origin:center;will-change:transform;display:flex;gap:.6em;align-items:flex-start;text-align:left;background:${achter};border:3px solid #4dd9ff;border-radius:1em;padding:.7em .8em;color:#fff;line-height:1.35;box-shadow:0 0 30px rgba(77,217,255,.45);box-sizing:border-box">
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:.5em"><span style="font-size:2.5em;line-height:1">${ico(icoon)}</span>
            <span style="font-size:1.6em;font-weight:900;text-shadow:0 2px 6px rgba(0,0,0,.45);line-height:1.15">${esc(x.titel)}</span></div>
          ${x.wanneer ? `<div style="margin-top:.3em">🕒 <b>${esc(x.wanneer)}</b>${x.tot ? ` tot <b>${esc(x.tot)}</b>` : ''}</div>` : ''}
          ${x.waar ? `<div>📍 ${esc(x.waar)}${x.vermoedelijk ? ' <span style="opacity:.7;font-size:.8em">(vermoedelijk)</span>' : ''}</div>` : ''}
          ${x.mee ? `<div>🎒 ${esc(x.mee)}</div>` : ''}
          ${x.beschrijving ? `<div style="opacity:.85">📝 ${esc(x.beschrijving)}</div>` : ''}
          <button style="position:relative;overflow:hidden;font:inherit;font-size:1.1em;font-weight:900;padding:.35em 1.6em;margin-top:.5em;border-radius:.7em;border:3px solid #fff;background:#2fbf71;color:#fff;cursor:pointer;touch-action:none">
            <span class="vul" style="position:absolute;inset:0;width:0;background:rgba(255,255,255,.45)"></span><span style="position:relative">OK 👍</span></button>
          <span style="font-size:.6em;opacity:.75;margin-left:.6em">1 s ingedrukt</span></div>
        <div style="display:flex;gap:.4em;flex:none">${kids.map((k) => `<div style="display:flex;flex-direction:column;align-items:center">
          <span style="font-size:2.5em;line-height:1">${esc(k.avatar)}</span><b style="font-size:.95em">${esc(k.naam)}</b></div>`).join('')}</div></div>`;
    };
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'kt-melding';
      bg.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(10,6,30,.72);display:flex;align-items:center;justify-content:center;font-family:inherit';
      document.body.appendChild(bg);
    }
    bg.dataset.keys = keys;
    // 🎡 zandloper (ouder 03/12): de kaart in het midden van het scherm is de grootste; erboven/eronder kleiner en doffer
    // naarmate ze verder van het midden staan. Scrollen klikt de volgende kaart naar het midden (scroll-snap).
    // net zelf gescrold (< 20 s): op dezelfde plaats blijven; anders de oudste kaart in het midden
    const oudScroll = bg.querySelector('.ktmrol') && Date.now() - (window.__ktmRol || 0) < 20000 ? bg.querySelector('.ktmrol').scrollTop : null;
    bg.style.alignItems = 'stretch';
    bg.innerHTML = `<div class="ktmrol" style="width:min(88vw,860px);height:100vh;overflow-y:auto;scroll-snap-type:y mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;box-sizing:border-box;padding:50vh 0">${lijst.map(kaart).join('')}</div>`;
    const rol = bg.querySelector('.ktmrol');
    const schaal = () => {
      const mid = window.innerHeight / 2;
      rol.querySelectorAll('.ktm').forEach((el) => {
        const r = el.getBoundingClientRect();
        const d = Math.min(1.6, Math.abs(r.top + r.height / 2 - mid) / (window.innerHeight * 0.42));
        const sc = Math.max(0.5, 1 - d * 0.32);
        el.style.transform = `scale(${sc.toFixed(3)})`;
        el.style.filter = `brightness(${(1 - d * 0.28).toFixed(2)}) saturate(${(1 - d * 0.3).toFixed(2)})`;
        el.style.opacity = Math.max(0.45, 1 - d * 0.35).toFixed(2);
      });
    };
    let raf = 0;
    ['touchstart', 'wheel', 'pointerdown'].forEach((n) => rol.addEventListener(n, () => { window.__ktmRol = Date.now(); }, { passive: true }));
    rol.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; schaal(); }); }, { passive: true });
    const eerste = rol.querySelector('.ktm');
    if (oudScroll != null && lijst.length) rol.scrollTop = oudScroll;
    else if (eerste) rol.scrollTop = eerste.offsetTop - rol.offsetTop + eerste.offsetHeight / 2 - window.innerHeight / 2;
    schaal();
    requestAnimationFrame(() => { if (oudScroll == null && eerste) rol.scrollTop = eerste.offsetTop - rol.offsetTop + eerste.offsetHeight / 2 - window.innerHeight / 2; schaal(); });
    bg.querySelectorAll('.ktm').forEach((el) => {
      const knop = el.querySelector('button');
      const vul = el.querySelector('.vul');
      let tm = null;
      const stop = () => { clearTimeout(tm); tm = null; vul.style.transition = 'none'; vul.style.width = '0'; };
      knop.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        vul.style.transition = 'width 1s linear'; vul.style.width = '100%';
        tm = setTimeout(() => {
          meldingOk(el.dataset.key);
          if (navigator.vibrate) navigator.vibrate(40);
          meldingToon(lijst.filter((m) => m.key !== el.dataset.key));
        }, 1000);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => knop.addEventListener(n, () => { if (tm) stop(); }));
    });
  };
  if (!window.__ktMeldingWacht) {
    window.__ktMeldingWacht = true;
    setInterval(() => {
      const ha = document.querySelector('home-assistant');
      const h = ha && ha.hass;
      ktConfig(h); if (!h || !h.user || (h.user.id !== KIOSK_GEBRUIKER && h.user.name !== KIOSK_GEBRUIKER)) return;
      const m = h.states['sensor.kindertaken_melding'];
      if (!m) return;
      let ok = []; try { ok = JSON.parse(localStorage.getItem('kt_meldingen_ok') || '[]'); } catch (x) { ok = []; }
      ok = ok.concat(Array.isArray(m.attributes.ok) ? m.attributes.ok : []);
      const recent = Array.isArray(m.attributes.recent) ? m.attributes.recent
        : (m.attributes.tekst ? [{ id: m.state, tekst: m.attributes.tekst, lijst: m.attributes.lijst }] : []);
      const open = [];
      // ouder 03/12: blijven tonen tot bevestigd (geen tijdslimiet; de sensor houdt 24 u bij)
      recent.filter((r) => r && r.id).forEach((r) => {
        const items = Array.isArray(r.lijst) && r.lijst.length ? r.lijst : [null];
        items.forEach((x, j) => { const key = `${r.id}#${j}`; if (!ok.includes(key) && !ok.includes(r.id)) open.push(x ? { key, x } : { key, tekst: r.tekst }); });
      });
      if (open.length || document.getElementById('kt-melding')) meldingToon(open);
    }, 2000);
  }
  if (!window.__ktBedtijdWacht) {
    window.__ktBedtijdWacht = true;
    let vorig = null;
    let rvorig = null;
    setInterval(() => {
      const ha = document.querySelector('home-assistant');
      const h = ha && ha.hass;
      ktConfig(h); if (!h || !h.user || (h.user.id !== KIOSK_GEBRUIKER && h.user.name !== KIOSK_GEBRUIKER)) return;
      const st = h.states[BEDTIJD_SENSOR];
      const aan = !!st && st.state === 'on';
      const ga = (pad) => { history.pushState(null, '', pad); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); };
      if (aan && vorig === false && location.pathname !== SLAAP_PAD) {
        // naar het tabblad 😴 Slapen; na 3 min zonder aanraking terug naar waar de kiosk was
        const t0 = window.__ktTerug;
        window.__ktTerug = { pad: t0 && t0.doel === location.pathname ? t0.pad : location.pathname, tot: Date.now() + 180000, doel: SLAAP_PAD };
        ga(SLAAP_PAD);
      }
      // 🧭 begin van een routine-moment (binary_sensor.kindertaken_routine, 30 s aan) → tabblad Routine; terug naar de
      // vorige pagina na 60 min, of 10 min na de laatste aanraking (aanraken verlengt hier, zie pointerdown)
      const rs = h.states['binary_sensor.kindertaken_routine'];
      const raan = !!rs && rs.state === 'on';
      if (raan && rvorig === false && location.pathname !== SLAAP_PAD) {
        // 📹 bus van Nora (ouder 03/12, routine.straatcam std 07:30): naar de Cockpit (straatcamera groot, 10 min live), 🔒 vast weg
        if (rs.attributes.moment === 'cockpit') {
          const vs0 = vastNu();
          if (!vs0 || vs0.auto) vastZet(null);
          window.__ktTerug = null;
          if (!vs0 || vs0.auto) ga(TERUG_PAD);
        }
        // ☀️ ochtend (ouder 03/12): 🔒 vast tot ochtendTot (std 08:30), dan terug; anders 60 min / 10 min na aanraken
        else if (rs.attributes.moment === 'ochtend') {
          const i = ((h.states['sensor.kindertaken_instellingen'] || {}).attributes || {}).instellingen || {};
          // weekend: tot = het uur uit het event (kiosk.weekend + 60 min), anders routine.ochtendTot
          const [hh, mm] = String(rs.attributes.tot || (i.routine || {}).ochtendTot || '08:30').split(':').map(Number);
          const tot = new Date(); tot.setHours(hh || 8, mm || 0, 0, 0);
          if (tot > Date.now()) {
            vastZet({ tot: tot.getTime(), auto: true });
            window.__ktTerug = { pad: location.pathname === ROUTINE_PAD ? TERUG_PAD : location.pathname, tot: tot.getTime(), doel: ROUTINE_PAD };
          }
        } else if (location.pathname !== ROUTINE_PAD) window.__ktTerug = { pad: location.pathname, tot: Date.now() + 3600000, doel: ROUTINE_PAD, rek: true };
        if (rs.attributes.moment !== 'cockpit' && location.pathname !== ROUTINE_PAD) ga(ROUTINE_PAD);
      }
      const t = window.__ktTerug;
      const vs = vastNu();
      if (t && Date.now() > t.tot && vs && !vs.auto) t.tot = Date.now() + 60000; // 🔒 met de hand vast: niet terugkeren
      if (t && Date.now() > t.tot) {
        window.__ktTerug = null;
        if (location.pathname === (t.doel || SLAAP_PAD)) ga(t.pad);
      }
      vorig = aan;
      rvorig = raan;
    }, 2000);
    // aanraking na de sprong = de kiosk wordt gebruikt → niet meer terugspringen
    window.addEventListener('pointerdown', () => {
      const t = window.__ktTerug;
      if (t && t.rek) t.tot = Math.max(t.tot, Date.now() + 600000);
      else window.__ktTerug = null;
    }, { capture: true, passive: true });
  }

  class KindertakenCard extends HTMLElement {
    setConfig(config) { this._c = config || {}; }
    getCardSize() { return 12; }

    connectedCallback() {
      this._actief = Date.now();
      clearInterval(this._klok);
      this._klok = setInterval(() => this._elkeTik(), 15000);
      clearInterval(this._aftelKlok);
      this._aftelKlok = setInterval(() => this._aftelTik(), 1000);
      if (!this._actiefFn) this._actiefFn = () => this._actiefNu();
      if (!this._ouderFn) { this._ouderFn = () => this._ouderVraag(); window.addEventListener('kt-ouder', this._ouderFn); }
      setTimeout(() => this._ouderVraag(), 300);
      ACTIEF_EVENTS.forEach((n) => window.addEventListener(n, this._actiefFn, { capture: true, passive: true }));
    }
    disconnectedCallback() {
      clearInterval(this._klok); clearInterval(this._aftelKlok);
      if (this._actiefFn) ACTIEF_EVENTS.forEach((n) => window.removeEventListener(n, this._actiefFn, true));
    }

    // elke aanraking, scroll of toets ergens op de pagina = actief → aftellen opnieuw van voor af aan (ouder 30/11)
    _actiefNu() {
      this._actief = Date.now();
      const ring = this._root && this._root.querySelector('.stilring .voor');
      if (ring) { ring.style.transition = 'none'; ring.style.strokeDashoffset = '0'; void ring.getBoundingClientRect(); ring.style.transition = ''; }
    }

    // gevraagd vanop het tabblad 😴 Slapen (pincode al gegeven): oudermodus, tabblad Slapen
    _ouderVraag() {
      const o = window.__ktOuder;
      if (!o || Date.now() - o.ts > 30000 || !this._hass || !this.isConnected || (this._c && this._c.scherm)) return;
      window.__ktOuder = null;
      this._actief = Date.now();
      // ✕ sluiten = terug naar het tabblad waar je de oudermodus opende (ouder 03/12: vanuit 🧭 Routine terug naar Routine)
      this._ouderTerug = o.terug || null;
      this._scherm = { naam: 'ouder', tab: o.tab || 'vandaag' };
      this._sleutel = null;
      this._render();
    }

    set hass(hass) {
      ktConfig(hass);
      this._hass = hass;
      if (!this._root) this._bouw();
      if (window.__ktOuder) setTimeout(() => this._ouderVraag(), 0);
      const d = this._data();
      Geluid.aan = !d || d.geluid !== false;
      if (d) this._agendaLaad(d);
      if (this._sleutelNu(d) === this._sleutel) return;
      // tijdens het invullen van een formulier in de oudermodus niet hertekenen
      if (this._scherm.naam === 'ouder' && this._formulierOpen()) return;
      this._render();
    }

    _sleutelNu(d) {
      const bt = this._hass && this._hass.states[BEDTIJD_SENSOR];
      const slaap = (this._c && this._c.scherm === 'slapen') || (this._scherm && this._scherm.weergave === 'slapen')
        ? `${new Date().getHours() * 60 + new Date().getMinutes()}${bt ? bt.state + (bt.attributes.kinderen || []).join() : ''}` : '';
      const rout = this._c && this._c.scherm === 'routine' ? `${new Date().getHours() * 60 + new Date().getMinutes()}${this._rKeuze ? this._rKeuze.m : ''}|${this._routineDag ? this._routineDag() : 0}|${this._rWeek ? this._rWeek.kid : ''}|${Object.values(KIND_LAMPEN).flat().map((e) => (this._hass && this._hass.states[e] ? this._hass.states[e].state : '-')).join(',')}` : '';
      return [d ? 'v' + d.versie : 'x' + this._hassStatus(), dagKey(new Date()), this._tijdSleutel(d), JSON.stringify(this._scherm), slaap, rout, ouderOpen() ? 'o' : '', ((this._hass && this._hass.states['automation.kindertaken_agenda_vernieuwen']) || { attributes: {} }).attributes.last_triggered || ''].join('|');
    }

    // telt hoeveel tijdsgrenzen van vandaag al voorbij zijn (begin/einde dagmoment, begin pinken, klaar-tegen-uur):
    // verandert het getal, dan opnieuw tekenen (taakjes van het volgende moment, pinken, "te laat")
    _tijdSleutel(d) {
      if (!d) return '';
      const nu = new Date();
      const n = nu.getHours() * 60 + nu.getMinutes();
      const grenzen = [];
      Object.values(d.momenten || {}).forEach((w) => { if (Array.isArray(w)) grenzen.push(minuten(w[0]), minuten(w[1])); });
      (d.taken || []).forEach((t) => {
        const dl = this._deadline(t, nu);
        if (!dl || dagKey(dl) !== dagKey(nu)) return;
        const m = dl.getHours() * 60 + dl.getMinutes();
        grenzen.push(m);
        if (t.pinken !== false) grenzen.push(m - this._pinkMin(t));
      });
      return grenzen.filter((g) => g <= n).length;
    }

    _hassStatus() {
      const st = this._hass && this._hass.states[SENSOR];
      return st ? st.state : 'geen';
    }

    _bouw() {
      this._scherm = { naam: 'overzicht' };
      this._root = this.attachShadow({ mode: 'open' });
      let hemel = '';
      for (let i = 0; i < 40; i++) {
        hemel += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;animation-delay:-${(Math.random() * 3).toFixed(1)}s;transform:scale(${(0.5 + Math.random()).toFixed(2)})"></i>`;
      }
      this._root.innerHTML = `<style>${STIJL}</style><div class="hemel">${hemel}</div><div class="main"></div><div class="laag"></div>`;
      this._main = this._root.querySelector('.main');
      this._laag = this._root.querySelector('.laag');
      this._root.addEventListener('click', (e) => this._klik(e));
      this._root.addEventListener('change', (e) => this._wissel(e));
      this._root.addEventListener('pointerdown', (e) => { this._actief = Date.now(); this._nnkStart(e); });
      this._root.addEventListener('input', () => this._actiefNu());
      ['pointerup', 'pointercancel'].forEach((n) => this._root.addEventListener(n, () => this._nnkStop(), true));
      // loslaten buiten het knopje (pointerleave bubbelt niet: enkel die van het knopje zelf telt) of te ver schuiven = stoppen
      this._root.addEventListener('pointerleave', (e) => { if (this._nnk && e.target === this._nnk.knop) this._nnkStop(); }, true);
      this._root.addEventListener('pointermove', (e) => {
        const n = this._nnk;
        if (n && n.x != null && Math.hypot(e.clientX - n.x, e.clientY - n.y) > 25) this._nnkStop();
      }, true);
      // 📅 agenda-strook: slepen naar een kind, ✕ 2 s = verbergen
      this._root.addEventListener('pointerdown', (e) => this._chipStart(e), true);
      this._root.addEventListener('pointermove', (e) => this._chipMove(e), true);
      this._root.addEventListener('pointerup', (e) => this._chipStop(e, true), true);
      this._root.addEventListener('pointercancel', (e) => this._chipStop(e, false), true);
      this._root.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.nnk, .aanwezig, .tegel, .toerij button')) e.preventDefault(); });
    }

    // ---------- gegevens ----------
    _data() {
      const S = (this._hass && this._hass.states) || {};
      const obj = (x) => (x && typeof x === 'object' ? x : null);
      const at = (id, a) => obj(S[id] && S[id].attributes && S[id].attributes[a]);
      const hoofd = at(SENSOR, 'stand');
      const inst = at(SENSOR_INST, 'instellingen');
      const oud = at(SENSOR, 'gegevens');
      let srv = null;
      if (hoofd && inst) {
        const delen = { inst, hoofd };
        const refs = [hoofd, inst];
        (inst.kinderen || []).forEach((k) => {
          const g = at(SENSOR_KIND + k.id, 'stand');
          if (g && (+g.versie || 0) > 0) { delen['k:' + k.id] = g; refs.push(g); }
          const ps = S[SENSOR_PUNTEN + k.id];
          const pa = (ps && ps.attributes) || {};
          if (ps && ps.state !== '' && !isNaN(+ps.state) && (+pa.versie || 0) > 0) {
            delen['p:' + k.id] = { versie: +pa.versie, punten: +ps.state, totaal: +pa.totaal || 0, wens: pa.wens == null ? null : pa.wens, weg: pa.weg === true };
            refs.push(ps);
          } else if (ps) { delen['_leeg:' + k.id] = true; refs.push(ps); }  // sensor bestaat maar is leeg
        });
        if (!this._srvRefs || refs.length !== this._srvRefs.length || refs.some((x, i) => x !== this._srvRefs[i])) {
          this._srvRefs = refs; this._srvDelen = delen; this._srvSamen = voegSamen(delen);
        }
        srv = this._srvSamen;
      } else if (oud) { srv = oud; this._srvDelen = null; }  // oud formaat (één pakket), wordt bij de eerste wijziging gesplitst opgeslagen
      if (this._lokaal) {
        const lv = this._lokaal._v || {}; const sv = (srv && srv._v) || {};
        if (!srv || !srv._v || Object.keys(lv).some((k) => (sv[k] || 0) < lv[k])) {
          if (Date.now() - this._lokaalTs < 20000) return this._lokaal;
          this._toast('⚠️ Niet opgeslagen, probeer opnieuw');
        }
        this._lokaal = null;
      }
      if (!srv) return null;
      if (this._srvRef !== srv || this._cfgRef !== KT_CFG) {
        this._srvRef = srv; this._cfgRef = KT_CFG;
        this._srvKopie = this._normaliseer(kloon(srv));
        if (ktKinderenGelijk(this._srvKopie)) {
          // eenmalig opslaan (sleutel = gewenste kinderen), daarna staat het zo op de server
          const sl = this._srvKopie.kinderen.map((k) => k.id + ':' + k.naam).join(',');
          if (this._cfgSync !== sl) { this._cfgSync = sl; setTimeout(() => this._wijzig(() => {}), 0); }
        }
      }
      return this._srvKopie;
    }

    _normaliseer(d) {
      d.kinderen = Array.isArray(d.kinderen) ? d.kinderen : [];
      d.taken = Array.isArray(d.taken) ? d.taken : [];
      d.log = Array.isArray(d.log) ? d.log : [];
      d.kinderen.forEach((k) => { k.punten = +k.punten || 0; k.totaal = +k.totaal || 0; });
      d.taken.forEach((t) => {
        t.kinderen = Array.isArray(t.kinderen) ? t.kinderen : [];
        t.punten = +t.punten || 1;
        if (!t.moment) t.moment = MOMENT_VOORBEELD[t.id] || 'dag';
      });
      if (!Array.isArray(d.winkel)) d.winkel = WINKEL_STANDAARD();
      if (!d.momenten || typeof d.momenten !== 'object') d.momenten = MOMENTEN_STANDAARD();
      if (!Array.isArray(d.herinneringen)) d.herinneringen = HERINNERINGEN_STANDAARD();
      if (!Array.isArray(d.straffen)) d.straffen = STRAF_STANDAARD();
      if (d.potGrootte == null || isNaN(+d.potGrootte)) d.potGrootte = 100;
      return d;
    }

    _wijzig(fn) {
      const huidig = this._data();
      const basis = huidig || STANDAARD();
      const d = kloon(basis);
      fn(d);
      const grens = Date.now() / 1000 - DAGEN_BEWAREN * 86400;
      d.log = d.log.filter((e) => e.ts >= grens || e.st === 'wacht').slice(-800);
      // elk deel vergelijken met wat er op de server staat; enkel wat verschilt opslaan (ook overzetten gaat zo vanzelf)
      const S = this._hass.states || {};
      const ids = (d.kinderen || []).map((k) => k.id);
      const eigenP = new Set(ids.filter((id) => S[SENSOR_PUNTEN + id]));
      const eigenK = new Set(ids.filter((id) => S[SENSOR_KIND + id]));
      // puntensensor leeg en nergens anders een telling: niet vanaf 0 verder tellen
      const kwijt = (basis._kwijt || []).filter((id) => {
        const a = (basis.kinderen || []).find((k) => k.id === id); const b = (d.kinderen || []).find((k) => k.id === id);
        return a && b && stabiel(puntDeel(a, 0)) !== stabiel(puntDeel(b, 0));
      });
      if (kwijt.length) {
        this._toast(`⚠️ De punten van ${kwijt.map((id) => (d.kinderen.find((k) => k.id === id) || {}).naam || id).join(', ')} zijn onbekend: vraag mama of papa`);
        return basis;
      }
      const srvDelen = this._srvDelen || {};
      d._v = Object.assign({}, basis._v || {});
      const na = splits(d, eigenP, eigenK, srvDelen.hoofd);
      const delen = Object.keys(na).filter((k) => !srvDelen[k] || zonderVersie(srvDelen[k]) !== zonderVersie(na[k]));
      if (!delen.length) return d;
      delen.forEach((k) => { d._v[k] = Math.max(d._v[k] || 0, (srvDelen[k] && +srvDelen[k].versie) || 0) + 1; na[k].versie = d._v[k]; });
      d.versie = somV(d._v);
      this._lokaal = d;
      this._lokaalTs = Date.now();
      const fout = () => {
        this._lokaal = null;
        this._toast('⚠️ Niet opgeslagen');
        this._sleutel = null;
        this._render();
      };
      // eerst punten en geschiedenis, dan pas het hoofdobject (dat hun gegevens dan niet meer bevat)
      delen.filter((k) => k.startsWith('p:')).forEach((k) => this._hass.callService('script', 'kindertaken_punten_opslaan', { kind: k.slice(2), stand: na[k] }).catch(fout));
      delen.filter((k) => k.startsWith('k:')).forEach((k) => this._hass.callService('script', 'kindertaken_kind_opslaan', { kind: k.slice(2), stand: na[k] }).catch(fout));
      if (delen.includes('inst')) this._hass.callService('script', 'kindertaken_instellingen_opslaan', { instellingen: na.inst }).catch(fout);
      if (delen.includes('hoofd')) this._hass.callService('script', 'kindertaken_opslaan', { stand: na.hoofd }).catch(fout);
      return d;
    }

    // ---------- dagmomenten ----------
    // puur = enkel het eigen venster. Anders blijft 'na school' 'nu' tot het einde van de avond
    // (wat na school niet gebeurde, mag nog 's avonds; ouder 01/12)
    _momentStatus(d, moment, datum, puur) {
      if (!moment || moment === 'dag') return 'nu';
      const w = (d.momenten || {})[moment];
      if (!w) return 'nu';
      const n = datum.getHours() * 60 + datum.getMinutes();
      let einde = minuten(w[1]);
      const av = (d.momenten || {}).avond;
      if (!puur && moment === 'naschool' && av) einde = Math.max(einde, minuten(av[1]));
      if (n < minuten(w[0])) return 'straks';
      if (n >= einde) return 'voorbij';
      return 'nu';
    }

    _huidigMoment(d, datum) {
      return ['ochtend', 'naschool', 'avond'].find((m) => this._momentStatus(d, m, datum, true) === 'nu') || null;
    }

    // vaste taakjes: wat nu moet, wat al gedaan is en wat straks komt
    _verdeel(d, kid, datum) {
      const lijst = this._lijst(d, kid, datum);
      const ms = (t) => this._momentStatus(d, t.moment, datum);
      const toon = ([t, s]) => ms(t) === 'nu' || (ms(t) === 'voorbij' && s.klaar);
      const nuVast = lijst.vast.filter(toon);
      return {
        lijst,
        nuVast,
        nuOpen: nuVast.filter(([t, s]) => ms(t) === 'nu' && !s.klaar).length,
        nuTotaal: nuVast.filter(([t]) => ms(t) === 'nu').length,
        straks: lijst.vast.filter(([t]) => ms(t) === 'straks'),
        keuze: lijst.keuze.filter(toon),
        dagKlaar: lijst.vast.filter(([, s]) => s.klaar).length,
        dagTotaal: lijst.vast.length,
      };
    }

    // ---------- beurtrol ----------
    // beurten voor alle gedeelde taakjes samen verdelen: per taakje wie het de laatste 14 dagen het minst deed, bij gelijkstand
    // wie vandaag nog de minste beurten kreeg, dan wie het langst geleden deed (zo krijgt iedereen ongeveer evenveel)
    _beurtKaart(d, datum) {
      const sleutel = `${d.versie}|${dagKey(datum)}`;
      if (this._beurtCache && this._beurtCache.sleutel === sleutel) return this._beurtCache.kaart;
      const grens = datum.getTime() / 1000 - 14 * 86400;
      const toegewezen = {};
      const kaart = {};
      d.taken.filter((t) => actief(t) && t.gedeeld && !manueel(t) && gepland(t, datum))
        .sort((a, b) => a.kinderen.length - b.kinderen.length || String(a.id).localeCompare(String(b.id)))
        .forEach((t) => {
          const kids = d.kinderen.filter((k) => t.kinderen.includes(k.id) && !k.weg);
          if (!kids.length) return;
          const regels = d.log.filter((e) => e.s === 'taak' && e.t === t.id);
          const score = kids.map((k, i) => {
            const mijn = regels.filter((e) => e.k === k.id);
            return { id: k.id, n: mijn.filter((e) => e.ts >= grens).length, b: toegewezen[k.id] || 0, laatst: mijn.reduce((m, e) => Math.max(m, e.ts), 0), i };
          }).sort((a, b) => a.n - b.n || a.b - b.b || a.laatst - b.laatst || a.i - b.i);
          kaart[t.id] = score[0].id;
          toegewezen[score[0].id] = (toegewezen[score[0].id] || 0) + 1;
        });
      this._beurtCache = { sleutel, kaart };
      return kaart;
    }

    _beurt(d, t, datum) { return t.gedeeld ? (this._beurtKaart(d, datum)[t.id] || null) : null; }

    // open gedeelde taakjes van vandaag waarvoor dit kind aan de beurt is
    _beurten(d, kid, nu) {
      const l = this._lijst(d, kid, nu);
      return l.vast.concat(l.keuze).filter(([t, st]) => t.gedeeld && !st.klaar && !st.weg && !st.wacht
        && this._momentStatus(d, t.moment, nu) === 'nu' && this._beurt(d, t, nu) === kid).length;
    }

    // ---------- klaar tegen ----------
    _pinkMin(t) { return t.pinkMin == null || t.pinkMin === '' ? 30 : Math.max(0, +t.pinkMin || 0); }

    // uur waarop het taakje klaar moet zijn in de periode van `datum` (wekelijks: op t.tegenDag van die week)
    _deadline(t, datum) {
      if (!t.tegen) return null;
      // 🏖️ geen school (ouder 03/12): taakje gekoppeld aan een ochtendstap met weekend-uren → dat weekend-uur, of geen deadline
      const d0 = this._data();
      if (d0 && t.herhaling !== 'wekelijks' && !this._schooldag(d0, new Date(datum))) {
        let gekoppeld = false; let w = '';
        Object.values(d0.routines || {}).forEach((rk) => (Array.isArray(rk.ochtend) && this._heeftWeekend(rk.ochtend) ? rk.ochtend : [])
          .forEach((st) => { if (st.taak === t.id) { gekoppeld = true; if (st.tijdW && st.tijdW > w) w = st.tijdW; } }));
        if (gekoppeld) {
          if (!w) return null;
          const [hw, mw] = w.split(':').map(Number);
          const xw = new Date(datum); xw.setHours(hw || 0, mw || 0, 0, 0);
          return xw;
        }
      }
      const [h, m] = String(t.tegen).split(':').map(Number);
      const x = new Date(datum);
      if (t.herhaling === 'wekelijks') x.setDate(x.getDate() - ((x.getDay() + 6) % 7) + (((+t.tegenDag || 0) + 6) % 7));
      x.setHours(h || 0, m || 0, 0, 0);
      return x;
    }

    // { tekst: '07:45' of 'di 19:30', staat: later|pinkt|laat|ok, dl }
    _tijdInfo(t, st, nu) {
      const dl = this._deadline(t, nu);
      if (!dl) return null;
      const tekst = (dagKey(dl) !== dagKey(nu) ? DAGKORT[dl.getDay()] + ' ' : '') + t.tegen;
      if (st.klaar || st.weg) return { tekst, staat: 'ok', dl };
      const over = (dl - nu) / 60000;
      if (over <= 0) return { tekst, staat: 'laat', dl };
      if (t.pinken !== false && over <= this._pinkMin(t)) return { tekst, staat: 'pinkt', dl };
      return { tekst, staat: 'later', dl };
    }

    // dringendste open taakje van een kind dat nu zichtbaar is: te laat of aan het pinken
    _dringend(d, kid, nu) {
      const l = this._lijst(d, kid, nu);
      let best = null;
      l.vast.concat(l.keuze).forEach(([t, st]) => {
        if (this._momentStatus(d, t.moment, nu) !== 'nu') return;
        const ti = this._tijdInfo(t, st, nu);
        if (!ti || (ti.staat !== 'pinkt' && ti.staat !== 'laat')) return;
        if (!best || ti.dl < best.ti.dl) best = { t, ti };
      });
      return best;
    }

    // ---------- winkeltje ----------
    _winkelVoor(d, kid) { return (d.winkel || []).filter((w) => actief(w) && voorKind(w, kid)).sort((a, b) => a.prijs - b.prijs); }

    // grote potje (rest) + kleine volle potjes ernaast
    _potjes(d, k, punten, sleutel) {
      const max = this._potMax(d, k, punten);
      const p = Math.max(0, punten);
      const vast = +d.potGrootte > 0;
      const vol = vast ? Math.floor(p / max) : 0;
      const rest = vast ? (p - vol * max) / max : p / max;
      // aantal sterretjes in het midden van het (grote) potje (ouder 30/11)
      if (!vol) return potje(k, rest, sleutel, punten);
      const klein = Array.from({ length: Math.min(vol, 3) }, (_, i) => potje(k, 1, `${sleutel}v${i}`)).join('');
      return `<div class="potrij" data-vol="${vol}">${potje(k, rest, sleutel, punten)}<div class="kleinepotjes">${klein}${vol > 3 ? `<b>×${vol}</b>` : ''}</div></div>`;
    }

    // aantal ⭐ waarbij het potje vol is: instelling potGrootte, 0 = tot het spaardoel
    _potMax(d, k, punten) {
      const g = +d.potGrootte;
      return g > 0 ? g : (this._doel(d, k, punten).prijs || 1);
    }

    // spaardoel: eigen keuze (🎯), anders de goedkoopste beloning die nog niet betaalbaar is
    _doel(d, k, punten) {
      const lijst = this._winkelVoor(d, k.id);
      const p = punten == null ? k.punten : punten;
      const wens = k.wens && lijst.find((w) => w.id === k.wens);
      if (wens) return { w: wens, prijs: wens.prijs, eigen: true };
      const volgende = lijst.find((w) => w.prijs > p) || lijst[lijst.length - 1];
      return volgende ? { w: volgende, prijs: volgende.prijs, eigen: false } : { w: null, prijs: 50, eigen: false };
    }

    _wachtend(d, kid) { return d.log.filter((e) => e.s === 'aankoop' && e.st === 'wacht' && (!kid || e.k === kid)); }

    // ---------- tellen ----------
    _status(d, t, kid, datum) {
      const toeN = manueel(t) ? d.log.filter((e) => e.s === 'toewijzing' && e.t === t.id && e.k === kid && dagKey(new Date(e.ts * 1000)) === dagKey(datum)).length : 0;
      // "Iets anders" (vrij): onbeperkt (ouder 02/12: max 5 was nutteloos)
      const max = t.vrij ? 9999 : t.herhaling === 'eenmalig' ? 1 : Math.max(1, +t.max || 1, toeN);
      let eigen; let alle; let laatste = null; let door = null;
      if (t.herhaling === 'eenmalig') {
        const kl = t.klaar || {};
        eigen = kl[kid] ? 1 : 0;
        alle = Object.keys(kl).length;
        laatste = kl[kid] ? d.log.find((e) => e.i === kl[kid]) || null : null;
        if (!eigen && alle) door = Object.keys(kl)[0];
      } else {
        const p = periode(t, datum);
        const lijst = d.log.filter((e) => e.s === 'taak' && e.t === t.id && periode(t, new Date(e.ts * 1000)) === p);
        const mijn = lijst.filter((e) => e.k === kid);
        eigen = mijn.length;
        alle = lijst.length;
        laatste = mijn.length ? mijn[mijn.length - 1] : null;
        const ander = lijst.filter((e) => e.k !== kid);
        if (ander.length) door = ander[ander.length - 1].k;
      }
      const klaar = eigen >= max;
      const weg = !klaar && !!t.gedeeld && !manueel(t) && alle >= max;
      // minstens t.tussen dagen sinds de vorige keer (vóór vandaag; vandaag zelf telt via max)
      let wacht = 0;
      if (+t.tussen > 0 && !klaar && !weg && !manueel(t)) {
        const vandaag = new Date(datum); vandaag.setHours(0, 0, 0, 0);
        const vorige = d.log.filter((e) => e.s === 'taak' && e.t === t.id && (t.gedeeld || e.k === kid) && e.ts * 1000 < vandaag.getTime())
          .reduce((m, e) => Math.max(m, e.ts), 0);
        if (vorige) {
          const dv = new Date(vorige * 1000); dv.setHours(0, 0, 0, 0);
          const verschil = Math.round((vandaag - dv) / 86400000);
          if (verschil < +t.tussen) wacht = +t.tussen - verschil;
        }
      }
      // ✕ vandaag niet nodig (rood kruisje 1 s ingedrukt): telt als klaar voor die dag, gedeeld = voor iedereen
      if (!klaar && t.herhaling !== 'eenmalig') {
        const dk = dagKey(datum);
        const nn = d.log.filter((e) => e.s === 'nietnodig' && e.t === t.id && (t.gedeeld || e.k === kid || e.k == null) && dagKey(new Date(e.ts * 1000)) === dk).pop();
        if (nn) return { eigen, max, klaar: true, nietNodig: true, weg: false, door: nn.k !== kid ? nn.k : null, laatste: nn, wacht: 0 };
      }
      return { eigen, max, klaar, weg, door, laatste, wacht };
    }

    // taakjes van een kind voor een dag: { vast: [[t, st]], keuze: [[t, st]] }
    _lijst(d, kid, datum) {
      const vandaag = dagKey(datum);
      const uit = { vast: [], keuze: [] };
      d.taken.forEach((t) => {
        if (!actief(t)) return;
        if (manueel(t)) {
          // 👪 manuele toewijzing: enkel als een ouder het dit kind vandaag gaf (of als het al gedaan is), ook buiten "Voor wie"
          // en op een dag die niet gepland is; bij de extra klusjes, vooraan
          const st = this._status(d, t, kid, datum);
          if (st.nietNodig || (!this._toegewezen(d, t.id, kid, datum) && !st.eigen)) return;
          st.opdracht = true;
          uit.keuze.push([t, st]);
          return;
        }
        if (!t.kinderen.includes(kid) || !gepland(t, datum)) return;
        const st = this._status(d, t, kid, datum);
        if (t.herhaling === 'eenmalig' && (st.klaar || st.weg)) {
          // één keer gedaan: enkel nog vandaag tonen
          const e = st.laatste || (t.klaar && d.log.find((x) => x.i === Object.values(t.klaar)[0]));
          if (!e || dagKey(new Date(e.ts * 1000)) !== vandaag) return;
        }
        if (st.wacht && t.soort !== 'keuze' && !st.eigen) return;
        // ✕ vandaag niet nodig: niet uitgevoerd, dus gewoon uit de lijst van het kind (startscherm toont ze apart)
        if (st.nietNodig) return;
        (t.soort === 'keuze' ? uit.keuze : uit.vast).push([t, st]);
      });
      return uit;
    }

    // 📌 toewijzing door een ouder voor die dag (log s: toewijzing, bij het kind)
    _toegewezen(d, tid, kid, datum, slot) {
      const dk = dagKey(datum);
      return d.log.find((e) => e.s === 'toewijzing' && e.t === tid && e.k === kid && dagKey(new Date(e.ts * 1000)) === dk
        && (slot == null || (+e.n || 0) === slot)) || null;
    }

    // ⧉ exemplaren van een manueel taakje vandaag (ouder 01/12): 1 + aantal "extra" (log s: extra, zonder kind → hoofdobject).
    // toe[slot] = kinderen die dat exemplaar kregen; klaar[slot] = kinderen die het deden: het n-de afgevinkte keer van een kind
    // vult zijn n-de toegewezen exemplaar (wat overschiet telt bij exemplaar 0)
    _toeSlots(d, t, nu) {
      const dk = dagKey(nu);
      const vandaag = d.log.filter((e) => e.t === t.id && dagKey(new Date(e.ts * 1000)) === dk);
      const extra = vandaag.filter((e) => e.s === 'extra').sort((a, b) => (+a.n || 0) - (+b.n || 0));
      const slots = [0].concat(extra.map((e) => +e.n || 0));
      const toe = {}; const klaar = {};
      slots.forEach((n) => { toe[n] = []; klaar[n] = new Set(); });
      vandaag.filter((e) => e.s === 'toewijzing').forEach((e) => { const n = +e.n || 0; (toe[n] || (toe[n] = [])).push(e.k); });
      d.kinderen.forEach((k) => {
        let gedaan = vandaag.filter((e) => e.s === 'taak' && e.k === k.id).length;
        Object.keys(toe).map(Number).sort((a, b) => a - b).forEach((n) => { if (gedaan > 0 && toe[n].includes(k.id)) { (klaar[n] || (klaar[n] = new Set())).add(k.id); gedaan--; } });
        if (gedaan > 0) (klaar[0] || (klaar[0] = new Set())).add(k.id);
      });
      return { slots, extra, toe, klaar };
    }

    _vastVoortgang(d, kid, datum) {
      const v = this._lijst(d, kid, datum).vast;
      return { klaar: v.filter(([, s]) => s.klaar).length, totaal: v.length };
    }

    // dagen op rij dat alle vaste taakjes gedaan zijn (vandaag telt mee als het al klaar is)
    _reeks(d, kid) {
      let n = 0;
      for (let i = 0; i < DAGEN_BEWAREN; i++) {
        const dag = new Date(); dag.setHours(12, 0, 0, 0); dag.setDate(dag.getDate() - i);
        const vast = d.taken.filter((t) => actief(t) && !(+t.tussen > 0) && t.soort !== 'keuze' && t.kinderen.includes(kid) && ['dagelijks', 'dagen'].includes(t.herhaling) && gepland(t, dag) && bestond(t, dag));
        if (!vast.length) continue;
        const alles = vast.every((t) => this._status(d, t, kid, dag).klaar);
        if (alles) n++;
        else if (i > 0) break;
      }
      return n;
    }

    // ---------- tekenen ----------
    _render() {
      const d = this._data();
      const s = this._scherm;
      this._sleutel = this._sleutelNu(d);
      if (!d && !KT_CFG) {
        // ⚙️ Taskorganizer4kids: zonder sensor.kindertaken_config niet starten (anders voorbeeldkinderen i.p.v. de eigen)
        this._main.innerHTML = `<div class="kop"><div class="titel">⭐ Taakjes</div></div>
          <div class="vraag">Taskorganizer4kids is nog niet klaar: sensor.kindertaken_config ontbreekt.<br>Kijk onder Instellingen → Systeem → Reparaties, of herstart Home Assistant.</div>`;
        return;
      }
      if (!d) {
        // nog nooit opgeslagen (sensor ontbreekt of 'unknown') → startknop; 'unavailable' = HA start nog op
        const st = this._hassStatus();
        const start = st === 'geen' || st === 'unknown';
        this._main.innerHTML = `<div class="kop"><div class="titel">⭐ Taakjes</div></div>
          <div class="vraag">${start ? 'Er zijn nog geen taakjes.' : 'Even geduld… de taakjes worden geladen.'}</div>
          ${start ? '<button class="knop ja" data-actie="start">🚀 Start met voorbeeldtaakjes</button>' : ''}`;
        return;
      }
      // eigen Cockpit-tabblad 😴 Slapen (config scherm: slapen, ouder 02/12)
      if (this._c && this._c.scherm === 'slapen') {
        // 🏠 terug naar de Cockpit (config terug), zelfde zwevende knop als bij Taakjes (ouder 02/12)
        this._weg('.huis.onder');
        if (this._c.terug) { const t = document.createElement('template'); t.innerHTML = '<button class="huis onder" data-actie="naarhuis" title="Naar de cockpit">🏠</button>'; this._root.appendChild(t.content); }
        this._main.innerHTML = this._slaapOverzichtHtml(d);
        return;
      }
      // eigen Cockpit-tabblad 🧭 Routine (config scherm: routine, ouder 02/12)
      if (this._c && this._c.scherm === 'routine') {
        this._weg('.huis.onder');
        if (this._c.terug) { const t = document.createElement('template'); t.innerHTML = '<button class="huis onder" data-actie="naarhuis" title="Naar de cockpit">🏠</button>'; this._root.appendChild(t.content); }
        this._main.innerHTML = this._routineOverzichtHtml(d);
        return;
      }
      // zwevende knop onderaan (laag genoeg voor Jules): overzicht → 🏠 naar de cockpit, kindscherm → ⬅ naar het overzicht
      const onder = s.naam === 'kind' || s.naam === 'toewijzen' ? '<button class="huis onder" data-actie="home" title="Terug">⬅</button>'
        : (s.naam !== 'ouder' && s.naam !== 'pin' && s.naam !== 'controle' && this._c && this._c.terug ? '<button class="huis onder" data-actie="naarhuis" title="Naar de cockpit">🏠</button>' : '');
      this._weg('.huis.onder');
      if (onder) { const t = document.createElement('template'); t.innerHTML = onder; this._root.appendChild(t.content); }
      if (s.naam === 'kind' && d.kinderen.find((k) => k.id === s.kid)) this._main.innerHTML = this._kindHtml(d, s.kid);
      else if (s.naam === 'pin') this._main.innerHTML = this._pinHtml();
      else if (s.naam === 'controle') this._main.innerHTML = this._controleHtml(d);
      else if (s.naam === 'ouder') this._main.innerHTML = this._ouderHtml(d);
      else if (s.naam === 'toewijzen') this._main.innerHTML = this._toewijzenSchermHtml(d);
      else { this._scherm = { naam: 'overzicht' }; this._main.innerHTML = this._overzichtHtml(d); }
    }

    _kleuren(k) {
      return `--k:${k.kleur};--k2:${mix(k.kleur, 0, 0.35)};--k3:${mix(k.kleur, 255, 0.35)};--k4:${mix(k.kleur, 20, 0.78)}`;
    }

    _doelTekst(d, k, punten) {
      const p = punten == null ? k.punten : punten;
      const g = this._doel(d, k, p);
      if (!g.w) return `${p} ⭐ gespaard`;
      const naam = `${ico(g.w.emoji)} ${esc(g.w.naam)}`;
      if (p >= g.prijs) return `🎉 Genoeg voor ${naam}!`;
      return `nog <b>${g.prijs - p}</b> ⭐ tot ${naam}${g.eigen ? ' 🎯' : ''}`;
    }

    // ⏰ log-regel afgevinkt na het klaar-tegen-uur van zijn taakje → { tegen, vervalt } (ouder 03/12: voor iedereen zichtbaar)
    _teLaat(d, e) {
      if (!e || e.s !== 'taak') return null;
      const tk = d.taken.find((y) => y.id === e.t);
      const dl = tk && this._deadline(tk, new Date(e.ts * 1000));
      return dl && e.ts * 1000 > dl.getTime() ? { tegen: tk.tegen, vervalt: !!tk.laatVervalt && +e.p === 0 } : null;
    }
    _overzichtHtml(d) {
      const nu = new Date();
      const kaarten = d.kinderen.map((k) => {
        const v = this._vastVoortgang(d, k.id, nu);
        const reeks = this._reeks(d, k.id);
        const dr = this._dringend(d, k.id, nu);
        const alarm = dr ? `<span class="alarm ${dr.ti.staat}">⏰ ${ico(dr.t.emoji)} ${dr.ti.staat === 'laat' ? 'te laat!' : `tegen ${esc(dr.ti.tekst)}`}</span>` : '';
        const vdg = dagKey(nu);
        const laatG = d.log.filter((e) => e.k === k.id && dagKey(new Date(e.ts * 1000)) === vdg && this._teLaat(d, e));
        const laatPil = laatG.length ? `<span class="laatpil">⏰ te laat: ${laatG.map((e) => ico(e.x)).join(', ')}</span>` : '';
        // voortgang = enkel bolletjes (ouder 30/11: geen aparte teller-badge meer); lopen door op een 2e rij als het er veel zijn
        const bol = `<div class="bolletjes">${Array.from({ length: v.totaal }, (_, i) => `<i class="${i < v.klaar ? 'aan' : ''}"></i>`).join('')}</div>`;
        return `<button class="kindkaart${dr && dr.ti.staat === 'pinkt' ? ' pinkt' : ''}${k.weg ? ' isweg' : ''}" data-actie="kind" data-kind="${k.id}" style="${this._kleuren(k)}">
          ${reeks >= 2 ? `<span class="vlam">🔥${reeks}</span>` : ''}
          ${this._winkelVoor(d, k.id).some((w) => w.prijs <= k.punten) ? '<span class="winkelvlag" title="Je kan iets kopen">🛍️</span>' : ''}
          <span class="avatar">${esc(k.avatar)}</span>
          <span class="knaam">${esc(k.naam)}</span><span class="aanwezig${k.weg ? ' weg' : ''}" data-actie="aanwezig" data-k="${k.id}">${k.weg ? '🧳 weg' : '🏠 thuis'}</span>
          ${this._potjes(d, k, k.punten, 'o')}
          <span class="doeltekst">${this._doelTekst(d, k)}</span>
          ${v.totaal && v.klaar < v.totaal ? bol : ''}
          ${v.totaal && !k.weg && v.klaar >= v.totaal ? '<span class="klaarbadge"><span class="beker">🏆</span> Mooi afgewerkt!</span>' : ''}
          ${alarm}${laatPil}
        </button>`;
      }).join('');
      const vandaag = dagKey(nu);
      const feed = d.log.filter((e) => e.s !== 'straf' && e.s !== 'nietnodig' && e.s !== 'toewijzing' && e.s !== 'extra' && e.s !== 'stap' && dagKey(new Date(e.ts * 1000)) === vandaag).slice(-8).reverse().map((e) => {
        const k = d.kinderen.find((x) => x.id === e.k) || { avatar: '❓', naam: e.k };
        const t = new Date(e.ts * 1000);
        const nee = e.s === 'geweigerd';
        return `<div class="feedrij${nee ? ' geweigerd' : ''}"><span class="u">${pad(t.getHours())}:${pad(t.getMinutes())}</span><span>${esc(k.avatar)} <b>${esc(k.naam)}</b></span><span>${ico(e.x)}${nee ? ' · geweigerd' : e.s === 'nietnodig' ? ' · ✕ niet nodig' : ''}${e.ok && !nee ? ' <span class="ok">✔</span>' : ''}${this._teLaat(d, e) ? ` <span class="laatpil klein">⏰ te laat${this._teLaat(d, e).vervalt ? ' · geen ⭐' : ''}</span>` : ''}</span><span class="p" style="color:${ptKleur(e)}">${e.s === 'nietnodig' ? '' : `${e.p > 0 ? '+' : ''}${e.p} ⭐`}</span></div>`;
      }).join('');
      const teControleren = this._controleTaken(d).filter(teKeuren).length;
      return `<div class="kop"><div class="titel"><span class="sterknop" data-actie="toewijzen" title="Taakjes toewijzen">⭐</span> Taakjes</div><div class="datum">${DAGNAAM[nu.getDay()]} ${nu.getDate()} ${MAAND[nu.getMonth()]}</div>
          <div class="hklok">${this._klokHtml()}</div>
          <button class="slot" data-actie="ouder" title="Voor mama en papa">🔒${this._wachtend(d).length ? `<span class="badge">${this._wachtend(d).length}</span>` : ''}</button></div>
        <div class="kinderen">${kaarten}</div>
        ${feed ? `<div class="feed"><div class="feedkop"><h3>🌟 Vandaag al gedaan</h3><button class="controleknop" data-actie="controle" title="Voor mama en papa">✔️ Controleren${teControleren ? `<span class="badge2">${teControleren}</span>` : ''}</button></div>${feed}</div>` : ''}
        ${this._nietNodigVakHtml(d)}
        ${this._strafVakHtml(d)}`;
    }

    // "😕 Strafpuntjes deze week": per kind een rij met zijn strafpuntjes (enkel kinderen die er hebben)
    // startscherm: taakjes die vandaag niet nodig zijn (rood kruisje), per kind
    // 📌 taakjes met "manuele toewijzing" (ouder 01/12): standaard ingeklapt. Per taakje: icoon, naam, punten, laatste keer
    // (wie), het kind dat het het minst deed, de andere kinderen, niet voor vandaag. Tik op een kind = vandaag toewijzen
    // (nog eens = terugnemen, zolang het niet gedaan is). Enkel kinderen die thuis zijn. Tellen over de bewaarde 21 dagen.
    // eigen pagina (ouder 01/12): bereikbaar via het ⭐ linksboven op het startscherm; tabel altijd open
    _toewijzenSchermHtml(d) {
      const tabel = this._toewijzenVakHtml(d);
      return `<div class="kop"><button class="terug" data-actie="home" title="Terug">⬅</button><div class="titel">📌 Taakjes toewijzen</div>
          <div class="hklok">${this._klokHtml()}</div></div>
        ${tabel || '<div class="leeg" style="margin-top:20px">Nog geen taakjes met 👪 manuele toewijzing. Zet het vinkje aan bij een taakje in de oudermodus.</div>'}`;
    }

    // drie secties (ouder 01/12): nog toe te wijzen (altijd open) · toegewezen of uitgevoerd · niet voor vandaag (open/dicht)
    _toewijzenVakHtml(d) {
      const nu = new Date();
      const vk = dagKey(nu);
      // alle manuele taakjes; wat volgens "Hoe vaak" vandaag niet gepland is, staat lichter (mag toch, ouder 01/12)
      const taken = d.taken.filter((t) => actief(t) && manueel(t) && (t.herhaling !== 'eenmalig' || !Object.keys(t.klaar || {}).length))
        .sort((x, y) => x.naam.localeCompare(y.naam, 'nl', { sensitivity: 'base' }));  // alfabetisch (ouder 01/12)
      if (!taken.length) return '';
      let open = 0;
      const rijen = [];
      taken.forEach((t) => {
        const plan = this._toePlan(d, t, nu);
        const sl = this._toeSlots(d, t, nu);
        const kids = d.kinderen.filter((k) => t.kinderen.includes(k.id) && !k.weg);
        const gedaan = d.log.filter((e) => e.s === 'taak' && e.t === t.id);
        const n = (id) => gedaan.filter((e) => e.k === id).length;
        const laatstVan = (id) => gedaan.filter((e) => e.k === id).reduce((m, e) => Math.max(m, e.ts), 0);
        const volg = kids.slice().sort((a, b) => n(a.id) - n(b.id) || laatstVan(a.id) - laatstVan(b.id));
        const laatste = gedaan.reduce((m, e) => (!m || e.ts > m.ts ? e : m), null);
        const lk = laatste && d.kinderen.find((k) => k.id === laatste.k);
        const ld = laatste && new Date(laatste.ts * 1000);
        const datum = (plan.laat ? '<span class="toe-laat" title="De geplande tijd is voorbij">⏳</span> ' : '') + (ld ? `${dagKey(ld) === vk ? 'vandaag' : `${DAGKORT[ld.getDay()]} ${ld.getDate()}/${ld.getMonth() + 1}`} <span title="${esc(lk ? lk.naam : laatste.k)}">(${esc(lk ? lk.avatar : laatste.k)})</span>` : '<small>nog nooit</small>');
        const nn = d.log.find((e) => e.s === 'nietnodig' && e.t === t.id && e.k == null && dagKey(new Date(e.ts * 1000)) === vk);
        // kinderen die niet bij "Voor wie" staan: toch toe te wijzen, lichtgrijs achteraan (ouder 01/12)
        const buitenKids = d.kinderen.filter((k) => !t.kinderen.includes(k.id) && !k.weg);
        const volgende = this._toeVolgende(d, t, nu, plan, nn);
        sl.slots.forEach((slot, idx) => {
          const toeKids = sl.toe[slot] || [];
          const klaarKids = sl.klaar[slot] || new Set();
          const slotKlaar = klaarKids.size > 0;
          const iets = toeKids.length > 0 || slotKlaar;
          const knop = (k) => {
            const toe = toeKids.includes(k.id);
            const klaar = klaarKids.has(k.id);
            const buiten = !t.kinderen.includes(k.id);
            const uit = klaar || nn || (slotKlaar && !toe);
            return `<button class="chip toechip${toe ? ' aan' : ''}${klaar ? ' klaar' : ''}${buiten ? ' buiten' : ''}" data-actie="otoe" data-t="${esc(t.id)}" data-k="${k.id}" data-n="${slot}" ${uit ? 'disabled' : ''}>${klaar ? '✓ ' : toe ? '📌 ' : ''}<span class="toe-av" title="${esc(k.naam)}">${esc(k.avatar)}</span><small>${n(k.id)}×</small></button>`;
          };
          const minst = volg.length ? knop(volg[0]) : '<small>niemand thuis</small>';
          const rest = volg.slice(1).map(knop).join('') + buitenKids.map(knop).join('');
          const sectie = nn ? 'nn' : iets ? 'toe' : 'open';
          if (sectie === 'open' && plan.gepland) open++;
          // laatste kolom: open = ✕ niet vandaag (extra exemplaar: 🗑 weg), toegewezen/uitgevoerd = ⧉ nog een keer, niet vandaag = ✕ terug
          const laatsteKol = sectie === 'toe'
            ? `<button class="ib" data-actie="odup" data-t="${esc(t.id)}" title="Nog een keer inplannen">⧉</button>`
            : slot > 0 && sectie === 'open'
              ? `<button class="ib" data-actie="oweg" data-t="${esc(t.id)}" data-n="${slot}" title="Dit extra exemplaar weghalen">🗑</button>`
              : `<button class="ib rood${nn ? ' aan' : ''}" data-actie="onnvd" data-t="${esc(t.id)}" title="${nn ? 'Toch nodig vandaag' : 'Niet voor vandaag'}">✕</button>`;
          rijen.push([sectie, `<div class="toerij${nn ? ' nn' : ''}${plan.gepland ? '' : ' ongepland'}"><span class="toe-pt">${+t.punten ? `${t.punten} ⭐` : ''}</span><span class="toe-ico">${ico(t.emoji)}</span><span class="toe-naam">${esc(t.naam)}${idx > 0 ? ` <span class="toe-ex">×${idx + 1}</span>` : ''}</span>
          <span class="toe-dat">${datum}</span><span class="toe-gepl">${volgende}</span>
          <span class="toe-min">${minst}</span><span class="toe-rest">${rest}</span>
          <span class="toe-nn">${laatsteKol}</span></div>`]);
        });
      });
      const kop = (sl) => `<div class="toerij kopr"><span>Punten</span><span></span><span>Taak</span><span>Laatst</span><span>Gepland</span><span>Minst gedaan</span><span>Andere kinderen</span><span>${sl === 'toe' ? 'Nog een keer' : 'Niet vandaag'}</span></div>`;
      const dicht = this._toeDicht || (this._toeDicht = { toe: false, nn: true });
      const sectie = (sl, titel, tel, open) => {
        const lijst = rijen.filter(([x]) => x === sl).map(([, h]) => h);
        const kopH = sl === 'open'
          ? `<h3>${titel} <span class="nntel">${tel}</span></h3>`
          : `<h3 class="nnkop" data-actie="toesectie" data-s="${sl}">${open ? '▾' : '▸'} ${titel} <span class="nntel">${tel}</span></h3>`;
        return `<div class="feed toebak toe-${sl}">${kopH}${open ? (lijst.length ? kop(sl) + lijst.join('') : '<div class="leeg" style="font-size:16px">Niets.</div>') : ''}</div>`;
      };
      const aantal = (sl) => rijen.filter(([x]) => x === sl).length;
      return sectie('open', '📋 Nog toe te wijzen', `${open}${aantal('open') > open ? ` <small>(+${aantal('open') - open} niet gepland)</small>` : ''}`, true)
        + sectie('toe', '📌 Toegewezen of uitgevoerd', aantal('toe'), !dicht.toe)
        + sectie('nn', '✕ Niet voor vandaag', aantal('nn'), !dicht.nn);
    }

    // planning van een manueel taakje volgens "Hoe vaak": { gepland: vandaag in principe te doen, laat: geplande tijd voorbij }
    //   gepland: bepaalde dagen → enkel op die dagen; 1× per week → nog niet gedaan deze week; ⏳ dagen ertussen → wachttijd om
    //   laat:    klaar-tegen-uur vandaag voorbij en nog niet gedaan, of de vorige geplande dag/week niets gebeurd
    //            (gedaan of "niet nodig" telt; nog niet laat als het taakje toen nog niet bestond)
    _toePlan(d, t, nu) {
      const dag0 = (x) => { const y = new Date(x); y.setHours(0, 0, 0, 0); return y; };
      const vandaag = dag0(nu);
      const gebeurd = d.log.filter((e) => (e.s === 'taak' || e.s === 'nietnodig') && e.t === t.id).map((e) => e.ts * 1000);
      const sinds = (ms) => gebeurd.some((x) => x >= ms);
      const gedaanVandaag = d.log.some((e) => e.s === 'taak' && e.t === t.id && e.ts * 1000 >= vandaag.getTime());
      const maandag = dag0(nu); maandag.setDate(maandag.getDate() - ((maandag.getDay() + 6) % 7));
      const h = t.herhaling;
      let gepland = h !== 'dagen' || (t.dagen || []).includes(nu.getDay());
      if (h === 'wekelijks' && d.log.some((e) => e.s === 'taak' && e.t === t.id && e.ts * 1000 >= maandag.getTime())) gepland = false;
      if (+t.tussen > 0) {
        const vorige = d.log.filter((e) => e.s === 'taak' && e.t === t.id && e.ts * 1000 < vandaag.getTime()).reduce((m, e) => Math.max(m, e.ts * 1000), 0);
        if (vorige && Math.round((vandaag - dag0(vorige)) / 86400000) < +t.tussen) gepland = false;
      }
      if (gedaanVandaag) gepland = true;  // vandaag al gedaan: gewoon normaal tonen
      // begin van de vorige geplande periode (gisteren / vorige geplande dag / vorige week)
      let vorigBegin = null;
      if (h === 'dagelijks' || h === 'ouder') { vorigBegin = new Date(vandaag); vorigBegin.setDate(vorigBegin.getDate() - 1); }
      else if (h === 'dagen' && (t.dagen || []).length) {
        for (let i = 1; i <= 7; i++) { const x = new Date(vandaag); x.setDate(x.getDate() - i); if (t.dagen.includes(x.getDay())) { vorigBegin = x; break; } }
      } else if (h === 'wekelijks') { vorigBegin = new Date(maandag); vorigBegin.setDate(vorigBegin.getDate() - 7); }
      let laat = false;
      if (vorigBegin && !sinds(vorigBegin.getTime()) && (!t.sinds || t.sinds * 1000 < vorigBegin.getTime() + 86400000)) laat = true;
      if (h === 'wekelijks' && sinds(maandag.getTime())) laat = false;
      if (t.tegen && gepland && !gedaanVandaag && (h !== 'wekelijks' || nu.getDay() === (+t.tegenDag || 0))
        && nu.getHours() * 60 + nu.getMinutes() > minuten(t.tegen)) laat = true;
      if (gedaanVandaag) laat = false;
      return { gepland, laat };
    }

    // volgende geplande dag volgens "Hoe vaak" (ouder 01/12): vandaag (als het vandaag gepland is en nog niet gebeurde),
    // anders de eerstvolgende dag na vandaag. Bepaalde dagen → die weekdagen; 1× per week → deze week al gedaan = vanaf
    // volgende maandag; ⏳ dagen ertussen → pas na de wachttijd; één keer → enkel zolang niet gedaan.
    _toeVolgende(d, t, nu, plan, nn) {
      const dag0 = (x) => { const y = new Date(x); y.setHours(0, 0, 0, 0); return y; };
      const vandaag = dag0(nu);
      const taak = d.log.filter((e) => e.s === 'taak' && e.t === t.id).map((e) => e.ts * 1000);
      const gedaanVandaag = taak.some((x) => x >= vandaag.getTime());
      if (t.herhaling === 'eenmalig' && (gedaanVandaag || Object.keys(t.klaar || {}).length)) return '<small>–</small>';
      const maandag = dag0(nu); maandag.setDate(maandag.getDate() - ((maandag.getDay() + 6) % 7));
      const volgMa = new Date(maandag); volgMa.setDate(volgMa.getDate() + 7);
      const dezeWeek = taak.some((x) => x >= maandag.getTime());
      const vorige = taak.reduce((m, x) => Math.max(m, x), 0);
      const vanafTussen = +t.tussen > 0 && vorige ? (() => { const x = dag0(vorige); x.setDate(x.getDate() + +t.tussen); return x; })() : null;
      const mag = (x) => {
        if (t.herhaling === 'dagen' && !(t.dagen || []).includes(x.getDay())) return false;
        if (t.herhaling === 'wekelijks' && dezeWeek && x < volgMa) return false;
        if (vanafTussen && x < vanafTussen) return false;
        return true;
      };
      const start = plan.gepland && !gedaanVandaag && !nn ? 0 : 1;
      for (let i = start; i <= 60; i++) {
        const x = new Date(vandaag); x.setDate(x.getDate() + i);
        if (i === 0 || mag(x)) {
          const tekst = i === 0 ? 'vandaag' : i === 1 ? 'morgen' : i === 2 ? 'overmorgen' : i < 7 ? DAGNAAM[x.getDay()] : `${DAGKORT[x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}`;
          return `<span class="toe-plan${i === 0 ? ' vandaag' : ''}">${tekst}</span>`;
        }
      }
      return '<small>–</small>';
    }

    // 📌 vandaag toewijzen / terugnemen (zolang niet gedaan)
    _toewijs(tid, kid, slot) {
      const d = this._data();
      const t = d && d.taken.find((x) => x.id === tid);
      if (!t) return;
      const nu = new Date();
      slot = +slot || 0;
      const toe = this._toegewezen(d, tid, kid, nu, slot);
      const k = d.kinderen.find((x) => x.id === kid) || {};
      Geluid.tik();
      if (toe) {
        this._wijzig((x) => { x.log = x.log.filter((e) => e.i !== toe.i); });
        this._toast(`↩ ${ico(t.emoji)} ${esc(t.naam)}: niet meer voor ${esc(k.naam)}`);
      } else {
        this._wijzig((x) => { x.log.push(Object.assign({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: kid, t: tid, p: 0, s: 'toewijzing', x: `${t.emoji} ${t.naam}` }, slot ? { n: slot } : {})); });
        this._toast(`📌 ${ico(t.emoji)} ${esc(t.naam)} → ${esc(k.avatar)} ${esc(k.naam)}`);
      }
      this._sleutel = null;
      this._render();
    }

    // ⧉ nog een keer inplannen vandaag: extra exemplaar (komt bij "nog toe te wijzen")
    _toeDupliceer(tid) {
      const d = this._data();
      const t = d && d.taken.find((x) => x.id === tid);
      if (!t) return;
      const sl = this._toeSlots(d, t, new Date());
      const n = Math.max(0, ...sl.slots) + 1;
      Geluid.tik();
      this._wijzig((x) => { x.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: null, t: tid, n, p: 0, s: 'extra', x: `${t.emoji} ${t.naam}` }); });
      this._toast(`⧉ ${ico(t.emoji)} ${esc(t.naam)}: nog een keer, wie mag het doen?`);
      this._sleutel = null;
      this._render();
    }

    // 🗑 extra exemplaar weghalen (enkel zolang niemand het kreeg)
    _toeExtraWeg(tid, slot) {
      const d = this._data();
      const t = d && d.taken.find((x) => x.id === tid);
      if (!t) return;
      const sl = this._toeSlots(d, t, new Date());
      const e = sl.extra.find((x) => (+x.n || 0) === +slot);
      if (!e || (sl.toe[+slot] || []).length) return;
      Geluid.tik();
      this._wijzig((x) => { x.log = x.log.filter((y) => y.i !== e.i); });
      this._toast(`🗑 ${ico(t.emoji)} ${esc(t.naam)}: extra keer weg`);
      this._sleutel = null;
      this._render();
    }

    // ✕ niet voor vandaag (voor iedereen, zonder kind → hoofdobject); nog eens = terugzetten
    _toeNietNodig(tid) {
      const d = this._data();
      const t = d && d.taken.find((x) => x.id === tid);
      if (!t) return;
      const vk = dagKey(new Date());
      const nn = d.log.find((e) => e.s === 'nietnodig' && e.t === tid && e.k == null && dagKey(new Date(e.ts * 1000)) === vk);
      Geluid.tik();
      if (nn) this._wijzig((x) => { x.log = x.log.filter((e) => e.i !== nn.i); });
      else this._wijzig((x) => { x.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: null, t: tid, p: 0, s: 'nietnodig', x: `${t.emoji} ${t.naam}` }); });
      this._toast(nn ? `↩ ${ico(t.emoji)} ${esc(t.naam)}: toch nodig` : `✕ ${ico(t.emoji)} ${esc(t.naam)}: niet voor vandaag`);
      this._sleutel = null;
      this._render();
    }

    _nietNodigVakHtml(d) {
      const vandaag = dagKey(new Date());
      const lijst = d.log.filter((e) => e.s === 'nietnodig' && dagKey(new Date(e.ts * 1000)) === vandaag);
      const rijen = d.kinderen.concat([{ id: null, avatar: '👪', naam: 'Iedereen' }]).map((k) => {
        const w = lijst.filter((e) => (k.id == null ? e.k == null : e.k === k.id));
        if (!w.length) return '';
        return `<div class="strafrij"><span class="wie">${esc(k.avatar)} <b>${esc(k.naam)}</b></span>${w.map((e) => {
          const t = d.taken.find((x) => x.id === e.t);
          return `<span class="strafchip nnchip">${ico(e.x)}${t && t.gedeeld ? ' <small>· voor iedereen</small>' : ''}</span>`;
        }).join('')}</div>`;
      }).join('');
      if (!rijen) return '';
      // standaard ingeklapt (ouder 30/11): tik op de titel om open/dicht te doen
      const open = !!this._nnOpen;
      return `<div class="feed nnbak"><h3 class="nnkop" data-actie="nnopen">${open ? '▾' : '▸'} ✕ Vandaag niet nodig <span class="nntel">${lijst.length}</span></h3>${open ? rijen : ''}</div>`;
    }

    _strafVakHtml(d) {
      const maandag = new Date(); maandag.setHours(0, 0, 0, 0); maandag.setDate(maandag.getDate() - ((maandag.getDay() + 6) % 7));
      const van = maandag.getTime() / 1000;
      const rijen = d.kinderen.map((k) => {
        const w = d.log.filter((e) => e.s === 'straf' && e.k === k.id && e.ts >= van);
        if (!w.length) return '';
        return `<div class="strafrij"><span class="wie">${esc(k.avatar)} <b>${esc(k.naam)}</b></span>${w.map((e) => {
          const t = new Date(e.ts * 1000);
          return `<span class="strafchip">${ico(e.x)} <small>${DAGKORT[t.getDay()]}${e.p ? ` · ${e.p} ⭐` : ''}</small></span>`;
        }).join('')}</div>`;
      }).join('');
      return rijen ? `<div class="feed strafbak"><h3>😕 Strafpuntjes deze week</h3>${rijen}</div>` : '';
    }

    _tegel(t, st, kid, i, straks) {
      if (straks) {
        const [em, nm] = MOMENTEN[t.moment] || MOMENTEN.dag;
        return `<button class="tegel straks" data-actie="straks" data-taak="${esc(t.id)}"><span class="wanneer">${em} ${esc(nm.toLowerCase())}</span>
          <span class="emo">${ico(t.emoji)}</span><span class="tnaam">${esc(t.naam)}</span></button>`;
      }
      const ti = this._tijdInfo(t, st, new Date());
      // gedaan, maar na het klaar-tegen-uur en zonder ⭐ (ouder 03/12): duidelijk tonen dat het te laat was
      const dlK = st.klaar && !st.nietNodig && st.laatste && +st.laatste.p === 0 && this._deadline(t, new Date(st.laatste.ts * 1000));
      const laatKlaar = !!dlK && st.laatste.ts * 1000 > dlK.getTime();
      const tst = laatKlaar ? 'laatklaar' : ti && ti.staat !== 'ok' ? ti.staat : '';
      const cls = ['tegel', t.soort === 'keuze' ? 'keuze' : '', st.nietNodig ? 'nietnodig' : '', st.klaar ? 'klaar' : st.weg || st.wacht ? 'weg' : 'open', this._netGedaan === t.id ? 'net' : '', tst === 'pinkt' || tst === 'laat' || tst === 'laatklaar' ? tst : '',
        !st.klaar && !st.weg && !st.wacht && t.gedeeld && this._beurt(this._data(), t, new Date()) === kid ? 'beurt' : '',
        (this._data().kinderen.find((x) => x.id === kid) || {}).weg ? 'isweg' : ''].join(' ');
      // ouder 03/12: lange tekst niet bovenaan (overlapt), maar als label onderaan de tegel
      const tegen = tst === 'laatklaar' ? '' : tst ? `<span class="tegen ${tst}">⏰ ${tst === 'laat' ? `te laat! (${esc(ti.tekst)})` : tst === 'pinkt' ? `snel! tegen ${esc(ti.tekst)}` : `tegen ${esc(ti.tekst)}`}</span>` : '';
      const dd = this._data();
      const k = dd.kinderen.find((x) => x.id === st.door);
      const open = !st.klaar && !st.weg && !st.wacht;
      const bt = open && t.gedeeld ? this._beurt(dd, t, new Date()) : null;
      const bk = bt && bt !== kid ? dd.kinderen.find((x) => x.id === bt) : null;
      const door = st.nietNodig ? `<span class="door">✕ vandaag niet nodig${k && st.door ? ` (${esc(k.naam)})` : ''}</span>` : st.weg && k ? `<span class="door">${esc(k.avatar)} ${esc(k.naam)} was sneller</span>`
        : st.wacht && !st.klaar ? `<span class="door">⏳ weer over ${st.wacht} ${st.wacht === 1 ? 'dag' : 'dagen'}</span>` : '';
      const beurt = manueel(t) && !st.klaar ? '<span class="beurtvlag opdr">📌</span>' : bt === kid ? '<span class="beurtvlag">👉 Jouw beurt!</span>' : bk ? `<span class="beurtvan">Beurt van ${esc(bk.avatar)} ${esc(bk.naam)}</span>` : '';
      // na het afvinken 10 s om het zelf terug te zetten (aftellen op de tegel); daarna of na goedkeuren enkel nog de ouder
      const rest = st.klaar ? this._terugRest(st.laatste) : 0;
      const aftel = rest > 0 ? `<span class="aftel" data-tot="${Date.now() + rest * 1000}">↩ ${Math.ceil(rest)}</span>` : '';
      return `<button class="${cls}" data-actie="${st.klaar ? (rest > 0 ? 'terugvraag' : 'vast') : st.weg ? 'niets' : st.wacht ? 'wacht' : 'doe'}" data-n="${st.wacht || 0}" data-taak="${esc(t.id)}" style="--vertraging:${(i * 0.37) % 3.2}s">
        ${open && !t.vrij && t.herhaling !== 'eenmalig' && !manueel(t) && !(dd.kinderen.find((x) => x.id === kid) || {}).weg ? '<span class="nnk" data-actie="nnk" title="Vandaag niet nodig: 1 seconde ingedrukt houden">✕</span>' : ''}${st.max > 1 && !t.vrij ? `<span class="aantal">${st.eigen}/${st.max}</span>` : ''}${tegen}
        <span class="emo">${ico(t.emoji)}</span><span class="tnaam">${esc(t.naam)}</span>
        ${door || (laatKlaar ? `<span class="laatlabel">⏰ te laat (${esc(t.tegen)})<br>geen ⭐</span>` : tst === 'laat' && t.laatVervalt ? '<span class="laatlabel">geen ⭐ meer</span>' : `<span class="sterren">${sterren(t.punten)}</span>`)}${beurt}${aftel}<span class="vink">${st.nietNodig ? '✕' : '✓'}</span></button>`;
    }

    _kindHtml(d, kid) {
      const k = d.kinderen.find((x) => x.id === kid);
      const a = this._anim && this._anim.kid === kid ? this._anim : null;
      const punten = a ? a.puntenVan : k.punten;
      const reeks = this._reeks(d, kid);
      const weergave = this._scherm.weergave || 'taken';
      const tekoop = this._winkelVoor(d, kid).filter((w) => w.prijs <= k.punten).length;
      const strafWeek = this._strafVan(d, kid, this._maandag()).length;
      const kop = `<div class="kindkop" style="${this._kleuren(k)}">
          <button class="terug" data-actie="home" title="Terug">⬅</button>
          ${this._potjes(d, k, punten, 'k')}
          <div class="kindinfo">
            <div class="groot-naam"><span class="avatar">${esc(k.avatar)}</span> ${esc(k.naam)}</div>
            <div class="doeltekst">${this._doelTekst(d, k, punten)}</div>
            ${reeks >= 1 ? `<div class="vlamtekst">🔥 ${reeks} ${reeks === 1 ? 'dag' : 'dagen op rij'} alles gedaan</div>` : ''}
          </div>
        </div>
        <div class="kindtabs" style="${this._kleuren(k)}">
          <button class="${weergave === 'taken' ? 'aan' : ''}" data-actie="weergave" data-w="taken">📋 Taakjes</button>
          <button class="${weergave === 'straf' ? 'aan' : ''}" data-actie="weergave" data-w="straf">😕 Strafpuntjes${strafWeek ? `<span class="tel2 rood">${strafWeek}</span>` : ''}</button>
          <button class="${weergave === 'winkel' ? 'aan' : ''}" data-actie="weergave" data-w="winkel">🛍️ Winkeltje${tekoop ? `<span class="tel2">${tekoop}</span>` : ''}</button>
          <button class="${weergave === 'week' ? 'aan' : ''}" data-actie="weergave" data-w="week">📅 Mijn week</button>
          <button class="${weergave === 'slapen' ? 'aan' : ''}" data-actie="weergave" data-w="slapen">😴 Slapen</button>
        </div>`;
      if (weergave === 'winkel') return kop + this._kindWinkelHtml(d, k, punten);
      if (weergave === 'week') return kop + this._kindWeekHtml(d, k);
      if (weergave === 'straf') return kop + this._kindStrafHtml(d, k);
      if (weergave === 'slapen') return kop + this._kindSlapenHtml(d, k);
      return kop + this._kindTakenHtml(d, k);
    }

    _kindTakenHtml(d, k) {
      const kid = k.id;
      const nu = new Date();
      const v = this._verdeel(d, kid, nu);
      // te laat / pinkend vooraan (dan pas de rest, volgorde blijft)
      const urg = ([t, st]) => { const ti = this._tijdInfo(t, st, nu); return ti && (ti.staat === 'laat' || ti.staat === 'pinkt') ? 0 : 1; };
      v.nuVast = v.nuVast.map((x, i) => [x, i]).sort((a, b) => urg(a[0]) - urg(b[0]) || a[1] - b[1]).map(([x]) => x);
      const mijnBeurt = ([t, st]) => (t.gedeeld && !st.klaar && !st.weg && !st.wacht && this._beurt(d, t, nu) === kid ? 0 : 1);
      const opdr = ([t]) => (manueel(t) ? 0 : 1);
      v.keuze = v.keuze.map((x, i) => [x, i]).sort((a, b) => opdr(a[0]) - opdr(b[0]) || urg(a[0]) - urg(b[0]) || mijnBeurt(a[0]) - mijnBeurt(b[0]) || a[1] - b[1]).map(([x]) => x);
      const moment = this._huidigMoment(d, nu);
      const [mEm, mNm] = moment ? MOMENTEN[moment] : ['', ''];
      const nuKlaar = v.nuVast.filter(([, s]) => s.klaar).length;
      // ✅ vandaag afgewerkt: bovenaan (laatst gedaan eerst), niet meer bij nu doen / extra klusjes
      const middernacht = new Date(nu); middernacht.setHours(0, 0, 0, 0);
      const vandaagKlaar = ([, s]) => s.klaar && s.laatste && s.laatste.ts * 1000 >= middernacht.getTime();
      // + zelf beschreven taakjes ("Iets anders") en taakjes buiten zijn lijst: elk als eigen afgewerkte tegel (ouder 02/12)
      const inLijst = new Set(v.lijst.vast.concat(v.lijst.keuze).map(([t]) => t.id));
      const vrijIds = new Set(d.taken.filter((t) => t.vrij).map((t) => t.id));
      const losse = d.log.filter((e) => e.s === 'taak' && e.k === kid && e.ts * 1000 >= middernacht.getTime() && (vrijIds.has(e.t) || !inLijst.has(e.t))).map((e) => {
        const tt = d.taken.find((x) => x.id === e.t) || {};
        const tx = String(e.x || ''); const sp = tx.indexOf(' ');
        return [{ id: e.t, naam: sp > 0 ? tx.slice(sp + 1) : (tt.naam || tx), emoji: sp > 0 ? tx.slice(0, sp) : (tt.emoji || '✨'), punten: e.p, soort: 'keuze', vrij: !!tt.vrij }, { klaar: true, eigen: 1, max: 1, laatste: e }];
      });
      const afgewerkt = v.lijst.vast.concat(v.lijst.keuze).filter((x) => !x[0].vrij && vandaagKlaar(x)).concat(losse).sort((a, b) => b[1].laatste.ts - a[1].laatste.ts);
      const nuRest = v.nuVast.filter((x) => !vandaagKlaar(x));
      v.keuze = v.keuze.filter((x) => !vandaagKlaar(x));
      v.straks = v.straks.filter((x) => !vandaagKlaar(x));
      const keuzeOpen = v.keuze.filter(([, s]) => !s.weg || s.klaar);
      const keuzeWeg = v.keuze.filter(([, s]) => s.weg && !s.klaar);
      let banner = '';
      if (v.dagTotaal && v.dagKlaar === v.dagTotaal) banner = '🎉 Super! Al je taakjes van vandaag zijn klaar! 🌟';
      else if (v.nuTotaal && !v.nuOpen && !v.straks.length) banner = '🎉 Super! Alles voor vandaag is klaar! 🌟';
      else if (v.nuTotaal && !v.nuOpen) banner = `🎉 Super! ${moment ? `Je ${mNm.toLowerCase()}-taakjes` : 'Je taakjes voor nu'} zijn klaar! ${mEm || '🌟'}`;
      if (k.weg) banner = '';
      return `${k.weg ? `<div class="banner wegbanner">🧳 ${esc(k.naam)} is weg — taakjes kunnen nu niet afgevinkt worden</div>` : ''}${banner ? `<div class="banner">${banner}</div>` : ''}
        ${afgewerkt.length ? `<h2>✅ Afgewerkt <span class="tel">${afgewerkt.length}</span></h2><div class="raster">${afgewerkt.map(([t, st], i) => this._tegel(t, st, kid, i)).join('')}</div>` : ''}
        <h2>📋 Nu doen${moment ? ` · ${mEm} ${mNm}` : ''} ${v.nuVast.length ? `<span class="tel">${nuKlaar}/${v.nuVast.length}</span>` : ''}</h2>
        ${nuRest.length ? `<div class="raster">${nuRest.map(([t, st], i) => this._tegel(t, st, kid, i)).join('')}</div>` : `<div class="leeg">${v.nuVast.length ? 'Alles gedaan! 🎈' : v.straks.length ? 'Nu even niets te doen 🎈' : 'Vandaag geen vaste taakjes meer 🎈'}</div>`}
        ${v.straks.length ? `<h2>⏰ Straks</h2><div class="raster">${v.straks.map(([t, st], i) => this._tegel(t, st, kid, i, true)).join('')}</div>` : ''}
        <h2>✨ Kies een extra klusje</h2>
        ${keuzeOpen.length || keuzeWeg.length ? `<div class="raster">${keuzeOpen.concat(keuzeWeg).map(([t, st], i) => this._tegel(t, st, kid, i + 3)).join('')}</div>` : '<div class="leeg">Nu geen extra klusjes 😴</div>'}`;
    }

    _kindWinkelHtml(d, k, punten) {
      const wacht = this._wachtend(d, k.id);
      const winkel = this._winkelVoor(d, k.id);
      if (!winkel.length) return '<div class="leeg">Het winkeltje is nog leeg 🛍️</div>';
      const kan = winkel.filter((w) => punten >= w.prijs).length;
      return `<h2>🛍️ Winkeltje <span class="tel">${punten} ⭐</span></h2>
        ${wacht.length ? `<div class="wachtrij">⏳ Wacht op mama of papa: ${wacht.map((e) => ico(e.x)).join(', ')}</div>` : ''}
        <div class="leeg" style="padding-top:0">${kan ? `Je kan nu <b>${kan}</b> ${kan === 1 ? 'ding' : 'dingen'} kopen! Of spaar verder voor iets groters 🎯` : 'Spaar sterretjes en kies iets leuks! Tik op iets om ervoor te sparen 🎯'}</div>
        <div class="raster">${winkel.map((w) => {
          const ok = punten >= w.prijs;
          const wens = k.wens === w.id;
          return `<button class="tegel prijs${ok ? ' kan' : ''}" data-actie="${ok ? 'koop' : 'spaar'}" data-w="${esc(w.id)}">
            ${wens ? '<span class="doelvlag">🎯 hier spaar ik voor</span>' : ''}
            <span class="emo">${ico(w.emoji)}</span><span class="tnaam">${esc(w.naam)}</span>
            <span class="sterren">${w.prijs} ⭐${w.flex ? ' per stuk' : ''}</span><span class="nog">${ok ? (w.flex ? '🛍️ Kies hoeveel!' : '🛍️ Koop!') : `nog ${w.prijs - punten} ⭐`}</span></button>`;
        }).join('')}</div>`;
    }

    // maandag (YYYY-MM-DD) van deze week (+n weken)
    _maandagKey(n) { const m = new Date(); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7) + 7 * (n || 0)); return dagKey(m); }
    // geldt een om-de-2-weken-regel in de week van vandaag (+n weken)?
    _weekOk(r, n) {
      if (!(+r.weken > 1) || !r.vanaf) return true;
      const a = new Date(this._maandagKey(n) + 'T12:00:00');
      const v = new Date(r.vanaf + 'T12:00:00'); v.setDate(v.getDate() - ((v.getDay() + 6) % 7));
      return Math.round((a - v) / (7 * 86400000)) % +r.weken === 0;
    }

    _maandag() { const m = new Date(); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m.getTime() / 1000; }
    _strafVan(d, kid, vanaf) { return d.log.filter((e) => e.s === 'straf' && e.k === kid && e.ts >= (vanaf || 0)); }

    // 😕 Strafpuntjes van het kind: deze week, vroeger (bewaartermijn) en de lijst met wat een strafpuntje kost
    _kindStrafHtml(d, k) {
      const maandag = this._maandag();
      const alle = this._strafVan(d, k.id).slice().reverse();
      const week = alle.filter((e) => e.ts >= maandag);
      const vroeger = alle.filter((e) => e.ts < maandag);
      const tegel = (e) => {
        const t = new Date(e.ts * 1000);
        return `<div class="tegel strafknop gekregen"><span class="emo">${esc(String(e.x).split(' ')[0])}</span>
          <span class="tnaam">${esc(String(e.x).split(' ').slice(1).join(' '))}</span>
          <span class="nog">${DAGKORT[t.getDay()]} ${t.getDate()}/${t.getMonth() + 1} · ${pad(t.getHours())}:${pad(t.getMinutes())}</span>
          <span class="sterren">${e.p ? `${e.p} ⭐` : '😕'}</span></div>`;
      };
      const af = week.reduce((n, e) => n - (+e.p || 0), 0);
      return `<h2>😕 Deze week <span class="tel">${week.length}${af ? ` · −${af} ⭐` : ''}</span></h2>
        ${week.length ? `<div class="raster">${week.map(tegel).join('')}</div>` : '<div class="banner blij">🌈 Geen strafpuntjes deze week. Goed zo! 💪</div>'}
        ${vroeger.length ? `<h2>🗓️ Vroeger <span class="tel">${vroeger.length}</span></h2><div class="raster">${vroeger.map(tegel).join('')}</div>` : ''}
        ${(d.straffen || []).filter(actief).length ? `<h2>📋 Dit kost een strafpuntje</h2>
          <div class="leeg" style="padding-top:0">Probeer ze allemaal te vermijden, dan blijft je potje vol! ⭐</div>
          <div class="raster">${d.straffen.filter(actief).map((x) => `<button class="tegel strafknop lijst" data-actie="kstraf" data-k="${esc(k.id)}" data-s="${esc(x.id)}"><span class="emo">${ico(x.emoji)}</span><span class="tnaam">${esc(x.naam)}</span>
            <span class="sterren">${+x.punten ? `−${x.punten} ⭐` : '😕'}</span></button>`).join('')}</div>
          <div class="leeg" style="font-size:14px">Tik op een tegel als het gebeurd is. Mama of papa kijkt het daarna na.</div>` : ''}`;
    }

    // vaste taakjes van een vroegere (of de huidige) dag: [taak, gedaan-logregel of null]
    _dagVast(d, kid, dag) {
      return d.taken.filter((t) => actief(t) && !(+t.tussen > 0) && t.soort !== 'keuze' && t.kinderen.includes(kid) && ['dagelijks', 'dagen'].includes(t.herhaling) && gepland(t, dag) && bestond(t, dag))
        .map((t) => {
          const sleutel = dagKey(dag);
          const e = d.log.filter((x) => x.s === 'taak' && x.t === t.id && x.k === kid && dagKey(new Date(x.ts * 1000)) === sleutel);
          const nn = d.log.find((x) => x.s === 'nietnodig' && x.t === t.id && (t.gedeeld || x.k === kid) && dagKey(new Date(x.ts * 1000)) === sleutel);
          return [t, e.length >= Math.max(1, +t.max || 1) ? e[e.length - 1] : nn || null];
        });
    }

    _kindWeekHtml(d, k) {
      const kid = k.id;
      const off = this._scherm.week || 0;
      const vandaag = new Date(); vandaag.setHours(12, 0, 0, 0);
      const vk = dagKey(vandaag);
      const maandag = new Date(vandaag); maandag.setDate(maandag.getDate() - ((maandag.getDay() + 6) % 7) + off * 7);
      const dagen = Array.from({ length: 7 }, (_, i) => { const x = new Date(maandag); x.setDate(maandag.getDate() + i); return x; });
      const gisteren = new Date(vandaag); gisteren.setDate(gisteren.getDate() - 1);
      let gekozen = this._scherm.dag;
      if (!gekozen || !dagen.some((x) => dagKey(x) === gekozen)) gekozen = dagen.some((x) => dagKey(x) === dagKey(gisteren)) ? dagKey(gisteren) : dagKey(dagen.find((x) => dagKey(x) <= vk) || dagen[0]);
      const grens = new Date(vandaag); grens.setDate(grens.getDate() - DAGEN_BEWAREN + 1);
      const logDag = (x) => { const key = dagKey(x); return d.log.filter((e) => e.k === kid && dagKey(new Date(e.ts * 1000)) === key); };
      let weekTotaal = 0;
      let weekStraf = 0;
      const kaarten = dagen.map((x) => {
        const key = dagKey(x);
        const toekomst = key > vk;
        const regels = logDag(x);
        const verdiend = regels.filter((e) => e.s === 'taak' || e.s === 'bonus').reduce((n, e) => n + e.p, 0);
        weekTotaal += verdiend;
        const straf = regels.filter((e) => e.s === 'straf').length;
        weekStraf += straf;
        const vast = toekomst ? [] : this._dagVast(d, kid, x);
        const klaar = vast.filter(([, e]) => e).length;
        const alles = vast.length && klaar === vast.length;
        return `<button class="dagkaart${key === gekozen ? ' gekozen' : ''}${key === vk ? ' vandaag' : ''}${toekomst ? ' toekomst' : ''}${alles ? ' alles' : ''}" data-actie="dag" data-dag="${key}" ${toekomst ? 'disabled' : ''}>
          <span class="dn">${DAGKORT[x.getDay()]}</span><span class="dd">${x.getDate()}/${x.getMonth() + 1}</span>
          <span class="ds">${toekomst ? '·' : `${verdiend} ⭐`}</span><span class="dv">${toekomst || !vast.length ? '' : alles ? '🌟' : `${klaar}/${vast.length}`}</span>${straf ? `<span class="dstraf">😕${straf > 1 ? '×' + straf : ''}</span>` : ''}</button>`;
      }).join('');
      const titel = off === 0 ? 'Deze week' : off === -1 ? 'Vorige week' : `${-off} weken geleden`;
      // detail van de gekozen dag
      const dag = new Date(gekozen + 'T12:00:00');
      const naam = gekozen === vk ? 'Vandaag' : gekozen === dagKey(gisteren) ? 'Gisteren' : `${DAGNAAM[dag.getDay()]} ${dag.getDate()} ${MAAND[dag.getMonth()]}`;
      const vast = this._dagVast(d, kid, dag);
      const isVandaag = gekozen === vk;
      const tegels = vast.map(([t, e]) => {
        const cls = e ? 'ok' : isVandaag ? 'nog' : 'mis';
        const teken = e ? (e.s === 'nietnodig' ? '–' : '✓') : isVandaag ? '…' : '✗';
        const tijd = e ? (() => { const u = new Date(e.ts * 1000); return ` ${pad(u.getHours())}:${pad(u.getMinutes())}`; })() : '';
        return `<div class="m ${cls}"><span class="s">${teken}</span><span class="e">${ico(t.emoji)}</span><span class="n">${esc(t.naam)}</span><span class="n" style="opacity:.7;font-size:13px">${e ? (e.s === 'nietnodig' ? `niet nodig${tijd}` : `+${e.p} ⭐${tijd}`) : isVandaag ? 'nog niet' : 'niet gedaan'}</span></div>`;
      }).join('');
      const vastIds = new Set(vast.map(([t]) => t.id));
      const extra = logDag(dag).filter((e) => e.s !== 'toewijzing' && e.s !== 'stap' && !((e.s === 'taak' || e.s === 'nietnodig') && vastIds.has(e.t))).map((e) => {
        const u = new Date(e.ts * 1000);
        const kleur = ptKleur(e);
        return `<div class="dagrij"><span style="opacity:.6;font-size:14px;min-width:44px">${pad(u.getHours())}:${pad(u.getMinutes())}</span><span>${e.s === 'aankoop' ? '🛍️ ' : e.s === 'straf' ? '😕 ' : e.s === 'geweigerd' ? '🟠 ' : e.s === 'nietnodig' ? '✕ ' : ''}${ico(e.x)}${e.s === 'geweigerd' ? ' · geweigerd' : e.s === 'nietnodig' ? ' · vandaag niet nodig' : ''}${e.s === 'aankoop' ? (e.st === 'wacht' ? ' ⏳' : ' ✓') : ''}</span><span class="p" style="color:${kleur}">${(e.s === 'straf' || e.s === 'nietnodig') && !e.p ? '' : `${e.p > 0 ? '+' : ''}${e.p} ⭐`}</span></div>`;
      }).join('');
      const oud = dag < grens;
      return `<div class="weeknav">
          <button data-actie="week" data-v="-1" ${off <= -2 ? 'disabled' : ''} title="Week ervoor">◀</button>
          <div class="wt">${titel}<small>${weekTotaal} ⭐ verdiend${weekStraf ? ` · 😕 ${weekStraf} ${weekStraf === 1 ? 'strafpuntje' : 'strafpuntjes'}` : ''}</small></div>
          <button data-actie="week" data-v="1" ${off >= 0 ? 'disabled' : ''} title="Week erna">▶</button>
        </div>
        <div class="dagen" style="${this._kleuren(k)}">${kaarten}</div>
        <div class="dagdetail"><h3>${naam}</h3>
          ${oud ? '<div class="leeg">Zo ver terug wordt niet bewaard.</div>' : `
          ${vast.length ? `<div class="mini">${tegels}</div>` : '<div class="leeg" style="padding-top:0">Geen vaste taakjes die dag.</div>'}
          ${extra ? `<div style="font-weight:900;font-size:19px;margin:6px 0">✨ Extra</div>${extra}` : ''}`}
        </div>`;
    }

    _vandaagTaken(d) {
      const v = dagKey(new Date());
      return d.log.filter((e) => (e.s === 'taak' || e.s === 'geweigerd' || e.s === 'nietnodig') && dagKey(new Date(e.ts * 1000)) === v);
    }

    // ✔️ Controleren (ouder 02/12): vandaag + taakjes van vorige dagen die nog niet gecontroleerd zijn (blijven staan tot ✓/✕/🗑️)
    _controleTaken(d) {
      const v = dagKey(new Date());
      return d.log.filter((e) => ((e.s === 'taak' || e.s === 'geweigerd' || e.s === 'nietnodig' || (e.s === 'straf' && e.zelf)) && dagKey(new Date(e.ts * 1000)) === v)
        || (teKeuren(e) && dagKey(new Date(e.ts * 1000)) !== v));
    }

    // ✔️ Controleren: taakjes van vandaag goedkeuren of weigeren (ouder, pincode)
    _controleHtml(d) {
      const alles = this._controleTaken(d).slice().sort((a, b) => b.ts - a.ts);
      const vandaagK = dagKey(new Date());
      const gisterK = dagKey(new Date(Date.now() - 86400000));
      // tijd, met de dag erbij als het niet van vandaag is
      const wanneer = (t) => { const k = dagKey(t); const u = `${pad(t.getHours())}:${pad(t.getMinutes())}`; return k === vandaagK ? u : k === gisterK ? `gisteren ${u}` : `${DAGKORT[t.getDay()]} ${t.getDate()}/${t.getMonth() + 1} ${u}`; };
      const open = alles.filter(teKeuren).length;
      // filters (ouder 02/12): alles · te controleren · reeds gecontroleerd · geannuleerd (geweigerd of niet nodig)
      const soort = (e) => (e.s === 'geweigerd' || e.s === 'nietnodig' ? 'geannuleerd' : e.ok ? 'gecontroleerd' : 'open');
      const FILTERS = [['alles', 'Alles'], ['open', 'Te controleren'], ['gecontroleerd', '✓ Gecontroleerd'], ['geannuleerd', '✕ Geannuleerd']];
      const f = FILTERS.some(([v]) => v === this._ctrlFilter) ? this._ctrlFilter : 'alles';
      // filter per kind (icoon; nog eens tikken = iedereen)
      const fk = d.kinderen.some((k) => k.id === this._ctrlKind) ? this._ctrlKind : null;
      const vanKind = fk ? alles.filter((e) => e.k === fk) : alles;
      const aantal = (v) => (v === 'alles' ? vanKind.length : vanKind.filter((e) => soort(e) === v).length);
      const filters = `<div class="tabs">${FILTERS.map(([v, n]) => `<button class="${f === v ? 'aan' : ''}" data-actie="kfilter" data-v="${v}">${n} (${aantal(v)})</button>`).join('')}</div>
        <div class="tabs">${d.kinderen.map((k) => { const n = alles.filter((e) => e.k === k.id && (f === 'alles' || soort(e) === f)).length; return `<button class="${fk === k.id ? 'aan' : ''}" data-actie="kkind" data-k="${k.id}" title="${esc(k.naam)}" style="font-size:24px;padding:6px 14px">${esc(k.avatar)} <small style="font-size:15px">${n}</small></button>`; }).join('')}</div>`;
      const lijst = f === 'alles' ? vanKind : vanKind.filter((e) => soort(e) === f);
      const vrijIds = new Set(d.taken.filter((t) => t.vrij).map((t) => t.id));
      const namen = new Set(d.taken.map((t) => t.naam.trim().toLowerCase()));
      const rijen = lijst.map((e) => {
        const k = d.kinderen.find((x) => x.id === e.k) || { avatar: '❓', naam: e.k };
        const vrijNaam = vrijIds.has(e.t) ? String(e.x || '').slice(String(e.x || '').indexOf(' ') + 1).trim() : '';
        const plus = vrijNaam && !namen.has(vrijNaam.toLowerCase()) ? `<button class="ib" data-actie="knieuw" data-i="${esc(e.i)}" title="Toevoegen als nieuw taakje">➕</button>` : '';
        const t = new Date(e.ts * 1000);
        const nee = e.s === 'geweigerd';
        // ⏰ te laat (ouder 03/12): afgevinkt na het klaar-tegen-uur van het taakje
        const laatLbl = (x) => { const tk = d.taken.find((y) => y.id === x.t); const dl = tk && this._deadline(tk, new Date(x.ts * 1000)); return dl && x.ts * 1000 > dl.getTime() ? `<span class="ctrllaat">⏰ te laat (${esc(tk.tegen)})${tk.laatVervalt ? ' · geen ⭐' : ''}</span>` : ''; };
        if (e.s === 'straf') {
          return `<div class="ctrlrij${e.ok ? ' ok' : ''}"><span style="font-size:30px">${esc(k.avatar)}</span>
          <span class="wat">${esc(k.naam)}: 😕 ${ico(e.x)}<small>${wanneer(t)} · strafpuntje${e.p ? ` ${e.p} ⭐` : ''} · zelf aangeduid${e.ok ? ' · goedgekeurd' : ' · nog niet gecontroleerd'}</small></span>
          <span class="acties"><button class="ib groen${e.ok ? ' aan' : ''}" data-actie="keur" data-i="${esc(e.i)}" data-v="ja" title="Klopt">✓</button><button class="ib oranje" data-actie="ongedaan" data-i="${esc(e.i)}" title="Klopt niet: strafpuntje weg, sterretjes terug">✕</button></span></div>`;
        }
        if (e.s === 'nietnodig') {
          return `<div class="ctrlrij nee"><span style="font-size:30px">${esc(k.avatar)}</span>
          <span class="wat">${esc(k.naam)}: ✕ ${ico(e.x)}<small>${pad(t.getHours())}:${pad(t.getMinutes())} · vandaag niet nodig (🗑️ = toch nodig)</small></span>
          <span class="acties"><button class="ib" data-actie="kweg" data-i="${esc(e.i)}" title="Toch nodig: verwijderen">🗑️</button></span></div>`;
        }
        return `<div class="ctrlrij${nee ? ' nee' : e.ok ? ' ok' : ''}"><span style="font-size:30px">${esc(k.avatar)}</span>
          <span class="wat">${esc(k.naam)}: ${ico(e.x)}${laatLbl(e)}<small>${wanneer(t)} · ${e.p} ⭐${e.aangepast ? ' (aangepast)' : ''}${nee ? ' · geweigerd (sterretjes eraf)' : e.ok ? ' · goedgekeurd' : ' · nog niet gecontroleerd'}</small></span>
          <span class="acties">${plus}<button class="ib" data-actie="kster" data-i="${esc(e.i)}" data-v="-1" title="Eén sterretje minder" ${e.p <= 0 ? 'disabled' : ''}>−⭐</button><button class="ib" data-actie="kster" data-i="${esc(e.i)}" data-v="1" title="Eén sterretje meer" ${e.p >= 10 ? 'disabled' : ''}>+⭐</button>
            <button class="ib groen${e.ok && !nee ? ' aan' : ''}" data-actie="keur" data-i="${esc(e.i)}" data-v="ja" title="Goedkeuren">✓</button><button class="ib oranje${nee ? ' aan' : ''}" data-actie="keur" data-i="${esc(e.i)}" data-v="nee" title="Weigeren">✕</button><button class="ib" data-actie="kweg" data-i="${esc(e.i)}" title="Verwijderen">🗑️</button></span></div>`;
      }).join('');
      return `<div class="ouder"><div class="kop"><div class="titel">✔️ Controleren</div><button class="slot" data-actie="home" title="Sluiten">✕</button></div>
        <div class="vraag" style="font-size:20px">Taakjes van vandaag (en niet-gecontroleerde van vorige dagen). De sterretjes zijn al bij; −⭐/+⭐ = sterretjes aanpassen, ✕ weigeren = sterretjes eraf maar blijft oranje zichtbaar, 🗑️ = sterretjes eraf en helemaal weg, ✓ = goedgekeurd.</div>
        ${open ? `<button class="knop ja" data-actie="keuralles">✓ Alles goedkeuren (${open})</button><br>` : ''}
        ${filters}
        <div class="blok">${rijen || `<div class="leeg">${f === 'alles' ? 'Vandaag nog niets gedaan' : 'Niets in deze lijst'}</div>`}</div></div>`;
    }

    _keur(i, ja) {
      const d = this._data();
      const e = d && d.log.find((x) => x.i === i);
      if (!e) return;
      if (ja) Geluid.pling(0); else Geluid.oeps();
      this._wijzig((x) => {
        const y = x.log.find((z) => z.i === i);
        const k = x.kinderen.find((z) => z.id === y.k);
        if (ja) {
          if (y.s === 'geweigerd') { y.s = 'taak'; if (k) { k.punten += y.p; k.totaal = (k.totaal || 0) + y.p; } this._klaarZet(x, y, true); }
          y.ok = 1;
        } else if (y.s === 'taak') {
          y.s = 'geweigerd';
          delete y.ok;
          if (k) { k.punten -= y.p; k.totaal = (k.totaal || 0) - y.p; }
          this._klaarZet(x, y, false);
        }
      });
      this._sleutel = null;
      this._render();
    }

    // ouder past de sterretjes van een gedaan taakje aan (±1, 0–10); telt meteen in het potje (niet bij geweigerd)
    _kster(i, delta) {
      const e = (this._data() || { log: [] }).log.find((x) => x.i === i);
      if (!e) return;
      const nieuw = Math.max(0, Math.min(10, (+e.p || 0) + delta));
      if (nieuw === e.p) return;
      if (delta > 0) Geluid.pling(nieuw); else Geluid.tik();
      this._wijzig((x) => {
        const y = x.log.find((z) => z.i === i);
        const d2 = nieuw - y.p;
        y.p = nieuw;
        y.aangepast = 1;
        if (y.s === 'taak') {
          const k = x.kinderen.find((z) => z.id === y.k);
          if (k) { k.punten += d2; k.totaal = (k.totaal || 0) + d2; }
        }
      });
      this._sleutel = null;
      this._render();
    }

    // één-keer-taakjes: vinkje (t.klaar) mee aan/uit bij goedkeuren/weigeren
    _klaarZet(x, y, aan) {
      const t = x.taken.find((z) => z.id === y.t);
      if (!t || t.herhaling !== 'eenmalig') return;
      t.klaar = Object.assign({}, t.klaar || {});
      if (aan) t.klaar[y.k] = y.i; else if (t.klaar[y.k] === y.i) delete t.klaar[y.k];
    }

    _keurAlles() {
      const ids = new Set(this._controleTaken(this._data()).filter(teKeuren).map((e) => e.i));
      if (!ids.size) return;
      Geluid.fanfare();
      this._wijzig((x) => x.log.forEach((e) => { if (ids.has(e.i)) e.ok = 1; }));
      this._toast(`✓ ${ids.size} goedgekeurd`);
      this._sleutel = null;
      this._render();
    }

    _pinHtml() {
      const n = (this._pin || '').length;
      return `<div class="pin"><div class="titel">🔒</div><div class="vraag">Voor mama en papa</div>
        <div class="stippen${this._pinFout ? ' fout' : ''}">${'●'.repeat(n)}${'○'.repeat(Math.max(0, 4 - n))}</div>
        <div class="pinraster">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => `<button data-actie="cijfer" data-c="${c}">${c}</button>`).join('')}
          <button data-actie="home">✕</button><button data-actie="cijfer" data-c="0">0</button><button data-actie="wis">⌫</button></div></div>`;
    }

    // ---------- oudermodus ----------
    _ouderHtml(d) {
      const tab = this._scherm.tab || 'taken';
      const n = this._wachtend(d).length;
      const tabs = [['vandaag', '📅 Vandaag'], ['taken', '📋 Taken'], ['winkel', `🛍️ Winkeltje${n ? ` (${n})` : ''}`], ['kinderen', '🧒 Kinderen'], ['punten', '⭐ Punten'], ['straf', '😕 Strafpuntjes'], ['geschiedenis', '🕑 Geschiedenis'], ['routine', '🧭 Routine'], ['slapen', '😴 Slapen'], ['instellingen', '⚙️ Instellingen']];
      let inhoud = '';
      if (tab === 'vandaag') inhoud = this._ouderVandaagHtml(d);
      else if (tab === 'taken') inhoud = this._scherm.bewerk ? this._taakFormulier(d) : this._takenLijst(d);
      else if (tab === 'winkel') inhoud = this._scherm.bewerkW ? this._beloningFormulier(d) : this._winkelHtml(d);
      else if (tab === 'kinderen') inhoud = this._kinderenFormulier(d);
      else if (tab === 'punten') inhoud = this._puntenHtml(d);
      else if (tab === 'straf') inhoud = this._scherm.bewerkS ? this._strafFormulier(d) : this._strafHtml(d);
      else if (tab === 'geschiedenis') inhoud = this._geschiedenisHtml(d);
      else if (tab === 'slapen') inhoud = this._slapenFormulier(d);
      else if (tab === 'routine') inhoud = this._routineFormulier(d);
      else inhoud = this._instellingenHtml(d);
      return `<div class="ouder"><div class="kop"><div class="titel">🔓 Ouders</div><button class="slot" data-actie="home" title="Sluiten">✕</button></div>
        <div class="tabs">${tabs.map(([id, n]) => `<button class="${tab === id ? 'aan' : ''}" data-actie="otab" data-tab="${id}">${n}</button>`).join('')}</div>
        ${inhoud}</div>`;
    }

    // 📅 Vandaag (oudermodus): per kind alle taakjes en keuzeklusjes van vandaag; ✓ aanvinken (meteen goedgekeurd),
    // ✕ vandaag niet nodig, ↩ terugzetten
    _ouderVandaagHtml(d) {
      // tabel: één rij per taakje (vaste, dan keuzeklusjes), één kolom per kind met ✓ uitgevoerd / ✕ niet nodig / ↩ terugzetten
      const nu = new Date();
      const vk = dagKey(nu);
      const zichtbaar = (t, st) => {
        if (t.herhaling !== 'eenmalig' || !(st.klaar || st.weg)) return true;
        const e = st.laatste || (t.klaar && d.log.find((x) => x.i === Object.values(t.klaar)[0]));
        return e && dagKey(new Date(e.ts * 1000)) === vk;
      };
      const taken = d.taken.filter((t) => actief(t) && !t.vrij && (manueel(t) || gepland(t, nu)) && d.kinderen.some((k) => t.kinderen.includes(k.id) && zichtbaar(t, this._status(d, t, k.id, nu)))
        && (!manueel(t) || d.kinderen.some((k) => this._toegewezen(d, t.id, k.id, nu) || this._status(d, t, k.id, nu).eigen)));
      const kol = `minmax(200px, 1.6fr) repeat(${d.kinderen.length}, minmax(150px, 1fr))`;
      const cel = (t, k) => {
        if (manueel(t) ? !(this._toegewezen(d, t.id, k.id, nu) || this._status(d, t, k.id, nu).eigen) : !t.kinderen.includes(k.id)) return '<div class="vcel leeg">–</div>';
        const st = this._status(d, t, k.id, nu);
        const e = st.laatste;
        const door = st.door ? d.kinderen.find((x) => x.id === st.door) : null;
        const tijd = e && e.ts ? `${pad(new Date(e.ts * 1000).getHours())}:${pad(new Date(e.ts * 1000).getMinutes())}` : '';
        let info; let cls;
        if (st.nietNodig) { cls = 'nn'; info = `niet nodig${door ? ` (${esc(door.naam)})` : ''}`; }
        else if (st.klaar) { cls = e && e.ok ? 'ok' : 'tc'; info = `${tijd}${e && e.ok ? ' ✔' : ' · controleren'}`; }
        else if (st.weg) { cls = 'ander'; info = `door ${door ? esc(door.naam) : 'iemand'}`; }
        else { cls = 'open'; info = st.wacht ? `⏳ nog ${st.wacht} d` : st.max > 1 ? `${st.eigen}/${st.max}` : 'open'; }
        const kD = `data-k="${k.id}" data-t="${esc(t.id)}"`;
        const ja = st.klaar && !st.nietNodig
          ? (e && !e.ok ? `<button class="ib groen" data-actie="keur" data-i="${esc(e.i)}" data-v="ja" title="Goedkeuren">✓</button>` : '<button class="ib groen aan" disabled title="Uitgevoerd">✓</button>')
          : `<button class="ib groen" data-actie="oaf" ${kD} ${st.weg || st.nietNodig ? 'disabled' : ''} title="Uitgevoerd (meteen goedgekeurd)">✓</button>`;
        const nee = st.nietNodig ? '<button class="ib rood aan" disabled title="Niet nodig">✕</button>'
          : `<button class="ib rood" data-actie="onn" ${kD} ${st.klaar || st.weg ? 'disabled' : ''} title="Vandaag niet nodig">✕</button>`;
        const terug = `<button class="ib" ${st.klaar && e ? `data-actie="oterug" data-i="${esc(e.i)}"` : 'disabled'} title="Terugzetten">↩</button>`;
        return `<div class="vcel ${cls}"><span class="vinfo">${info}</span><span class="vknop">${ja}${nee}${terug}</span></div>`;
      };
      const rij = (t) => {
        const [mEm, mNm] = MOMENTEN[t.moment] || MOMENTEN.dag;
        return `<div class="vrij" style="grid-template-columns:${kol}"><div class="vtaak"><span class="vemo">${ico(t.emoji)}</span><span>${esc(t.naam)}<small>${mEm} ${mNm.toLowerCase()} · ${t.punten || 1} ⭐${t.gedeeld ? ' · gedeeld' : ''}</small></span></div>${d.kinderen.map((k) => cel(t, k)).join('')}</div>`;
      };
      const kop = `<div class="vrij vkop" style="grid-template-columns:${kol}"><div></div>${d.kinderen.map((k) => `<div class="vcel">${esc(k.avatar)} ${esc(k.naam)}${k.weg ? ' 🧳' : ''}</div>`).join('')}</div>`;
      const vast = taken.filter((t) => t.soort !== 'keuze').sort(opNaam);
      const keuze = taken.filter((t) => t.soort === 'keuze').sort(opNaam);
      return `${this._wegControleHtml(d)}<div class="vraag" style="font-size:18px">Taakjes van vandaag. ✓ = uitgevoerd (sterretjes erbij, meteen goedgekeurd), ✕ = vandaag niet nodig, ↩ = terugzetten.</div>
        <div class="blok vtabel">${kop}
          ${vast.length ? `<div class="vsectie">📋 Vaste taakjes</div>${vast.map(rij).join('')}` : ''}
          ${keuze.length ? `<div class="vsectie">✨ Keuzeklusjes</div>${keuze.map(rij).join('')}` : ''}
          ${!taken.length ? '<div class="leeg">Vandaag geen taakjes</div>' : ''}</div>`;
    }

    // ouder vinkt een taakje aan: sterretjes erbij en meteen goedgekeurd
    _ouderDoe(kid, tid) {
      const d = this._data();
      const t = d && d.taken.find((x) => x.id === tid);
      if (!t || this._status(d, t, kid, new Date()).klaar) return;
      const pt = Math.max(1, Math.min(10, +t.punten || 1));
      const i = nieuwId();
      Geluid.pling(0);
      this._wijzig((x) => {
        const kk = x.kinderen.find((y) => y.id === kid);
        if (kk) { kk.punten += pt; kk.totaal = (kk.totaal || 0) + pt; }
        x.log.push({ i, ts: Math.round(Date.now() / 1000), k: kid, t: t.id, p: pt, s: 'taak', ok: 1, x: `${t.emoji} ${t.naam}` });
        if (t.herhaling === 'eenmalig') { const tt = x.taken.find((y) => y.id === t.id); tt.klaar = Object.assign({}, tt.klaar || {}, { [kid]: i }); }
      });
      this._sleutel = null;
      this._render();
      const k = d.kinderen.find((x) => x.id === kid);
      this._toast(`✓ ${esc(k ? k.naam : '')}: ${ico(t.emoji)} ${esc(t.naam)} (+${pt} ⭐)`);
    }

    _avatars(d, ids) {
      if (ALLE.every((x) => ids.includes(x)) && ids.length === d.kinderen.length) return 'iedereen';
      return ids.map((id) => { const k = d.kinderen.find((x) => x.id === id); return k ? esc(k.avatar) : ''; }).join(' ');
    }

    _winkelHtml(d) {
      const wacht = this._wachtend(d);
      const aanvragen = wacht.map((e) => {
        const k = d.kinderen.find((x) => x.id === e.k) || { avatar: '❓', naam: e.k };
        const t = new Date(e.ts * 1000);
        return `<div class="rij"><span class="em">${esc(k.avatar)}</span><span class="nm">${esc(k.naam)} kocht ${ico(e.x)}<span class="sub">${-e.p} ⭐ · ${DAGKORT[t.getDay()]} ${t.getDate()}/${t.getMonth() + 1} ${pad(t.getHours())}:${pad(t.getMinutes())}</span></span>
          <span class="acties"><button class="ib" data-actie="gegeven" data-i="${esc(e.i)}" style="background:#33c97a">✓ Gegeven</button><button class="ib" data-actie="weiger" data-i="${esc(e.i)}">✕ Weigeren</button></span></div>`;
      }).join('');
      const rij = (w) => `<div class="rij${actief(w) ? '' : ' inactief'}"><span class="em">${ico(w.emoji)}</span>
        <span class="nm">${esc(w.naam)}<span class="sub">${actief(w) ? '' : '🚫 inactief · '}${w.prijs} ⭐ · ${voorKind(w, '') && (!w.kinderen || !w.kinderen.length) ? 'iedereen' : this._avatars(d, w.kinderen)}</span></span>
        <span class="acties"><button class="ib" data-actie="actief" data-soort="winkel" data-id="${esc(w.id)}" title="${actief(w) ? 'Verbergen voor de kinderen' : 'Weer tonen aan de kinderen'}">${actief(w) ? '👁️' : '🚫'}</button><button class="ib" data-actie="bewerkw" data-w="${esc(w.id)}">✏️</button><button class="ib" data-actie="beloningweg" data-w="${esc(w.id)}">🗑️</button></span></div>`;
      return `${wacht.length ? `<div class="blok"><h3>⏳ Aanvragen (${wacht.length})</h3>${aanvragen}<div class="leeg" style="font-size:15px">De sterretjes zijn al van het potje af. Weigeren = sterretjes terug.</div></div>` : ''}
        <button class="knop ja" data-actie="bewerkw" data-w="">➕ Nieuwe beloning</button><br><br>
        <div class="blok"><h3>🛍️ Beloningen</h3>${(d.winkel || []).slice().sort((a, b) => a.prijs - b.prijs).map(rij).join('') || '<div class="leeg">Nog geen</div>'}</div>`;
    }

    _beloningFormulier(d) {
      const id = this._scherm.bewerkW;
      const w = (d.winkel || []).find((x) => x.id === id) || { naam: '', emoji: '🎁', prijs: 10, kinderen: [] };
      const alle = !w.kinderen || !w.kinderen.length;
      return `<div class="blok formulier" data-w="${esc(id === 'nieuw' ? '' : id)}">
        <h3>${id === 'nieuw' ? '➕ Nieuwe beloning' : '✏️ Beloning aanpassen'}</h3>
        <div class="veld">Prentje<div class="stapper"><input name="emoji" value="${esc(w.emoji)}" maxlength="8" style="width:70px;font-size:28px;text-align:center"><span class="emovb">${ico(w.emoji)}</span></div>
          <div class="emokeuze">${WINKEL_EMOJIS.map((e) => `<button data-actie="emoji" data-e="${e}">${ico(e)}</button>`).join('')}</div></div>
        <div class="veld">Naam<input type="text" name="naam" value="${esc(w.naam)}" maxlength="40" placeholder="bv. Ijsje"></div>
        <div class="veld">Prijs<div class="stapper"><button class="ib" data-actie="wstap" data-v="-5">−5</button><button class="ib" data-actie="wstap" data-v="-1">−</button><b class="puntenwaarde">${w.prijs}</b><button class="ib" data-actie="wstap" data-v="1">+</button><button class="ib" data-actie="wstap" data-v="5">+5</button> ⭐</div></div>
        <div class="veld">Voor wie<div class="chips kinderchips">${d.kinderen.map((k) => `<button class="chip ${alle || w.kinderen.includes(k.id) ? 'aan' : ''}" data-actie="chip" data-id="${k.id}">${esc(k.avatar)} ${esc(k.naam)}</button>`).join('')}</div></div>
        <div class="veld">Flexibel<div class="chips"><button class="chip flexchip ${w.flex ? 'aan' : ''}" data-actie="flexwissel">🔀 Kind kiest hoeveel (prijs = per stuk; het getal in de naam telt mee, bv. "+5 min schermtijd" × 4 = 20 min)</button></div></div>
        <div class="mknoppen" style="display:flex;gap:10px"><button class="knop ja" data-actie="beloningopslaan">💾 Opslaan</button><button class="knop" data-actie="annuleerw">Annuleren</button></div>
      </div>`;
    }

    _takenLijst(d) {
      const rij = (t) => `<div class="rij${actief(t) ? '' : ' inactief'}"><span class="em">${ico(t.emoji)}</span>
        <span class="nm">${esc(t.naam)}<span class="sub">${actief(t) ? '' : '🚫 inactief · '}${t.punten} ⭐ · ${t.moment && t.moment !== 'dag' ? `${MOMENTEN[t.moment][0]} ${MOMENTEN[t.moment][1].toLowerCase()} · ` : ''}${herhalingTekst(t)}${t.vrij ? ' · onbeperkt' : t.max > 1 ? ` · max ${t.max}×` : ''}${t.gedeeld ? ' · wie eerst is' : ''}${manueel(t) ? ' · 👪 wij wijzen toe' : ' · 🤖 systeem'}${+t.tussen > 0 ? ` · ⏳ ${t.tussen} d ertussen` : ''}${t.tegen ? ` · ⏰ tegen ${t.herhaling === 'wekelijks' ? DAGKORT[+t.tegenDag || 0] + ' ' : ''}${esc(t.tegen)}${t.pinken !== false ? ` ✨${this._pinkMin(t)}′` : ''}${t.herinner ? ` 🔊${+t.herinnerMin || 0}′` : ''}` : ''} · ${this._avatars(d, t.kinderen)}</span></span>
        <span class="acties"><button class="ib" data-actie="manueelwissel" data-id="${esc(t.id)}" title="${manueel(t) ? 'Wij wijzen toe — tik: systeem laten kiezen' : 'Systeem — tik: wij wijzen toe'}">${manueel(t) ? '👪' : '🤖'}</button><button class="ib" data-actie="actief" data-soort="taak" data-id="${esc(t.id)}" title="${actief(t) ? 'Verbergen voor de kinderen' : 'Weer tonen aan de kinderen'}">${actief(t) ? '👁️' : '🚫'}</button><button class="ib" data-actie="bewerk" data-taak="${esc(t.id)}">✏️</button><button class="ib" data-actie="taakweg" data-taak="${esc(t.id)}">🗑️</button></span></div>`;
      const vast = d.taken.filter((t) => t.soort !== 'keuze').sort(opNaam);
      const keuze = d.taken.filter((t) => t.soort === 'keuze').sort(opNaam);
      return `<button class="knop ja" data-actie="bewerk" data-taak="">➕ Nieuw taakje</button><br><br>
        <div class="blok"><h3>📋 Vaste taakjes</h3>${vast.map(rij).join('') || '<div class="leeg">Nog geen</div>'}</div>
        <div class="blok"><h3>✨ Keuze-klusjes</h3>${keuze.map(rij).join('') || '<div class="leeg">Nog geen</div>'}</div>`;
    }

    _taakFormulier(d) {
      const id = this._scherm.bewerk;
      const t = d.taken.find((x) => x.id === id) || Object.assign({ naam: '', emoji: '⭐', punten: 1, soort: 'vast', kinderen: d.kinderen.map((k) => k.id), herhaling: 'dagelijks', dagen: [1, 2, 3, 4, 5], max: 1, gedeeld: false, moment: 'dag' }, id === 'nieuw' && this._voorinvul ? this._voorinvul : {});
      const dagen = t.dagen || [1, 2, 3, 4, 5];
      return `<div class="blok formulier" data-taak="${esc(id === 'nieuw' ? '' : id)}">
        <h3>${id === 'nieuw' ? '➕ Nieuw taakje' : '✏️ Taakje aanpassen'}</h3>
        <div class="veld">Prentje<div class="stapper"><input name="emoji" value="${esc(t.emoji)}" maxlength="8" style="width:70px;font-size:28px;text-align:center"><span class="emovb">${ico(t.emoji)}</span></div>
          <div class="emokeuze">${EMOJIS.map((e) => `<button data-actie="emoji" data-e="${e}">${ico(e)}</button>`).join('')}</div></div>
        <div class="veld">Naam<input type="text" name="naam" value="${esc(t.naam)}" maxlength="40" placeholder="bv. Tafel dekken"></div>
        <div class="veld">Punten<div class="stapper"><button class="ib" data-actie="stap" data-v="-1">−</button><b class="puntenwaarde">${t.punten}</b><button class="ib" data-actie="stap" data-v="1">+</button> ⭐</div></div>
        <div class="veld">Soort<select name="soort"><option value="vast" ${t.soort !== 'keuze' ? 'selected' : ''}>📋 Vast taakje (altijd in de lijst)</option><option value="keuze" ${t.soort === 'keuze' ? 'selected' : ''}>✨ Keuze-klusje (mogen ze kiezen)</option></select></div>
        <div class="veld">Voor wie<div class="chips kinderchips">${d.kinderen.map((k) => `<button class="chip ${t.kinderen.includes(k.id) ? 'aan' : ''}" data-actie="chip" data-id="${k.id}" data-leeftijd="${+k.leeftijd || 0}">${esc(k.avatar)} ${esc(k.naam)} <small>${+k.leeftijd ? k.leeftijd + ' j' : ''}</small></button>`).join('')}</div>
          <div class="chips" style="margin-top:4px">${[...new Set(d.kinderen.map((k) => +k.leeftijd || 0).filter((x) => x))].sort((a, b) => a - b).map((j) => `<button class="chip" data-actie="vanaf" data-j="${j}" style="font-size:14px;padding:5px 11px">vanaf ${j} jaar</button>`).join('')}</div></div>
        <div class="veld">Wanneer<select name="moment">${Object.keys(MOMENTEN).map((m) => {
          const w = (d.momenten || {})[m];
          return `<option value="${m}" ${(t.moment || 'dag') === m ? 'selected' : ''}>${MOMENTEN[m][0]} ${MOMENTEN[m][1]}${w ? ` (${w[0]}–${w[1]})` : ''}</option>`;
        }).join('')}</select></div>
        <div class="veld">Hoe vaak<select name="herhaling">
          ${[['dagelijks', 'Elke dag'], ['dagen', 'Op bepaalde dagen'], ['wekelijks', '1× per week'], ['eenmalig', 'Eén keer']].map(([v, n]) => `<option value="${v}" ${(t.herhaling === 'ouder' ? 'dagelijks' : t.herhaling) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="veld dagenveld ${t.herhaling === 'dagen' ? '' : 'verborgen'}">Welke dagen<div class="chips dagchips">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<button class="chip ${dagen.includes(n) ? 'aan' : ''}" data-actie="chip" data-id="${n}">${DAGKORT[n]}</button>`).join('')}</div></div>
        <div class="veld">⏰ Klaar tegen (leeg = geen vast uur)
          <div class="tijdrij"><select name="tegenDag" class="tegendag ${t.herhaling === 'wekelijks' ? '' : 'verborgen'}">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<option value="${n}" ${(+t.tegenDag || 0) === n ? 'selected' : ''}>${DAGNAAM[n]}</option>`).join('')}</select>
            <input type="time" name="tegen" value="${esc(t.tegen || '')}"><button class="ib" data-actie="geentijd" title="Geen uur">✕</button></div>
          <div class="tegenopties ${t.tegen ? '' : 'verborgen'}">
            <div class="tijdrij"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="pinken" ${t.pinken !== false ? 'checked' : ''}> ✨ Pinken op het scherm</label>
              <input type="number" name="pinkMin" value="${this._pinkMin(t)}" min="0" max="240"> min ervoor</div>
            <div class="tijdrij"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="herinner" ${!t.tegen || t.herinner ? 'checked' : ''}> 🔊 Herinnering op de Nest</label>
              <input type="number" name="herinnerMin" value="${t.herinnerMin == null ? 10 : +t.herinnerMin}" min="0" max="240"> min ervoor</div>
            <div class="tijdrij"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="laatVervalt" ${t.laatVervalt ? 'checked' : ''}> ⭐ vervalt als het te laat is</label></div>
            <div class="leeg" style="font-size:14px;padding:2px 0 0">Na het uur staat het in het rood "te laat" (mag nog; met ⭐ vervalt: gedaan, maar geen sterretje). Nest enkel tussen 7 en 20.30 u en enkel wie het nog niet deed.</div>
          </div></div>
        <div class="veld">⏳ Minstens … dagen tussen twee keer (0 = geen)<div class="stapper"><input type="number" name="tussen" value="${+t.tussen || 0}" min="0" max="30" style="width:90px"> dagen</div>
          <span style="font-size:14px;opacity:.75;font-weight:600">Bv. vuilbakken: 2 = na een keer pas weer op de 2e dag erna. Bij "wie eerst is" telt de vorige keer van eender wie.</span></div>
        <div class="veld maxveld ${t.herhaling === 'eenmalig' || t.vrij ? 'verborgen' : ''}">Hoeveel keer per ${t.herhaling === 'wekelijks' ? 'week' : 'dag'}<select name="max">${[1, 2, 3, 4, 5].map((n) => `<option ${(+t.max || 1) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="veld"><label style="display:flex;gap:10px;align-items:center;font-size:17px"><input type="checkbox" name="gedeeld" ${t.gedeeld ? 'checked' : ''} style="width:24px;height:24px"> Maar één kind kan het doen (wie eerst is)</label></div>
        <div class="veld"><label style="display:flex;gap:10px;align-items:center;font-size:17px"><input type="checkbox" name="manueel" ${(t.manueel == null && t.herhaling !== 'ouder' && id === 'nieuw') ? (manueelStandaard(t.soort, t.gedeeld, t.kinderen.length) ? 'checked' : '') : manueel(t) ? 'checked' : ''} ${id === 'nieuw' ? 'data-auto="1"' : ''} style="width:24px;height:24px"> 👪 Manuele toewijzing: mama of papa kiest wie het doet (tabel op het startscherm)</label>
          <span style="font-size:14px;opacity:.75;font-weight:600">Het kind ziet het enkel als het hem toegewezen is. "Hoe vaak" bepaalt wanneer het in de tabel staat. Standaard aan bij een keuze-klusje voor meerdere kinderen waarvan maar één het kan doen.</span></div>
        <div class="veld"><label style="display:flex;gap:10px;align-items:center;font-size:17px"><input type="checkbox" name="vrij" ${t.vrij ? 'checked' : ''} style="width:24px;height:24px"> ✏️ Vrij taakje: het kind schrijft zelf wat het deed</label></div>
        <div class="mknoppen" style="display:flex;gap:10px"><button class="knop ja" data-actie="taakopslaan">💾 Opslaan</button><button class="knop" data-actie="annuleer">Annuleren</button></div>
      </div>`;
    }

    // volgende geplande weg/thuis-wissel van een kind (komende 3 weken): { t: Date, weg: bool } of null
    _volgendeWissel(d, k) {
      const nu = new Date();
      let best = null;
      (d.wegSchema || []).filter((r) => (r.kinderen || []).includes(k.id) && r.tijd).forEach((r) => {
        for (let i = 0; i < 22; i++) {
          const t = new Date(nu); t.setDate(nu.getDate() + i);
          if (t.getDay() !== +r.dag) continue;
          const [h, m] = r.tijd.split(':').map(Number); t.setHours(h, m, 0, 0);
          if (t <= nu) continue;
          const wk = Math.floor((new Date(dagKey(t) + 'T12:00:00') - new Date(this._maandagKey(0) + 'T12:00:00')) / (7 * 86400000) + 0.0001);
          if (!this._weekOk(r, wk)) continue;
          if (!best || t < best.t) best = { t, r };
          break;
        }
      });
      if (!best) return null;
      const weg = best.r.actie === 'wissel' ? !k.weg : best.r.actie === 'weg';
      return weg === !!k.weg ? null : { t: best.t, weg };
    }

    // 🧳 wie is er weg (tikken = wisselen) + volgende geplande wissel
    _wegBlok(d) {
      return `<div class="blok"><h3>🧳 Wie is er weg?</h3>
          <div class="chips">${d.kinderen.map((k) => {
            const v = this._volgendeWissel(d, k);
            const wanneer = v ? `<small style="display:block;font-size:13px;opacity:.8">→ ${v.weg ? '🧳 weg' : '🏠 thuis'} ${DAGKORT[v.t.getDay()]} ${v.t.getDate()}/${v.t.getMonth() + 1} ${pad(v.t.getHours())}:${pad(v.t.getMinutes())}</small>` : '';
            return `<button class="chip ${k.weg ? '' : 'aan'}" data-actie="wegwissel" data-k="${k.id}" style="text-align:left">${esc(k.avatar)} ${esc(k.naam)}: ${k.weg ? '🧳 weg' : '🏠 thuis'}${wanneer}</button>`;
          }).join('')}</div>
          <div class="leeg" style="font-size:15px">Tik om te wisselen. Weg = slaat de beurtrol over en geen Nest-herinneringen; blijft zo tot je het terugzet of tot het volgende geplande moment (Instellingen → Automatisch weg / thuis).</div></div>`;
    }

    _kinderenFormulier(d) {
      return `${this._wegBlok(d)}
        <div class="blok formulier kindform">${d.kinderen.map((k) => `<div class="rij kindbewerk" data-kind="${k.id}">
          <label class="veld">Dier<input name="avatar" value="${esc(k.avatar)}" maxlength="8" style="font-size:28px;text-align:center;width:52px"></label>
          <label class="veld">Naam<input type="text" name="naam" value="${esc(k.naam)}" maxlength="20"></label>
          <label class="veld">Kleur<input type="color" name="kleur" value="${esc(k.kleur)}" style="width:60px;height:46px;border:none;background:none"></label>
          <label class="veld breed">Leeftijd (voor "vanaf … jaar" bij de taakjes)<input type="number" name="leeftijd" value="${+k.leeftijd || ''}" min="2" max="25" style="width:90px"></label>
          <div class="emokeuze breed">${AVATARS.map((e) => `<button data-actie="avatar" data-e="${e}">${ico(e)}</button>`).join('')}</div>
        </div>`).join('')}
        <br><button class="knop ja" data-actie="kinderenopslaan">💾 Opslaan</button></div>`;
    }

    _puntenHtml(d) {
      return `<div class="blok">${d.kinderen.map((k) => `<div class="rij"><span class="em">${esc(k.avatar)}</span>
          <span class="nm">${esc(k.naam)}: ${k.punten} ⭐<span class="sub">ooit verdiend: ${k.totaal} ⭐ · spaardoel: ${this._doelTekst(d, k)}</span></span>
          <span class="acties">${[-5, -1, 1, 5].map((p) => `<button class="ib" data-actie="bonus" data-kind="${k.id}" data-p="${p}">${p > 0 ? '+' : '−'}${Math.abs(p)}</button>`).join('')}</span></div>`).join('')}</div>
        <div class="leeg" style="font-size:15px">+/− = bonus of correctie (komt in de geschiedenis). Beloningen kopen de kinderen zelf in het winkeltje.</div>`;
    }

    _strafHtml(d) {
      const sk = d.kinderen.some((k) => k.id === this._scherm.sk) ? this._scherm.sk : (d.kinderen[0] || {}).id;
      const kind = d.kinderen.find((k) => k.id === sk);
      const maandag = new Date(); maandag.setHours(0, 0, 0, 0); maandag.setDate(maandag.getDate() - ((maandag.getDay() + 6) % 7));
      const week = d.log.filter((e) => e.s === 'straf' && e.ts >= maandag.getTime() / 1000);
      const perKind = d.kinderen.map((k) => {
        const w = week.filter((e) => e.k === k.id);
        return `<span class="chip" style="cursor:default">${esc(k.avatar)} ${esc(k.naam)}: ${w.length ? `😕 ${w.length}${w.some((e) => e.p) ? ` (${w.reduce((n, e) => n + e.p, 0)} ⭐)` : ''}` : '✓ geen'}</span>`;
      }).join('');
      const rijen = week.slice().reverse().map((e) => {
        const k = d.kinderen.find((x) => x.id === e.k) || { avatar: '❓', naam: e.k };
        const t = new Date(e.ts * 1000);
        return `<div class="rij"><span class="em">${esc(k.avatar)}</span><span class="nm">${esc(k.naam)} · ${ico(e.x)}<span class="sub">${DAGKORT[t.getDay()]} ${t.getDate()}/${t.getMonth() + 1} ${pad(t.getHours())}:${pad(t.getMinutes())}${e.g ? ' · gezien' : ' · nog niet gezien'}${e.v && e.v !== -e.p ? ` · had maar ${-e.p} ⭐` : ''}</span></span>
          <b style="color:#ff7a66">${e.p ? `${e.p} ⭐` : '😕'}</b>
          <span class="acties"><button class="ib" data-actie="ongedaan" data-i="${esc(e.i)}" title="Ongedaan maken">↩</button></span></div>`;
      }).join('');
      const lijst = (d.straffen || []).map((x) => `<div class="rij${actief(x) ? '' : ' inactief'}"><span class="em">${ico(x.emoji)}</span>
        <span class="nm">${esc(x.naam)}<span class="sub">${actief(x) ? '' : '🚫 inactief · '}${+x.punten ? `−${x.punten} ⭐` : 'enkel een 😕, geen sterretjes eraf'}</span></span>
        <span class="acties"><button class="ib" data-actie="actief" data-soort="straf" data-id="${esc(x.id)}" title="${actief(x) ? 'Verbergen voor de kinderen' : 'Weer tonen aan de kinderen'}">${actief(x) ? '👁️' : '🚫'}</button><button class="ib" data-actie="bewerks" data-s="${esc(x.id)}">✏️</button><button class="ib" data-actie="strafweg" data-s="${esc(x.id)}">🗑️</button></span></div>`).join('');
      return `<div class="blok"><h3>😕 Strafpuntje geven</h3>
          <div class="chips" style="margin-bottom:14px">${d.kinderen.map((k) => `<button class="chip ${k.id === sk ? 'aan' : ''}" data-actie="skind" data-k="${k.id}">${esc(k.avatar)} ${esc(k.naam)} <small>${k.punten} ⭐</small></button>`).join('')}</div>
          ${kind && (d.straffen || []).filter(actief).length ? `<div class="raster">${d.straffen.filter(actief).map((x) => `<button class="tegel strafknop" data-actie="straf" data-s="${esc(x.id)}">
            <span class="emo">${ico(x.emoji)}</span><span class="tnaam">${esc(x.naam)}</span><span class="sterren">${+x.punten ? `−${x.punten} ⭐` : '😕'}</span></button>`).join('')}</div>` : '<div class="leeg">Nog geen strafpuntjes in de lijst</div>'}
          <div class="leeg" style="font-size:15px">De sterretjes gaan van het potje af (nooit onder 0). ${kind ? esc(kind.naam) : 'Het kind'} ziet het de volgende keer in een venstertje, in 📅 Mijn week en op het startscherm (vak "Strafpuntjes deze week").</div></div>
        <div class="blok"><h3>📅 Deze week</h3><div class="chips" style="margin-bottom:8px">${perKind}</div>${rijen || '<div class="leeg">Geen strafpuntjes deze week 🎉</div>'}</div>
        <button class="knop ja" data-actie="bewerks" data-s="">➕ Nieuw strafpuntje</button><br><br>
        <div class="blok"><h3>📝 Lijst</h3>${lijst || '<div class="leeg">Nog geen</div>'}</div>`;
    }

    _strafFormulier(d) {
      const id = this._scherm.bewerkS;
      const x = (d.straffen || []).find((y) => y.id === id) || { naam: '', emoji: '😕', punten: 1 };
      return `<div class="blok formulier" data-s="${esc(id === 'nieuw' ? '' : id)}">
        <h3>${id === 'nieuw' ? '➕ Nieuw strafpuntje' : '✏️ Strafpuntje aanpassen'}</h3>
        <div class="veld">Prentje<div class="stapper"><input name="emoji" value="${esc(x.emoji)}" maxlength="8" style="width:70px;font-size:28px;text-align:center"><span class="emovb">${ico(x.emoji)}</span></div>
          <div class="emokeuze">${STRAF_EMOJIS.map((e) => `<button data-actie="emoji" data-e="${e}">${ico(e)}</button>`).join('')}</div></div>
        <div class="veld">Naam<input type="text" name="naam" value="${esc(x.naam)}" maxlength="40" placeholder="bv. Boterhammen vergeten"></div>
        <div class="veld">Sterretjes eraf (0 = enkel een 😕)<div class="stapper"><button class="ib" data-actie="sstap" data-v="-1">−</button><b class="puntenwaarde">${+x.punten || 0}</b><button class="ib" data-actie="sstap" data-v="1">+</button> ⭐</div></div>
        <div class="mknoppen" style="display:flex;gap:10px"><button class="knop ja" data-actie="strafopslaan">💾 Opslaan</button><button class="knop" data-actie="annuleers">Annuleren</button></div>
      </div>`;
    }

    _geschiedenisHtml(d) {
      const f = this._scherm.filter;
      const chips = `<div class="chips" style="margin-bottom:12px"><button class="chip ${!f ? 'aan' : ''}" data-actie="gfilter" data-k="">Iedereen</button>${d.kinderen.map((k) => `<button class="chip ${f === k.id ? 'aan' : ''}" data-actie="gfilter" data-k="${k.id}">${esc(k.avatar)} ${esc(k.naam)}</button>`).join('')}</div>`;
      const rijen = d.log.filter((e) => e.s !== 'extra' && e.s !== 'stap' && (!f || e.k === f)).slice(-120).reverse().map((e) => {
        const k = d.kinderen.find((x) => x.id === e.k) || { avatar: '❓', naam: e.k };
        const t = new Date(e.ts * 1000);
        return `<div class="rij"><span class="em">${esc(k.avatar)}</span><span class="nm">${esc(k.naam)} · ${e.s === 'aankoop' ? '🛍️ ' : e.s === 'straf' ? '😕 ' : e.s === 'geweigerd' ? '🟠 ' : e.s === 'nietnodig' ? '✕ ' : e.s === 'toewijzing' ? '📌 ' : ''}${ico(e.x)}${e.s === 'geweigerd' ? ' · geweigerd' : e.s === 'nietnodig' ? ' · vandaag niet nodig' : e.s === 'toewijzing' ? ' · toegewezen' : ''}${e.s === 'aankoop' ? (e.st === 'wacht' ? ' ⏳' : ' ✓') : ''}<span class="sub">${DAGKORT[t.getDay()]} ${t.getDate()}/${t.getMonth() + 1} ${pad(t.getHours())}:${pad(t.getMinutes())}</span></span>
          <b style="color:${ptKleur(e)}">${e.s === 'straf' && !e.p ? '😕' : e.s === 'nietnodig' ? '✕' : e.s === 'toewijzing' ? '📌' : `${e.p > 0 ? '+' : ''}${e.p} ⭐`}</b>
          <span class="acties"><button class="ib" data-actie="ongedaan" data-i="${esc(e.i)}" title="Ongedaan maken">↩</button></span></div>`;
      }).join('');
      return `${chips}<div class="blok">${rijen || '<div class="leeg">Nog niets gebeurd</div>'}</div><div class="leeg" style="font-size:15px">Geschiedenis van de laatste ${DAGEN_BEWAREN} dagen. Per dag en per week: tik op een kind → 📅 Mijn week.</div>`;
    }

    _instellingenHtml(d) {
      return `${this._wegBlok(d)}<div class="blok formulier"><h3>🔢 Pincode oudermodus</h3>
          <div class="veld">Nieuwe pincode (4 cijfers)<input type="text" name="pin" inputmode="numeric" maxlength="4" value="${esc(d.pin || '')}" style="width:120px"></div>
          <label class="veld" style="flex-direction:row;gap:10px;align-items:center"><input type="checkbox" name="geluid" ${d.geluid !== false ? 'checked' : ''} style="width:24px;height:24px"> 🔊 Geluidjes</label>
          <div class="veld" style="margin-top:6px">🫙 Potje vol bij<div class="stapper"><input type="number" name="potGrootte" value="${+d.potGrootte >= 0 ? +d.potGrootte : 100}" min="0" max="1000" step="5" style="width:110px"> ⭐</div>
            <span style="font-size:14px;opacity:.75;font-weight:600">Hoeveel sterretjes in een vol potje (voor alle kinderen). 0 = het potje vult tot het spaardoel (volgende beloning of 🎯).</span></div>
          <h3 style="margin-top:16px">🕒 Dagmomenten</h3>
          ${['ochtend', 'naschool', 'avond'].map((m) => { const w = (d.momenten || {})[m] || ['', '']; return `<div class="tijdrij" data-moment="${m}"><span class="lbl">${MOMENTEN[m][0]} ${MOMENTEN[m][1]}</span>van <input type="time" name="van" value="${esc(w[0])}"> tot <input type="time" name="tot" value="${esc(w[1])}"></div>`; }).join('')}
          <h3 style="margin-top:16px">🔊 Herinnering op de Nest (woonkamer)</h3>
          <div class="leeg" style="font-size:15px;padding-top:0">Zegt welke vaste taakjes van dat moment nog open staan, bv. "Jules: tanden poetsen en bed opmaken". Enkel tussen 7 en 20.30 u en enkel als er iets open staat (avond: ook de taakjes voor de hele dag). Een herinnering vlak vóór een vast uur stel je in bij het taakje zelf (⏰ Klaar tegen).</div>
          ${(d.herinneringen || []).map((h, j) => `<div class="tijdrij" data-h="${j}"><label><input type="checkbox" name="aan" ${h.aan ? 'checked' : ''}></label><span class="lbl">${(MOMENTEN[h.moment] || MOMENTEN.dag).join(' ')}</span>om <input type="time" name="tijd" value="${esc(h.tijd)}">
            <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" name="weekend" ${h.weekend ? 'checked' : ''}> ook in het weekend</label></div>`).join('')}
          <h3 style="margin-top:16px">🧳 Automatisch weg / thuis</h3>
          <div class="leeg" style="font-size:15px;padding-top:0">Op deze momenten zet Home Assistant de gekozen kinderen vanzelf op weg of thuis (ook als de kiosk uit staat). "Wissel" = omdraaien. Om de 2 weken: kies of het deze week wel of niet geldt.</div>
          ${(d.wegSchema || []).map((r, j) => `<div class="tijdrij" data-ws="${j}">
            <select name="dag">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<option value="${n}" ${+r.dag === n ? 'selected' : ''}>${DAGNAAM[n]}</option>`).join('')}</select>
            <input type="time" name="tijd" value="${esc(r.tijd || '')}">
            <select name="herh">${(() => {
              const dezeWeek = this._weekOk(r, 0);
              const w = +r.weken > 1 ? (dezeWeek ? 'w2a' : 'w2b') : 'w1';
              return [['w1', 'elke week'], ['w2a', 'om de 2 weken, deze week wel'], ['w2b', 'om de 2 weken, deze week niet']].map(([v, n]) => `<option value="${v}" ${w === v ? 'selected' : ''}>${n}</option>`).join('');
            })()}</select>
            <select name="actie">${[['wissel', '🔁 wissel'], ['weg', '🧳 weg'], ['thuis', '🏠 thuis']].map(([v, n]) => `<option value="${v}" ${(r.actie || 'wissel') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
            <span class="chips wskids">${d.kinderen.map((k) => `<button class="chip ${(r.kinderen || []).includes(k.id) ? 'aan' : ''}" data-actie="chip" data-id="${k.id}" style="padding:5px 10px;font-size:15px">${esc(k.avatar)} ${esc(k.naam)}</button>`).join('')}</span>
            <button class="ib" data-actie="wsweg" data-j="${j}" title="Verwijderen">🗑️</button></div>`).join('') || '<div class="leeg" style="font-size:15px">Nog geen momenten.</div>'}
          <button class="knop klein" data-actie="wsnieuw">➕ Moment toevoegen</button>
          <br><br><button class="knop ja" data-actie="instopslaan">💾 Opslaan</button></div>
        <div class="blok"><h3>💾 Reservekopie</h3>
          <div class="leeg" style="font-size:15px">Kopieer deze tekst ergens naartoe als reservekopie, of plak een kopie en kies "Terugzetten".</div>
          <textarea class="kopie">${esc(JSON.stringify(d))}</textarea><br><br>
          <button class="knop" data-actie="terugzetten">⤴️ Terugzetten</button></div>
        <div class="blok"><h3>🧹 Opnieuw beginnen</h3>
          <button class="knop rood" data-actie="nul">Alle potjes op 0</button></div>`;
    }

    _formulierOpen() {
      const tab = this._scherm.tab || 'taken';
      return !!(this._scherm.bewerk || this._scherm.bewerkW || this._scherm.bewerkS || tab === 'kinderen' || tab === 'instellingen' || tab === 'routine') && !!this._main.querySelector('.formulier');
    }

    // ---------- klikken ----------
    _klik(e) {
      const el = e.target.closest('[data-actie]');
      if (!el) return;
      const a = e.nu || el.dataset.actie;
      const d = this._data();
      const s = this._scherm;
      const ga = (scherm) => { this._scherm = scherm; this._sleutel = null; this._render(); this._main.scrollIntoView && window.scrollTo && window.scrollTo(0, 0); };
      if (a === 'start') { if (!d) { this._wijzig(() => {}); this._render(); } }
      else if (a === 'kind') {
        // dierengeluid van het kind, hoogstens 1× per minuut per kind
        const kk = d && d.kinderen.find((x) => x.id === el.dataset.kind);
        this._dierT = this._dierT || {};
        if (kk && Date.now() - (this._dierT[kk.id] || 0) > 60000) { this._dierT[kk.id] = Date.now(); Geluid.dier(kk.avatar); } else Geluid.tik();
        this._anim = null; this._netGedaan = null; ga({ naam: 'kind', kid: el.dataset.kind }); this._toonStraf(el.dataset.kind); }
      else if (a === 'naarhuis') { Geluid.tik(); history.pushState(null, '', this._c.terug); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }
      else if (a === 'home') {
        Geluid.tik(); this._pin = '';
        if (s.naam === 'ouder' || s.naam === 'controle') ouderOpenZet(false);
        const terug = s.naam === 'ouder' && this._ouderTerug;
        this._ouderTerug = null;
        ga({ naam: 'overzicht' });
        if (terug && terug !== location.pathname) { history.pushState(null, '', terug); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }
      }
      else if (a === 'ouder') {
        Geluid.tik();
        if ((this._hass.user && this._hass.user.is_admin) || ouderOpen()) ga({ naam: 'ouder', tab: 'vandaag' });
        else { this._pin = ''; this._pinFout = false; this._pinDoel = null; ga({ naam: 'pin' }); }
      } else if (a === 'controle') {
        Geluid.tik();
        this._ctrlFilter = 'alles'; this._ctrlKind = null;
        if ((this._hass.user && this._hass.user.is_admin) || ouderOpen()) ga({ naam: 'controle' });
        else { this._pin = ''; this._pinFout = false; this._pinDoel = 'controle'; ga({ naam: 'pin' }); }
      } else if (a === 'kfilter') { Geluid.tik(); this._ctrlFilter = el.dataset.v; this._render(); }
      else if (a === 'knieuw' && d) {
        // ➕ zelf beschreven taakje → meteen een nieuw taakje (keuze, elke dag, wie het deed); de logregel(s) met dezelfde
        // tekst worden dat taakje (ouder 02/12). Daarna aan te passen in oudermodus → Taakjes.
        const e2 = d.log.find((x) => x.i === el.dataset.i);
        if (!e2) return;
        const deel = (x) => { const tx = String(x || ''); const sp = tx.indexOf(' '); return sp > 0 ? [tx.slice(0, sp), tx.slice(sp + 1).trim()] : ['', tx.trim()]; };
        const [em, naam] = deel(e2.x);
        if (!naam) return;
        const vrijIds = new Set(d.taken.filter((t) => t.vrij).map((t) => t.id));
        const zelfde = d.log.filter((x) => x.s === 'taak' && vrijIds.has(x.t) && deel(x.x)[1].toLowerCase() === naam.toLowerCase());
        const id = 't' + nieuwId();
        const kids = [...new Set(zelfde.map((x) => x.k))].filter((k) => d.kinderen.some((y) => y.id === k));
        const nieuw = { id, naam, emoji: !em || em === '✨' ? '⭐' : em, punten: Math.max(1, Math.min(5, +e2.p || 1)), soort: 'keuze', kinderen: kids.length ? kids : [e2.k],
          herhaling: 'dagelijks', max: 1, gedeeld: false, moment: 'dag', sinds: Math.min(...zelfde.map((x) => x.ts), Math.round(Date.now() / 1000)) };
        const ids = new Set(zelfde.map((x) => x.i));
        Geluid.pling(0);
        this._wijzig((x) => {
          x.taken.push(nieuw);
          x.log.forEach((y) => { if (ids.has(y.i)) y.t = id; });
          x.vrijeTeksten = (Array.isArray(x.vrijeTeksten) ? x.vrijeTeksten : []).filter((v) => String(v.t).toLowerCase() !== naam.toLowerCase());
        });
        this._toast(`➕ ${ico(nieuw.emoji)} ${esc(naam)} is nu een taakje (aanpassen: oudermodus → Taakjes)`);
        this._sleutel = null;
        this._render();
      }
      else if (a === 'kkind') { Geluid.tik(); this._ctrlKind = this._ctrlKind === el.dataset.k ? null : el.dataset.k; this._render(); }
      else if (a === 'keur') this._keur(el.dataset.i, el.dataset.v === 'ja');
      else if (a === 'kweg') {
        const e2 = d && d.log.find((x) => x.i === el.dataset.i);
        const kk = e2 && d.kinderen.find((x) => x.id === e2.k);
        if (e2) this._vraag(`🗑️ Verwijderen?<br><span style="font-size:19px">${esc(kk ? kk.naam : '')}: ${ico(e2.x)}</span><br><span style="font-size:16px;opacity:.8">${e2.s === 'nietnodig' ? 'Het taakje moet vandaag dan toch gebeuren.' : e2.s === 'geweigerd' ? 'De sterretjes waren al af.' : `${e2.p} ⭐ gaan van het potje af.`} Het verdwijnt helemaal uit de lijst.</span>`, '🗑️ Verwijderen').then((ja) => { if (ja) this._ongedaan(el.dataset.i); });
      }
      else if (a === 'kster') this._kster(el.dataset.i, +el.dataset.v);
      else if (a === 'keuralles') this._keurAlles();
      else if (a === 'cijfer') {
        Geluid.tik();
        this._pin = (this._pin || '') + el.dataset.c;
        this._pinFout = false;
        if (this._pin.length >= 4) {
          if (d && this._pin === String(d.pin || '2468')) { this._pin = ''; this._ouderTerug = null; ouderOpenZet(true); ga(this._pinDoel === 'controle' ? { naam: 'controle' } : { naam: 'ouder', tab: 'vandaag' }); return; }
          this._pinFout = true; this._pin = ''; Geluid.oeps();
        }
        this._render();
      } else if (a === 'wis') { this._pin = (this._pin || '').slice(0, -1); this._render(); }
      else if ((a === 'doe' || a === 'wacht' || a === 'terugvraag') && d && (d.kinderen.find((x) => x.id === s.kid) || {}).weg) {
        Geluid.oeps(); this._toast('🧳 Je bent weg: taakjes kunnen nu niet');
      }
      else if (a === 'aanwezig' && d) {
        // wisselen gebeurt na 1 s ingedrukt houden (_nnkStart); kort tikken = uitleg
        if (!this._nnk && Date.now() - (this._houdKlaar || 0) > 1500) this._toast('🏠🧳 Hou 1 seconde ingedrukt om thuis/weg te wisselen');
      }
      else if (a === 'doe' && d) {
        // afvinken gebeurt na 1 s ingedrukt houden (_nnkStart, ouder 30/11); kort tikken = uitleg
        if (!this._nnk && Date.now() - (this._houdKlaar || 0) > 1500) { Geluid.tik(); this._toast('👆 Hou de tegel 1 seconde ingedrukt om af te vinken'); }
      }
      else if (a === 'doeNu' && d) {
        const t = d.taken.find((x) => x.id === el.dataset.taak);
        if (t && t.vrij) {
          Geluid.tik();
          this._vraagTekst(`${ico(t.emoji)} Wat heb je gedaan?`, 'of typ het zelf, bv. auto uitgeladen', this._suggesties(d, s.kid), +t.punten || 1).then(async (r) => {
            if (!r) return;
            const d2 = this._data();
            const echt = r.tid && d2.taken.find((x) => x.id === r.tid);
            if (echt) {
              // bestaand taakje gekozen → telt als dat taakje (met zijn eigen sterretjes)
              if (this._status(d2, echt, s.kid, new Date()).klaar) { Geluid.oeps(); this._toast(`✅ ${ico(echt.emoji)} ${esc(echt.naam)} heb je vandaag al gedaan`); return; }
              this._doe(s.kid, echt.id, el);
              return;
            }
            // zelf beschreven → eerst een prentje kiezen
            const em = await this._kiesIcoon(r.tekst, r.emoji);
            if (em) this._doe(s.kid, t.id, el, r.tekst, r.punten, em);
          });
        } else this._doe(s.kid, el.dataset.taak, el);
      }
      else if (a === 'terugvraag' && d) this._terugVraag(s.kid, el.dataset.taak);
      else if (a === 'vast') this._vast();
      else if (a === 'toewijzen') { Geluid.tik(); ga({ naam: 'toewijzen' }); }
      else if (a === 'toesectie') { const t = this._toeDicht || (this._toeDicht = { toe: false, nn: true }); t[el.dataset.s] = !t[el.dataset.s]; Geluid.tik(); this._sleutel = null; this._render(); }
      else if (a === 'toeopen') { this._toeOpen = !this._toeOpen; Geluid.tik(); this._sleutel = null; this._render(); }
      else if (a === 'otoe' || a === 'onnvd' || a === 'odup' || a === 'oweg') {
        // gebeurt na 1 s ingedrukt houden (_nnkStart); kort tikken = uitleg
        if (!this._nnk && Date.now() - (this._houdKlaar || 0) > 1500) { Geluid.tik(); this._toast('👆 Hou het knopje 1 seconde ingedrukt'); }
      }
      else if (a === 'otoeNu') this._toewijs(el.dataset.t, el.dataset.k, el.dataset.n);
      else if (a === 'odupNu') this._toeDupliceer(el.dataset.t);
      else if (a === 'owegNu') this._toeExtraWeg(el.dataset.t, el.dataset.n);
      else if (a === 'onnvdNu') this._toeNietNodig(el.dataset.t);
      else if (a === 'nnopen') { this._nnOpen = !this._nnOpen; Geluid.tik(); this._sleutel = null; this._render(); }
      else if (a === 'nnk') { if (!this._nnk && Date.now() - (this._houdKlaar || 0) > 1500) this._toast('✕ Hou het rode kruisje 1 seconde ingedrukt als het vandaag niet nodig is'); }
      else if (a === 'niets') Geluid.oeps();
      else if (a === 'wacht') { Geluid.oeps(); this._toast(`⏳ Dit mag pas weer over ${el.dataset.n} ${+el.dataset.n === 1 ? 'dag' : 'dagen'}`); }
      else if (a === 'weergave') { Geluid.tik(); ga(Object.assign({}, s, { weergave: el.dataset.w, week: 0, dag: null })); }
      else if (a === 'week') { Geluid.tik(); ga(Object.assign({}, s, { week: Math.max(-2, Math.min(0, (s.week || 0) + +el.dataset.v)), dag: null })); }
      else if (a === 'dag') { Geluid.tik(); ga(Object.assign({}, s, { dag: el.dataset.dag })); }
      else if (a === 'gfilter') ga(Object.assign({}, s, { filter: el.dataset.k || null }));
      else if (a === 'straks') { Geluid.tik(); this._toast('⏰ Dat is voor straks'); }
      else if (a === 'koop' && d) this._koop(s.kid, el.dataset.w);
      else if (a === 'spaar' && d) this._spaar(s.kid, el.dataset.w);
      else if (a === 'gegeven') this._gegeven(el.dataset.i);
      else if (a === 'weiger') this._vraag('Weigeren? De sterretjes gaan terug in het potje.', '✕ Weigeren').then((ja) => { if (ja) this._ongedaan(el.dataset.i); });
      else if (a === 'bewerkw') ga({ naam: 'ouder', tab: 'winkel', bewerkW: el.dataset.w || 'nieuw' });
      else if (a === 'annuleerw') ga({ naam: 'ouder', tab: 'winkel' });
      else if (a === 'wstap') { const b = this._main.querySelector('.puntenwaarde'); b.textContent = Math.max(1, Math.min(1000, +b.textContent + +el.dataset.v)); }
      else if (a === 'beloningopslaan') this._beloningOpslaan();
      else if (a === 'beloningweg') this._beloningWeg(el.dataset.w);
      // strafpuntjes
      else if (a === 'skind') { Geluid.tik(); ga(Object.assign({}, s, { sk: el.dataset.k })); }
      // strafpuntje vanuit het 😕-scherm van het kind (ouder 03/12): geen pincode, een ouder keurt het later in ✔️ Controleren
      else if (a === 'kstraf' && d) this._straf(el.dataset.k, el.dataset.s, true);
      else if (a === 'straf' && d) this._straf(s.sk && d.kinderen.some((k) => k.id === s.sk) ? s.sk : (d.kinderen[0] || {}).id, el.dataset.s);
      else if (a === 'bewerks') ga({ naam: 'ouder', tab: 'straf', sk: s.sk, bewerkS: el.dataset.s || 'nieuw' });
      else if (a === 'annuleers') ga({ naam: 'ouder', tab: 'straf', sk: s.sk });
      else if (a === 'sstap') { const b = this._main.querySelector('.puntenwaarde'); b.textContent = Math.max(0, Math.min(50, +b.textContent + +el.dataset.v)); }
      else if (a === 'strafopslaan') this._strafOpslaan();
      else if (a === 'actief') this._wisselActief(el.dataset.soort, el.dataset.id);
      else if (a === 'manueelwissel') this._wisselManueel(el.dataset.id);
      else if (a === 'wsnieuw' || a === 'wsweg') {
        // eerst wat er al ingevuld is bewaren, dan een moment toevoegen of verwijderen
        this._instOpslaan(a === 'wsnieuw' ? { nieuw: true } : { weg: +el.dataset.j });
      }
      else if (a === 'wegwissel') {
        Geluid.tik();
        const kk = d && d.kinderen.find((x) => x.id === el.dataset.k);
        this._wijzig((x) => { const y = x.kinderen.find((z) => z.id === el.dataset.k); if (y) { if (y.weg) delete y.weg; else y.weg = true; } });
        if (kk) this._toast(kk.weg ? `🏠 ${esc(kk.naam)} is terug thuis` : `🧳 ${esc(kk.naam)} is weg`);
        this._sleutel = null;
        this._render();
      }
      else if (a === 'strafweg') this._strafWeg(el.dataset.s);
      else if (a === 'geentijd') { const f = el.closest('.formulier'); f.querySelector('[name=tegen]').value = ''; f.querySelector('.tegenopties').classList.add('verborgen'); }
      else if (a === 'toastterug') {
        const e3 = d && d.log.find((x) => x.i === el.dataset.i);
        if (this._terugRest(e3)) this._ongedaan(el.dataset.i); else this._vast();
        this._weg('.toast');
      }
      // oudermodus
      else if (a === 'oaf') this._ouderDoe(el.dataset.k, el.dataset.t);
      else if (a === 'onn') this._nietNodig(el.dataset.k, el.dataset.t);
      else if (a === 'oterug') this._ongedaan(el.dataset.i);
      else if (a === 'otab') ga({ naam: 'ouder', tab: el.dataset.tab });
      else if (a === 'bewerk') { this._voorinvul = null; ga({ naam: 'ouder', tab: 'taken', bewerk: el.dataset.taak || 'nieuw' }); }
      else if (a === 'annuleer') { this._voorinvul = null; ga({ naam: 'ouder', tab: 'taken' }); }
      else if (a === 'emoji') {
        this._main.querySelector('input[name=emoji]').value = el.dataset.e;
        const vb = this._main.querySelector('.emovb'); if (vb) vb.innerHTML = ico(el.dataset.e);
      }
      else if (a === 'avatar') el.closest('[data-kind]').querySelector('input[name=avatar]').value = el.dataset.e;
      else if (a === 'chip') { el.classList.toggle('aan'); this._manueelAuto(); }
      else if (a === 'flexwissel') el.classList.toggle('aan');
      else if (a === 'vanaf') { this._main.querySelectorAll('.kinderchips .chip').forEach((c) => c.classList.toggle('aan', +c.dataset.leeftijd >= +el.dataset.j)); this._manueelAuto(); }
      else if (a === 'stap') { const b = this._main.querySelector('.puntenwaarde'); b.textContent = Math.max(1, Math.min(50, +b.textContent + +el.dataset.v)); }
      else if (a === 'taakopslaan') this._taakOpslaan();
      else if (a === 'taakweg') this._taakWeg(el.dataset.taak);
      else if (a === 'kinderenopslaan') this._kinderenOpslaan();
      else if (a === 'slapenopslaan') this._slapenOpslaan();
      else if (a === 'vakantie') { Geluid.tik(); this._vakantieKies(); }
      else if (a === 'slaapplus') { Geluid.tik(); this._slaapPlusKies(); }
      else if (a === 'rstapNu') this._routineTik(el.dataset.k, el.dataset.s, el);
      else if (a === 'rstap') { if (!this._nnk && Date.now() - (this._houdKlaar || 0) > 1500) { Geluid.tik(); this._toast('👆 Hou de stap even ingedrukt'); } }
      else if (a === 'remo') this._emojiKies(el);
      else if (a === 'rplus') { Geluid.tik(); this._routineInvoeg(el.dataset.k, el.dataset.na); }
      else if (a === 'rdag') {
        Geluid.tik();
        const v = +el.dataset.v;
        const n = v === 0 ? 0 : Math.max(-7, Math.min(14, this._routineDag() + v));
        this._rDag = n ? { n, ts: Date.now() } : null;
        if (this._rWeek) this._rWeek.ts = Date.now();
        if (this._rKeuze) this._rKeuze.ts = Date.now();
        this._sleutel = null; this._render();
      }
      else if (a === 'rweek') { Geluid.tik(); this._rWeek = { kid: el.dataset.k, ts: Date.now() }; this._rKeuze = { m: 'agenda', ts: Date.now() }; this._sleutel = null; this._render(); }
      else if (a === 'wegfix') {
        const kid = el.dataset.k;
        const ouder = this._scherm && this._scherm.naam === 'ouder';
        (ouder ? Promise.resolve(true) : this._vraagPin()).then((ok) => { if (ok) this._wisselThuis(kid); });
      }
      else if (a === 'wegok') {
        let w = {}; try { w = JSON.parse(localStorage.getItem('kt_wegok') || '{}'); } catch (x) { w = {}; }
        const vk = dagKey(new Date());
        Object.keys(w).forEach((k) => { if (!k.startsWith(vk)) delete w[k]; });
        w[el.dataset.s] = 1;
        try { localStorage.setItem('kt_wegok', JSON.stringify(w)); } catch (x) { /* geen opslag */ }
        Geluid.tik(); this._sleutel = null; this._render();
      }
      else if (a === 'agendavers') {
        // 🔄 agenda nu ophalen (ouder 03/12): HA haalt het iCal-adres opnieuw op, daarna leest de kaart opnieuw
        if (this._agVers) return;
        Geluid.tik();
        const d0 = this._data();
        const ent = this._agendaInst(d0).entiteit;
        this._agVers = true; this._sleutel = null; this._render();
        const klaar = (ok) => { setTimeout(() => { this._agVers = false; this._sleutel = null; this._render(); this._agendaLaad(this._data(), true); this._toast(ok ? '🔄 Agenda vernieuwd' : '⚠️ Agenda vernieuwen lukte niet'); }, ok ? 2500 : 0); };
        this._hass.callService('homeassistant', 'update_entity', { entity_id: ent }).then(() => { window.__ktAgVersTs = Date.now(); klaar(true); }).catch(() => klaar(false));
      }
      else if (a === 'belkeuze') { Geluid.tik(); this._belKeuze(); }
      else if (a === 'regelbel') { const t = el.dataset.t; this._wijzig((x) => { const r = Object.assign({}, x.agendaStil || {}); if (r[t]) delete r[t]; else r[t] = true; x.agendaStil = r; }); Geluid.tik(); this._sleutel = null; this._render(); }
      else if (a === 'regelweg') { const t = el.dataset.t; this._wijzig((x) => { const r = Object.assign({}, x.agendaRegels || {}); delete r[t]; x.agendaRegels = r; const ai = Object.assign({}, x.agendaAI || {}); if (ai[t]) { ai[t] = Object.assign({}, ai[t], { wat: 'teruggedraaid' }); x.agendaAI = ai; } }); Geluid.tik(); this._sleutel = null; this._render(); }
      else if (a === 'ouderdicht') { Geluid.tik(); ouderOpenZet(false); this._toast('🔒 Oudermodus gesloten'); this._sleutel = null; this._render(); }
      else if (a === 'rweekuit') { Geluid.tik(); this._rWeek = null; this._rKeuze = null; this._sleutel = null; this._render(); }
      else if (a === 'rmoment') { Geluid.tik(); this._rKeuze = { m: el.dataset.m, ts: Date.now() }; this._sleutel = null; this._render(); }
      else if (a === 'routineouder') {
        Geluid.tik();
        this._vraagPin().then((ok) => {
          if (!ok) return;
          window.__ktOuder = { tab: 'routine', ts: Date.now(), terug: location.pathname };
          history.pushState(null, '', TAAKJES_PAD);
          window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
          window.dispatchEvent(new CustomEvent('kt-ouder'));
        });
      }
      else if (a === 'rkind' || a === 'rmom') { this._rDraft = null; ga(Object.assign({}, s, a === 'rkind' ? { rk: el.dataset.k } : { rm: el.dataset.m })); }
      else if (['rop', 'rneer', 'rweg', 'rnieuw'].includes(a)) {
        this._rSync();
        const st = this._rDraft.stappen; const j = +el.dataset.j;
        if (a === 'rop' && j > 0) st.splice(j - 1, 0, st.splice(j, 1)[0]);
        if (a === 'rneer' && j < st.length - 1) st.splice(j + 1, 0, st.splice(j, 1)[0]);
        if (a === 'rweg') st.splice(j, 1);
        if (a === 'rnieuw') st.push({ id: nieuwId(), e: '⭐', n: '', tijd: '' });
        Geluid.tik(); this._sleutel = null; this._render();
      }
      else if (a === 'rdagen') {
        // 📆 dagen van een stap kiezen (niets aangeduid = elke dag)
        this._rSync();
        const st = this._rDraft.stappen[+el.dataset.j];
        const gekozen = new Set(Array.isArray(st.dagen) ? st.dagen : []);
        let naSport = !!st.naSport;
        let meld = !!st.meldTeLaat;
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.14}px`;
        const teken = () => { bg.innerHTML = `<div class="modal"><div class="mtekst">📆 Op welke dagen?<br><small style="font-size:17px;opacity:.8">${ico(st.e || '⭐')} ${esc(st.n || 'stap')} · niets aangeduid = elke dag</small></div>
          <div class="chips" style="justify-content:center;margin:10px 0 16px">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<button class="chip ${gekozen.has(n) ? 'aan' : ''}" data-dg="${n}">${DAGKORT[n]}</button>`).join('')}</div>
          <div class="chips" style="justify-content:center;margin:0 0 16px"><button class="chip ${naSport ? 'aan' : ''}" data-ns="1">🏃 uur = na het sporten (agenda + 15 min)</button>
            <button class="chip ${meld ? 'aan' : ''}" data-ml="1">🔔 melding als een kwartier te laat</button></div>
          <div class="mknoppen"><button class="knop ja" data-m="1">OK</button><button class="knop" data-m="0">Annuleren</button></div></div>`; };
        teken();
        bg.addEventListener('click', (e) => {
          e.stopPropagation();
          const c = e.target.closest('[data-dg]');
          if (c) { const n = +c.dataset.dg; if (gekozen.has(n)) gekozen.delete(n); else gekozen.add(n); Geluid.tik(); teken(); return; }
          if (e.target.closest('[data-ns]')) { naSport = !naSport; Geluid.tik(); teken(); return; }
          if (e.target.closest('[data-ml]')) { meld = !meld; Geluid.tik(); teken(); return; }
          const b = e.target.closest('[data-m]');
          if (!b && e.target !== bg) return;
          bg.remove();
          if (b && b.dataset.m === '1') { if (gekozen.size) st.dagen = [...gekozen].sort(); else delete st.dagen; if (naSport) st.naSport = true; else delete st.naSport; if (meld) st.meldTeLaat = true; else delete st.meldTeLaat; this._sleutel = null; this._render(); }
        });
        this._root.appendChild(bg);
      }
      else if (a === 'ropslaan') this._routineOpslaan();
      else if (a === 'rstandaard') this._vraag('Deze routine terugzetten naar de standaard?', 'Ja').then((ja) => { if (!ja) return; const r = this._rDraft; this._wijzig((x) => { if (x.routines && x.routines[r.kid]) { const y = Object.assign({}, x.routines[r.kid]); delete y[r.mom]; if (r.mom === 'avond') { delete y.naschool; delete y.samen; } x.routines = Object.assign({}, x.routines, { [r.kid]: y }); } }); this._rDraft = null; this._toast('↺ Standaardroutine'); this._sleutel = null; this._render(); });
      else if (a === 'rkopie') this._routineKopie(el.dataset.k);
      else if (a === 'ralgopslaan') this._routineAlgOpslaan();
      else if (a === 'hobbyopslaan') this._hobbyOpslaan();
      else if (a === 'hnieuw') this._hobbyOpslaan((l) => l.push({ id: nieuwId(), e: '📅', woord: '', mee: '', vertrek: 10 }));
      else if (a === 'hweg') { const j = +el.dataset.j; this._hobbyOpslaan((l) => l.splice(j, 1)); }
      else if (a === 'slaapouder') {
        // pincode hier, dan naar Taakjes → oudermodus, tabblad 😴 Slapen (de kaart daar leest window.__ktOuder)
        Geluid.tik();
        this._vraagPin().then((ok) => {
          if (!ok) return;
          window.__ktOuder = { tab: 'slapen', ts: Date.now(), terug: location.pathname };
          history.pushState(null, '', TAAKJES_PAD);
          window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
          window.dispatchEvent(new CustomEvent('kt-ouder'));
        });
      }
      else if (a === 'slapenwis') {
        const r = this._main.querySelector(`.slaaprij[data-kind="${el.dataset.k}"]`);
        if (!r) return;
        r.querySelectorAll('input[data-dag]').forEach((i) => { i.value = ''; });
        Geluid.tik();
      }
      else if (a === 'bonus') this._bonus(el.dataset.kind, +el.dataset.p);
      else if (a === 'ongedaan') this._ongedaan(el.dataset.i);
      else if (a === 'instopslaan') this._instOpslaan();
      else if (a === 'terugzetten') this._terugzetten();
      else if (a === 'nul') this._vraag('Alle potjes op 0 zetten?', 'Ja, op 0').then((ja) => { if (ja) { this._wijzig((x) => { x.kinderen.forEach((k) => { k.punten = 0; }); }); this._sleutel = null; this._render(); } });
    }

    _wissel(e) {
      const f = e.target.closest('.formulier');
      if (!f) return;
      if (e.target.name === 'manueel') delete e.target.dataset.auto;
      if (e.target.name === 'soort' || e.target.name === 'gedeeld') this._manueelAuto();
      if (e.target.name === 'herhaling') {
        const v = e.target.value;
        f.querySelector('.dagenveld').classList.toggle('verborgen', v !== 'dagen');
        f.querySelector('.maxveld').classList.toggle('verborgen', v === 'eenmalig');
        const td = f.querySelector('.tegendag');
        if (td) td.classList.toggle('verborgen', v !== 'wekelijks');
      }
      if (e.target.name === 'tegen') f.querySelector('.tegenopties').classList.toggle('verborgen', !e.target.value);
    }

    // nieuw taakje: vakje "manuele toewijzing" volgt de standaard tot de ouder het zelf aanklikt
    _manueelAuto() {
      const f = this._main.querySelector('.formulier');
      const c = f && f.querySelector('[name=manueel]');
      if (!c || !c.dataset.auto) return;
      c.checked = manueelStandaard(f.querySelector('[name=soort]').value, f.querySelector('[name=gedeeld]').checked, f.querySelectorAll('.kinderchips .chip.aan').length);
    }

    // ---------- kind doet een taakje ----------
    _doe(kid, tid, tegel, tekst, eigenPunten, eigenIcoon) {
      const d = this._data();
      const t = d.taken.find((x) => x.id === tid);
      const k = d.kinderen.find((x) => x.id === kid);
      if (!t || !k) return;
      const nu = new Date();
      if (this._status(d, t, kid, nu).klaar) return;
      const voor = this._verdeel(d, kid, nu);
      const puntenVan = k.punten;
      // ⏰ te laat = geen ⭐ (ouder 03/12, Jules eten/aankleden): taakje met "⭐ vervalt als het te laat is" na het klaar-tegen-uur
      const dlV = t.laatVervalt && this._deadline(t, nu);
      const teLaat = !!dlV && nu > dlV;
      const pt = teLaat ? 0 : Math.max(1, Math.min(5, +eigenPunten || +t.punten || 1));
      const doelVan = this._doel(d, k, puntenVan);
      const potMax = this._potMax(d, k, puntenVan);
      const hostR = this.getBoundingClientRect();
      const tr = tegel.getBoundingClientRect();
      const van = { x: tr.left + tr.width / 2 - hostR.left, y: tr.top + tr.height * 0.35 - hostR.top };
      const i = nieuwId();
      const nieuw = this._wijzig((x) => {
        const kk = x.kinderen.find((y) => y.id === kid);
        kk.punten += pt;
        kk.totaal = (kk.totaal || 0) + pt;
        x.log.push({ i, ts: Math.round(Date.now() / 1000), k: kid, t: t.id, p: pt, s: 'taak', x: `${(t.vrij && eigenIcoon) || t.emoji} ${tekst || t.naam}${teLaat ? ' (⏰ te laat)' : ''}` });
        if (t.vrij && tekst) {
          x.vrijeTeksten = (Array.isArray(x.vrijeTeksten) ? x.vrijeTeksten : []).filter((v) => v.t.toLowerCase() !== tekst.toLowerCase());
          x.vrijeTeksten.push(Object.assign({ t: tekst, p: pt }, eigenIcoon ? { e: eigenIcoon } : {}));
          x.vrijeTeksten = x.vrijeTeksten.slice(-150);
        }
        if (t.herhaling === 'eenmalig') { const tt = x.taken.find((y) => y.id === t.id); tt.klaar = Object.assign({}, tt.klaar || {}, { [kid]: i }); }
      });
      // eerst tekenen met het oude potje, dan sterretjes laten vliegen en het potje bijvullen
      this._anim = { kid, puntenVan };
      this._netGedaan = t.id;
      this._sleutel = null;
      this._render();
      const nieuweTegel = this._main.querySelector(`.tegel[data-taak="${CSS.escape(t.id)}"]`);
      if (nieuweTegel) nieuweTegel.classList.add('hop');
      if (teLaat) {
        this._anim = null;
        this._netGedaan = null;
        this._sleutel = null;
        this._render();
        Geluid.tik();
        this._toast(`⏰ ${ico(t.emoji)} ${esc(t.naam)}: gedaan, maar te laat (na ${esc(t.tegen)}) → geen sterretje`);
        return;
      }
      const kn = nieuw.kinderen.find((y) => y.id === kid);
      const na = this._verdeel(nieuw, kid, nu);
      this._vlieg(van, pt, () => this._potBij(kid, puntenVan, kn, potMax)).then(() => {
        this._anim = null;
        this._netGedaan = null;
        const genoeg = doelVan.w && puntenVan < doelVan.prijs && kn.punten >= doelVan.prijs;
        const alles = t.soort !== 'keuze' && voor.nuOpen > 0 && na.nuOpen === 0;
        // potje net vol (vaste grootte uit de instellingen)
        const vol = +nieuw.potGrootte > 0 && puntenVan < potMax && kn.punten >= potMax;
        if (genoeg || alles || vol) {
          Geluid.proficiat();
          this._confetti(genoeg || vol ? 260 : 160);
          if (vol && !genoeg) this._vraag(`🎉 ${esc(kn.avatar)} Je potje is vol!<br>${potMax} ⭐ gespaard!<br><span style="font-size:18px;opacity:.8">Kies iets moois in het winkeltje 🛍️</span>`, 'Joepie!', true);
          if (genoeg) this._vraag(`🎉 ${esc(kn.avatar)} Je hebt genoeg sterretjes voor<br>${ico(doelVan.w.emoji)} ${esc(doelVan.w.naam)}!<br><span style="font-size:18px;opacity:.8">Kijk in het winkeltje 🛍️</span>`, 'Joepie!', true);
        }
        this._sleutel = null;
        this._render();
        this._toast(`✓ ${ico(t.emoji)} +${pt} ⭐`, i);
      });
    }

    _potBij(kid, van, kn, prijs) {
      const pot = this._main.querySelector(`.kindkop .potje[data-pot="${kid}"]`);
      if (!pot) return;
      const g = pot.querySelector('.vulling');
      const vast = +(this._data() || {}).potGrootte > 0;
      const volVan = vast ? Math.floor(van / prijs) : 0;
      const volNa = vast ? Math.floor(kn.punten / prijs) : 0;
      const peil = volNa > volVan ? 1 : vast ? (kn.punten - volNa * prijs) / prijs : kn.punten / prijs;
      if (g) g.style.transform = `translateY(${potHoogte(peil)}px)`;
      pot.classList.remove('schud'); void pot.getBoundingClientRect(); pot.classList.add('schud');
      pot.addEventListener('animationend', () => pot.classList.remove('schud'), { once: true });
      if (peil >= 1) pot.classList.add('vol');
      const getal = this._main.querySelector(`.kindkop .potje[data-pot="${kid}"] .getal`);
      if (getal) {
        const start = performance.now();
        const stap = (tt) => {
          const f = Math.min(1, (tt - start) / 700);
          getal.textContent = Math.round(van + (kn.punten - van) * f);
          if (f < 1) requestAnimationFrame(stap);
        };
        requestAnimationFrame(stap);
      }
    }

    _vlieg(van, punten, bijLanding) {
      const pot = this._main.querySelector('.kindkop .potje');
      const hostR = this.getBoundingClientRect();
      const pr = pot ? pot.getBoundingClientRect() : { left: hostR.left + 100, top: hostR.top + 60, width: 100, height: 100 };
      const naar = { x: pr.left + pr.width / 2 - hostR.left, y: pr.top + pr.height * 0.3 - hostR.top };
      const n = Math.max(1, Math.min(punten, 8));
      let geland = false;
      const beloftes = [];
      for (let j = 0; j < n; j++) {
        const el = document.createElement('span');
        el.className = 'vliegster';
        el.textContent = '⭐';
        const sx = van.x + (Math.random() - 0.5) * 40;
        el.style.left = `${sx - 22}px`;
        el.style.top = `${van.y - 22}px`;
        this._laag.appendChild(el);
        const dx = naar.x - sx;
        const dy = naar.y - van.y;
        const anim = el.animate([
          { transform: 'translate(0,0) scale(.4)', opacity: 0 },
          { transform: `translate(${dx * 0.3}px, ${Math.min(dy, 0) * 0.5 - 140}px) scale(1.5) rotate(120deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy}px) scale(.5) rotate(300deg)`, opacity: 1 },
        ], { duration: 900, delay: j * 120, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
        beloftes.push(new Promise((ok) => {
          anim.onfinish = () => {
            el.remove();
            Geluid.pling(j);
            if (!geland) { geland = true; bijLanding(); }
            ok();
          };
        }));
      }
      return Promise.all(beloftes).then(() => new Promise((ok) => setTimeout(ok, 900)));
    }

    // seconden die een kind nog heeft om een afgevinkt taakje zelf terug te zetten (0 = enkel nog de ouder)
    _terugRest(e) {
      if (!e || e.ok || (e.s !== 'taak' && e.s !== 'nietnodig')) return 0;
      return Math.max(0, 10 - (Date.now() / 1000 - e.ts));
    }

    // klok in de kop van het startscherm, zelfde stijl als de groene klok op de Cockpit (ouder 30/11)
    _klokHtml() {
      const n = new Date();
      return `${pad(n.getHours())}<span class="dp">:</span>${pad(n.getMinutes())}`;
    }

    // niets gedaan (ouder 30/11, 03/12: 2 min): scherm van een kind → na 2 min terug naar het startscherm van Taakjes;
    // startscherm (ook Routine/Slapen) → na 2 min terug naar de cockpit (config terug). Klein aftel-cirkeltje rechtsonder.
    // Niet tijdens een venster, animatie of ingedrukt houden; ouder/pincode/controle niet (daar blijft de oude regel van _elkeTik).
    _stilTik() {
      const s = this._scherm || {};
      // ouder 03/12: overal 2 min (was 30 s / 60 s). Routine waar de kiosk zelf naartoe sprong: geen aftelling, die keert terug
      // via de wachter (na 60 min of 10 min na de laatste aanraking)
      const t = window.__ktTerug;
      const sprong = this._c && this._c.scherm === 'routine' && t && t.doel === ROUTINE_PAD && Date.now() < t.tot;
      const basis = s.naam === 'kind' || s.naam === 'toewijzen' ? 120 : (!s.naam || s.naam === 'overzicht') && this._c && this._c.terug ? 120 : 0;
      const vast = !!vastNu() || sprong;
      const grens = vast ? 0 : basis;
      const zichtbaar = this.isConnected && this.offsetParent !== null && document.visibilityState === 'visible';
      if (this._root && (this._root.querySelector('.modalbg') || this._anim || this._nnk)) this._actief = Date.now();
      let ring = this._root && this._root.querySelector('.stilring');
      if (!(basis || vast) || !zichtbaar) { if (ring) ring.style.display = 'none'; return; }
      if (!ring) {
        ring = document.createElement('div');
        ring.className = 'stilring';
        ring.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="achter"/><circle cx="20" cy="20" r="16" class="voor"/></svg><span class="slot">🔒</span>';
        this._root.appendChild(ring);
        // lang indrukken (1,5 s) = 🔒 vast aan/uit (ouder 03/12)
        let tm = null;
        const stop = () => { clearTimeout(tm); tm = null; ring.classList.remove('houd'); };
        ring.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          ring.classList.add('houd');
          tm = setTimeout(() => {
            stop();
            if (navigator.vibrate) navigator.vibrate(40);
            const aan = !vastNu();
            vastZet(aan ? { tot: 0 } : null);
            if (!aan && window.__ktTerug) window.__ktTerug = null;
            this._actief = Date.now();
            Geluid.pling(0);
            this._toast(aan ? '🔒 Scherm blijft staan' : '⏱️ Na 2 min terug');
            this._stilTik();
          }, 1500);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => ring.addEventListener(n, stop));
        ring.addEventListener('click', (e) => { e.stopPropagation(); this._toast('Lang indrukken: 🔒 vast aan/uit'); });
      }
      ring.style.display = '';
      ring.classList.toggle('vast', vast);
      if (vast) { const v = ring.querySelector('.voor'); v.style.strokeDasharray = ''; v.style.strokeDashoffset = '0'; return; }
      const stil = (Date.now() - (this._actief || 0)) / 1000;
      const rest = Math.max(0, grens - stil);
      const omtrek = 2 * Math.PI * 16;
      const voor = ring.querySelector('.voor');
      // één tik vooruit tekenen zodat de 1 s-overgang vloeiend aftelt
      voor.style.strokeDasharray = `${omtrek}`;
      voor.style.strokeDashoffset = `${omtrek * (1 - Math.max(0, rest - 1) / grens)}`;
      if (rest > 0) return;
      this._actief = Date.now();
      if (s.naam === 'kind' || s.naam === 'toewijzen') {
        this._scherm = { naam: 'overzicht' };
        this._sleutel = null;
        this._render();
      } else {
        history.pushState(null, '', this._c.terug);
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
      }
    }

    _aftelTik() {
      this._stilTik();
      const hk = this._root && this._root.querySelector('.hklok');
      if (hk) { const t = this._klokHtml(); if (hk.dataset.t !== t) { hk.dataset.t = t; hk.innerHTML = t; } }
      const els = this._root ? this._root.querySelectorAll('.aftel') : [];
      let klaar = false;
      els.forEach((el) => {
        const s = Math.ceil((+el.dataset.tot - Date.now()) / 1000);
        if (s <= 0) klaar = true; else el.textContent = `↩ ${s}`;
      });
      if (klaar) { this._sleutel = null; this._render(); }
    }

    _terugVraag(kid, tid) {
      const d = this._data();
      const t = d.taken.find((x) => x.id === tid);
      if (!t) return;
      const st = this._status(d, t, kid, new Date());
      if (!st.laatste) return;
      if (!this._terugRest(st.laatste)) { this._vast(); return; }
      // binnen de 10 s: meteen terugdraaien, zonder vraag
      this._ongedaan(st.laatste.i);
      this._toast(`↩ ${ico(t.emoji)} ${esc(t.naam)} teruggezet`);
    }

    // ✕ rood kruisje: 1 s ingedrukt houden = vandaag niet nodig
    _nnkStart(e) {
      // 🧭 routinestap: 0,5 s ingedrukt houden (ouder 03/12, tegen per ongeluk tikken); vult zich van links naar rechts
      const rs = e.target.closest && e.target.closest('.rstap[data-actie="rstap"]');
      if (rs) {
        this._nnkStop();
        rs.classList.add('houd');
        const vul = document.createElement('span');
        vul.className = 'houdvul';
        rs.appendChild(vul);
        const start = Date.now();
        this._nnk = { knop: rs, vul, x: e.clientX, y: e.clientY, start, timer: setTimeout(() => {
          this._nnkStop();
          this._houdKlaar = Date.now();
          this._klik({ target: rs, nu: 'rstapNu' });
        }, 500) };
        const vulR = () => {
          if (!this._nnk || this._nnk.knop !== rs) { vul.remove(); return; }
          const pct = Math.min(100, (Date.now() - start) / 5);
          vul.style.background = `linear-gradient(90deg, rgba(255,255,255,.4) ${pct}%, transparent ${pct}%)`;
          requestAnimationFrame(vulR);
        };
        requestAnimationFrame(vulR);
        return;
      }
      // 🏠/🧳 thuis-weg op het startscherm: ook 1 s ingedrukt houden (ouder 30/11)
      const pil = e.target.closest && e.target.closest('.aanwezig');
      if (pil) {
        this._nnkStop();
        pil.classList.add('houd');
        Geluid.tik();
        const kid = pil.dataset.k;
        const start = Date.now();
        this._nnk = { knop: pil, timer: setTimeout(() => { this._nnk = null; this._houdKlaar = Date.now(); this._wisselThuis(kid); }, 1000), start };
        const vulP = () => {
          if (!this._nnk || this._nnk.knop !== pil) { pil.style.backgroundImage = ''; return; }
          const pct = Math.min(100, (Date.now() - start) / 10);
          pil.style.backgroundImage = `linear-gradient(90deg, rgba(255,255,255,.55) ${pct}%, transparent ${pct}%)`;
          requestAnimationFrame(vulP);
        };
        requestAnimationFrame(vulP);
        return;
      }
      // 📌 toewijzingstabel (ouder 01/12): elk knopje minstens 1 s ingedrukt houden; vult zich van links naar rechts
      const tk = e.target.closest && e.target.closest('.toerij [data-actie="otoe"], .toerij [data-actie="onnvd"], .toerij [data-actie="odup"], .toerij [data-actie="oweg"]');
      if (tk) {
        if (tk.disabled) return;
        this._nnkStop();
        tk.classList.add('houd');
        const start = Date.now();
        this._nnk = { knop: tk, x: e.clientX, y: e.clientY, start, timer: setTimeout(() => {
          this._nnkStop();
          this._houdKlaar = Date.now();
          this._klik({ target: tk, nu: tk.dataset.actie + 'Nu' });
        }, 1000) };
        const vulK = () => {
          if (!this._nnk || this._nnk.knop !== tk) { tk.style.backgroundImage = ''; return; }
          const pct = Math.min(100, (Date.now() - start) / 10);
          tk.style.backgroundImage = `linear-gradient(90deg, rgba(255,255,255,.55) ${pct}%, transparent ${pct}%)`;
          requestAnimationFrame(vulK);
        };
        requestAnimationFrame(vulK);
        return;
      }
      const knop = e.target.closest && e.target.closest('.nnk');
      // taakje afvinken: hele tegel 1 s ingedrukt houden (ouder 30/11); vult zich van onder naar boven
      const tg = !knop && e.target.closest && e.target.closest('.tegel[data-actie="doe"]');
      if (tg) {
        const d = this._data();
        if (!d || (d.kinderen.find((x) => x.id === this._scherm.kid) || {}).weg) return;
        this._nnkStop();
        tg.classList.add('houd');
        const vul = document.createElement('span');
        vul.className = 'houdvul';
        tg.appendChild(vul);
        const start = Date.now();
        this._nnk = { knop: tg, vul, x: e.clientX, y: e.clientY, start, timer: setTimeout(() => {
          this._nnkStop();
          this._houdKlaar = Date.now();
          this._klik({ target: tg, nu: 'doeNu' });
        }, 1000) };
        const vulT = () => {
          if (!this._nnk || this._nnk.knop !== tg) { vul.remove(); return; }
          const pct = Math.min(100, (Date.now() - start) / 10);
          vul.style.background = `linear-gradient(0deg, rgba(255,255,255,.45) ${pct}%, transparent ${pct}%)`;
          requestAnimationFrame(vulT);
        };
        requestAnimationFrame(vulT);
        return;
      }
      if (!knop) return;
      const tegel = knop.closest('[data-taak]');
      const kid = this._scherm.kid;
      if (!tegel || !kid) return;
      this._nnkStop();
      knop.classList.add('houd');
      Geluid.tik();
      const tid = tegel.dataset.taak;
      const start = Date.now();
      this._nnk = { knop, timer: setTimeout(() => { this._nnk = null; this._houdKlaar = Date.now(); this._nietNodig(kid, tid); }, 1000), start };
      // wit taartje vult zich in 1 s
      const vul = () => {
        if (!this._nnk || this._nnk.knop !== knop) { knop.style.backgroundImage = ''; return; }
        const pct = Math.min(100, (Date.now() - start) / 10);
        knop.style.backgroundImage = `conic-gradient(rgba(255,255,255,.6) ${pct}%, transparent 0)`;
        requestAnimationFrame(vul);
      };
      requestAnimationFrame(vul);
    }

    _nnkStop() {
      if (!this._nnk) return;
      clearTimeout(this._nnk.timer);
      this._nnk.knop.classList.remove('houd');
      this._nnkKort = Date.now();
      this._nnk = null;
    }

    _wisselThuis(kid) {
      const d = this._data();
      const kk = d && d.kinderen.find((x) => x.id === kid);
      if (!kk) return;
      const wasWeg = !!kk.weg;
      Geluid.pling(0);
      this._wijzig((x) => { const y = x.kinderen.find((z) => z.id === kid); if (y) { if (y.weg) delete y.weg; else y.weg = true; } });
      this._sleutel = null;
      this._render();
      this._toast(wasWeg ? `🏠 ${esc(kk.naam)} is terug thuis` : `🧳 ${esc(kk.naam)} is weg`);
    }

    _nietNodig(kid, tid) {
      const d = this._data();
      const t = d && d.taken.find((x) => x.id === tid);
      if (!t) return;
      const st = this._status(d, t, kid, new Date());
      if (st.klaar || st.weg) return;
      Geluid.oeps();
      const i = nieuwId();
      this._wijzig((x) => { x.log.push({ i, ts: Math.round(Date.now() / 1000), k: kid, t: t.id, p: 0, s: 'nietnodig', x: `${t.emoji} ${t.naam}` }); });
      this._sleutel = null;
      this._render();
      this._toast(`✕ ${ico(t.emoji)} ${esc(t.naam)}: vandaag niet nodig`, i);
    }

    _vast() {
      Geluid.tik();
      this._toast('🔒 Al afgevinkt. Enkel mama of papa kan dit nog terugzetten.');
    }

    _ongedaan(i) {
      const d = this._data();
      const e = d && d.log.find((x) => x.i === i);
      if (!e) return;
      Geluid.oeps();
      this._wijzig((x) => {
        const k = x.kinderen.find((y) => y.id === e.k);
        if (k && e.s !== 'geweigerd') { k.punten -= e.p; if (!['inwissel', 'aankoop', 'straf'].includes(e.s)) k.totaal = (k.totaal || 0) - e.p; }
        x.log = x.log.filter((y) => y.i !== i);
        x.taken.forEach((t) => { if (t.klaar) Object.keys(t.klaar).forEach((kid) => { if (t.klaar[kid] === i) delete t.klaar[kid]; }); });
      });
      this._sleutel = null;
      this._render();
    }

    // ---------- oudermodus: opslaan ----------
    _taakOpslaan() {
      const f = this._main.querySelector('.formulier');
      const waarde = (n) => { const el = f.querySelector(`[name=${n}]`); return el ? el.value : ''; };
      const naam = waarde('naam').trim();
      const kinderen = [...f.querySelectorAll('.kinderchips .chip.aan')].map((c) => c.dataset.id);
      const herhaling = waarde('herhaling');
      const dagen = [...f.querySelectorAll('.dagchips .chip.aan')].map((c) => +c.dataset.id);
      if (!naam) return this._toast('⚠️ Geef het taakje een naam');
      if (!kinderen.length) return this._toast('⚠️ Kies minstens één kind');
      if (herhaling === 'dagen' && !dagen.length) return this._toast('⚠️ Kies minstens één dag');
      const id = f.dataset.taak || ('t' + nieuwId());
      const nieuw = {
        id, naam, emoji: waarde('emoji').trim() || '⭐', punten: +f.querySelector('.puntenwaarde').textContent || 1,
        soort: waarde('soort'), kinderen, herhaling: herhaling === 'ouder' ? 'dagelijks' : herhaling, max: +waarde('max') || 1, gedeeld: f.querySelector('[name=gedeeld]').checked,
        moment: waarde('moment') || 'dag',
      };
      if (f.querySelector('[name=vrij]').checked) nieuw.vrij = true;
      if (f.querySelector('[name=manueel]').checked) nieuw.manueel = true;
      if (herhaling === 'dagen') nieuw.dagen = dagen;
      const tussen = Math.max(0, Math.min(30, Math.round(+waarde('tussen') || 0)));
      if (tussen) nieuw.tussen = tussen;
      const tegen = waarde('tegen');
      if (tegen) {
        const mins = (n) => Math.max(0, Math.min(240, Math.round(+waarde(n) || 0)));
        nieuw.tegen = tegen;
        if (herhaling === 'wekelijks') nieuw.tegenDag = +waarde('tegenDag') || 0;
        nieuw.pinken = f.querySelector('[name=pinken]').checked;
        nieuw.pinkMin = mins('pinkMin');
        nieuw.herinner = f.querySelector('[name=herinner]').checked;
        nieuw.herinnerMin = mins('herinnerMin');
        if (f.querySelector('[name=laatVervalt]').checked) nieuw.laatVervalt = true;
      }
      this._wijzig((x) => {
        const j = x.taken.findIndex((t) => t.id === id);
        if (j >= 0) {
          if (x.taken[j].klaar) nieuw.klaar = x.taken[j].klaar;
          if (x.taken[j].sinds) nieuw.sinds = x.taken[j].sinds;
          if (x.taken[j].inactief) nieuw.inactief = true;
          x.taken[j] = nieuw;
        } else { nieuw.sinds = Math.round(Date.now() / 1000); x.taken.push(nieuw); }
      });
      this._voorinvul = null;
      this._toast('💾 Opgeslagen');
      this._scherm = { naam: 'ouder', tab: 'taken' };
      this._sleutel = null;
      this._render();
    }

    _taakWeg(id) {
      const t = this._data().taken.find((x) => x.id === id);
      if (!t) return;
      this._vraag(`${ico(t.emoji)} ${esc(t.naam)} verwijderen?`, '🗑️ Verwijderen').then((ja) => {
        if (!ja) return;
        this._wijzig((x) => { x.taken = x.taken.filter((y) => y.id !== id); });
        this._sleutel = null;
        this._render();
      });
    }

    // 😴 Slapen (ouder 02/12): bedtijd per kind per weekdag (d.slapen[kid][0=zo..6=za] = 'HH:MM' of '')
    // eigen uur (uitzondering) of volgens leeftijd: { bed (lezen in bed = gaan slapen), licht, eigen }
    // dag = weekdag (0 = zo … 6 = za) van deze week (ma–zo) of een Date
    _slaapInfo(d, kid, dag) {
      let datum = dag;
      if (!(dag instanceof Date)) { datum = new Date(); datum.setHours(12, 0, 0, 0); datum.setDate(datum.getDate() - ((datum.getDay() + 6) % 7) + ((dag + 6) % 7)); }
      dag = datum.getDay();
      const k = d.kinderen.find((x) => x.id === kid) || {};
      const sch = d.slaapSchema || SLAAP_STANDAARD;
      const rij = sch[+k.leeftijd || 0] || sch[String(+k.leeftijd || 0)];
      const we = WEEKEND_AVOND.includes(dag) || this._vakantieAvond(d, datum);
      const std = rij ? { bed: rij[we ? 2 : 0], licht: rij[we ? 3 : 1] } : null;
      const v = ((d.slapen || {})[kid] || [])[dag];
      let uit = null;
      if (/^\d\d:\d\d$/.test(v || '')) {
        const licht = std ? (() => { const m = minuten(std.licht) - minuten(std.bed) + minuten(v); return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`; })() : '';
        uit = { bed: v, licht, eigen: true };
      } else if (std) uit = Object.assign(std, { eigen: false });
      // ⏰ iedereen later vandaag (ouder 02/12): d.slaapExtra = { dag: 'YYYY-MM-DD', min }
      const plus = this._slaapPlus(d, datum, kid);
      if (uit && plus) {
        const schuif = (hm) => { if (!hm) return hm; const m = minuten(hm) + plus; return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`; };
        uit = Object.assign({}, uit, { bed: schuif(uit.bed), licht: schuif(uit.licht), plus });
      }
      return uit;
    }
    // kid = enkel voor dat kind (slaapExtra.kinderen; ontbreekt = iedereen); zonder kid = de gekozen minuten
    _slaapPlus(d, datum, kid) {
      const e = d.slaapExtra;
      if (!e || e.dag !== dagKey(datum || new Date())) return 0;
      if (kid && Array.isArray(e.kinderen) && !e.kinderen.includes(kid)) return 0;
      return +e.min || 0;
    }

    async _slaapPlusKies() {
      if (!(await this._vraagPin())) return;
      const d0 = this._data();
      const nu = this._slaapPlus(d0);
      const e0 = d0.slaapExtra && nu ? d0.slaapExtra : null;
      const gekozen = new Set(e0 && Array.isArray(e0.kinderen) ? e0.kinderen : d0.kinderen.map((k) => k.id));
      const keuze = await new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.14}px`;
        bg.innerHTML = `<div class="modal"><div class="mtekst">⏰ Later naar bed — enkel vanavond</div>
          <div class="chips pluskids" style="justify-content:center;margin:10px 0">${d0.kinderen.map((k) => `<button class="chip ${gekozen.has(k.id) ? 'aan' : ''}" data-kid="${k.id}" style="font-size:20px">${esc(k.avatar)} ${esc(k.naam)}</button>`).join('')}</div>
          <div class="pluskeuze">${[0, 5, 10, 15, 20, 30, 45, 60].map((m) => `<button class="knop ${nu === m ? 'ja' : ''}" data-p="${m}">${m ? `+${m} min` : 'Normaal uur'}</button>`).join('')}</div>
          <div class="mknoppen"><button class="knop ja" data-b="ok">💾 Bewaren</button><button class="knop" data-b="x">Annuleren</button></div></div>`;
        // eerst kiezen (knop licht op), dan 💾 Bewaren (ouder 02/12)
        let pt = nu;
        bg.addEventListener('click', (e) => {
          e.stopPropagation();
          const kb = e.target.closest('[data-kid]');
          if (kb) { Geluid.tik(); if (gekozen.has(kb.dataset.kid)) gekozen.delete(kb.dataset.kid); else gekozen.add(kb.dataset.kid); kb.classList.toggle('aan', gekozen.has(kb.dataset.kid)); return; }
          const pb = e.target.closest('[data-p]');
          if (pb) { Geluid.tik(); pt = +pb.dataset.p; bg.querySelectorAll('[data-p]').forEach((x) => x.classList.toggle('ja', +x.dataset.p === pt)); return; }
          const b = e.target.closest('[data-b]');
          if (!b && e.target !== bg) return;
          if (b && b.dataset.b === 'ok' && pt && !gekozen.size) { Geluid.oeps(); return; }
          bg.remove();
          ok(b && b.dataset.b === 'ok' ? pt : null);
        });
        this._root.appendChild(bg);
      });
      if (keuze == null) return;
      const ids = d0.kinderen.filter((k) => gekozen.has(k.id)).map((k) => k.id);
      this._wijzig((x) => { if (keuze) x.slaapExtra = { dag: dagKey(new Date()), min: keuze, kinderen: ids }; else delete x.slaapExtra; });
      Geluid.pling(0);
      const wie = ids.length === d0.kinderen.length ? 'Iedereen' : d0.kinderen.filter((k) => gekozen.has(k.id)).map((k) => esc(k.naam)).join(', ');
      this._toast(keuze ? `⏰ ${wie} vanavond +${keuze} min` : '⏰ Vanavond normaal uur');
      this._sleutel = null;
      this._render();
    }
    // 🏖️ vakantie (ouder 02/12): d.vakantieTot = laatste vakantiedag 'YYYY-MM-DD'; een avond telt als vakantie (weekend-uur)
    // als de dag erna nog vakantie is (de avond van de laatste vakantiedag = week-uur, de dag erna is er school)
    // 📅 vrije dagen uit de agenda (sensor.kindertaken_vrije_dagen: vakantie, geen school, …) tellen ook als vakantie
    _vrijeDagen() { const st = this._hass && this._hass.states['sensor.kindertaken_vrije_dagen']; return (st && st.attributes.dagen) || []; }
    _vakantieAvond(d, datum) {
      const m = new Date(datum); m.setDate(m.getDate() + 1);
      return (!!d.vakantieTot && dagKey(m) <= d.vakantieTot) || this._vrijeDagen().includes(dagKey(m));
    }
    _vakantieNu(d) { return (!!d.vakantieTot && dagKey(new Date()) <= d.vakantieTot) || this._vrijeDagen().includes(dagKey(new Date())); }

    _vakantieKnop(d) {
      const v = this._vakantieNu(d);
      const [j, m, dg] = String(d.vakantieTot || '').split('-');
      const eigen = !!d.vakantieTot && dagKey(new Date()) <= d.vakantieTot;
      return `<button class="vakknop ${v ? 'vak' : ''}" data-actie="vakantie">${eigen ? `🏖️ Vakantie t.e.m. ${+dg}/${+m}` : v ? '🏖️ Vrij (agenda)' : '🏫 Schoolweek'} <small>🔒</small></button>`;
    }

    // pincode in een venster (beheerders hoeven niet); geeft true als ze klopt
    _vraagPin() {
      if (this._hass.user && this._hass.user.is_admin) return Promise.resolve(true);
      if (ouderOpen()) return Promise.resolve(true);
      return new Promise((ok) => {
        this._weg('.modalbg');
        const juist = String((this._data() || {}).pin || '2468');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.1}px`;
        bg.innerHTML = `<div class="modal"><div class="mtekst">🔒 Pincode</div><div class="pinpunten" style="font-size:40px;letter-spacing:10px;min-height:52px"></div>
          <div class="pinraster">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => `<button data-c="${c}">${c}</button>`).join('')}<button data-m="0">✕</button><button data-c="0">0</button><button data-w="1">⌫</button></div></div>`;
        let pin = '';
        const toon = () => { bg.querySelector('.pinpunten').textContent = '●'.repeat(pin.length); };
        bg.addEventListener('click', (e) => {
          e.stopPropagation();
          const c = e.target.closest('[data-c]'); const w = e.target.closest('[data-w]'); const m = e.target.closest('[data-m]');
          if (c) { Geluid.tik(); pin += c.dataset.c; toon(); if (pin.length >= juist.length) { if (pin === juist) { bg.remove(); ouderOpenZet(true); ok(true); } else { Geluid.oeps(); pin = ''; setTimeout(toon, 250); bg.querySelector('.pinpunten').textContent = '✗'; } } return; }
          if (w) { pin = pin.slice(0, -1); toon(); return; }
          if (m || e.target === bg) { bg.remove(); ok(false); }
        });
        this._root.appendChild(bg);
      });
    }

    async _vakantieKies() {
      if (!(await this._vraagPin())) return;
      const d = this._data();
      const std = new Date(); std.setDate(std.getDate() + 7);
      const keuze = await new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.14}px`;
        bg.innerHTML = `<div class="modal"><div class="mtekst">🏫 Schoolweek of 🏖️ vakantie?</div>
          <button class="knop" data-k="school" style="width:100%;margin-bottom:14px">🏫 Schoolweek</button>
          <div style="font-size:18px;margin-bottom:6px">🏖️ Vakantie tot en met (laatste vakantiedag):</div>
          <input type="date" class="vaktot" value="${d.vakantieTot && this._vakantieNu(d) ? d.vakantieTot : dagKey(std)}" min="${dagKey(new Date())}" style="font:inherit;font-size:22px;padding:8px;border-radius:12px;border:2px solid rgba(255,255,255,.3);background:rgba(0,0,0,.3);color:#fff;margin-bottom:12px">
          <div class="mknoppen"><button class="knop ja" data-k="vak">🏖️ Vakantie</button><button class="knop" data-k="nee">Annuleren</button></div>
          <div style="font-size:14px;opacity:.75;margin-top:10px">Vakantie = elke avond het weekend-uur; de avond van de laatste vakantiedag al het week-uur. Daarna vanzelf terug schoolweek.</div></div>`;
        bg.addEventListener('click', (e) => {
          e.stopPropagation();
          const b = e.target.closest('[data-k]');
          if (!b && e.target !== bg) return;
          const k = b ? b.dataset.k : 'nee';
          const tot = bg.querySelector('.vaktot').value;
          if (k === 'vak' && !/^\d{4}-\d\d-\d\d$/.test(tot || '')) { Geluid.oeps(); return; }
          bg.remove();
          ok(k === 'nee' ? null : { k, tot });
        });
        this._root.appendChild(bg);
      });
      if (!keuze) return;
      this._wijzig((x) => { if (keuze.k === 'vak') x.vakantieTot = keuze.tot; else delete x.vakantieTot; });
      Geluid.pling(0);
      this._toast(keuze.k === 'vak' ? `🏖️ Vakantie t.e.m. ${keuze.tot.split('-').reverse().slice(0, 2).map(Number).join('/')}` : '🏫 Schoolweek');
      this._sleutel = null;
      this._render();
    }

    _slaapUur(d, kid, dag) { const i = this._slaapInfo(d, kid, dag); return i ? i.bed : ''; }

    _kindSlapenHtml(d, k) {
      const nu = new Date();
      const info = this._slaapInfo(d, k.id, nu.getDay());
      const vandaag = info ? info.bed : '';
      const lichtUit = info && info.licht ? ` · licht uit ${esc(info.licht)}` : '';
      let groot; let sub;
      if (!vandaag) { groot = '😴'; sub = +k.leeftijd >= 18 ? 'Zelfstandig naar bed 👍' : 'Vandaag geen bedtijd ingesteld'; }
      else {
        const t = new Date(nu); const [h, m] = vandaag.split(':').map(Number); t.setHours(h, m, 0, 0);
        const rest = Math.ceil((t - nu) / 60000);
        if (nu.getHours() < 5 || rest <= 0) { groot = '🌙'; sub = `Het is tijd om te gaan slapen! Slaapwel, ${esc(k.naam)} 💤<br><small>📖 lezen in bed${lichtUit}</small>`; }
        else {
          const u = Math.floor(rest / 60); const mi = rest % 60;
          groot = `<span class="slaapuur">${esc(vandaag)}</span>`;
          sub = `Vanavond in bed om ${esc(vandaag)} · nog <b>${u ? `${u} u ` : ''}${mi} min</b><br><small>📖 lezen in bed${lichtUit}</small>`;
        }
      }
      const volg = [1, 2, 3, 4, 5, 6, 0];
      const week = volg.map((n) => { const i = this._slaapInfo(d, k.id, n); return `<div class="slaapdag${n === nu.getDay() ? ' nu' : ''}"><span>${DAGNAAM[n]}</span><b>${i ? esc(i.bed) : '–'}</b><small>${i && i.licht ? `💡 ${esc(i.licht)}` : ''}</small></div>`; }).join('');
      return `<div class="blok slaapblok" style="${this._kleuren(k)}"><div class="slaapgroot">${groot}</div><div class="slaapsub">${sub}</div></div>
        <div class="blok"><h3>📅 Mijn bedtijden</h3><div class="slaapweek">${week}</div></div>`;
    }

    // 😴 Cockpit-tabblad Slapen: alle kinderen met de bedtijd van vanavond + aftellen, de week en het avondschema
    _slaapOverzichtHtml(d) {
      const nu = new Date();
      const bt = this._hass.states[BEDTIJD_SENSOR];
      const nuIds = bt && bt.state === 'on' ? (bt.attributes.kinderen || []) : [];
      const kaarten = d.kinderen.map((k) => {
        const i = this._slaapInfo(d, k.id, nu.getDay());
        let groot; let sub; let cls = '';
        if (k.weg) { groot = '🧳'; sub = 'weg vandaag'; cls = 'weg'; }
        else if (!i) { groot = '👍'; sub = 'zelfstandig naar bed'; }
        else {
          const t = new Date(nu); const [h, m] = i.bed.split(':').map(Number); t.setHours(h, m, 0, 0);
          const rest = Math.ceil((t - nu) / 60000);
          if (nuIds.includes(k.id)) { groot = '😴'; sub = 'Nu gaan slapen!'; cls = 'nu'; }
          else if (rest <= 0 || nu.getHours() < 5) { groot = '🌙'; sub = 'slaapwel'; cls = 'slaapt'; }
          else { groot = i.bed; sub = `nog ${Math.floor(rest / 60) ? `${Math.floor(rest / 60)} u ` : ''}${rest % 60} min`; }
        }
        return `<div class="skaart ${cls}" style="${this._kleuren(k)}"><div class="skop">${esc(k.avatar)} ${esc(k.naam)} <small>${+k.leeftijd || ''} j</small></div>
          <div class="sgroot">${groot}</div><div class="ssub">${sub}</div>
          ${i && !k.weg ? `<div class="sdetail">📖 in bed ${esc(i.bed)} · 💡 licht uit ${esc(i.licht)}${i.plus ? ` · ⏰ +${i.plus} min` : ''}</div>` : ''}</div>`;
      }).join('');
      const volg = [1, 2, 3, 4, 5, 6, 0];
      const week = `<table class="slaapschema"><tr><th></th>${volg.map((n) => `<th class="${n === nu.getDay() ? 'nudag' : ''}">${DAGKORT[n]}</th>`).join('')}</tr>
        ${d.kinderen.map((k) => `<tr><td>${esc(k.avatar)} ${esc(k.naam)}</td>${volg.map((n) => { const i = this._slaapInfo(d, k.id, n); return `<td class="${n === nu.getDay() ? 'nudag' : ''}">${i ? `<b>${esc(i.bed)}</b><br><small>💡 ${esc(i.licht)}</small>` : '–'}</td>`; }).join('')}</tr>`).join('')}</table>`;
      const plus = this._slaapPlus(d);
      const instKnop = '<button class="vakknop" data-actie="slaapouder" title="Oudermodus → 😴 Slapen">🔓 Oudermodus</button>';
      const plusKnop = `<button class="vakknop plusknop ${plus ? 'vak' : ''}" data-actie="slaapplus">${plus ? `⏰ Vandaag +${plus} min` : '⏰ Later vandaag'} <small>🔒</small></button>`;
      return `<div class="kop"><div class="titel">😴 Slapen gaan</div>${plusKnop}${this._vakantieKnop(d)}${instKnop}<div class="klokje">${pad(nu.getHours())}:${pad(nu.getMinutes())}</div></div>
        <div class="leeg" style="font-size:18px">Opstaan 6u45 · 🪥 pyjama + tanden 19u00 · ${this._vakantieNu(d) ? '🏖️ vakantie: elke avond het weekend-uur' : 'vrijdag en zaterdag = weekend'}</div>
        <div class="sraster">${kaarten}</div>
        <div class="blok"><h3>📅 Deze week (📖 in bed · 💡 licht uit)</h3>${week}</div>`;
    }

    _slapenFormulier(d) {
      const volg = [1, 2, 3, 4, 5, 6, 0];
      const kop = `<div class="slaaprij kop"><span></span>${volg.map((n) => `<span>${DAGKORT[n]}</span>`).join('')}<span></span></div>`;
      const rijen = d.kinderen.map((k) => `<div class="slaaprij" data-kind="${k.id}"><span class="slaapkind">${esc(k.avatar)} ${esc(k.naam)}<small style="display:block;font-size:13px;opacity:.7">${+k.leeftijd || '?'} jaar</small></span>
        ${volg.map((n) => { const eigen = ((d.slapen || {})[k.id] || [])[n] || ''; const i = this._slaapInfo(Object.assign({}, d, { slapen: {} }), k.id, n);
          return `<label class="slaapvak"><input type="time" data-dag="${n}" value="${/^\d\d:\d\d$/.test(eigen) ? eigen : ''}"><small>${i ? `leeftijd: ${esc(i.bed)}` : 'zelfstandig'}</small></label>`; }).join('')}
        <button class="ib" data-actie="slapenwis" data-k="${k.id}" title="Alle uitzonderingen van dit kind wissen (terug volgens leeftijd)">↺</button></div>`).join('');
      const sch = d.slaapSchema || SLAAP_STANDAARD;
      const schema = Object.keys(sch).map(Number).sort((a, b) => a - b).map((a) => `<tr${d.kinderen.some((k) => +k.leeftijd === a) ? ' class="nu"' : ''}><td>${a} jaar ${d.kinderen.filter((k) => +k.leeftijd === a).map((k) => esc(k.avatar)).join('')}</td><td>${sch[a][0]}</td><td>${sch[a][1]}</td><td>${sch[a][2]}</td><td>${sch[a][3]}</td></tr>`).join('');
      return `<div class="blok formulier"><h3>😴 Bedtijden</h3>
        <div class="leeg" style="font-size:15px;text-align:left">Het uur om te gaan slapen = <b>lezen in bed</b> volgens de leeftijd (Kinderen → Leeftijd) en het avondschema hieronder; vrijdag- en zaterdagavond = weekend. Op dat uur zegt de kiosk het, springt het scherm aan op 😴 Slapen van dat kind en wordt de ledrand 30 s regenboog (niet als het kind weg is). Een uur invullen = <b>uitzondering</b> voor die dag (leeg = volgens leeftijd); ↺ = alle uitzonderingen van dat kind wissen.</div>
        <div class="slaaptabel">${kop}${rijen}</div>
        <br><button class="knop ja" data-actie="slapenopslaan">💾 Opslaan</button></div>
        <div class="blok"><h3>🌙 Avondschema gezin</h3><div class="leeg" style="font-size:15px;text-align:left">Opstaan 6u45 · pyjama + tanden 19u00 · 18 jaar = zelfstandig.</div>
        <table class="slaapschema"><tr><th>Leeftijd</th><th>📖 Lezen in bed</th><th>💡 Licht uit</th><th>📖 Weekend</th><th>💡 Weekend</th></tr>${schema}</table></div>`;
    }

    _slapenOpslaan() {
      const rijen = [...this._main.querySelectorAll('.slaaprij[data-kind]')];
      this._wijzig((x) => {
        const sl = Object.assign({}, x.slapen || {});
        rijen.forEach((r) => {
          const lijst = [0, 1, 2, 3, 4, 5, 6].map((n) => { const v = (r.querySelector(`[data-dag="${n}"]`) || {}).value || ''; return /^\d\d:\d\d/.test(v) ? v.slice(0, 5) : ''; });
          sl[r.dataset.kind] = lijst;
        });
        x.slapen = sl;
        if (!x.slaapSchema) x.slaapSchema = kloon(SLAAP_STANDAARD);
      });
      Geluid.pling(0);
      this._toast('💾 Bedtijden opgeslagen');
      this._sleutel = null;
      this._render();
    }

    // ---------- 🧭 routine ----------
    _routineAlg(d) {
      const std = ROUTINE_ALG();
      const r = d.routine || {};
      return { vertrek: r.vertrek || std.vertrek, straatcam: r.straatcam || '', vertrekKind: r.vertrekKind || {}, ochtendTot: r.ochtendTot || std.ochtendTot, kiosk: Object.assign(std.kiosk, r.kiosk || {}) };
    }
    // eigen vertrekuur per kind (ouder 03/12: Nora neemt de bus om 07:30), anders het gewone vertrek
    _vertrekVan(d, kid) { const a = this._routineAlg(d); return a.vertrekKind[kid] || a.vertrek; }
    _schooldag(d, datum) {
      const n = (datum || new Date());
      return n.getDay() >= 1 && n.getDay() <= 5 && !(d.vakantieTot && dagKey(n) <= d.vakantieTot) && !this._vrijeDagen().includes(dagKey(n));
    }
    // stappen van een kind voor een moment: eigen routine of de standaard (enkel stappen met een geldig taakje gekoppeld)
    _routineStappen(d, kid, mom) {
      if (mom === 'naschool') mom = 'avond';
      const r = (d.routines || {})[kid] || {};
      if (mom === 'avond') {
        if (r.samen && Array.isArray(r.avond)) return r.avond;
        // oude opslag (na school en avond apart) of standaard: samenvoegen, dubbele ids één keer
        const a = Array.isArray(r.naschool) ? r.naschool : this._routineStandaard(d, kid, 'naschool');
        const b = Array.isArray(r.avond) ? r.avond : this._routineStandaard(d, kid, 'avond');
        const ids = new Set();
        return a.concat(b).filter((x) => { if (ids.has(x.id)) return false; ids.add(x.id); return true; });
      }
      return Array.isArray(r[mom]) ? r[mom] : this._routineStandaard(d, kid, mom);
    }
    // routine van een kind voor een moment bewaren; avond = samengevoegd (na school vervalt)
    _routineZet(x, kid, mom, stappen) {
      if (mom === 'naschool') mom = 'avond';
      const y = Object.assign({}, (x.routines || {})[kid] || {}, { [mom]: stappen });
      if (mom === 'avond') { delete y.naschool; y.samen = true; }
      x.routines = Object.assign({}, x.routines || {}, { [kid]: y });
    }
    _routineStandaard(d, kid, mom) {
      const voor = (id) => { const t = id && d.taken.find((x) => x.id === id); return t && actief(t) && !manueel(t) && (t.kinderen || []).includes(kid) ? t : null; };
      const uit = [];
      ROUTINE_BASIS[mom].forEach(([id, e, n, tijd, taak, enkel, auto]) => {
        const t = voor(taak);
        if (enkel && !t) return;
        uit.push(Object.assign({ id, e, n, tijd: (t && t.tegen) || tijd }, t ? { taak: t.id } : {}, auto ? { auto } : {}));
      });
      // andere vaste taakjes van dat moment voor dit kind: erbij, vóór de automatische stappen
      const gekoppeld = new Set(uit.map((x) => x.taak).filter(Boolean));
      const extra = d.taken.filter((t) => actief(t) && !manueel(t) && t.soort !== 'keuze' && t.moment === mom && (t.kinderen || []).includes(kid) && !gekoppeld.has(t.id) && t.herhaling !== 'eenmalig')
        .map((t) => ({ id: 't_' + t.id, e: t.emoji, n: t.naam, tijd: t.tegen || '', taak: t.id }));
      const i = uit.findIndex((x) => x.auto);
      uit.splice(i < 0 ? uit.length : i, 0, ...extra);
      return uit;
    }
    // 🏖️ weekend-uren (ouder 03/12): stap.tijdW = uur op dagen zonder school (weekend, vakantie, vrije dag). Heeft een
    // routine minstens één weekend-uur, dan geldt: geen uur ingevuld = die stap is er die dag niet (week én weekend);
    // stappen zonder enig uur (en automatische stappen) blijven altijd.
    _heeftWeekend(stappen) { return (stappen || []).some((x) => x.tijdW); }
    _stapGeldt(st, school, weekendRoutine) {
      if (st.auto || st.agenda || !weekendRoutine) return true; // 📅 agenda-stap geldt altijd (ouder 05/12)
      if (!st.tijd && !st.tijdW) return true;
      return school ? !!st.tijd : !!st.tijdW;
    }
    _stapTijd(d, kid, st, datum) {
      if (st.auto === 'vertrek') return this._vertrekVan(d, kid);
      // ✅ Klaar? (ouder 03/12): 5 min vóór het vertrek van dat kind
      if (st.auto === 'klaar') { const m = minuten(this._vertrekVan(d, kid)) - 5; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; }
      if (st.tijdW && !this._schooldag(d, datum || new Date())) return st.tijdW;
      if (st.auto === 'bed' || st.auto === 'licht') { const x = new Date(datum || new Date()); x.setHours(12, 0, 0, 0); const i = this._slaapInfo(d, kid, x); return i ? i[st.auto] : ''; }
      // 🏃 na het sporten (st.naSport, ouder 03/12: Nora douchen na dans/judo): einde van de laatste sport-afspraak van die dag
      // in de agenda + 15 min (thuiskomen); geen sport in de agenda → het vaste uur
      if (st.naSport) {
        const sport = this._hobbyVandaag(d, kid, datum || new Date()).filter((h) => h.begin && (h.aan || /zwem|tios|sport|judo|dans|basic|turn|chiro|voetbal|hockey|tennis/i.test(h.titel || '')));
        const eind = sport.map((h) => h.eind || (() => { const m = minuten(h.begin) + 60; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; })()).sort().pop();
        if (eind) { const m = minuten(eind) + 15; return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`; }
      }
      return st.tijd || '';
    }
    // stappen van vandaag met hun toestand: [{ st, tijd, klaar, t, ts }] (gekoppeld taakje dat vandaag niet moet → weg)
    _routineVandaag(d, kid, mom, datum) {
      if (mom === 'agenda') {
        // 📅 enkel de agenda-items van die dag (ochtend + avond), op uur (zonder uur eerst)
        const ids = new Set();
        return this._routineVandaag(d, kid, 'ochtend', datum).concat(this._routineVandaag(d, kid, 'avond', datum))
          .filter((x) => x.st.agenda && !ids.has(x.st.id) && ids.add(x.st.id))
          .sort((a, b) => (a.tijd || '').localeCompare(b.tijd || ''));
      }
      const nu = datum || new Date();
      const vandaag = dagKey(nu);
      const l = this._lijst(d, kid, nu);
      const alle = l.vast.concat(l.keuze);
      const uit = [];
      // ➕ enkel vandaag (d.routineExtra = { dag, lijst: [{ kid, mom, na, stap }] }): na de stap met id na ('' = bovenaan)
      const ex = d.routineExtra ? (d.routineExtra.lijst || []).filter((x) => (x.dag || d.routineExtra.dag) === vandaag && x.kid === kid && (x.mom === mom || (mom === 'avond' && x.mom === 'naschool'))) : [];
      const basis = this._routineStappen(d, kid, mom).slice();
      // 📅 hobby's van vandaag uit de agenda: stap op het vertrekuur, gesorteerd tussen de stappen met een uur;
      // 's morgens (schooldag) "🎒 … mee" vóór het vertrek
      this._hobbyVandaag(d, kid, nu).forEach((h) => {
        // 's morgens mee naar school (hobby met vinkje school): "Judopak mee", of zonder mee de titel ("Voorwerp letter w mee")
        if (mom === 'ochtend' && h.school && this._schooldag(d, nu)) {
          const v = basis.findIndex((y) => y.auto === 'vertrek');
          basis.splice(v < 0 ? basis.length : v, 0, { id: 'hm_' + h.id, e: h.mee ? '🎒' : h.e, n: `${h.mee || h.naam} mee`, tijd: '', agenda: h.titel });
          if (h.moment === 'ochtend') return;
        }
        if (h.moment !== mom) return;
        // ouder 03/12: agenda-uur niet meer in de naam, maar rechts onder het meldingsuur (📅 16:30)
        const st = { id: 'h_' + h.id, e: h.e, n: `${h.naam}${h.mee ? ` · ${h.mee} ${h.aan ? 'aan' : 'mee'}` : ''}`, tijd: h.vertrekUur, agenda: h.titel, agendaUur: h.begin || '', agendaEind: h.eind || '', bel: h.bel };
        const i = st.tijd ? basis.findIndex((y) => { const t = this._stapTijd(d, kid, y, nu); return t && t > st.tijd; }) : 0;
        basis.splice(i < 0 ? basis.length : i, 0, st);
      });
      ex.forEach((x) => { const i = x.na ? basis.findIndex((y) => y.id === x.na) : -1; basis.splice(i + 1, 0, Object.assign({ vandaag: true }, x.stap)); });
      const schoolNu = this._schooldag(d, nu);
      const wkR = this._heeftWeekend(basis);
      basis.forEach((st) => {
        if ((st.auto === 'vertrek' || st.auto === 'klaar') && !schoolNu) return;
        if (!this._stapGeldt(st, schoolNu, wkR)) return;
        // 📆 stap enkel op bepaalde weekdagen (st.dagen = [0 zo … 6 za]; ouder 03/12: douchen Mats & Lotte wo 19:00, zo 17:30)
        if (Array.isArray(st.dagen) && st.dagen.length && !st.dagen.includes(nu.getDay())) return;
        const tijd = this._stapTijd(d, kid, st, nu);
        if (st.auto && !tijd) return;
        if (st.auto === 'licht') {
          // controle door het systeem: na het uur ✅ als alle lampen van het kind uit zijn, anders "brandt nog"
          const lampen = (KIND_LAMPEN[kid] || []).filter((e) => this._hass && this._hass.states[e]);
          const aan = lampen.filter((e) => this._hass.states[e].state === 'on');
          const nuDag = dagKey(new Date()) === vandaag;
          const voorbij = nuDag ? minuten(tijd) <= new Date().getHours() * 60 + new Date().getMinutes() : vandaag < dagKey(new Date());
          uit.push({ st, tijd, klaar: voorbij && lampen.length > 0 && !aan.length, licht: { lampen, aan, voorbij, nuDag } });
          return;
        }
        const rT = st.taak && alle.find(([t]) => t.id === st.taak);
        if (st.taak && rT) {
          uit.push({ st, tijd, klaar: !!(rT[1].klaar || rT[1].weg), t: rT[0], status: rT[1] });
        } else if (st.taak && !(st.tijdW && !schoolNu)) {
          return; // gekoppeld taakje moet vandaag niet → stap weg
        } else {
          // gewone stap, of (🏖️ weekend-uur) taakje dat vandaag niet gepland is → gewone stap zonder ⭐ (ouder 03/12)
          const e = d.log.find((x) => x.s === 'stap' && x.k === kid && x.t === 'r:' + st.id && dagKey(new Date(x.ts * 1000)) === vandaag);
          uit.push({ st, tijd, klaar: !!e, log: e });
        }
      });
      // 🏃 stap "na het sporten" op zijn plaats volgens het berekende uur (vóór de eerste stap met een later uur)
      uit.filter((x) => x.st.naSport && x.tijd).forEach((x) => {
        uit.splice(uit.indexOf(x), 1);
        const j = uit.findIndex((y) => y.tijd && y.tijd > x.tijd);
        uit.splice(j < 0 ? uit.length : j, 0, x);
      });
      // 🏖️ zonder school met weekend-uren: stappen met een uur in volgorde van dat uur (ouder 03/12: "de rest volgt daarna")
      if (!schoolNu && wkR) {
        const pos = uit.map((x, j) => (x.tijd ? j : -1)).filter((j) => j >= 0);
        const gesorteerd = pos.map((j) => uit[j]).sort((a, b) => a.tijd.localeCompare(b.tijd));
        pos.forEach((j, n) => { uit[j] = gesorteerd[n]; });
      }
      return uit;
    }
    _routineMoment(d) {
      if (this._rKeuze && Date.now() - this._rKeuze.ts < 600000 && ROUTINE_FILTERS.includes(this._rKeuze.m)) return this._rKeuze.m;
      this._rKeuze = null;
      const nu = new Date();
      return nu.getHours() < 13 ? 'ochtend' : 'avond';
    }

    // ◀ ▶ andere dag (ouder 02/12): this._rDag = { n: dagen t.o.v. vandaag, ts }; na 10 min niets doen terug naar vandaag
    _routineDag() {
      if (this._rDag && Date.now() - this._rDag.ts < 600000) return this._rDag.n;
      this._rDag = null;
      return 0;
    }
    _routineDatum(n) { const x = new Date(); if (n) { x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + n); } return x; }
    _dagNaam(n, x) { return n === 0 ? 'Vandaag' : n === 1 ? 'Morgen' : n === -1 ? 'Gisteren' : `${DAGNAAM[x.getDay()]} ${x.getDate()}/${x.getMonth() + 1}`; }
    // één stap als knop; klein = weekoverzicht
    _stapHtml(k, x, cls, klein, plus) {
      const dlR = x.t && x.t.laatVervalt && !x.klaar && this._deadline(x.t, new Date());
      const lk = x.klaar && x.t && x.status && x.status.laatste && +x.status.laatste.p === 0 && this._deadline(x.t, new Date(x.status.laatste.ts * 1000));
      const klaarSter = x.st.auto === 'klaar' ? (x.klaar && x.log ? (+x.log.p === 0 ? '<span class="rster">0 ⭐</span>' : `<span class="rster" style="color:${+x.log.p > 0 ? '#7CFC9A' : '#ff8a80'}">${+x.log.p > 0 ? '+1⭐ op tijd' : '−1⭐ te laat'}</span>`) : `<span class="rster">${x.slot ? '🔒 eerst alles afvinken · ' : ''}+1⭐ vóór ${esc(x.tijd)} · −1⭐ erna</span>`) : '';
      const ster0 = lk && x.status.laatste.ts * 1000 > lk.getTime() ? '<span class="rster" style="color:#ff8a80">⏰ te laat · geen ⭐</span>' : x.t ? (dlR && new Date() > dlR ? '<span class="rster">⏰ te laat · geen ⭐</span>' : `<span class="rster">+${+x.t.punten || 1}⭐${x.t.laatVervalt ? ` tot ${esc(x.t.tegen)}` : ''}</span>`) : '';
      const ster = klaarSter || ster0;
      // 🔔 = de kiosk zegt iets op dat uur (agenda-herinnering, vertrek naar school, bedtijd)
      const bel = x.st.bel || x.st.auto === 'vertrek' || x.st.auto === 'bed';
      const stil = bel && this._stilVandaag(this._data()) && (!this._routineDag || this._routineDag() === 0);
      return `<button class="rstap ${cls}${klein ? ' klein' : ''}${x.st.agenda ? ' ag' : ''}" data-actie="rstap" data-k="${k.id}" data-s="${esc(x.st.id)}"><span class="rico">${x.klaar ? '✅' : x.st.e === '📅?' ? '<span class="agvr" title="Claude weet niet wat dit is">📅<i>?</i></span>' : ico(x.st.e || '⭐')}</span>
        <span class="rnaam">${esc(x.st.n)}${x.licht ? `<span class="rster">${!x.licht.lampen.length ? '💡 geen lamp gekend' : x.klaar ? '💡 nagekeken: uit' : x.licht.voorbij && x.licht.nuDag ? '⚠️ brandt nog!' : '💡 systeem kijkt na'}</span>` : ''}${x.st.vandaag ? '<span class="rster">📌 enkel die dag</span>' : ''}${x.st.agenda && Array.isArray(((this._data().agendaAI || {})[agendaSleutel(x.st.agenda)] || {}).wat) ? '<span class="rster">🤖 ingedeeld door Claude</span>' : ''}${ster}</span><span class="rtijd">${bel ? `<span class="rbel" title="${stil ? 'Vandaag stil' : 'De kiosk geeft een herinnering'}">${stil ? '🔕' : '🔔'}</span>` : ''}${esc(x.tijd || '')}${x.st.agendaUur ? `<span class="rstapag">📅 ${esc(x.st.agendaUur)}</span>${x.st.agendaEind ? `<span class="rstapag tot">tot ${esc(x.st.agendaEind)}</span>` : ''}` : ''}</span></button>${plus || ''}`;
    }
    // 🔕 stil voor de rest van de dag (ouder 03/12: feestje, bezoek): instellingen.stilTot = 'YYYY-MM-DD' (vandaag);
    // alle meldingen van Kindertaken op de kiosk zwijgen tot middernacht (hobby's, vertrek, bedtijd, taakjes-herinneringen)
    _stilVandaag(d) { return !!d && d.stilTot === dagKey(new Date()); }
    async _belKeuze() {
      if (!(await this._vraagPin())) return;
      const d = this._data();
      const stil = this._stilVandaag(d);
      const ag = this._agendaInst(d).herinner;
      const keuze = await new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.1}px`;
        bg.innerHTML = `<div class="modal" style="width:min(560px,94vw)"><div class="mtekst">🔔 Herinneringen van de kiosk</div>
          <div class="pluskeuze">
            <button class="knop ${stil ? '' : 'ja'}" data-k="stil">${stil ? '🔔 Vandaag terug aan' : '🔕 Stil voor de rest van vandaag'}</button>
            <div style="font-size:15px;opacity:.8;margin:-2px 0 8px">Feestje of bezoek: de kiosk zegt tot middernacht niets meer (hobby's, vertrek, bedtijd, taakjes). Morgen vanzelf terug aan.</div>
            <button class="knop" data-k="agenda">${ag ? '📅 Agenda-herinneringen uitzetten' : '📅 Agenda-herinneringen aanzetten'}</button>
            <div style="font-size:15px;opacity:.8;margin:-2px 0 8px">Blijvend: herinneringen voor hobby's en afspraken uit de agenda (nu ${ag ? 'aan' : 'uit'}).</div>
          </div>
          <div class="mknoppen"><button class="knop" data-k="nee">Annuleren</button></div></div>`;
        bg.addEventListener('click', (e) => {
          e.stopPropagation();
          const b = e.target.closest('[data-k]');
          if (!b && e.target !== bg) return;
          bg.remove();
          ok(b ? b.dataset.k : 'nee');
        });
        this._root.appendChild(bg);
      });
      if (keuze === 'stil') {
        this._wijzig((x) => { if (stil) delete x.stilTot; else x.stilTot = dagKey(new Date()); });
        this._toast(stil ? '🔔 Herinneringen terug aan' : '🔕 Stil tot middernacht');
      } else if (keuze === 'agenda') {
        this._wijzig((x) => { x.agenda = Object.assign({}, x.agenda || {}, { herinner: !ag }); });
        this._toast(ag ? '📅 Agenda-herinneringen uit' : '📅 Agenda-herinneringen aan');
      } else return;
      Geluid.pling(0);
      this._sleutel = null;
      this._render();
    }
    // 📅 week van één kind (kind aantikken): 7 kolommen vanaf vandaag (of de gekozen dag), zelfde moment
    _routineWeekHtml(d, k, mom, nDag) {
      // ouder 03/12: altijd maandag t.e.m. zondag van de week van de gekozen dag (niet de komende 7 dagen)
      const n0 = nDag - ((this._routineDatum(nDag).getDay() + 6) % 7);
      const kolommen = [];
      for (let i = 0; i < 7; i++) {
        const n = n0 + i;
        const datum = this._routineDatum(n);
        const lijst = this._routineVandaag(d, k.id, mom, datum);
        const vrij = !this._schooldag(d, datum);
        kolommen.push(`<div class="rkol wk ${n === 0 ? 'vandaag' : ''}" style="${this._kleuren(k)}"><div class="rkop klein">${this._dagNaam(n, datum)}<small>${n === 0 || Math.abs(n) === 1 ? `${DAGKORT[datum.getDay()]} ${datum.getDate()}/${datum.getMonth() + 1}` : ''}${vrij ? ' 😎' : ''}</small></div>
          <div class="rflow">${lijst.map((x) => this._stapHtml(k, x, x.klaar ? 'klaar' : '', true)).join('') || `<div class="leeg" style="font-size:14px">${mom === 'agenda' ? 'niets' : '–'}</div>`}</div></div>`);
      }
      return `<div class="rweekkop" style="${this._kleuren(k)}"><button class="vakknop" data-actie="rweekuit">⬅ Alle kinderen</button><b>${esc(k.avatar)} ${esc(k.naam)} · de week</b>
        <span class="rdagnav"><button data-actie="rdag" data-v="-7">◀</button><button data-actie="rdag" data-v="7">▶</button></span></div>
        <div class="rraster week">${kolommen.join('')}</div>`;
    }

    _routineOverzichtHtml(d) {
      this._agendaLaad(d);
      const dn = this._routineDag();
      const vandaagScherm = dn === 0;
      const nu = new Date(); const n = vandaagScherm ? nu.getHours() * 60 + nu.getMinutes() : -1;
      const datum = this._routineDatum(dn);
      const mom = this._routineMoment(d);
      const alg = this._routineAlg(d);
      const school = this._schooldag(d, datum);
      const knoppen = ROUTINE_FILTERS.map((m) => `<button class="vakknop rmom ${m === mom ? 'vak' : ''}" data-actie="rmoment" data-m="${m}">${ROUTINE_TITEL[m][0]} ${ROUTINE_TITEL[m][1]}</button>`).join('');
      const stil = this._stilVandaag(d);
      const agUit = !this._agendaInst(d).herinner;
      const belKnop = `<button class="vakknop belknop ${stil ? 'vak' : ''}" data-actie="belkeuze" title="Herinneringen van de kiosk">${stil ? '🔕 Stil vandaag' : agUit ? '🔔 <small>agenda uit</small>' : '🔔'}</button>`;
      const verversKnop = `<button class="vakknop belknop ${this._agVers ? 'draait' : ''}" data-actie="agendavers" title="Agenda nu opnieuw ophalen">🔄</button>`;
      const kop = `<div class="kop"><div class="titel">${ROUTINE_TITEL[mom][0]} ${ROUTINE_TITEL[mom][1]}</div>${knoppen}${belKnop}${verversKnop}<button class="vakknop" data-actie="routineouder" title="Oudermodus → 🧭 Routine">🔓 Oudermodus</button>${ouderOpen() ? `<button class="vakknop vak" data-actie="ouderdicht" title="Pincode is nog ${Math.ceil((window.__ktOuderTot - Date.now()) / 60000)} min geldig: nu sluiten">🔒 Sluiten</button>` : ''}<div class="klokje">${pad(nu.getHours())}:${pad(nu.getMinutes())}</div></div>`;
      const wk = this._rWeek && Date.now() - this._rWeek.ts < 600000 && d.kinderen.find((k) => k.id === this._rWeek.kid);
      if (!wk) this._rWeek = null;
      if (wk) return kop + this._routineWeekHtml(d, wk, mom, dn);
      const nav = `<div class="rdagbalk"><button class="rpijl" data-actie="rdag" data-v="-1">◀</button><span class="rdagmidden"><span class="rdagtekst ${vandaagScherm ? '' : 'ander'}">${this._dagNaam(dn, datum)}${vandaagScherm || Math.abs(dn) === 1 ? ` · ${DAGNAAM[datum.getDay()]} ${datum.getDate()}/${datum.getMonth() + 1}` : ''}</span>${vandaagScherm ? '' : '<button class="vakknop" data-actie="rdag" data-v="0">Vandaag</button>'}</span><button class="rpijl" data-actie="rdag" data-v="1">▶</button></div>`;
      let band = '';
      if (mom === 'ochtend' && school) {
        // per vertrekuur één balk (ouder 03/12: Nora de bus om 07:30, de rest 07:45); eigen uur = met de namen erbij
        const groepen = {};
        d.kinderen.filter((k) => !(vandaagScherm && k.weg)).forEach((k) => { const t = this._vertrekVan(d, k.id); (groepen[t] = groepen[t] || []).push(k); });
        const tijden = Object.keys(groepen).sort();
        band = `<div class="vertrekrij">${tijden.map((t) => {
          const eigen = groepen[t].filter((k) => alg.vertrekKind[k.id]);
          const wie = eigen.length ? `${eigen.map((k) => esc(k.naam)).join(' & ')} ` : '';
          const lbl = eigen.length ? `🚌 ${wie}${esc(t)}` : `🚶 Vertrek ${esc(t)}`;
          if (!vandaagScherm) return `<div class="vertrek">${lbl}</div>`;
          const rest = minuten(t) - n;
          const cls = rest <= -30 ? '' : rest <= 0 ? 'rood' : rest <= 10 ? 'oranje' : 'groen';
          return `<div class="vertrek ${cls}">${lbl} · ${rest > 0 ? `nog <b>${rest >= 60 ? `${Math.floor(rest / 60)} u ` : ''}${rest % 60} min</b>` : rest > -30 ? '<b>Tijd om te vertrekken!</b> 👋' : 'fijne dag! 👋'}</div>`;
        }).join('')}</div>`;
      } else if (mom !== 'avond' && !school) band = `<div class="vertrek">${datum.getDay() % 6 === 0 ? '😎 Weekend' : '🏖️ Vrij'} — geen school ${vandaagScherm ? 'vandaag' : ''}</div>`;
      const kolommen = d.kinderen.map((k) => {
        const lijst = this._routineVandaag(d, k.id, mom, datum);
        let nuGezet = false;
        // ➕ tussen twee stappen (ouder, pincode; ouder 02/12)
        const plus = (na) => (mom === 'agenda' ? '' : `<button class="rplus" data-actie="rplus" data-k="${k.id}" data-na="${esc(na)}" title="Stap ertussen steken">+</button>`);
        lijst.forEach((x, j) => { if (x.st.auto === 'klaar' && !x.klaar) x.slot = lijst.slice(0, j).some((y) => !y.klaar); });
        const stappen = plus('') + lijst.map((x) => {
          let cls = x.klaar ? 'klaar' : '';
          const laat = !x.klaar && x.tijd && minuten(x.tijd) <= n && (n - minuten(x.tijd) < 300 || (x.licht && x.licht.aan.length));
          if (!x.klaar && !nuGezet && !k.weg && vandaagScherm) { cls = 'nu'; nuGezet = true; }
          if (laat) cls += ' laat';
          return this._stapHtml(k, x, cls, false, plus(x.st.id));
        }).join('');
        const klaar = lijst.filter((x) => x.klaar).length;
        const alles = lijst.length && klaar === lijst.length;
        const weg = k.weg && vandaagScherm;
        return `<div class="rkol ${weg ? 'weg' : ''} ${alles && dn <= 0 ? 'alles' : ''}" data-kid="${k.id}" style="${this._kleuren(k)}"><button class="rkop" data-actie="rweek" data-k="${k.id}" title="De week van ${esc(k.naam)}"><span class="rpot" title="${k.punten} ⭐">${potje(k, Math.max(0, Math.min(1, k.punten / (this._potMax(d, k, k.punten) || 1))), 'rp', k.punten)}</span><span class="rkal" title="Week van ${esc(k.naam)}">📅</span><span class="rkoptxt"><span class="ravatar">${esc(k.avatar)}</span><span class="rnm">${esc(k.naam)}</span>${weg ? '<small>🧳 weg</small>' : ''}</span></button>
          ${alles && dn <= 0 ? '<div class="rfeest">🎉 Alles klaar!</div>' : ''}<div class="rflow">${stappen || `<div class="leeg" style="font-size:16px">${mom === 'agenda' ? 'Niets in de agenda' : 'Geen stappen'}</div>`}</div></div>`;
      }).join('');
      return `${kop}${vandaagScherm ? this._wegControleHtml(d) : ''}${nav}${band}<div class="rraster">${kolommen}</div>${this._agendaStrookHtml(d, datum)}${this._aiNotitieHtml(d, datum)}`;
    }

    // icoon kiezen in Oudermodus (ouder 03/12: op de kiosk kan je geen emoji typen): keuzelijst + zelf typen
    _emojiKies(inp) {
      this._weg('.modalbg');
      const bg = document.createElement('div');
      bg.className = 'modalbg';
      const hostR = this.getBoundingClientRect();
      bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.1}px`;
      const lijst = [...new Set(['⏰', '🚌', '🚶', '🚲', '📅', '🩺', '🦷', '🎉', '🏃', '💃', '🥋', '🎵', '💼', '🚒', '🏫', '👪'].concat(EMOJIS))];
      bg.innerHTML = `<div class="modal"><div class="mtekst">Kies een icoon</div>
        <div class="emokeuze" style="justify-content:center;max-height:50vh;overflow:auto">${lijst.map((e) => `<button data-e="${e}">${ico(e)}</button>`).join('')}</div>
        <div style="display:flex;gap:8px;margin-top:12px"><input class="emozelf" placeholder="of typ / plak zelf" value="${esc(inp.value || '')}" style="flex:1;font:inherit;font-size:22px;padding:8px;border-radius:12px;border:2px solid rgba(255,255,255,.3);background:rgba(0,0,0,.3);color:#fff">
        <button class="knop ja" data-k="ok">OK</button><button class="knop" data-k="nee">✕</button></div></div>`;
      bg.addEventListener('click', (e) => {
        e.stopPropagation();
        const b = e.target.closest('[data-e],[data-k]');
        if (!b && e.target !== bg) return;
        if (b && b.dataset.k === 'ok') inp.value = bg.querySelector('.emozelf').value.trim();
        else if (b && b.dataset.e) inp.value = b.dataset.e;
        bg.remove();
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      });
      this._root.appendChild(bg);
    }
    _routineTik(kid, sid, el) {
      const d = this._data();
      const mom = this._routineMoment(d);
      if (this._rDag) this._rDag.ts = Date.now();
      if (this._rWeek) this._rWeek.ts = Date.now();
      const dn = this._routineDag();
      const vd = el && el.closest('.rkol.wk');
      if (dn !== 0 || (vd && !vd.classList.contains('vandaag'))) { Geluid.tik(); this._toast('📅 Afvinken kan enkel vandaag'); return; }
      const lx = this._routineVandaag(d, kid, mom).find((y) => y.st.id === sid);
      if (lx && lx.licht) { Geluid.tik(); this._toast(lx.licht.aan.length ? '💡 Het licht brandt nog' : '💡 Dit kijkt het systeem zelf na'); return; }
      const x = this._routineVandaag(d, kid, mom).find((y) => y.st.id === sid);
      const k = d.kinderen.find((y) => y.id === kid);
      if (!x || !k) return;
      if (this._rKeuze) this._rKeuze.ts = Date.now();
      if (x.t) {
        if (!x.klaar) { this._doe(kid, x.t.id, el); this._routineFeest(kid, mom, sid); return; }
        const e = x.status && x.status.laatste;
        if (e && this._terugRest(e) > 0) { this._ongedaan(e.i); return; }
        Geluid.tik(); this._toast(`✅ ${ico(x.t.emoji)} al gedaan`);
        return;
      }
      if (x.st.auto === 'klaar') {
        // ✅ Klaar? vóór het uur = +1 ⭐, erna = −1 ⭐ (ouder 03/12); terugzetten draait de sterretjes terug
        if (x.klaar) {
          const pOud = +x.log.p || 0;
          Geluid.oeps();
          this._wijzig((y) => { y.log = y.log.filter((z) => z.i !== x.log.i); const kk = y.kinderen.find((z) => z.id === kid); if (kk) { kk.punten -= pOud; if (pOud > 0) kk.totaal = Math.max(0, (kk.totaal || 0) - pOud); } });
        } else {
          // ouder 03/12: Klaar? kan pas als alle stappen ervoor afgevinkt zijn
          const lijstK = this._routineVandaag(d, kid, mom);
          const open = lijstK.slice(0, lijstK.findIndex((y) => y.st.id === sid)).filter((y) => !y.klaar);
          if (open.length) { Geluid.oeps(); this._toast(`☝️ Eerst nog: ${open.map((y) => `${ico(y.st.e || '⭐')} ${esc(y.st.n)}`).join(', ')}`); return; }
          const nuM = new Date().getHours() * 60 + new Date().getMinutes();
          const opTijd = nuM <= minuten(x.tijd);
          const pt = opTijd ? 1 : -1;
          if (opTijd) Geluid.pling(0); else Geluid.oeps();
          this._wijzig((y) => {
            y.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: kid, t: 'r:' + sid, p: pt, s: 'stap', x: `✅ Klaar? ${opTijd ? 'op tijd' : 'te laat'}` });
            const kk = y.kinderen.find((z) => z.id === kid);
            if (kk) { kk.punten += pt; if (pt > 0) kk.totaal = (kk.totaal || 0) + pt; }
          });
          this._toast(opTijd ? `✅ Op tijd klaar! +1 ⭐` : `⏰ Te laat klaar (na ${esc(x.tijd)}) −1 ⭐`);
          if (opTijd) this._routineFeest(kid, mom, sid);
        }
        this._sleutel = null;
        this._render();
        return;
      }
      if (x.klaar) {
        Geluid.oeps();
        this._wijzig((y) => { y.log = y.log.filter((z) => z.i !== x.log.i); });
      } else {
        Geluid.pling(0);
        this._wijzig((y) => { y.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: kid, t: 'r:' + sid, p: 0, s: 'stap', x: `${x.st.e || '⭐'} ${x.st.n}`, ...(x.st.agenda ? { a: x.st.agenda } : {}) }); }); // a = agendatitel (herhaalde melding, kindertaken_hobby)
        this._routineFeest(kid, mom, sid);
      }
      this._sleutel = null;
      this._render();
    }
    // ➕ stap ertussen steken op het tabblad Routine (ouder, pincode): gewone stap of gekoppeld taakje (⭐), enkel vandaag of elke dag
    async _routineInvoeg(kid, na) {
      if (!(await this._vraagPin())) return;
      const d = this._data();
      const k = d.kinderen.find((y) => y.id === kid);
      const mom = this._routineMoment(d);
      if (!k) return;
      if (this._rKeuze) this._rKeuze.ts = Date.now();
      const dn = this._routineDag();
      const datum = this._routineDatum(dn);
      if (this._rDag) this._rDag.ts = Date.now();
      const vorige = na && this._routineVandaag(d, kid, mom, datum).find((x) => x.st.id === na);
      const taken = d.taken.filter((t) => actief(t) && !manueel(t) && !t.vrij && (t.kinderen || []).includes(kid)).sort(opNaam);
      const keuze = await new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.08}px`;
        let icoon = '⭐';
        let wanneer = 'vandaag';
        bg.innerHTML = `<div class="modal" style="width:min(620px,94vw)"><div class="mtekst">➕ Stap voor ${esc(k.avatar)} ${esc(k.naam)}<br><small style="font-size:17px;opacity:.8">${ROUTINE_TITEL[mom].join(' ')} · ${vorige ? `na „${esc(vorige.st.n)}”` : 'bovenaan'}</small></div>
          <div class="rinv">
            <label>Taakje (⭐) of gewone stap<select class="itaak"><option value="">— gewone stap (geen ⭐)</option>${taken.map((t) => `<option value="${esc(t.id)}">${esc(t.emoji)} ${esc(t.naam)} (+${+t.punten || 1}⭐)</option>`).join('')}</select></label>
            <div class="rinvrij"><button class="ibig iico" title="Prentje kiezen">${ico(icoon)}</button><input class="inaam" placeholder="Wat moet er gebeuren? (bv. Zwemzak meenemen)"></div>
            <label>Uur (mag leeg)<input type="time" class="iuur"></label>
            <div class="rwanneer"><button class="knop klein ja" data-w="vandaag">📌 Enkel ${dn === 0 ? 'vandaag' : dn === 1 ? 'morgen' : `${DAGNAAM[datum.getDay()]} ${datum.getDate()}/${datum.getMonth() + 1}`}</button><button class="knop klein" data-w="altijd">🔁 Elke dag</button></div>
          </div>
          <div class="mknoppen" style="margin-top:14px"><button class="knop ja" data-m="ok">💾 Bewaren</button><button class="knop" data-m="0">Annuleren</button></div></div>`;
        const sel = bg.querySelector('.itaak'); const nm = bg.querySelector('.inaam');
        sel.addEventListener('change', () => {
          const t = taken.find((x) => x.id === sel.value);
          if (t) { nm.value = t.naam; icoon = t.emoji; bg.querySelector('.iico').innerHTML = ico(icoon); if (t.tegen) bg.querySelector('.iuur').value = t.tegen; }
        });
        bg.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (e.target.closest('.iico')) {
            bg.style.display = 'none';
            const g = await this._kiesIcoon(nm.value || 'de stap', icoon);
            this._root.appendChild(bg); bg.style.display = '';
            if (g) { icoon = g; bg.querySelector('.iico').innerHTML = ico(g); }
            return;
          }
          const w = e.target.closest('[data-w]');
          if (w) { wanneer = w.dataset.w; bg.querySelectorAll('[data-w]').forEach((b) => b.classList.toggle('ja', b === w)); Geluid.tik(); return; }
          const m = e.target.closest('[data-m]');
          if (!m && e.target !== bg) return;
          if (m && m.dataset.m === 'ok') {
            if (!nm.value.trim() && !sel.value) { Geluid.oeps(); nm.focus(); return; }
            const uur = bg.querySelector('.iuur').value;
            bg.remove();
            ok({ stap: Object.assign({ id: nieuwId(), e: icoon, n: nm.value.trim(), tijd: /^\d\d:\d\d/.test(uur) ? uur.slice(0, 5) : '' }, sel.value ? { taak: sel.value } : {}), wanneer });
            return;
          }
          bg.remove(); ok(null);
        });
        this._root.appendChild(bg);
        setTimeout(() => nm.focus(), 50);
      });
      if (!keuze) return;
      const st = keuze.stap;
      if (!st.n && st.taak) { const t = d.taken.find((x) => x.id === st.taak); if (t) st.n = t.naam; }
      if (keuze.wanneer === 'altijd') {
        const lijst = kloon(this._routineStappen(d, kid, mom));
        const i = na ? lijst.findIndex((y) => y.id === na) : -1;
        lijst.splice(i + 1, 0, st);
        this._wijzig((x) => { this._routineZet(x, kid, mom, lijst); });
      } else {
        const vandaag = dagKey(new Date());
        const dag = dagKey(datum);
        this._wijzig((x) => {
          // per stap een dag (oude formaat: dag bovenaan); voorbije dagen vallen weg
          const oud = ((x.routineExtra && x.routineExtra.lijst) || []).map((y) => Object.assign({ dag: y.dag || x.routineExtra.dag }, y)).filter((y) => y.dag >= vandaag);
          x.routineExtra = { dag: vandaag, lijst: oud.concat([{ dag, kid, mom, na: na || '', stap: st }]) };
        });
      }
      Geluid.pling(0);
      this._toast(`➕ ${ico(st.e)} ${esc(st.n)} · ${keuze.wanneer === 'altijd' ? 'elke dag' : `enkel ${dn === 0 ? 'vandaag' : this._dagNaam(dn, datum).toLowerCase()}`}`);
      this._sleutel = null;
      this._render();
    }

    // laatste stap van een kind afgevinkt → feestje
    _routineFeest(kid, mom, sid) {
      setTimeout(() => {
        const d = this._data();
        const l = this._routineVandaag(d, kid, mom);
        if (l.length && l.every((y) => y.klaar)) { Geluid.proficiat(); this._confetti(160); }
      }, 1200);
    }

    // oudermodus → 🧭 Routine
    _routineFormulier(d) {
      const s = this._scherm;
      const kid = s.rk || d.kinderen[0].id;
      const mom = ROUTINE_MOMENTEN.includes(s.rm) ? s.rm : 'ochtend';
      if (!this._rDraft || this._rDraft.kid !== kid || this._rDraft.mom !== mom) this._rDraft = { kid, mom, stappen: kloon(this._routineStappen(d, kid, mom)) };
      const rk = (d.routines || {})[kid] || {};
      const eigen = Array.isArray(rk[mom]) || (mom === 'avond' && Array.isArray(rk.naschool));
      const taken = d.taken.filter((t) => actief(t) && !manueel(t) && !t.vrij && (t.kinderen || []).includes(kid)).sort(opNaam);
      const autoTekst = { klaar: '✅ 5 min vóór vertrek (+1/−1 ⭐)', vertrek: '🚶 vertrekuur (hieronder)', bed: '📖 bedtijd (😴 Slapen)', licht: '💡 licht uit (😴 Slapen)' };
      const rijen = this._rDraft.stappen.map((st, j) => `<div class="rrij" data-j="${j}">
          <input name="e" value="${esc(st.e || '')}" class="remo" title="Icoon (emoji)" readonly data-actie="remo">
          <span style="display:flex;flex-direction:column;gap:2px;min-width:0"><input name="n" value="${esc(st.n || '')}" placeholder="Wat moet er gebeuren?">
            <button class="ib" data-actie="rdagen" data-j="${j}" style="font-size:12px;padding:2px 6px;align-self:flex-start" title="Op welke dagen?">📆 ${Array.isArray(st.dagen) && st.dagen.length ? [1, 2, 3, 4, 5, 6, 0].filter((n) => st.dagen.includes(n)).map((n) => DAGKORT[n]).join(' ') : 'elke dag'}${st.naSport ? ' · 🏃 na het sporten' : ''}${st.meldTeLaat ? ' · 🔔 te laat' : ''}</button></span>
          ${st.auto ? `<span class="rauto">${autoTekst[st.auto] || ''}</span><span></span>` : `<input type="time" name="tijd" value="${esc(st.tijd || '')}" title="🏫 uur op schooldagen"><input type="time" name="tijdW" value="${esc(st.tijdW || '')}" title="🏖️ uur in het weekend / vakantie">`}
          <select name="taak"><option value="">— gewone stap (geen ⭐)</option>${taken.map((t) => `<option value="${esc(t.id)}" ${st.taak === t.id ? 'selected' : ''}>${ico(t.emoji)} ${esc(t.naam)} (+${+t.punten || 1}⭐)</option>`).join('')}</select>
          <span class="rknop"><button class="ib" data-actie="rop" data-j="${j}">⬆</button><button class="ib" data-actie="rneer" data-j="${j}">⬇</button><button class="ib" data-actie="rweg" data-j="${j}">🗑️</button></span></div>`).join('');
      const alg = this._routineAlg(d);
      return `<div class="blok formulier"><h3>🧭 Routine per kind</h3>
        <div class="leeg" style="font-size:15px;text-align:left">Op de Cockpit (tabblad 🧭 Routine) staat per kind een kolom met deze stappen, van boven naar onder. Een stap gekoppeld aan een taakje geeft ⭐ en telt ook in Taakjes (moet het taakje vandaag niet, dan valt de stap weg). Gewone stappen vinkt het kind af zonder ⭐. Uur leeg = geen uur.</div>
        <div class="chips" style="margin:8px 0">${d.kinderen.map((k) => `<button class="chip ${k.id === kid ? 'aan' : ''}" data-actie="rkind" data-k="${k.id}">${esc(k.avatar)} ${esc(k.naam)}</button>`).join('')}</div>
        <div class="chips" style="margin:8px 0 14px">${ROUTINE_MOMENTEN.map((m) => `<button class="chip ${m === mom ? 'aan' : ''}" data-actie="rmom" data-m="${m}">${ROUTINE_TITEL[m].join(' ')}</button>`).join('')}</div>
        <div class="rrij rkoprij" style="font-size:14px;font-weight:800;opacity:.8"><span></span><span>Stap</span><span>🏫 schooldag</span><span>🏖️ weekend</span><span>Taakje</span><span></span></div>
        <div class="leeg" style="font-size:14px;text-align:left;padding:0 0 6px">🏖️ = weekend, vakantie en vrije dagen. Staat er bij één stap een weekend-uur, dan geldt: geen uur = die stap is er die dag niet (bv. boekentas enkel op schooldagen). Stappen zonder enig uur blijven altijd.</div>
        <div class="rlijst">${rijen || '<div class="leeg">Nog geen stappen</div>'}</div>
        <button class="knop klein" data-actie="rnieuw">➕ Stap toevoegen</button>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><button class="knop ja" data-actie="ropslaan">💾 Opslaan</button>${eigen ? '<button class="knop" data-actie="rstandaard">↺ Standaard</button>' : '<span class="leeg" style="font-size:14px;padding:8px">(nu: standaardroutine)</span>'}</div>
        <div style="margin-top:14px;font-weight:800">📋 Deze routine ook geven aan:</div>
        <div class="chips">${d.kinderen.filter((k) => k.id !== kid).map((k) => `<button class="chip" data-actie="rkopie" data-k="${k.id}">${esc(k.avatar)} ${esc(k.naam)}</button>`).join('')}</div></div>
        <div class="blok formulier ralg"><h3>🚶 Vertrek en kiosk</h3>
        <div class="tijdrij"><span class="lbl">🚶 Vertrek naar school</span><input type="time" name="vertrek" value="${esc(alg.vertrek)}"></div>
        ${d.kinderen.map((k) => `<div class="tijdrij"><span class="lbl">🚌 Eigen vertrek ${esc(k.avatar)} ${esc(k.naam)} <small>(leeg = zelfde)</small></span><input type="time" name="vk_${k.id}" value="${esc(alg.vertrekKind[k.id] || '')}"></div>`).join('')}
        <div class="tijdrij"><span class="lbl">📹 Naar het startscherm (bv. bus) <small>(leeg = niet)</small></span><input type="time" name="straatcam" value="${esc(alg.straatcam)}"></div>
        <div class="tijdrij"><span class="lbl">🔒 Kiosk 's morgens aan tot</span><input type="time" name="ochtendtot" value="${esc(alg.ochtendTot)}"></div>
        <div class="leeg" style="font-size:15px;text-align:left">Op schooldagen (ma–vr, niet in de 🏖️ vakantie) zegt de kiosk 10 min vooraf "nog tien minuten" en op het uur "tijd om te vertrekken" (met een eigen vertrekuur: met de naam erbij).</div>
        ${['ochtend', 'weekend', 'naschool', 'avond'].map((m) => `<div class="tijdrij"><span class="lbl">📺 Kiosk → Routine ${ROUTINE_KIOSK[m]}</span><input type="time" name="k_${m}" value="${esc(alg.kiosk[m] || '')}"></div>`).join('')}
        <div class="leeg" style="font-size:15px;text-align:left">Op dat uur springt de kiosk aan op het tabblad 🧭 Routine (ochtend en na school enkel op schooldagen; leeg = niet). Na een uur, of 10 min na de laatste aanraking, terug naar waar hij was.</div>
        <button class="knop ja" data-actie="ralgopslaan">💾 Opslaan</button></div>
        ${this._hobbyFormulier(d)}`;
    }
    _rSync() {
      if (!this._rDraft) return;
      this._main.querySelectorAll('.rrij[data-j]').forEach((r) => {
        const st = this._rDraft.stappen[+r.dataset.j];
        if (!st) return;
        const v = (n) => { const i = r.querySelector(`[name="${n}"]`); return i ? i.value : null; };
        st.e = (v('e') || '').trim(); st.n = (v('n') || '').trim();
        if (v('tijd') != null) st.tijd = /^\d\d:\d\d/.test(v('tijd')) ? v('tijd').slice(0, 5) : '';
        if (v('tijdW') != null) { const w = /^\d\d:\d\d/.test(v('tijdW')) ? v('tijdW').slice(0, 5) : ''; if (w) st.tijdW = w; else delete st.tijdW; }
        const tk = v('taak'); if (tk) st.taak = tk; else delete st.taak;
      });
    }
    _routineOpslaan() {
      this._rSync();
      const r = this._rDraft;
      const stappen = r.stappen.filter((st) => st.n || st.taak).map((st) => {
        if (!st.n && st.taak) { const t = this._data().taken.find((x) => x.id === st.taak); if (t) { st.n = t.naam; st.e = st.e || t.emoji; } }
        return st;
      });
      this._wijzig((x) => { this._routineZet(x, r.kid, r.mom, stappen); });
      this._rDraft = null;
      Geluid.pling(0);
      this._toast('💾 Routine opgeslagen');
      this._sleutel = null;
      this._render();
    }
    _routineKopie(naar) {
      this._rSync();
      const r = this._rDraft;
      const d = this._data();
      const k = d.kinderen.find((y) => y.id === naar);
      if (!k) return;
      this._vraag(`${ROUTINE_TITEL[r.mom].join(' ')}-routine van deze lijst ook aan ${esc(k.avatar)} ${esc(k.naam)} geven? (vervangt de zijne)`, 'Ja').then((ja) => {
        if (!ja) return;
        const stappen = kloon(r.stappen).filter((st) => st.n || st.taak).map((st) => {
          const t = st.taak && d.taken.find((x) => x.id === st.taak);
          if (st.taak && !(t && (t.kinderen || []).includes(naar))) delete st.taak;
          return st;
        });
        this._wijzig((x) => { this._routineZet(x, naar, r.mom, stappen); });
        Geluid.pling(0);
        this._toast(`📋 Routine gekopieerd naar ${esc(k.naam)}`);
      });
    }
    // ---------- 📅 agenda ----------
    _agendaInst(d) {
      const a = d.agenda || {};
      return { entiteit: a.entiteit || AGENDA_STANDAARD, namen: a.namen || (KT_CFG ? {} : { jules: 'Juul', nora: 'Noor' }), hobbys: Array.isArray(a.hobbys) ? a.hobbys : HOBBY_STANDAARD(), herinner: a.herinner !== false };
    }
    // afspraken van vandaag + 7 dagen, elke 10 min opnieuw (REST /api/calendars, mag ook de kiosk-gebruiker)
    _agendaLaad(d, dwing) {
      const ai = this._agendaInst(d);
      const ent = ai.entiteit;
      if (!this._hass || !this._hass.states[ent] || typeof this._hass.callApi !== 'function') { this._agenda = { ent, fout: 'geen', items: [] }; return; }
      const a = this._agenda;
      if (!dwing && a && a.ent === ent && (a.bezig || Date.now() - a.ts < 600000)) return;
      const v = new Date(); v.setHours(0, 0, 0, 0);
      v.setDate(v.getDate() - 7);
      const t = new Date(v); t.setDate(t.getDate() + 23);
      this._agenda = Object.assign({}, a || {}, { ent, bezig: true, ts: Date.now(), items: (a && a.items) || [] });
      this._hass.callApi('GET', `calendars/${ent}?start=${encodeURIComponent(v.toISOString())}&end=${encodeURIComponent(t.toISOString())}`)
        .then((r) => {
          this._agenda = { ent, ts: Date.now(), items: Array.isArray(r) ? r : [] };
          // niet hertekenen tijdens het invullen in de oudermodus (wel als de routine/het overzicht open staat)
          if (this._scherm && this._scherm.naam === 'ouder' && this._formulierOpen()) return;
          this._sleutel = null; this._render();
        })
        .catch((e) => { this._agenda = { ent, ts: Date.now(), items: [], fout: String((e && e.message) || e) }; });
    }
    // afspraak → { kinderen: [ids], hobby } (naam of bijnaam van het kind als los woord in de titel)
    _agendaHerken(d, titel) {
      const ai = this._agendaInst(d);
      const kl = String(titel || '').toLowerCase();
      const woord = (w) => w && new RegExp(`(^|[^a-zà-ÿ])${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-zà-ÿ])`).test(kl);
      const kinderen = d.kinderen.filter((k) => [k.naam].concat(String(ai.namen[k.id] || '').split(',')).map((x) => x.trim()).some(woord)).map((k) => k.id);
      const hobby = ai.hobbys.find((h) => h.woord && kl.includes(String(h.woord).toLowerCase().trim())) || null;
      const regel = (d.agendaRegels || {})[agendaSleutel(titel)];
      if (Array.isArray(regel)) regel.forEach((k) => { if (!kinderen.includes(k) && d.kinderen.some((y) => y.id === k)) kinderen.push(k); });
      return { kinderen, hobby, regel: regel || null };
    }
    _agendaItems(d, datum) {
      const dk = dagKey(datum);
      const uit = [];
      ((this._agenda && this._agenda.items) || []).forEach((e) => {
        const b = e.start && (e.start.dateTime || e.start.date);
        if (!b) return;
        const heleDag = !e.start.dateTime;
        const bd = heleDag ? new Date(`${b}T12:00:00`) : new Date(b);
        if (dagKey(bd) !== dk) return;
        const her = this._agendaHerken(d, e.summary);
        if (!her.kinderen.length || her.regel === 'verberg') return;
        uit.push({ e, bd, heleDag, her });
      });
      return uit;
    }
    _hobbyVandaag(d, kid, datum) {
      const nu = datum || new Date();
      // uur in de titel ("Jules tandarts 16u15") wint van het uur in de agenda; 08:00 zonder trefwoord = iets dat 's morgens mee moet
      // ouder 03/12: ALLES met de naam van een kind komt bij dat kind (ook zonder trefwoord, bv. "17u45 afhalen zolen Mats"),
      // behalve oudercontact en de weg/thuis-tekens (hele dag enkel namen, "naar"/"nr"); onbekend = 📅-stap met 🔔 10 min vooraf
      const naarRe = /(^|[^a-z])(naar|nr)([^a-z]|$)/i;
      return this._agendaItems(d, nu).filter((x) => x.her.kinderen.includes(kid) && x.her.regel !== 'ouders' && !/oudercontact/i.test(x.e.summary || '')).map((x) => {
        const toe = Array.isArray(x.her.regel) && x.her.regel.includes(kid);
        const titel = String(x.e.summary || '');
        if (x.heleDag && !toe && !x.her.hobby && (!this._zonderNamen(d, titel).replace(/[^a-zà-ÿ0-9]/gi, '') || naarRe.test(titel))) return null;
        const agendaUur = x.heleDag ? '' : `${pad(x.bd.getHours())}:${pad(x.bd.getMinutes())}`;
        const tu = titelUur(titel);
        let h = x.her.hobby;
        if (!h && !toe && agendaUur === '08:00' && !tu) h = { e: '🎒', mee: '', vertrek: 0, school: true, stil: true, mee08: true };
        if (!h && !toe && naarRe.test(titel)) return null;
        if (!h) h = { e: '📅', mee: '', vertrek: 10, stil: !!(d.agendaStil || {})[agendaSleutel(titel)], toe: true };
        const begin = tu || agendaUur;
        const bm = minuten(begin);
        const vm = begin ? Math.max(0, bm - (h ? +h.vertrek || 0 : 0)) : 0;
        // titel zonder de namen van de kinderen ("Lotte zwemmen" → "Zwemmen")
        let naam = this._zonderNamen(d, x.e.summary) || String(x.e.summary || '');
        naam = naam.charAt(0).toUpperCase() + naam.slice(1);
        // 🤖 icoon van Claude (instellingen.agendaIcoon[titel], ouder 03/12) wint; anders het hobby-icoon (of 🎒 08:00-mee);
        // onbekend: ❗ = nog niet geëvalueerd door Claude, '📅?' = Claude weet het ook niet (agenda-icoon met vraagteken)
        const ci = (d.agendaIcoon || {})[agendaSleutel(titel)];
        const icoon = ci && ci !== '?' ? ci : h && !h.toe ? h.e : ci === '?' ? '📅?' : '❗';
        return {
          id: String(x.e.uid || x.e.summary) + (x.e.recurrence_id || begin),
          // tot-uur (ouder 03/12): einde uit de agenda, enkel als het na het begin valt op dezelfde dag
          eind: (() => { const ed = !x.heleDag && x.e.end && x.e.end.dateTime ? new Date(x.e.end.dateTime) : null; const t = ed && dagKey(ed) === dagKey(x.bd) ? `${pad(ed.getHours())}:${pad(ed.getMinutes())}` : ''; return t && t > begin ? t : ''; })(),
          titel: x.e.summary, naam, e: icoon, mee: h ? h.mee || '' : '', aan: !!(h && h.aan), school: !!(h && h.school), begin,
          // 🔔 kiosk zegt het op het uur van de tegel (begin − vertrek), zie packages/kindertaken_hobby.yaml
          bel: !!begin && !h.stil && !h.mee08 && this._agendaInst(d).herinner,
          vertrekUur: begin ? `${pad(Math.floor(vm / 60))}:${pad(vm % 60)}` : '',
          moment: !begin ? (h.toe ? 'ochtend' : null) : bm < 13 * 60 ? 'ochtend' : 'avond',
        };
      }).filter(Boolean);
    }
    // afspraken van een dag die nergens terechtkomen: geen kind, of wel een kind maar geen hobby / 08:00-mee / weg-thuis-teken
    _agendaOnduidelijk(d, datum) {
      const dk = dagKey(datum);
      const uit = [];
      ((this._agenda && this._agenda.items) || []).forEach((e) => {
        const b = e.start && (e.start.dateTime || e.start.date);
        if (!b) return;
        const heleDag = !e.start.dateTime;
        const eind = e.end && (e.end.dateTime || e.end.date);
        const van = heleDag ? b : dagKey(new Date(b));
        if (heleDag ? !(van <= dk && (dk < (eind || b) || van === dk)) : van !== dk) return;
        const titel = String(e.summary || '').trim();
        if (!titel || /vakantie|geen school|vrije dag|studiedag/i.test(titel)) return;
        const her = this._agendaHerken(d, titel);
        // 🤖/👪 regel 'ouders' → bij de ouders; andere regels (verborgen, bij een kind) staan hier niet
        if (her.regel && her.regel !== 'ouders') return;
        const uur = heleDag ? '' : `${pad(new Date(b).getHours())}:${pad(new Date(b).getMinutes())}`;
        // 👪 ouders (ouder 03/12: mama en ouder): afspraken met hun naam, en oudercontact, apart onderaan
        const kl = titel.toLowerCase();
        const ouder = her.regel === 'ouders' || /oudercontact/i.test(titel) || OUDERS.some((o) => new RegExp(`(^|[^a-zà-ÿ])${o.toLowerCase()}($|[^a-zà-ÿ])`).test(kl));
        // met de naam van een kind komt het al bij dat kind (of is het bewust weggelaten: weg/thuis)
        if (her.kinderen.length && !/oudercontact/i.test(titel) && her.regel !== 'ouders') return;
        uit.push({ titel, uur: titelUur(titel) || uur, heleDag, kinderen: her.kinderen, ouder });
      });
      const gezien = new Set();
      return uit.filter((x) => { const k = agendaSleutel(x.titel); if (gezien.has(k)) return false; gezien.add(k); return true; })
        .sort((a, b) => (a.heleDag ? '' : a.uur || '99').localeCompare(b.heleDag ? '' : b.uur || '99'));
    }
    // 🤖 door Claude ingedeeld (bin/agenda_controle.py): d.agendaAI[titel] = { wat, reden, ts }
    _aiBadge(d, titel) {
      const a = (d.agendaAI || {})[agendaSleutel(titel)];
      return a && !['teruggedraaid', 'ok'].includes(a.wat) ? ` <span class="aibadge" title="${esc(a.reden || 'ingedeeld door Claude')}">🤖</span>` : '';
    }
    // 🤖 notitie van Claude onderaan (ouder 03/12): dag-interpretatie (d.agendaDag[dag] = {tekst, ts}, om 6 u en bij wijzigingen)
    // + aanpassingen door Claude aan afspraken van die dag (d.agendaAI, titel komt die dag voor); zonder interpretatie: "⏳ Nog niet geëvalueerd door Claude"
    _aiNotitieHtml(d, datum) {
      const dk = dagKey(datum);
      const dag = (d.agendaDag || {})[dk];
      // enkel beslissingen over afspraken van díé dag (ouder 03/12), niet over latere afspraken
      const titels = new Set();
      ((this._agenda && this._agenda.items) || []).forEach((e) => {
        const b = e.start && (e.start.dateTime || e.start.date);
        if (!b) return;
        const eind = e.end && (e.end.dateTime || e.end.date);
        const op = e.start.dateTime ? dagKey(new Date(b)) === dk : (b <= dk && (dk < (eind || b) || b === dk));
        if (op) titels.add(agendaSleutel(e.summary));
      });
      const wijz = Object.entries(d.agendaAI || {}).filter(([t, a]) => a && a.ts && a.wat !== 'ok' && titels.has(t))
        .sort((a, b) => a[1].ts - b[1].ts);
      const wat = (w) => (w === 'ouders' ? '👪 ouders' : w === 'verberg' ? '🗑️ verborgen' : w === 'teruggedraaid' ? '↩ teruggedraaid' : Array.isArray(w)
        ? w.map((id) => { const k = d.kinderen.find((y) => y.id === id); return k ? `${k.avatar} ${k.naam}` : id; }).join(', ') : String(w));
      const tijd = (ts) => { const t = new Date(ts * 1000); return `${pad(t.getHours())}:${pad(t.getMinutes())}`; };
      // 📅 wanneer de agenda het laatst opgehaald werd (ouder 03/12): automation.kindertaken_agenda_vernieuwen (elk kwartier
      // 06–22 u) of de knop 🔄; ouder dan vandaag → met de datum erbij
      const av = this._hass && this._hass.states['automation.kindertaken_agenda_vernieuwen'];
      const agTs = Math.max(av && av.attributes.last_triggered ? Date.parse(av.attributes.last_triggered) : 0, window.__ktAgVersTs || 0);
      const agD = agTs ? new Date(agTs) : null;
      const agTekst = agD ? `📅 agenda bijgewerkt om ${pad(agD.getHours())}:${pad(agD.getMinutes())}${dagKey(agD) !== dagKey(new Date()) ? ` (${DAGKORT[agD.getDay()]} ${agD.getDate()}/${agD.getMonth() + 1})` : ''}` : '📅 agenda nog niet bijgewerkt';
      return `<div class="ragenda ai"><div class="ragkop">🤖 Claude <small>${this._dagNaam(Math.round((new Date(dk + 'T12:00:00') - new Date(dagKey(new Date()) + 'T12:00:00')) / 86400000), datum).toLowerCase()}</small></div>
        ${dag ? `<div class="aitekst">${esc(dag.tekst).split('\n').map((rg) => {
          // ouder 03/12: per persoon enkel de naam ("🦁 Jules:") groot en wit, de rest kleiner en grijs; (…) vet
          const m = rg.match(/^([^:]{1,40}):(.*)$/);
          const rest = (m ? m[2] : rg).replace(/\([^)]*\)/g, (x) => `<b>${x}</b>`);
          return m ? `<span class="ainaam">${m[1]}:</span>${rest}` : rest;
        }).join('<br>')}<div class="aits">nagekeken om ${tijd(dag.ts)}</div></div>` : '<div class="aitekst leeg">⏳ Nog niet geëvalueerd door Claude</div>'}
        ${wijz.length ? `<div class="aiwijz"><b>Aanpassingen door Claude:</b>${wijz.map(([t, a]) => `<div>• ${tijd(a.ts)} „${esc(t)}” → ${esc(wat(a.wat))}${a.reden ? ` <small>(${esc(a.reden)})</small>` : ''}</div>`).join('')}</div>` : ''}
        <div class="aits" style="margin-top:8px">${agTekst}</div></div>`;
    }
    _agendaStrookHtml(d, datum) {
      const l = this._agendaOnduidelijk(d, datum);
      if (!l.length) return '';
      const chip = (x) => `<div class="rchip ${x.ouder ? 'ouder' : ''}" data-titel="${esc(x.titel)}">
        <span class="ruur">${x.heleDag ? 'hele dag' : esc(x.uur)}</span><span class="rct">${esc(x.titel)}${this._aiBadge(d, x.titel)}${x.kinderen.length ? ` <small>${x.kinderen.map((id) => { const k = d.kinderen.find((y) => y.id === id); return k ? esc(k.avatar) : ''; }).join('')}</small>` : ''}</span>
        <button class="rx" data-titel="${esc(x.titel)}" title="2 s ingedrukt houden = verbergen">✕</button></div>`;
      const ouders = l.filter((x) => x.ouder);
      const rest = l.filter((x) => !x.ouder);
      return `${ouders.length ? `<div class="ragenda ouders"><div class="ragkop">👪 ${OUDERS.join(' & ')} <small>afspraken van de ouders</small></div><div class="rchips">${ouders.map(chip).join('')}</div></div>` : ''}
        ${rest.length ? `<div class="ragenda"><div class="ragkop">📅 Zonder naam in de agenda <small>sleep naar een kind · ✕ 2 s ingedrukt = weg</small></div><div class="rchips">${rest.map(chip).join('')}</div></div>` : ''}`;
    }
    // slepen naar een kolom of ✕ 2 s: regel bewaren (pincode)
    async _agendaRegel(titel, wat) {
      if (!(await this._vraagPin())) return;
      const key = agendaSleutel(titel);
      const d = this._data();
      const k = d.kinderen.find((y) => y.id === wat);
      this._wijzig((x) => {
        const r = Object.assign({}, x.agendaRegels || {});
        if (wat === 'verberg') r[key] = 'verberg';
        else r[key] = Array.from(new Set((Array.isArray(r[key]) ? r[key] : []).concat([wat])));
        x.agendaRegels = r;
      });
      Geluid.pling(0);
      this._toast(wat === 'verberg' ? `🗑️ „${esc(titel)}” verborgen` : `📅 „${esc(titel)}” → ${k ? esc(k.avatar + ' ' + k.naam) : ''}`);
      this._sleutel = null;
      this._render();
    }
    _chipStart(e) {
      const x = e.target.closest && e.target.closest('.rx');
      if (x) {
        e.preventDefault();
        x.classList.add('houd');
        this._rxHoud = { el: x, t: setTimeout(() => { x.classList.remove('houd'); this._rxHoud = null; if (navigator.vibrate) navigator.vibrate(40); this._agendaRegel(x.dataset.titel, 'verberg'); }, 2000) };
        return;
      }
      const c = e.target.closest && e.target.closest('.rchip');
      if (c) this._sleep = { c, x: e.clientX, y: e.clientY, titel: c.dataset.titel, ghost: null };
    }
    _doelKol(e) {
      const el = this._root.elementFromPoint ? this._root.elementFromPoint(e.clientX, e.clientY) : null;
      return el && el.closest ? el.closest('.rkol[data-kid]') : null;
    }
    _chipMove(e) {
      const s = this._sleep;
      if (!s) return;
      if (!s.ghost) {
        if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12) return;
        s.ghost = s.c.cloneNode(true);
        s.ghost.classList.add('ghost');
        this._laag.appendChild(s.ghost);
        s.c.classList.add('sleept');
      }
      e.preventDefault();
      const hr = this.getBoundingClientRect();
      s.ghost.style.left = `${e.clientX - hr.left - 70}px`;
      s.ghost.style.top = `${e.clientY - hr.top - 28}px`;
      const doel = this._doelKol(e);
      this._root.querySelectorAll('.rkol.drop').forEach((k) => { if (k !== doel) k.classList.remove('drop'); });
      if (doel) doel.classList.add('drop');
    }
    _chipStop(e, los) {
      if (this._rxHoud) { clearTimeout(this._rxHoud.t); this._rxHoud.el.classList.remove('houd'); this._rxHoud = null; }
      const s = this._sleep;
      this._sleep = null;
      if (!s || !s.ghost) return;
      s.ghost.remove();
      s.c.classList.remove('sleept');
      this._root.querySelectorAll('.rkol.drop').forEach((k) => k.classList.remove('drop'));
      const doel = los ? this._doelKol(e) : null;
      if (doel) this._agendaRegel(s.titel, doel.dataset.kid);
    }

    _zonderNamen(d, titel) {
      let naam = String(titel || '');
        d.kinderen.forEach((k) => { [k.naam].concat(String(this._agendaInst(d).namen[k.id] || '').split(',')).map((y) => y.trim()).filter(Boolean)
          .forEach((y) => { naam = naam.replace(new RegExp(`(^|[^a-zà-ÿ])${y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zà-ÿ])`, 'ig'), '$1\u0001'); }); });
        // "en", "&", "+" enkel weg als ze aan een naam hangen ("Mats en Lotte muziekatelier" → "muziekatelier", "Tandenborstel en borstel" blijft)
        // "en"/"and" enkel als los woord (niet "zolen"), "&"/"+" altijd; uur uit de titel ("17u45") weg, dat staat al op de tegel
        const J = '(?:\\s+(?:en|and)\\s+|\\s*[&+]\\s*)';
        naam = naam.replace(new RegExp(`\u0001(?:${J}\u0001)+`, 'gi'), '\u0001')
          .replace(/(^|\s)(?:en|and)\s+\u0001/gi, '$1\u0001').replace(/\s*[&+]\s*\u0001/g, ' \u0001')
          .replace(/\u0001\s+(?:en|and)\s*$/gi, '').replace(/\u0001\s*[&+]\s*$/g, '')
          .replace(/(^|[^0-9])([01]?\d|2[0-3])u([0-5]\d)?(?![0-9])/gi, '$1')
          // (tussen haakjes) niet in het overzicht (ouder 03/12); wel in de notitie van Claude (vetjes)
          .replace(/\s*\([^)]*\)/g, ' ')
          .replace(/\u0001/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s,:/+&-]+|[\s,:/+&-]+$/g, '');
      return naam;
    }
    // 🧳 controle weg/thuis met de agenda (ouder 02/12: schema beslist, de agenda controleert). Hele-dag-afspraak met enkel
    // namen ("Mats & Lotte") = die kinderen zijn vandaag thuis; afspraak met "naar"/"nr" ("Jules nr papa na school") = weg
    // (hele dag: vanaf 18:30, met uur: 30 min na het begin). Enkel wat de agenda zegt; geeft [{ k, wil, titel }] als het niet klopt.
    _wegControle(d) {
      const nu = new Date();
      const vk = dagKey(nu);
      const uit = [];
      const gezien = new Set();
      ((this._agenda && this._agenda.items) || []).forEach((e) => {
        const b = e.start && (e.start.dateTime || e.start.date);
        if (!b) return;
        const heleDag = !e.start.dateTime;
        const eind = e.end && (e.end.dateTime || e.end.date);
        const van = heleDag ? b : dagKey(new Date(b));
        const tot = heleDag ? (eind || b) : van;
        if (!(van <= vk && (heleDag ? vk < tot || van === tot : vk === van))) return;
        const her = this._agendaHerken(d, e.summary);
        if (!her.kinderen.length || her.hobby) return;
        const rest = this._zonderNamen(d, e.summary).replace(/[^a-zà-ÿ0-9]/gi, '');
        let wil = null;
        if (heleDag && !rest) wil = 'thuis';
        else if (/(^|[^a-z])(naar|nr)([^a-z]|$)/i.test(e.summary || '')) {
          const vanaf = heleDag ? new Date(new Date().setHours(18, 30, 0, 0)) : new Date(new Date(b).getTime() + 1800000);
          if (nu >= vanaf) wil = 'weg';
        }
        if (!wil) return;
        her.kinderen.forEach((kid) => {
          const k = d.kinderen.find((y) => y.id === kid);
          const sleutel = `${vk}|${kid}|${wil}`;
          if (!k || gezien.has(kid) || (wil === 'thuis') === !k.weg) return;
          let weg = {}; try { weg = JSON.parse(localStorage.getItem('kt_wegok') || '{}'); } catch (x) { weg = {}; }
          if (weg[sleutel]) return;
          gezien.add(kid);
          uit.push({ k, wil, titel: e.summary, sleutel });
        });
      });
      return uit;
    }
    _wegControleHtml(d) {
      const l = this._wegControle(d);
      if (!l.length) return '';
      return `<div class="wegctl">${l.map((x) => `<div class="wegrij"><span>📅 Volgens de agenda (<i>${esc(x.titel)}</i>) is ${esc(x.k.avatar)} <b>${esc(x.k.naam)}</b> nu ${x.wil === 'thuis' ? '<b>thuis</b>' : '<b>weg</b>'}, maar staat op ${x.wil === 'thuis' ? '🧳 weg' : '🏠 thuis'}.</span>
        <span class="wegknop"><button class="knop klein ja" data-actie="wegfix" data-k="${x.k.id}">${x.wil === 'thuis' ? '🏠 Zet thuis' : '🧳 Zet weg'}</button><button class="knop klein" data-actie="wegok" data-s="${esc(x.sleutel)}">Klopt zo</button></span></div>`).join('')}</div>`;
    }

    _hobbyFormulier(d) {
      const ai = this._agendaInst(d);
      const kal = Object.keys(this._hass.states).filter((e) => e.startsWith('calendar.'));
      this._agendaLaad(d);
      const a = this._agenda || {};
      const week = [];
      for (let i = 0; i < 7; i++) {
        const dag = new Date(); dag.setDate(dag.getDate() + i);
        this._agendaItems(d, dag).forEach((x) => week.push(`<div class="rij"><span class="em">${x.her.hobby ? ico(x.her.hobby.e) : '📅'}</span><span class="nm">${esc(x.e.summary)}<span class="sub">${DAGKORT[dag.getDay()]} ${dag.getDate()}/${dag.getMonth() + 1}${x.heleDag ? ' · hele dag' : ` · ${pad(x.bd.getHours())}:${pad(x.bd.getMinutes())}`} → ${x.her.kinderen.map((id) => { const k = d.kinderen.find((y) => y.id === id); return k ? esc(k.avatar + ' ' + k.naam) : id; }).join(', ')}${x.her.hobby ? ` · ${esc(x.her.hobby.woord)}${x.her.hobby.mee ? ` · 🎒 ${esc(x.her.hobby.mee)}` : ''}` : ' · (geen hobby herkend)'}</span></span></div>`));
      }
      const status = !this._hass.states[ai.entiteit] ? `⚠️ <b>${esc(ai.entiteit)}</b> bestaat nog niet in Home Assistant.` : a.fout ? `⚠️ ${esc(a.fout)}` : `✓ ${((a.items) || []).length} afspraken ingelezen (vandaag + 7 dagen).`;
      return `<div class="blok formulier hobbyf"><h3>📅 Hobby's uit de agenda</h3>
        <div class="leeg" style="font-size:15px;text-align:left">Een afspraak met de <b>naam van een kind</b> in de titel (bv. "Lotte zwemmen", "Jules + Mats turnen") komt in de 🧭 Routine van dat kind: een stap op het <b>vertrekuur</b> (begin − vertrek) en op een schooldag 's morgens "🎒 … mee" vóór het vertrek. Een hobby herkent de kaart aan het <b>trefwoord</b> in de titel. De kiosk zegt 10 min vóór het vertrek en op het vertrekuur wie waarheen moet (en wat er mee moet).</div>
        <div class="tijdrij"><span class="lbl">📅 Agenda</span><select name="entiteit">${(kal.includes(ai.entiteit) ? kal : [ai.entiteit].concat(kal)).map((e) => `<option value="${esc(e)}" ${e === ai.entiteit ? 'selected' : ''}>${esc((this._hass.states[e] && this._hass.states[e].attributes.friendly_name) || e)} (${esc(e)})</option>`).join('')}</select></div>
        <div class="leeg" style="font-size:15px;text-align:left">${status} Enkel afspraken met een naam én een trefwoord hieronder komen in de routine.</div>
        <h3 style="margin-top:12px">🧒 Andere namen in de agenda</h3>
        ${d.kinderen.map((k) => `<div class="tijdrij"><span class="lbl">${esc(k.avatar)} ${esc(k.naam)}</span><input name="naam_${k.id}" value="${esc(ai.namen[k.id] || '')}" placeholder="bv. ${k.id === 'jules' ? 'Juul' : 'bijnaam'} (komma's ertussen)"></div>`).join('')}
        <label class="veld" style="flex-direction:row;gap:10px;align-items:center;margin-top:12px"><input type="checkbox" name="herinner" ${ai.herinner ? 'checked' : ''} style="width:24px;height:24px"> 🔔 <b>Kiosk-herinneringen voor de agenda</b> (uit = de kiosk zegt niets over hobby's en afspraken)</label>
        <div class="leeg" style="font-size:15px;text-align:left">De kiosk zegt het op het uur dat op de tegel staat: <b>begin − minuten vooraf</b> (standaard 10), bv. "Lotte, over tien minuten zwemmen. Vergeet je zwemzak niet!". Tegels met een herinnering krijgen een 🔔.</div>
        <h3 style="margin-top:12px">🏊 Hobby's en afspraken</h3>
        <div class="hrij kop"><span>Icoon</span><span>Trefwoord in de titel</span><span>Wat moet er mee</span><span>Min vooraf</span><span>🏫 's morgens mee</span><span>👕 aan i.p.v. mee</span><span>🔔 herinnering</span><span></span></div>
        ${ai.hobbys.map((h, j) => `<div class="hrij" data-j="${j}"><input name="e" value="${esc(h.e || '')}" class="remo" readonly data-actie="remo"><input name="woord" value="${esc(h.woord || '')}" placeholder="zwemmen"><input name="mee" value="${esc(h.mee || '')}" placeholder="Zwemzak"><input name="vertrek" type="number" min="0" max="180" value="${+h.vertrek || 0}"><input type="checkbox" name="school" ${h.school ? 'checked' : ''}><input type="checkbox" name="aan" ${h.aan ? 'checked' : ''}><input type="checkbox" name="bel" ${h.stil ? '' : 'checked'}><button class="ib" data-actie="hweg" data-j="${j}">🗑️</button></div>`).join('')}
        <button class="knop klein" data-actie="hnieuw">➕ Hobby</button>
        <br><br><button class="knop ja" data-actie="hobbyopslaan">💾 Opslaan</button></div>
        <div class="blok"><h3>🗂️ Ingedeeld en verborgen (vanop 🧭 Routine)</h3>${Object.entries(d.agendaRegels || {}).sort((a, b) => a[0].localeCompare(b[0])).map(([t, r]) => `<div class="rij"><span class="em">${r === 'verberg' ? '🗑️' : r === 'ouders' ? '👪' : '📅'}</span><span class="nm">${esc(t)}<span class="sub">${r === 'verberg' ? 'verborgen' : r === 'ouders' ? 'ouders' : (Array.isArray(r) ? r : []).map((id) => { const k = d.kinderen.find((y) => y.id === id); return k ? esc(k.avatar + ' ' + k.naam) : id; }).join(', ')}${(d.agendaAI || {})[t] ? ` · 🤖 ${esc(d.agendaAI[t].reden || 'Claude')}` : ''}</span></span><span class="acties">${Array.isArray(r) ? `<button class="ib" data-actie="regelbel" data-t="${esc(t)}" title="Herinnering op de kiosk aan/uit">${(d.agendaStil || {})[t] ? '🔕' : '🔔'}</button>` : ''}<button class="ib" data-actie="regelweg" data-t="${esc(t)}" title="Terug naar 'nog niet ingedeeld'">↩</button></span></div>`).join('') || '<div class="leeg" style="font-size:15px">Nog niets.</div>'}</div>
        <div class="blok"><h3>🔎 Gevonden de komende 7 dagen</h3>${week.join('') || '<div class="leeg" style="font-size:15px">Nog geen afspraken met de naam van een kind.</div>'}</div>`;
    }
    _hobbyLees() {
      const f = this._main.querySelector('.hobbyf');
      if (!f) return null;
      const namen = {};
      f.querySelectorAll('input[name^="naam_"]').forEach((i) => { if (i.value.trim()) namen[i.name.slice(5)] = i.value.trim(); });
      const hobbys = [...f.querySelectorAll('.hrij[data-j]')].map((r) => ({
        id: nieuwId(), e: r.querySelector('[name=e]').value.trim() || '📅', woord: r.querySelector('[name=woord]').value.trim().toLowerCase(),
        mee: r.querySelector('[name=mee]').value.trim(), vertrek: Math.max(0, Math.min(180, +r.querySelector('[name=vertrek]').value || 0)),
        school: r.querySelector('[name=school]').checked, aan: !!(r.querySelector('[name=aan]') || {}).checked, stil: !r.querySelector('[name=bel]').checked,
      }));
      return { entiteit: f.querySelector('[name=entiteit]').value, namen, hobbys, herinner: !!(f.querySelector('[name=herinner]') || {}).checked };
    }
    _hobbyOpslaan(lijstFn) {
      const a = this._hobbyLees();
      if (!a) return;
      if (lijstFn) lijstFn(a.hobbys);
      else a.hobbys = a.hobbys.filter((h) => h.woord);
      this._wijzig((x) => { x.agenda = a; });
      if (!lijstFn) { Geluid.pling(0); this._toast('💾 Hobby\'s opgeslagen'); }
      this._agendaLaad(this._data(), true);
      this._sleutel = null;
      this._render();
    }

    _routineAlgOpslaan() {
      const f = this._main.querySelector('.ralg');
      const v = (n) => { const i = f.querySelector(`[name="${n}"]`); return i && /^\d\d:\d\d/.test(i.value) ? i.value.slice(0, 5) : ''; };
      this._rSync();
      const vk = {};
      this._data().kinderen.forEach((k) => { const t = v('vk_' + k.id); if (t) vk[k.id] = t; });
      this._wijzig((x) => { x.routine = { vertrek: v('vertrek') || '07:45', straatcam: v('straatcam'), vertrekKind: vk, ochtendTot: v('ochtendtot') || '08:30', kiosk: { ochtend: v('k_ochtend'), weekend: v('k_weekend'), naschool: v('k_naschool'), avond: v('k_avond') } }; });
      Geluid.pling(0);
      this._toast('💾 Vertrek en kiosk opgeslagen');
      this._sleutel = null;
      this._render();
    }

    _kinderenOpslaan() {
      const rijen = [...this._main.querySelectorAll('.kindbewerk')];
      this._wijzig((x) => {
        rijen.forEach((r) => {
          const k = x.kinderen.find((y) => y.id === r.dataset.kind);
          if (!k) return;
          const v = (n) => r.querySelector(`[name=${n}]`).value;
          k.avatar = v('avatar').trim() || k.avatar;
          k.naam = v('naam').trim() || k.naam;
          k.kleur = v('kleur') || k.kleur;
          k.leeftijd = Math.max(0, Math.min(25, +v('leeftijd') || k.leeftijd || 0));
        });
      });
      this._toast('💾 Opgeslagen');
      this._sleutel = null;
      this._render();
    }

    _bonus(kid, p) {
      this._wijzig((x) => {
        const k = x.kinderen.find((y) => y.id === kid);
        k.punten += p;
        k.totaal = (k.totaal || 0) + p;
        x.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: kid, t: null, p, s: 'bonus', x: p > 0 ? '🌟 Bonus' : '✏️ Correctie' });
      });
      if (p > 0) Geluid.pling(0); else Geluid.tik();
      this._sleutel = null;
      this._render();
    }

    _koop(kid, wid) {
      const d = this._data();
      const w = (d.winkel || []).find((x) => x.id === wid);
      const k = d.kinderen.find((x) => x.id === kid);
      if (!w || !k || k.punten < w.prijs) return;
      Geluid.tik();
      // flexibel: − / + kiezen hoeveel (1 … zoveel als het potje toelaat, max 12)
      const maxN = w.flex ? Math.max(1, Math.min(12, Math.floor(k.punten / w.prijs))) : 1;
      let n = 1;
      const vraagTekst = w.flex
        ? `${ico(w.emoji)} <span class="flexnaam">${esc(flexNaam(w, n))}</span><br><span style="display:inline-flex;align-items:center;gap:18px;margin:12px 0"><button class="ib flexmin" style="font-size:30px;width:64px;height:64px">−</button><b class="flexprijs" style="font-size:30px;min-width:90px">${n * w.prijs} ⭐</b><button class="ib flexplus" style="font-size:30px;width:64px;height:64px">+</button></span>`
        : `${ico(w.emoji)} ${esc(w.naam)}<br>kopen voor ${w.prijs} ⭐?`;
      const vraag = this._vraag(vraagTekst, '🛍️ Ja, kopen!');
      if (w.flex) {
        const bg = this._root.querySelector('.modalbg');
        const toon = () => { bg.querySelector('.flexnaam').textContent = flexNaam(w, n); bg.querySelector('.flexprijs').textContent = `${n * w.prijs} ⭐`; };
        bg.querySelector('.flexmin').addEventListener('click', (e) => { e.stopPropagation(); if (n > 1) { n--; Geluid.tik(); toon(); } });
        bg.querySelector('.flexplus').addEventListener('click', (e) => { e.stopPropagation(); if (n < maxN) { n++; Geluid.tik(); toon(); } else Geluid.oeps(); });
      }
      vraag.then((ja) => {
        if (!ja) return;
        const prijs = n * w.prijs;
        const naam = w.flex ? flexNaam(w, n) : w.naam;
        this._wijzig((x) => {
          const kk = x.kinderen.find((y) => y.id === kid);
          kk.punten -= prijs;
          if (kk.wens === w.id) kk.wens = null;
          x.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: kid, t: null, w: w.id, p: -prijs, s: 'aankoop', st: 'wacht', x: `${w.emoji} ${naam}`, ...(w.flex ? { n } : {}) });
        });
        Geluid.proficiat();
        this._confetti(140);
        this._sleutel = null;
        this._render();
        this._vraag(`${ico(w.emoji)} Gekocht!<br><span style="font-size:19px;opacity:.85">Vraag het aan mama of papa 😊</span>`, 'Oké!', true);
      });
    }

    _spaar(kid, wid) {
      const d = this._data();
      const w = (d.winkel || []).find((x) => x.id === wid);
      const k = d.kinderen.find((x) => x.id === kid);
      if (!w || !k) return;
      const uit = k.wens === wid;
      Geluid.pling(2);
      this._wijzig((x) => { x.kinderen.find((y) => y.id === kid).wens = uit ? null : wid; });
      this._toast(uit ? '🎯 Geen eigen spaardoel meer' : `🎯 Je spaart voor ${ico(w.emoji)} ${esc(w.naam)}`);
      this._sleutel = null;
      this._render();
    }

    _gegeven(i) {
      this._wijzig((x) => { const e = x.log.find((y) => y.i === i); if (e) { e.st = 'ok'; e.ok = Math.round(Date.now() / 1000); } });
      Geluid.pling(0);
      this._sleutel = null;
      this._render();
    }

    _beloningOpslaan() {
      const f = this._main.querySelector('.formulier');
      const naam = f.querySelector('[name=naam]').value.trim();
      const kinderen = [...f.querySelectorAll('.kinderchips .chip.aan')].map((c) => c.dataset.id);
      if (!naam) return this._toast('⚠️ Geef de beloning een naam');
      if (!kinderen.length) return this._toast('⚠️ Kies minstens één kind');
      const id = f.dataset.w || ('w' + nieuwId());
      const nieuw = { id, naam, emoji: f.querySelector('[name=emoji]').value.trim() || '🎁', prijs: +f.querySelector('.puntenwaarde').textContent || 10 };
      if (kinderen.length < this._data().kinderen.length) nieuw.kinderen = kinderen;
      if (f.querySelector('.flexchip.aan')) nieuw.flex = true;
      this._wijzig((x) => {
        x.winkel = x.winkel || [];
        const j = x.winkel.findIndex((w) => w.id === id);
        if (j >= 0 && x.winkel[j].inactief) nieuw.inactief = true;
        if (j >= 0) x.winkel[j] = nieuw; else x.winkel.push(nieuw);
      });
      this._toast('💾 Opgeslagen');
      this._scherm = { naam: 'ouder', tab: 'winkel' };
      this._sleutel = null;
      this._render();
    }

    _beloningWeg(id) {
      const w = (this._data().winkel || []).find((x) => x.id === id);
      if (!w) return;
      this._vraag(`${ico(w.emoji)} ${esc(w.naam)} verwijderen?`, '🗑️ Verwijderen').then((ja) => {
        if (!ja) return;
        this._wijzig((x) => { x.winkel = x.winkel.filter((y) => y.id !== id); x.kinderen.forEach((k) => { if (k.wens === id) k.wens = null; }); });
        this._sleutel = null;
        this._render();
      });
    }

    // ---------- strafpuntjes ----------
    _straf(kid, sid, zelf) {
      const d = this._data();
      const x = (d.straffen || []).find((y) => y.id === sid);
      const k = d.kinderen.find((y) => y.id === kid);
      if (!x || !k) return;
      const p = Math.max(0, +x.punten || 0);
      const af = Math.min(p, Math.max(0, k.punten));
      Geluid.triest();
      this._vraag(`${TRIEST()}${esc(k.avatar)} ${esc(k.naam)}<br>${ico(x.emoji)} ${esc(x.naam)}<br><span style="font-size:19px;opacity:.85">${p ? `−${af} ⭐${af < p ? ` (heeft er maar ${Math.max(0, k.punten)})` : ''}` : 'geen sterretjes eraf'}</span>`, '😕 Strafpuntje geven').then((ja) => {
        if (!ja) return;
        this._wijzig((y) => {
          const kk = y.kinderen.find((z) => z.id === kid);
          const af2 = Math.min(p, Math.max(0, kk.punten));
          kk.punten -= af2;
          y.log.push({ i: nieuwId(), ts: Math.round(Date.now() / 1000), k: kid, t: null, st: null, w: x.id, p: -af2, v: p, s: 'straf', ...(zelf ? { zelf: 1 } : {}), x: `${x.emoji} ${x.naam}` });
        });
        this._sleutel = null;
        this._render();
        this._strafShow(k, k.punten, k.punten - af, `${esc(k.avatar)} ${esc(k.naam)}: ${ico(x.emoji)} ${esc(x.naam)}`, null, false);
      });
    }

    // strafanimatie in een venster: wolkje regent op het potje, sterretjes springen eruit en vallen weg, potje zakt en de
    // teller telt af. Met knop (kind): blijft staan tot de knop; zonder knop (ouder, na het geven): sluit na 3,4 s.
    _strafShow(k, van, na, tekst, knop, metGeluid) {
      return new Promise((ok) => {
        this._weg('.modalbg');
        const prijs = this._potMax(this._data(), k, van);
        const af = Math.max(0, van - na);
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.08}px`;
        bg.innerHTML = `<div class="modal strafmodal" style="${this._kleuren(k)}">
          <div class="strafscene">${TRIEST()}${potje(k, +this._data().potGrootte > 0 ? (van % prijs) / prijs || (van >= prijs ? 1 : 0) : van / prijs, 'sa')}
            <div class="strafteller"><span class="getal">${van}</span> ⭐${af ? `<b class="af">−${af}</b>` : ''}</div></div>
          ${tekst ? `<div class="mtekst">${tekst}</div>` : ''}
          ${knop ? `<div class="mknoppen"><button class="knop ja" data-m="1">${knop}</button></div>` : ''}</div>`;
        const sluit = () => { if (!bg.isConnected) return; bg.remove(); ok(true); };
        bg.addEventListener('click', (e) => {
          if (e.target.closest('[data-m]') || (!knop && e.target === bg)) { e.stopPropagation(); sluit(); }
        });
        this._root.appendChild(bg);
        if (metGeluid) Geluid.triest();
        const box = bg.querySelector('.strafmodal');
        const pot = bg.querySelector('.strafscene .potje');
        const getal = bg.querySelector('.strafteller .getal');
        // sterretjes springen uit het potje en vallen naar beneden
        const br = box.getBoundingClientRect();
        const pr = pot.getBoundingClientRect();
        const x0 = pr.left + pr.width / 2 - br.left;
        const y0 = pr.top + pr.height * 0.22 - br.top;
        const n = Math.min(af, 8);
        for (let j = 0; j < n; j++) {
          const el = document.createElement('span');
          el.className = 'valster';
          el.textContent = '⭐';
          el.style.left = `${x0 - 18}px`;
          el.style.top = `${y0 - 18}px`;
          box.appendChild(el);
          const dx = (j % 2 ? 1 : -1) * (40 + Math.random() * 90);
          const op = -60 - Math.random() * 60;
          const wacht = 700 + j * 160;
          el.animate([
            { transform: 'translate(0,0) scale(.4)', opacity: 0 },
            { transform: `translate(${dx * 0.4}px, ${op}px) scale(1.2) rotate(${dx > 0 ? 50 : -50}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(${dx}px, 280px) scale(.7) rotate(${dx > 0 ? 240 : -240}deg)`, opacity: 0 },
          ], { duration: 1400, delay: wacht, easing: 'cubic-bezier(.3,.6,.6,1)', fill: 'forwards' }).onfinish = () => el.remove();
          setTimeout(() => Geluid.val(j), wacht + 250);
        }
        // potje schudt en zakt, teller telt af
        setTimeout(() => {
          const g = pot.querySelector('.vulling');
          if (g) g.style.transform = `translateY(${potHoogte(+this._data().potGrootte > 0 ? (na % prijs) / prijs || (na >= prijs ? 1 : 0) : na / prijs)}px)`;
          pot.classList.remove('vol');
          pot.classList.add('schud');
          if (!af) return;
          const start = performance.now();
          const duur = 400 + n * 160;
          const stap = (t) => {
            const f = Math.min(1, (t - start) / duur);
            getal.textContent = Math.round(van - af * f);
            if (f < 1 && bg.isConnected) requestAnimationFrame(stap);
          };
          requestAnimationFrame(stap);
        }, 700);
        if (!knop) setTimeout(sluit, 3400 + n * 160);
      });
    }

    // nieuwe strafpuntjes tonen als het kind zijn scherm opent; pas "gezien" na Oké
    _toonStraf(kid) {
      const d = this._data();
      if (!d) return;
      const k = d.kinderen.find((y) => y.id === kid);
      const nieuw = d.log.filter((e) => e.s === 'straf' && e.k === kid && !e.g);
      if (!k || !nieuw.length) return;
      setTimeout(() => {
        if (this._scherm.naam !== 'kind' || this._scherm.kid !== kid) return;
        const lijst = nieuw.map((e) => `${ico(e.x)}${e.p ? ` <b style="color:#ff7a66">${e.p} ⭐</b>` : ''}`).join('<br>');
        const af = nieuw.reduce((x, e) => x - (+e.p || 0), 0);
        this._strafShow(k, k.punten + af, k.punten, `Oei ${esc(k.naam)}, ${nieuw.length === 1 ? 'een strafpuntje' : `${nieuw.length} strafpuntjes`}:<br><span style="font-size:21px">${lijst}</span><br><span style="font-size:18px;opacity:.85">Volgende keer beter! 💪</span>`, 'Oké', true).then(() => {
          const ids = new Set(nieuw.map((e) => e.i));
          this._wijzig((y) => y.log.forEach((e) => { if (ids.has(e.i)) e.g = 1; }));
        });
      }, 450);
    }

    // inactief aan/uit (taak | winkel | straf)
    // 👪 / 🤖 in de takenlijst (ouder 02/12): manuele toewijzing aan/uit
    _wisselManueel(id) {
      const oud = ((this._data() || {}).taken || []).find((y) => y.id === id);
      if (!oud) return;
      const wordtManueel = !manueel(oud);
      Geluid.tik();
      this._wijzig((x) => {
        const y = (x.taken || []).find((z) => z.id === id);
        if (!y) return;
        if (y.herhaling === 'ouder') y.herhaling = 'dagelijks';
        if (wordtManueel) y.manueel = true; else delete y.manueel;
      });
      this._toast(wordtManueel ? `👪 ${ico(oud.emoji)} ${esc(oud.naam)}: wij wijzen toe` : `🤖 ${ico(oud.emoji)} ${esc(oud.naam)}: systeem`);
      this._sleutel = null;
      this._render();
    }

    _wisselActief(soort, id) {
      const lijst = { taak: 'taken', winkel: 'winkel', straf: 'straffen' }[soort];
      const oud = ((this._data() || {})[lijst] || []).find((y) => y.id === id);
      if (!oud) return;
      Geluid.tik();
      this._wijzig((x) => {
        const y = (x[lijst] || []).find((z) => z.id === id);
        if (!y) return;
        if (y.inactief) delete y.inactief; else y.inactief = true;
        if (soort === 'winkel' && y.inactief) x.kinderen.forEach((k) => { if (k.wens === id) k.wens = null; });
      });
      this._toast(oud.inactief ? `👁️ ${ico(oud.emoji)} ${esc(oud.naam)}: weer zichtbaar` : `🚫 ${ico(oud.emoji)} ${esc(oud.naam)}: verborgen voor de kinderen`);
      this._sleutel = null;
      this._render();
    }

    _strafOpslaan() {
      const f = this._main.querySelector('.formulier');
      const naam = f.querySelector('[name=naam]').value.trim();
      if (!naam) return this._toast('⚠️ Geef het strafpuntje een naam');
      const id = f.dataset.s || ('s' + nieuwId());
      const nieuw = { id, naam, emoji: f.querySelector('[name=emoji]').value.trim() || '😕', punten: Math.max(0, +f.querySelector('.puntenwaarde').textContent || 0) };
      this._wijzig((x) => {
        x.straffen = Array.isArray(x.straffen) ? x.straffen : STRAF_STANDAARD();
        const j = x.straffen.findIndex((y) => y.id === id);
        if (j >= 0 && x.straffen[j].inactief) nieuw.inactief = true;
        if (j >= 0) x.straffen[j] = nieuw; else x.straffen.push(nieuw);
      });
      this._toast('💾 Opgeslagen');
      this._scherm = { naam: 'ouder', tab: 'straf', sk: this._scherm.sk };
      this._sleutel = null;
      this._render();
    }

    _strafWeg(id) {
      const x = (this._data().straffen || []).find((y) => y.id === id);
      if (!x) return;
      this._vraag(`${ico(x.emoji)} ${esc(x.naam)} uit de lijst halen?`, '🗑️ Verwijderen').then((ja) => {
        if (!ja) return;
        this._wijzig((y) => { y.straffen = (Array.isArray(y.straffen) ? y.straffen : STRAF_STANDAARD()).filter((z) => z.id !== id); });
        this._sleutel = null;
        this._render();
      });
    }

    _instOpslaan(ws) {
      const f = this._main.querySelector('.formulier');
      const pin = f.querySelector('[name=pin]').value.trim();
      if (!/^\d{4}$/.test(pin)) return this._toast('⚠️ Pincode = 4 cijfers');
      const geluid = f.querySelector('[name=geluid]').checked;
      const potGrootte = Math.round(+f.querySelector('[name=potGrootte]').value);
      if (!(potGrootte >= 0 && potGrootte <= 1000)) return this._toast('⚠️ Potje: 0 tot 1000 ⭐');
      const momenten = {};
      for (const r of f.querySelectorAll('[data-moment]')) {
        const van = r.querySelector('[name=van]').value;
        const tot = r.querySelector('[name=tot]').value;
        if (!van || !tot || minuten(tot) <= minuten(van)) return this._toast(`⚠️ ${MOMENTEN[r.dataset.moment][1]}: "tot" moet na "van" komen`);
        momenten[r.dataset.moment] = [van, tot];
      }
      const herinneringen = kloon(this._data().herinneringen || []);
      for (const r of f.querySelectorAll('[data-h]')) {
        const h = herinneringen[+r.dataset.h];
        if (!h) continue;
        h.aan = r.querySelector('[name=aan]').checked;
        h.tijd = r.querySelector('[name=tijd]').value || h.tijd;
        h.weekend = r.querySelector('[name=weekend]').checked;
      }
      const wegSchema = [];
      for (const r of f.querySelectorAll('[data-ws]')) {
        const tijd = r.querySelector('[name=tijd]').value;
        const kinderen = [...r.querySelectorAll('.wskids .chip.aan')].map((c) => c.dataset.id);
        if ((!tijd || !kinderen.length) && !ws) return this._toast('⚠️ Weg/thuis: kies een uur en minstens één kind');
        const regel = { dag: +r.querySelector('[name=dag]').value, tijd, actie: r.querySelector('[name=actie]').value, kinderen };
        const herh = r.querySelector('[name=herh]').value;
        if (herh !== 'w1') { regel.weken = 2; regel.vanaf = this._maandagKey(herh === 'w2a' ? 0 : 1); }
        wegSchema.push(regel);
      }
      if (ws && ws.nieuw) wegSchema.push({ dag: 5, tijd: '19:30', actie: 'wissel', kinderen: [] });
      if (ws && ws.weg != null) wegSchema.splice(ws.weg, 1);
      this._wijzig((x) => { x.wegSchema = wegSchema; x.pin = pin; x.geluid = geluid; x.potGrootte = potGrootte; x.momenten = momenten; x.herinneringen = herinneringen; });
      this._toast('💾 Opgeslagen');
      this._sleutel = null;
      this._render();
    }

    _terugzetten() {
      let nieuw;
      try { nieuw = JSON.parse(this._main.querySelector('textarea.kopie').value); } catch (err) { return this._toast('⚠️ Geen geldige kopie'); }
      if (!nieuw || !Array.isArray(nieuw.kinderen) || !Array.isArray(nieuw.taken)) return this._toast('⚠️ Geen geldige kopie');
      this._vraag('Deze kopie terugzetten? Alles wat er nu staat wordt vervangen.', 'Terugzetten').then((ja) => {
        if (!ja) return;
        this._wijzig((x) => { Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, this._normaliseer(nieuw)); x.versie = this._data().versie; x._v = Object.assign({}, this._data()._v); });
        this._toast('✓ Teruggezet');
        this._sleutel = null;
        this._render();
      });
    }

    // ---------- toast, vraag, confetti ----------
    _weg(sel) { const el = this._root.querySelector(sel); if (el) el.remove(); }

    _toast(html, terugId) {
      this._weg('.toast');
      clearTimeout(this._toastTimer);
      const el = document.createElement('div');
      el.className = 'toast';
      el.innerHTML = `<span>${html}</span>${terugId ? `<button data-actie="toastterug" data-i="${esc(terugId)}">↩ Oeps</button>` : ''}`;
      const hostR = this.getBoundingClientRect();
      // onderaan het zichtbare deel van de kaart
      el.style.bottom = 'auto';
      el.style.top = `${Math.min(hostR.height, window.innerHeight - hostR.top) - 90}px`;
      this._root.appendChild(el);
      this._toastTimer = setTimeout(() => el.remove(), terugId ? 7000 : 3000);
    }

    // venster met invulvak (vrij taakje): geeft de tekst terug, of null bij annuleren
    // keuzelijst voor een vrij taakje: alle (actieve, niet-vrije) taakjes + vroeger zelf beschreven dingen, met hun sterretjes
    // [naam, punten, taak-id (bestaand taakje → wordt dat taakje, ouder 02/12) of '', icoon]
    _suggesties(d, kid) {
      const m = new Map();
      const zet = (n, p, tid, e) => { if (!n) return; const oud = m.get(n.toLowerCase()); if (oud && oud[2] && !tid) return; m.set(n.toLowerCase(), [n, p, tid || '', e || '']); };
      const nu = new Date();
      // bestaande taakjes; bij dezelfde naam (tanden ☀️/🌙) het taakje dat nu bij het kind hoort en nog open is
      d.taken.filter((t) => actief(t) && !t.vrij).forEach((t) => {
        const n = t.naam.replace(/\s*[☀️🌙]+\s*$/u, '').trim();
        const oud = m.get(n.toLowerCase());
        if (oud && oud[2] && kid) {
          const ot = d.taken.find((x) => x.id === oud[2]);
          const ok = (x) => x && x.kinderen.includes(kid) && !this._status(d, x, kid, nu).klaar && (!x.moment || x.moment === 'dag' || this._momentStatus(d, x.moment, nu) === 'nu');
          if (ok(ot) || !ok(t)) return;
        }
        m.set(n.toLowerCase(), [n, +t.punten || 1, t.id, t.emoji]);
      });
      const vrijIds = new Set(d.taken.filter((t) => t.vrij).map((t) => t.id));
      const deel = (x) => { const s2 = String(x || ''); const i = s2.indexOf(' '); return i > 0 ? [s2.slice(0, i), s2.slice(i + 1)] : ['', s2]; };
      d.log.filter((e) => vrijIds.has(e.t) && e.s === 'taak').forEach((e) => { const [em, n] = deel(e.x); zet(n, +e.p || 1, '', em === '✨' ? '' : em); });
      (d.vrijeTeksten || []).forEach((v) => zet(v.t, +v.p || 1, '', v.e));
      return [...m.values()].sort((a, b) => a[0].localeCompare(b[0], 'nl'));
    }

    // groot venster met prentjes voor een zelf beschreven taakje (ouder 02/12); geeft het icoon terug of null
    _kiesIcoon(tekst, standaard) {
      return new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.04}px`;
        bg.innerHTML = `<div class="modal" style="width:min(900px,94vw);max-width:94vw"><div class="mtekst">Kies een prentje voor<br><b>${esc(tekst)}</b></div>
          <div class="icoonraster">${EMOJIS.map((e) => `<button data-ico="${e}" class="${e === standaard ? 'aan' : ''}">${ico(e)}</button>`).join('')}</div>
          <div class="mknoppen"><button class="knop" data-m="0">Annuleren</button></div></div>`;
        bg.addEventListener('click', (e) => {
          const b = e.target.closest('[data-ico]');
          if (b) { e.stopPropagation(); Geluid.tik(); bg.remove(); ok(b.dataset.ico); return; }
          const m = e.target.closest('[data-m]');
          if (!m && e.target !== bg) return;
          e.stopPropagation();
          bg.remove();
          ok(null);
        });
        this._root.appendChild(bg);
      });
    }

    _vraagTekst(html, voorbeeld, suggesties, punten) {
      return new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.12}px`;
        bg.innerHTML = `<div class="modal"><div class="mtekst">${html}</div>
          <input class="vrijtekst" type="text" maxlength="40" placeholder="${esc(voorbeeld || '')}" autocomplete="off" style="font:inherit;font-size:22px;font-weight:800;width:100%;box-sizing:border-box;padding:12px 14px;border-radius:14px;border:2px solid rgba(255,255,255,.3);background:rgba(0,0,0,.3);color:#fff;margin-bottom:6px">
          <div class="zoeklijst"></div>
          <div class="sterkeuze">${[1, 2, 3, 4, 5].map((n) => `<button data-ster="${n}">${'⭐'.repeat(n)}</button>`).join('')}</div>
          <div class="mknoppen"><button class="knop ja" data-m="1">⭐ Klaar!</button><button class="knop" data-m="0">Annuleren</button></div></div>`;
        const inp = bg.querySelector('.vrijtekst');
        let pt = Math.max(1, Math.min(5, punten || 1));
        const zetSter = (n) => { pt = n; bg.querySelectorAll('[data-ster]').forEach((b) => b.classList.toggle('aan', +b.dataset.ster === n)); };
        zetSter(pt);
        // zoeken tijdens het typen: taakjes + vroeger beschreven dingen die het getypte bevatten (hoofdletters/accenten maken niet uit)
        const plat = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const lijstEl = bg.querySelector('.zoeklijst');
        const toon = () => {
          const q = plat(inp.value.trim());
          const hits = (suggesties || []).filter(([n]) => !q || plat(n).includes(q))
            .sort((a, b) => (plat(a[0]).startsWith(q) ? 0 : 1) - (plat(b[0]).startsWith(q) ? 0 : 1)).slice(0, 6);
          lijstEl.innerHTML = hits.map(([n, p, tid, em]) => `<button data-sug="${esc(n)}" data-p="${p}" data-tid="${esc(tid || '')}" data-em="${esc(em || '')}">${em ? `<span class="sugico">${ico(em)}</span> ` : ''}${esc(n)} <small>${'⭐'.repeat(Math.min(5, p))}</small></button>`).join('');
        };
        inp.addEventListener('input', toon);
        toon();
        let gekozen = null; // { n, tid, em } van de laatst aangetikte suggestie
        const klaar = (ja) => {
          const t = inp.value.replace(/\s+/g, ' ').trim();
          if (ja && !t) { inp.focus(); inp.style.borderColor = '#ff7a66'; Geluid.oeps(); return; }
          bg.remove();
          const zelfde = gekozen && gekozen.n.toLowerCase() === t.toLowerCase();
          ok(ja ? { tekst: t.charAt(0).toUpperCase() + t.slice(1), punten: pt, tid: zelfde ? gekozen.tid : '', emoji: zelfde ? gekozen.em : '' } : null);
        };
        bg.addEventListener('click', (e) => {
          const sg = e.target.closest('[data-sug]');
          if (sg) { e.stopPropagation(); inp.value = sg.dataset.sug; gekozen = { n: sg.dataset.sug, tid: sg.dataset.tid, em: sg.dataset.em }; zetSter(Math.max(1, Math.min(5, +sg.dataset.p || 1))); lijstEl.innerHTML = ''; Geluid.tik(); return; }
          const st = e.target.closest('[data-ster]');
          if (st) { e.stopPropagation(); zetSter(+st.dataset.ster); Geluid.pling(+st.dataset.ster); return; }
          const b = e.target.closest('[data-m]');
          if (!b && e.target !== bg) return;
          e.stopPropagation();
          klaar(!!b && b.dataset.m === '1');
        });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); klaar(true); } });
        this._root.appendChild(bg);
        setTimeout(() => inp.focus(), 50);
      });
    }

    _vraag(html, ja, enkelOk) {
      return new Promise((ok) => {
        this._weg('.modalbg');
        const bg = document.createElement('div');
        bg.className = 'modalbg';
        const hostR = this.getBoundingClientRect();
        bg.style.paddingTop = `${Math.max(0, -hostR.top) + window.innerHeight * 0.18}px`;
        bg.innerHTML = `<div class="modal"><div class="mtekst">${html}</div><div class="mknoppen">
          <button class="knop ja" data-m="1">${ja}</button>${enkelOk ? '' : '<button class="knop" data-m="0">Nee</button>'}</div></div>`;
        bg.addEventListener('click', (e) => {
          const b = e.target.closest('[data-m]');
          if (!b && e.target !== bg) return;
          e.stopPropagation();
          bg.remove();
          ok(!!b && b.dataset.m === '1');
        });
        this._root.appendChild(bg);
      });
    }

    _confetti(aantal) {
      const hostR = this.getBoundingClientRect();
      const c = document.createElement('canvas');
      const w = hostR.width;
      const h = Math.min(window.innerHeight, hostR.height);
      const top = Math.max(0, -hostR.top);
      c.width = w; c.height = h;
      c.style.cssText = `position:absolute;left:0;top:${top}px;width:${w}px;height:${h}px;pointer-events:none;z-index:35`;
      this._root.appendChild(c);
      const g = c.getContext('2d');
      const kleuren = ['#ffd23f', '#ff5fa2', '#8fd3ff', '#7dffb5', '#a46bff', '#ff9f1c', '#ffffff'];
      const deeltjes = Array.from({ length: aantal }, (_, i) => {
        const links = i % 2 === 0;
        return {
          x: links ? -10 : w + 10, y: h * (0.55 + Math.random() * 0.35),
          vx: (links ? 1 : -1) * (6 + Math.random() * 12), vy: -(10 + Math.random() * 14),
          r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4, s: 7 + Math.random() * 9,
          k: kleuren[i % kleuren.length], ster: Math.random() < 0.25,
        };
      });
      const start = performance.now();
      const teken = (t) => {
        g.clearRect(0, 0, w, h);
        const leeftijd = t - start;
        deeltjes.forEach((p) => {
          p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - leeftijd / 3800);
          g.fillStyle = p.k;
          if (p.ster) { g.font = `${p.s * 2}px sans-serif`; g.fillText('⭐', -p.s, p.s); } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
          g.restore();
        });
        if (leeftijd < 3800) requestAnimationFrame(teken); else c.remove();
      };
      requestAnimationFrame(teken);
    }

    // ---------- klok: middernacht + terug naar het overzicht ----------
    _elkeTik() {
      if (!this._hass) return;
      const s = this._scherm;
      const stil = Date.now() - (this._actief || 0);
      if (s && s.naam !== 'overzicht' && stil > (s.naam === 'ouder' || s.naam === 'controle' ? 300000 : 120000)) {
        this._weg('.modalbg');
        this._scherm = { naam: 'overzicht' };
        this._sleutel = null;
        this._render();
        return;
      }
      this.hass = this._hass; // nieuwe dag → sleutel wijzigt → opnieuw tekenen
    }
  }

  customElements.define('kindertaken-card', KindertakenCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'kindertaken-card', name: 'Kindertaken', description: 'Taakjes en punten-potjes voor de kinderen' });
})();
