/* On a phone, in the browser, when the app is not installed: ask to install it.
   Never at once: we wait for the browser to be ready to install in one tap (Chrome wants a tap and about
   30 s of use), and ask on the home page. If it never says so (iPhone, some Samsung versions), we ask
   after a while anyway, and show the two gestures to do by hand. "Plus tard" = three days of peace. */
(function () {
  'use strict';
  var KEY = 'installed.' + location.pathname.replace(/[^\/]*$/, ''); /* one answer per address */
  var B = window.B, ua = navigator.userAgent, deferred = null, closePanel = null, showing = '', arrow = null;
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var phone = ios || /Android/.test(ua);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  /* opened as an app: remember it, the browser on the same phone will not ask again */
  if (standalone) B.store.set(KEY, true);

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    B.store.set(KEY, false); /* the browser says it is not installed (any more) */
    if (showing === 'steps') steps();
  });
  window.addEventListener('appinstalled', function () {
    deferred = null; B.store.set(KEY, true); close();
  });

  function close() { if (closePanel) closePanel(); closePanel = null; showing = ''; if (arrow) arrow.remove(); arrow = null; }
  function picture() {
    var box = document.createElement('div'), i = document.createElement('img');
    box.className = 'app-icon'; i.src = 'icones/icone-192.png'; i.alt = ''; i.width = i.height = 88; box.appendChild(i); return box;
  }
  function native() {
    var e = deferred; deferred = null; close();
    if (!e) return steps();
    e.prompt();
  }
  /* menu words in the phone's language: French, otherwise English */
  var fr = /^fr/i.test(navigator.language || ''), app = /; wv\)|FBAN|FBAV|Instagram/.test(ua);
  var chrome = !ios && !app && /Chrome\//.test(ua) && !/SamsungBrowser|EdgA|OPR|YaBrowser|Vivaldi|DuckDuckGo|Firefox/.test(ua);
  function lines() {
    var add = fr ? '« Ajouter à l’écran d’accueil »' : '« Add to Home screen »';
    if (ios) return ['Touche le bouton Partager : un carré avec une flèche vers le haut.', fr ? 'Choisis « Sur l’écran d’accueil », puis « Ajouter ».' : 'Choisis « Add to Home Screen », puis « Add ».'];
    if (app) return ['Ouvre d’abord ce lien dans ton navigateur.', 'Je te proposerai l’installation là-bas.'];
    if (chrome) return ['Touche ⋮, d’habitude en haut à droite.', 'Choisis ' + add + '.'];
    /* Samsung Internet and others: the menu moves from one version to the next */
    return ['Ouvre le menu du navigateur : ⋮ ou ☰, à droite, en haut ou en bas de l’écran.', 'Choisis ' + add + (/SamsungBrowser/.test(ua) ? (fr ? ', ou « Ajouter la page à »' : ', ou « Add page to »') : '') + '.'];
  }
  function steps() {
    close(); showing = 'steps';
    var list = document.createElement('ol'); list.className = 'steps';
    lines().forEach(function (t) { B.ui.el('li', '', t, list); });
    var buttons = [
      { text: 'C’est fait', primary: !deferred, onClick: function () { close(); B.store.set(KEY, true); } },
      { text: 'Plus tard', onClick: later }
    ];
    if (deferred) buttons = [{ text: 'Installer', primary: true, onClick: native }, buttons[1]];
    closePanel = B.ui.panel({ title: 'Installer Boopies', content: deferred ? picture() : list, buttons: buttons });
    if (chrome && !deferred) { arrow = B.ui.el('div', 'arrow-menu', '', document.body); arrow.setAttribute('aria-hidden', 'true'); }
  }
  function later() { close(); B.store.set(KEY + '.later', Date.now()); }
  var used = 0, home = 0, LONG = 45, DAYS = 3 * 864e5;
  function ask() { showing = 'ask';
    closePanel = B.ui.panel({
      title: 'Installer Boopies ?', content: picture(),
      text: 'Tu l’ouvriras depuis ton écran d’accueil, même sans réseau.',
      buttons: [
        { text: 'Installer', primary: true, onClick: function () { showing = ''; if (deferred) native(); else steps(); } },
        { text: 'Plus tard', onClick: later }
      ]
    });
  }
  if (!phone || standalone) return;
  var clock = setInterval(function () {
    if (document.hidden) return;
    used += .5;
    /* only on the home page, and never the instant one arrives there */
    home = B.sceneName() === 'home' && !document.querySelector('.veil') && !B.held() && !B.tuto.active ? home + .5 : 0; /* never in the middle of a game */
    if (home < 1.5 || !(deferred || used >= LONG)) return;
    if (B.store.get(KEY, false) || Date.now() - B.store.get(KEY + '.later', 0) < DAYS) return;
    clearInterval(clock); ask(); /* once per visit */
  }, 500);
})();
