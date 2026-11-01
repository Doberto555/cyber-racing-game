/* Cyber Run Pro — i18n.js : Kreyòl (baz) + Français + English + Español.
   Kle yo se tèks Kreyòl orijinal la. T('kle', {param}) tradui tèks ki fèt pa kòd; DOM statik la tradui otomatikman. */
(function () {
  'use strict';
  const LIST = [['ht', 'Kreyòl'], ['fr', 'Français'], ['en', 'English'], ['es', 'Español']], CODE = { ht: 'KR', fr: 'FR', en: 'EN', es: 'ES' };
  const D = { fr: {}, en: {}, es: {} };
  const E = (k, fr, en, es) => { D.fr[k] = fr; D.en[k] = en; D.es[k] = es; };
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ---- Meni prensipal ---- */
  E('REKÒ', 'RECORD', 'BEST', 'RÉCORD'); E('PYÈS', 'PIÈCES', 'COINS', 'MONEDAS');
  E('DOBERTO MRLIT DEV • PRESENTS', 'DOBERTO MRLIT DEV • PRÉSENTE', 'DOBERTO MRLIT DEV • PRESENTS', 'DOBERTO MRLIT DEV • PRESENTA');
  E('Neon streets. No limits.', 'Rues néon. Sans limites.', 'Neon streets. No limits.', 'Calles de neón. Sin límites.');
  E('VITÈS', 'VITESSE', 'SPEED', 'VELOCIDAD'); E('KONTWÒL', 'CONTRÔLE', 'CONTROL', 'CONTROL');
  E('MÒD: KLASIK', 'MODE : CLASSIQUE', 'MODE: CLASSIC', 'MODO: CLÁSICO'); E('MÒD: KONT LA MONT', 'MODE : CONTRE-LA-MONTRE', 'MODE: TIME ATTACK', 'MODO: CONTRARRELOJ');
  E('KÒMANSE KOUS LA', 'COMMENCER LA COURSE', 'START RACE', 'INICIAR CARRERA');
  E('MISYON', 'MISSIONS', 'MISSIONS', 'MISIONES'); E('GARAJ', 'GARAGE', 'GARAGE', 'GARAJE'); E('PARAMÈT', 'PARAMÈTRES', 'SETTINGS', 'AJUSTES');
  E('WASD / FLECHES • ESPAS = NITRO • P = PÒZ', 'WASD / FLÈCHES • ESPACE = NITRO • P = PAUSE', 'WASD / ARROWS • SPACE = NITRO • P = PAUSE', 'WASD / FLECHAS • ESPACIO = NITRO • P = PAUSA');
  /* ---- Paramèt ---- */
  E('Peyizaj / Peyi:', 'Décor :', 'Scenery:', 'Paisaje:'); E('Peyizaj:', 'Décor :', 'Scenery:', 'Paisaje:');
  E('Dezè Sunset', 'Désert Sunset', 'Desert Sunset', 'Desierto Sunset'); E('Mòn Ak Nèj', 'Montagnes et Neige', 'Mountains & Snow', 'Montañas y Nieve'); E('Lapli Lannwit', 'Pluie de nuit', 'Night Rain', 'Lluvia nocturna');
  E('Volim Son:', 'Volume :', 'Volume:', 'Volumen:'); E('Gaz otomatik', 'Accélération auto', 'Auto throttle', 'Acelerador automático');
  E('WI', 'OUI', 'YES', 'SÍ'); E('NON', 'NON', 'NO', 'NO');
  E('Difikilte:', 'Difficulté :', 'Difficulty:', 'Dificultad:');
  E('Fasil (×1 pyès)', 'Facile (×1 pièce)', 'Easy (×1 coin)', 'Fácil (×1 moneda)'); E('Nòmal (×1.5 pyès)', 'Normal (×1,5 pièce)', 'Normal (×1.5 coin)', 'Normal (×1,5 moneda)'); E('Difisil (×2 pyès)', 'Difficile (×2 pièces)', 'Hard (×2 coins)', 'Difícil (×2 monedas)');
  E('Grafik:', 'Graphismes :', 'Graphics:', 'Gráficos:'); E('Ba (pi rapid)', 'Bas (plus rapide)', 'Low (faster)', 'Bajo (más rápido)'); E('Mwayen', 'Moyen', 'Medium', 'Medio'); E('Wo (pi bèl)', 'Élevé (plus beau)', 'High (prettier)', 'Alto (más bonito)');
  E('Ang kamera:', 'Angle de caméra :', 'Camera angle:', 'Ángulo de cámara:');
  E('Deyò dèyè', 'Extérieur arrière', 'Rear chase', 'Exterior trasera'); E('Deyò anlè', 'Extérieur haut', 'High chase', 'Exterior alta'); E('Anlè machin', 'Au-dessus', 'Overhead', 'Cenital');
  E('Sou kote', 'Côté', 'Side', 'Lateral'); E('Sou kapo', 'Sur le capot', 'On the hood', 'Sobre el capó'); E('Andedan machin', 'Intérieur', 'Cockpit', 'Interior');
  E('Kontwòl:', 'Contrôles :', 'Controls:', 'Controles:'); E('Bouton flèch', 'Boutons fléchés', 'Arrow buttons', 'Botones de flechas'); E('Volan sou ekran', 'Volant à l’écran', 'On-screen wheel', 'Volante en pantalla'); E('Vire telefòn', 'Incliner le téléphone', 'Tilt phone', 'Inclinar el teléfono');
  E('Lang:', 'Langue :', 'Language:', 'Idioma:');
  E('TOUNEN NAN MENI', 'RETOUR AU MENU', 'BACK TO MENU', 'VOLVER AL MENÚ'); E('Tounen nan Meni', 'Retour au menu', 'Back to menu', 'Volver al menú');
  E('JWÈT SOU PÒZ', 'JEU EN PAUSE', 'GAME PAUSED', 'JUEGO EN PAUSA'); E('REPRANN JWÈT LA', 'REPRENDRE', 'RESUME', 'REANUDAR');
  /* ---- Garaj ---- */
  E('GARAJ & AMELYORASYON', 'GARAGE & AMÉLIORATIONS', 'GARAGE & UPGRADES', 'GARAJE Y MEJORAS'); E('Total Pyès:', 'Total de pièces :', 'Total coins:', 'Total de monedas:');
  E('Chwazi Koulè Veyikil Ou:', 'Choisis la couleur de ton véhicule :', 'Choose your vehicle color:', 'Elige el color de tu vehículo:');
  E('Vitès Maksimòm', 'Vitesse maximale', 'Top speed', 'Velocidad máxima'); E('Pouvwa Nitro', 'Puissance nitro', 'Nitro power', 'Potencia nitro');
  E('Nivo: 1', 'Niveau : 1', 'Level: 1', 'Nivel: 1'); E('Nivo: {n}', 'Niveau : {n}', 'Level: {n}', 'Nivel: {n}'); E('Achte (+5', 'Acheter (+5', 'Buy (+5', 'Comprar (+5');
  E('Ou pa gen ase pyès monnen!', 'Tu n’as pas assez de pièces !', 'Not enough coins!', '¡No tienes suficientes monedas!');
  /* ---- Fen kous ---- */
  E('RUN TERMINATED • CYBER RUN PRO', 'COURSE TERMINÉE • CYBER RUN PRO', 'RUN TERMINATED • CYBER RUN PRO', 'CARRERA TERMINADA • CYBER RUN PRO');
  E('AKSIDAN!', 'ACCIDENT !', 'CRASH!', '¡ACCIDENTE!'); E('Kous la fini. Ou pare pou eseye ankò?', 'La course est finie. Prêt à réessayer ?', 'Run over. Ready to try again?', 'Carrera terminada. ¿Listo para intentarlo de nuevo?');
  E('DISTANS', 'DISTANCE', 'DISTANCE', 'DISTANCIA'); E('PYÈS OU RANMASE', 'PIÈCES RAMASSÉES', 'COINS COLLECTED', 'MONEDAS RECOGIDAS');
  E('REKÒMANSE KOU A', 'RECOMMENCER', 'TRY AGAIN', 'REINTENTAR'); E('RETOUNEN NAN MENI', 'RETOUR AU MENU', 'BACK TO MENU', 'VOLVER AL MENÚ');
  E('NOUVO REKÒ PI BON SKÒ!', 'NOUVEAU RECORD !', 'NEW HIGH SCORE!', '¡NUEVO RÉCORD!'); E('TAN FINI!', 'TEMPS ÉCOULÉ !', 'TIME UP!', '¡TIEMPO AGOTADO!');
  /* ---- HUD ---- */
  E('SKÒ: 0m', 'SCORE : 0m', 'SCORE: 0m', 'PUNTOS: 0m'); E('SKÒ: {n}m', 'SCORE : {n}m', 'SCORE: {n}m', 'PUNTOS: {n}m');
  E('NIVO: 1', 'NIVEAU : 1', 'LEVEL: 1', 'NIVEL: 1'); E('NIVO: {n}', 'NIVEAU : {n}', 'LEVEL: {n}', 'NIVEL: {n}');
  E('BOUKLIYE', 'BOUCLIER', 'SHIELD', 'ESCUDO'); E('PÒZ', 'PAUSE', 'PAUSE', 'PAUSA');
  E('CHEKPWEN +{n}s', 'POINT DE CONTRÔLE +{n}s', 'CHECKPOINT +{n}s', 'PUNTO DE CONTROL +{n}s'); E('NEAR MISS +{n}', 'FRÔLEMENT +{n}', 'NEAR MISS +{n}', 'POR POCO +{n}');
  /* ---- Rekonpans chak jou ---- */
  E('REKONPANS CHAK JOU', 'RÉCOMPENSE QUOTIDIENNE', 'DAILY REWARD', 'RECOMPENSA DIARIA'); E('JOU 1 / 7', 'JOUR 1 / 7', 'DAY 1 / 7', 'DÍA 1 / 7'); E('JOU {n} / 7', 'JOUR {n} / 7', 'DAY {n} / 7', 'DÍA {n} / 7');
  E('+5 pyès', '+5 pièces', '+5 coins', '+5 monedas'); E('+{n} pyès', '+{n} pièces', '+{n} coins', '+{n} monedas');
  E('Tounen chak jou pou plis. Si w sote yon jou, ou rekòmanse nan jou 1.', 'Reviens chaque jour pour gagner plus. Si tu sautes un jour, tu recommences au jour 1.', 'Come back every day for more. If you skip a day, you start again at day 1.', 'Vuelve cada día para ganar más. Si te saltas un día, empiezas de nuevo en el día 1.');
  E('REKÒLTE', 'RÉCUPÉRER', 'CLAIM', 'RECLAMAR'); E('Rekòlte +{n}', 'Récupérer +{n}', 'Claim +{n}', 'Reclamar +{n}');
  /* ---- Misyon ---- */
  E('MISYON JODI A', 'MISSIONS DU JOUR', 'TODAY’S MISSIONS', 'MISIONES DE HOY'); E('Pyès:', 'Pièces :', 'Coins:', 'Monedas:'); E('{n} pare', '{n} prête(s)', '{n} ready', '{n} lista(s)');
  E('Misyon fini: {t}', 'Mission terminée : {t}', 'Mission complete: {t}', 'Misión completada: {t}');
  E('Kouri {g} m nan yon sèl kous', 'Parcours {g} m en une seule course', 'Run {g} m in a single race', 'Recorre {g} m en una sola carrera');
  E('Ranmase {g} pyès nan yon kous', 'Ramasse {g} pièces en une course', 'Collect {g} coins in one race', 'Recoge {g} monedas en una carrera');
  E('Kouri {g} m an total jodi a', 'Parcours {g} m au total aujourd’hui', 'Run {g} m in total today', 'Recorre {g} m en total hoy');
  E('Pran {g} powerup', 'Prends {g} bonus', 'Grab {g} power-ups', 'Toma {g} potenciadores'); E('Rive nivo {g}', 'Atteins le niveau {g}', 'Reach level {g}', 'Llega al nivel {g}');
  E('Sèvi ak nitro pandan {g} segonn', 'Utilise la nitro pendant {g} secondes', 'Use nitro for {g} seconds', 'Usa nitro durante {g} segundos');
  /* ---- Veyikil / achte ---- */
  E('Pa gen ase pyès', 'Pas assez de pièces', 'Not enough coins', 'Monedas insuficientes');
  E('{v} koute {p} pyès. Ou genyen {c}.', '{v} coûte {p} pièces. Tu en as {c}.', '{v} costs {p} coins. You have {c}.', '{v} cuesta {p} monedas. Tienes {c}.');
  E('Achte {v}', 'Acheter {v}', 'Buy {v}', 'Comprar {v}'); E('Peye {p} pyès pou debloke veyikil sa a?', 'Payer {p} pièces pour débloquer ce véhicule ?', 'Pay {p} coins to unlock this vehicle?', '¿Pagar {p} monedas para desbloquear este vehículo?');
  E('ACHTE', 'ACHETER', 'BUY', 'COMPRAR'); E('ANILE', 'ANNULER', 'CANCEL', 'CANCELAR');
  /* ---- Tutoryèl + kamera + kontwòl ---- */
  E('Goch / Dwat: chwazi liy ou', 'Gauche / Droite : choisis ta voie', 'Left / Right: pick your lane', 'Izquierda / Derecha: elige tu carril');
  E('Gaz: akselere', 'Accélérateur : accélérer', 'Gas: accelerate', 'Acelerador: acelerar'); E('Fren: ralanti', 'Frein : ralentir', 'Brake: slow down', 'Freno: reducir la velocidad');
  E('Nitro: vitès ekstra', 'Nitro : vitesse supplémentaire', 'Nitro: extra speed', 'Nitro: velocidad extra');
  E('KAMERA: {n}', 'CAMÉRA : {n}', 'CAMERA: {n}', 'CÁMARA: {n}'); E('PÈMISYON REFIZE', 'PERMISSION REFUSÉE', 'PERMISSION DENIED', 'PERMISO DENEGADO');
  E('PA GEN KAPTÈ ENKLINEZON: FLÈCH YO REVINI', 'PAS DE CAPTEUR D’INCLINAISON : FLÈCHES RÉACTIVÉES', 'NO TILT SENSOR: ARROWS RESTORED', 'SIN SENSOR DE INCLINACIÓN: FLECHAS ACTIVADAS');
  E('KONTWÒL: {m}', 'CONTRÔLES : {m}', 'CONTROLS: {m}', 'CONTROLES: {m}'); E('FLÈCH', 'FLÈCHES', 'ARROWS', 'FLECHAS'); E('VOLAN', 'VOLANT', 'WHEEL', 'VOLANTE'); E('VIRE TELEFÒN', 'INCLINER LE TÉLÉPHONE', 'TILT PHONE', 'INCLINAR TELÉFONO');
  /* ---- aria-label ---- */
  E('Nivo nitro', 'Niveau de nitro', 'Nitro level', 'Nivel de nitro'); E('Goch', 'Gauche', 'Left', 'Izquierda'); E('Dwat', 'Droite', 'Right', 'Derecha'); E('Fren', 'Frein', 'Brake', 'Freno');
  E('Gaz', 'Accélérateur', 'Gas', 'Acelerador'); E('Volan', 'Volant', 'Wheel', 'Volante'); E('Chanje kamera', 'Changer de caméra', 'Change camera', 'Cambiar cámara');

  const fmt = (s, p) => p ? s.replace(/\{(\w+)\}/g, (m, k) => p[k] != null ? p[k] : m) : s;
  let lang = ls.get('cyber_lang'); if (!D[lang] && lang !== 'ht') lang = 'ht';
  const T = (k, p) => fmt((lang !== 'ht' && D[lang][k]) || k, p);
  const hooks = [], txt = [], att = [];

  function collect(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null); let n;
    while ((n = tw.nextNode())) {
      const p = n.parentNode && n.parentNode.nodeName; if (p === 'SCRIPT' || p === 'STYLE') continue;
      const m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/); if (!m[2]) continue;
      txt.push({ n, a: m[1], k: m[2].replace(/\s+/g, ' '), b: m[3] });
    }
    root.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => ['aria-label', 'title', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v) att.push({ e, a, k: v }); }));
  }
  function paint() {
    const d = lang === 'ht' ? null : D[lang];
    for (let i = txt.length - 1; i >= 0; i--) { const o = txt[i]; if (!o.n.isConnected) { txt.splice(i, 1); continue; } const v = o.a + ((d && d[o.k]) || o.k) + o.b; if (o.n.nodeValue !== v) o.n.nodeValue = v; }
    for (let i = att.length - 1; i >= 0; i--) { const o = att[i]; if (!o.e.isConnected) { att.splice(i, 1); continue; } const v = (d && d[o.k]) || o.k; if (o.e.getAttribute(o.a) !== v) o.e.setAttribute(o.a, v); }
    document.documentElement.lang = lang;
    const b = document.getElementById('lang-btn'); if (b) b.textContent = CODE[lang];
  }
  function set(l) {
    if (l !== 'ht' && !D[l]) return; lang = l; ls.set('cyber_lang', l); paint();
    if (typeof updateMenuCoins === 'function') { try { updateMenuCoins(); } catch (e) {} }
    hooks.forEach(f => { try { f(l); } catch (e) {} });
  }
  function pick() {
    const gc = document.getElementById('game-container'); if (!gc) return;
    const box = document.createElement('div'); box.className = 'screen'; box.style.cssText = 'z-index:60;background:rgba(5,5,15,.97)'; box.setAttribute('role', 'dialog');
    const h = document.createElement('h1'); h.style.fontSize = '1.2rem'; h.textContent = 'LANG • LANGUE • LANGUAGE • IDIOMA'; box.appendChild(h);
    LIST.forEach(([c, n]) => { const b = document.createElement('button'); b.className = 'btn'; b.style.minWidth = '200px'; b.textContent = n; b.onclick = () => { set(c); box.remove(); }; box.appendChild(b); });
    gc.appendChild(box);
  }
  function init() {
    const st = document.createElement('style');
    st.textContent = '#lang-btn{position:absolute;top:10px;right:10px;z-index:5;background:rgba(7,7,20,.8);color:#00f5ff;border:1px solid #00f5ff;border-radius:8px;padding:6px 10px;font:700 .8rem monospace;cursor:pointer}#lang-btn.mm-chip{position:static;align-items:center;justify-content:center;min-width:52px;padding:5px 12px;font:700 .95rem monospace;color:var(--neon,#00f5ff);cursor:pointer}#lang-btn:active{background:rgba(0,245,255,.25)}';
    document.head.appendChild(st);
    collect(document.body); paint();
    const ms = document.getElementById('menu-screen');
    if (ms) { const b = document.createElement('button'); b.id = 'lang-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Lang'); b.textContent = CODE[lang]; b.onclick = () => set(LIST[(LIST.findIndex(x => x[0] === lang) + 1) % LIST.length][0]); const tp = ms.querySelector('.mm-top'); if (tp && tp.children.length > 1) { b.className = 'mm-chip'; tp.insertBefore(b, tp.lastElementChild); } else ms.appendChild(b); }
    if (!ls.get('cyber_lang')) pick();
  }
  window.T = T;
  window.CRLANG = { get: () => lang, set, list: LIST, onChange: f => hooks.push(f), init };
})();
