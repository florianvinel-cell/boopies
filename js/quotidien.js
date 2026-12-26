/* Les niveaux du jour (js/jours.js) : lesquels sont sortis, leur date, et ce qui a été joué.
   B.jours.count() = jours déjà sortis (0 avant le premier), label(i) = « 26 décembre », short(i) = « 26/12 »,
   best(game,i) / record(game,i,v), fresh(game) = le niveau du jour n'a pas encore été fini. */
(function () {
  'use strict';
  var B = window.B, J = window.BoopiesJours;
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var start = J.debut.split('-').map(Number);
  function date(i) { return new Date(Date.UTC(start[0], start[1] - 1, start[2] + i)); }
  /* today's date as read on the phone, the day turning over at J.heure */
  function count() {
    var d = new Date();
    if (d.getHours() < J.heure) d.setDate(d.getDate() - 1);
    var n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - date(0).getTime()) / 864e5) + 1;
    return Math.max(0, Math.min(J.retrouvailles.length, n));
  }
  function key(game) { return 'jours.' + game; }
  function all(game) { var v = B.store.get(key(game), null); return v && typeof v === 'object' ? v : {}; }
  B.jours = {
    count: count,
    level: function (game, i) { return J[game][i]; },
    label: function (i) { var d = date(i).getUTCDate(); return (d === 1 ? '1er' : d) + ' ' + MONTHS[date(i).getUTCMonth()]; },
    short: function (i) { return date(i).getUTCDate() + '/' + (date(i).getUTCMonth() + 1); },
    best: function (game, i) { return all(game)[i] | 0; },
    record: function (game, i, v) { var a = all(game); a[i] = v; B.store.set(key(game), a); },
    fresh: function (game) { var n = count(); return n > 0 && !(n - 1 in all(game)); }
  };
})();
