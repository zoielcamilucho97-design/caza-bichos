// Bucle del juego, toques, contador, menú, ajustes e instalación.
(() => {
  const SPEEDS = { slow: 0.55, normal: 1, fast: 1.7 };
  const HOLD_MS = 3000;
  const SETTINGS_KEY = 'cazabichos.settings';

  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const g = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  const MAX_INSECTS = 3;
  const scenery = document.createElement('canvas'); // fondo ya dibujado
  let size = 40;
  let insects = [];
  let splats = [];
  let count = 0;
  let playing = false;
  let paused = false;
  let spawnTimer = 0;
  let soundGap = 0;
  let last = 0;

  const settings = loadSettings();

  function loadSettings() {
    const defaults = { speed: 'normal', sound: true, background: 'grass' };
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
      return {
        speed: SPEEDS[saved.speed] ? saved.speed : defaults.speed,
        sound: typeof saved.sound === 'boolean' ? saved.sound : defaults.sound,
        background: Object.hasOwn(BACKGROUNDS, saved.background) ? saved.background : defaults.background,
      };
    } catch {
      return defaults;
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Sin almacenamiento (modo privado): los ajustes duran solo esta sesión
    }
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const oldWidth = width;
    const oldHeight = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);

    const short = Math.min(width, height);
    size = Math.max(30, Math.min(70, short * 0.085));
    // Al girar el equipo, cada insecto conserva su posición relativa
    if (oldWidth && oldHeight) {
      for (const bug of insects) {
        bug.x *= width / oldWidth;
        bug.y *= height / oldHeight;
      }
    }

    paintScenery();
    draw();
  }

  // El fondo se dibuja una sola vez y luego se copia en cada cuadro
  function paintScenery() {
    scenery.width = canvas.width;
    scenery.height = canvas.height;
    if (!width || !height) return;
    const s = scenery.getContext('2d');
    s.scale(canvas.width / width, canvas.height / height);
    BACKGROUNDS[settings.background].paint(s, width, height);
  }

  function applyBackground() {
    const background = BACKGROUNDS[settings.background];
    EDGE = background.edge;
    document.body.classList.toggle('light', background.light);
    for (const radio of document.querySelectorAll('.backgrounds input')) {
      radio.checked = radio.value === settings.background;
    }
    paintScenery();
    draw();
  }

  // Sombra suave para que los insectos resalten sobre fondos claros
  function drawShadow(x, y, radius) {
    if (!BACKGROUNDS[settings.background].light) return;
    const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(25,30,50,0.45)');
    gradient.addColorStop(0.6, 'rgba(25,30,50,0.28)');
    gradient.addColorStop(1, 'rgba(25,30,50,0)');
    g.fillStyle = gradient;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function spawn() {
    // Prefiere un tipo que no esté en pantalla, para que haya variedad
    const present = new Set(insects.map((bug) => bug.type));
    const all = Object.keys(SPECIES);
    const missing = all.filter((type) => !present.has(type));
    insects.push(new Insect(pick(missing.length ? missing : all), width, height, size));
  }

  function update(dt) {
    spawnTimer -= dt;
    if (insects.length < MAX_INSECTS && spawnTimer <= 0) {
      spawn();
      spawnTimer = 0.7;
    }

    soundGap -= dt;
    for (const bug of insects) {
      bug.update(dt, width, height, SPEEDS[settings.speed]);
      bug.nextSound -= dt;
      if (bug.nextSound <= 0 && soundGap <= 0) {
        Sound.insect(bug.type);
        bug.nextSound = rand(2.5, 6);
        soundGap = 0.5;
      }
    }

    for (const splat of splats) splat.life -= dt;
    splats = splats.filter((splat) => splat.life > 0);
  }

  function draw() {
    if (!scenery.width || !scenery.height) return;
    g.drawImage(scenery, 0, 0, width, height);
    for (const splat of splats) drawSplat(splat);
    for (const bug of insects) {
      drawShadow(bug.x, bug.y, bug.size * 1.7);
      bug.draw(g);
    }
  }

  function drawSplat(splat) {
    const grow = Math.min(1, (1.4 - splat.life) * 6);
    g.save();
    g.globalAlpha = Math.min(1, splat.life);
    drawShadow(splat.x, splat.y, splat.size * 1.7);
    g.translate(splat.x, splat.y);
    g.scale(splat.size * grow, splat.size * grow);
    ellipse(g, 0, 0, 0.75, 0.75, splat.color);
    for (const drop of splat.drops) {
      ellipse(g, Math.cos(drop.angle) * drop.far, Math.sin(drop.angle) * drop.far, drop.r, drop.r, splat.color);
    }
    g.restore();
  }

  function frame(time) {
    // Se limita dt para que no haya saltos al volver de otra pestaña
    const dt = Math.min(0.05, (time - last) / 1000 || 0);
    last = time;
    if (playing && !paused) {
      update(dt);
      draw();
    }
    requestAnimationFrame(frame);
  }

  function catchAt(x, y) {
    // El último dibujado está encima
    for (let i = insects.length - 1; i >= 0; i--) {
      const bug = insects[i];
      if (!bug.hit(x, y)) continue;
      insects.splice(i, 1);
      splats.push({
        x: bug.x,
        y: bug.y,
        size: bug.size,
        color: bug.color,
        life: 1.4,
        drops: Array.from({ length: 9 }, () => ({ angle: rand(0, TAU), far: rand(0.7, 1.5), r: rand(0.1, 0.28) })),
      });
      spawnTimer = 0.9;
      count++;
      showCount();
      Sound.splat();
      if (navigator.vibrate) navigator.vibrate(40);
      return;
    }
  }

  // El contador se ve arriba durante el juego y también en el menú
  function showCount() {
    $('count').textContent = count;
    $('menu-count').textContent = count;
  }

  // Cada dedo o pata genera su propio pointerdown
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    Sound.unlock();
    if (playing && !paused) catchAt(event.clientX, event.clientY);
  });

  // ---------- Pantalla completa y pantalla encendida ----------

  let wakeLock = null;

  async function keepAwake() {
    try {
      wakeLock = await navigator.wakeLock?.request('screen');
    } catch {
      wakeLock = null; // p. ej. batería baja
    }
  }

  function goFullscreen() {
    const root = document.documentElement;
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (request) Promise.resolve(request.call(root)).catch(() => {});
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && playing) {
      keepAwake();
      Sound.unlock();
    }
  });

  // ---------- Inicio y menú ----------

  function show(id, visible) {
    $(id).classList.toggle('hidden', !visible);
  }

  $('play').addEventListener('click', () => {
    Sound.unlock();
    Sound.setEnabled(settings.sound);
    goFullscreen();
    keepAwake();
    playing = true;
    paused = false;
    spawnTimer = 0;
    show('start', false);
    show('counter', true);
    show('lock', true);
    resize();
  });

  const lock = $('lock');
  let holdStart = 0;
  let holdFrame = 0;

  function cancelHold() {
    cancelAnimationFrame(holdFrame);
    lock.classList.remove('holding');
    lock.style.setProperty('--hold', '0%');
  }

  function trackHold() {
    const progress = (performance.now() - holdStart) / HOLD_MS;
    if (progress >= 1) {
      cancelHold();
      openMenu();
      return;
    }
    lock.style.setProperty('--hold', `${progress * 100}%`);
    holdFrame = requestAnimationFrame(trackHold);
  }

  lock.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    cancelHold();
    holdStart = performance.now();
    lock.classList.add('holding');
    trackHold();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    lock.addEventListener(type, cancelHold);
  }

  function openMenu() {
    paused = true;
    show('menu', true);
  }

  $('resume').addEventListener('click', () => {
    show('menu', false);
    paused = false;
    goFullscreen();
  });

  $('reset').addEventListener('click', () => {
    count = 0;
    showCount();
  });

  $('quit').addEventListener('click', () => {
    playing = false;
    insects = [];
    splats = [];
    draw();
    wakeLock?.release().catch(() => {});
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    show('menu', false);
    show('counter', false);
    show('lock', false);
    show('start', true);
  });

  for (const radio of document.querySelectorAll('input[name="speed"]')) {
    radio.checked = radio.value === settings.speed;
    radio.addEventListener('change', () => {
      settings.speed = radio.value;
      saveSettings();
    });
  }

  // Selector de fondo en la pantalla de inicio y en el menú
  document.querySelectorAll('.backgrounds').forEach((container, index) => {
    for (const [key, background] of Object.entries(BACKGROUNDS)) {
      const label = document.createElement('label');
      const radio = document.createElement('input');
      const text = document.createElement('span');
      radio.type = 'radio';
      radio.name = `background-${index}`;
      radio.value = key;
      text.textContent = background.name;
      radio.addEventListener('change', () => {
        settings.background = key;
        saveSettings();
        applyBackground();
      });
      label.append(radio, text);
      container.append(label);
    }
  });

  $('sound').checked = settings.sound;
  $('sound').addEventListener('change', (event) => {
    settings.sound = event.target.checked;
    Sound.setEnabled(settings.sound);
    saveSettings();
  });

  document.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('gesturestart', (event) => event.preventDefault());

  // ---------- Descargar / instalar ----------

  const installButton = $('install');
  const standalone = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
    || navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installPrompt = null;

  // En pantalla completa del navegador también se cumple display-mode: fullscreen,
  // por eso solo se comprueba al cargar la página.
  if (standalone) installButton.classList.add('hidden');

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
  });

  window.addEventListener('appinstalled', () => {
    installButton.classList.add('hidden');
    show('install-help', false);
  });

  installButton.addEventListener('click', async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null; // solo se puede usar una vez
      return;
    }
    let message;
    if (location.protocol === 'file:') {
      message = 'Para descargarla, primero hay que publicar el juego en una dirección web (https).';
    } else if (isIOS) {
      message = 'En Safari: toca Compartir y luego "Agregar a pantalla de inicio".';
    } else {
      message = 'Abre el menú del navegador (⋮) y toca "Instalar app" o "Agregar a pantalla principal".';
    }
    $('install-help').textContent = message;
    show('install-help', true);
  });

  // ---------- Uso sin internet ----------

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => { $('offline-status').textContent = '✓ Listo para jugar sin internet'; })
      .catch((error) => console.warn('No se pudo activar el modo sin internet:', error));
  }

  window.addEventListener('resize', resize);
  resize();
  applyBackground();
  requestAnimationFrame(frame);
})();
