/* Around the home page's blanket (js/games/clac.js): the collection label and the "Mini-jeux" drop-down. */
(function () {
  'use strict';
  var B = window.B, close = null;
  var GAMES = [['retrouvailles', 'Retrouvailles', 'Lance l’un vers l’autre.'], ['gouter', 'Le goûter', 'À chacun son en-cas.'], ['cachette', 'Cache-cache', 'Réunis les duos.'], ['melimelo', 'Méli-mélo', 'Aligne trois copains.']];
  function fresh(id) { return (id === 'retrouvailles' || id === 'gouter') && B.jours.fresh(id); }

  function collection(parent) {
    var owned = B.collection.count(), unseen = B.collection.unseen();
    var entry = B.ui.button('', function () { B.go('collection'); }, 'small col-entry', parent);
    B.ui.el('b', '', 'Collection', entry); B.ui.el('span', '', owned + '/' + B.collection.total, entry);
    if (unseen) B.ui.el('i', 'dot', null, entry);
    entry.setAttribute('aria-label', 'Collection, ' + owned + ' Boopies sur ' + B.collection.total + (unseen ? ', du nouveau' : ''));
  }

  /* the list opens upwards, above its button */
  function menu(parent) {
    var box = B.ui.el('nav', 'games', null, parent);
    var list = B.ui.el('div', 'list', null, box);
    list.id = 'games-list'; list.hidden = true;
    var news = GAMES.some(function (g) { return fresh(g[0]); });
    var open = B.ui.button('Mini-jeux', function () { show(list.hidden); }, 'toggle', box);
    if (news) B.ui.el('i', 'dot', null, open).setAttribute('aria-label', ', nouveau niveau');
    open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', list.id);
    GAMES.forEach(function (g) {
      var btn = B.ui.button('', function () { B.go(g[0]); }, '', list);
      B.ui.el('b', '', g[1], btn); B.ui.el('span', '', fresh(g[0]) ? 'Nouveau niveau du jour !' : g[2], btn);
      if (fresh(g[0])) B.ui.el('i', 'dot', null, btn);
    });
    function show(on) { list.hidden = !on; open.setAttribute('aria-expanded', String(on)); }
    close = function () { if (!list.hidden) { show(false); return true; } return false; };
    return { close: close, isOpen: function () { return !list.hidden; } };
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && close) close(); });
  B.home = { collection: collection, menu: menu };

  B.pairState = function (P) {
    return { joined: P.joined, flying: !!P.flight, r: P.r, a: { x: P.a.x, y: P.a.y, rot: P.a.rot }, b: { x: P.b.x, y: P.b.y, rot: P.b.rot } };
  };
})();
