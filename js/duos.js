/* Nobody stays alone: the partner of each of the fifteen friends. Same pattern, other cloth, other snack.
   B.duos[id] = the partner's id, both ways. They are unlocked together (js/collection.js). */
(function () {
  'use strict';
  var B = window.B, K = B.castKit, H = B.plush, TAU = Math.PI * 2;
  var felt = K.felt, shape = K.shape, oval = K.oval, line = K.line, tube = K.tube, thread = K.thread, ell = H.ell, fill = H.fill, blob = H.blob;

  /* ---- fifteen more snacks, centred on the chest (about .5 wide) ---- */
  var F = {
    peanut: function (c) {
      c.translate(0, .07); c.rotate(.5);
      felt(c, shape([[0, -.36], [.2, -.36, .22, -.14, .13, -.02], [.26, .1, .22, .37, 0, .37], [-.22, .37, -.26, .1, -.13, -.02], [-.22, -.14, -.2, -.36, 0, -.36]]), '#E3B06A', { r: .34, stitch: '#8F5E22' });
      [[-.07, -.22], [.05, -.13], [-.1, .1], [.02, .17], [.11, .09], [-.05, .26], [.08, .27], [.06, -.26]].forEach(function (p) { thread(c, line([[p[0] - .02, p[1]], [p[0] + .02, p[1] + .03]]), '#A97534', .02); });
    },
    milk: function (c) {
      felt(c, shape([[-.18, -.08], [.18, -.08], [.18, .36], [-.18, .36]]), '#FFFFFF', { r: .3, y: .14, stitch: '#7FA9D8', alpha: .1 });
      felt(c, shape([[-.18, -.08], [-.11, -.25], [.11, -.25], [.18, -.08]]), '#6FA8E0', { r: .2, y: -.16 });
      felt(c, shape([[-.12, -.32], [.12, -.32], [.12, -.23], [-.12, -.23]]), '#4C86C6', { r: .12, y: -.27, n: 20 });
      felt(c, shape([[0, .29], [-.14, .16, -.1, .05, 0, .12], [.1, .05, .14, .16, 0, .29]]), '#F27C8E', { shadow: false, r: .1, y: .16, n: 14 });
    },
    radish: function (c) {
      c.translate(0, .06); c.rotate(.3);
      [[-.1, -.3, -.6], [.02, -.36, 0], [.12, -.29, .6]].forEach(function (l) { felt(c, oval(l[0], l[1], .065, .15, l[2]), '#58A83E', { r: .14, x: l[0], y: l[1], n: 24 }); });
      thread(c, line([[0, .24], [.01, .34, .05, .42]]), '#F7D9E2', .035);
      felt(c, shape([[0, -.2], [.27, -.22, .28, .12, 0, .32], [-.28, .12, -.27, -.22, 0, -.2]]), '#E23A6E', { r: .28, stitch: '#FFC2D4' });
      felt(c, shape([[0, .32], [.12, .25, .15, .16], [.05, .2, -.05, .13, -.15, .16], [-.12, .25, 0, .32]]), '#FFF1F4', { shadow: false, r: .14, y: .22, n: 14, stitch: '#E9A3B8' });
    },
    sausage: function (c) {
      c.translate(0, .1); c.rotate(-.45);
      felt(c, shape([[-.27, -.11], [-.1, -.02, .1, -.02, .27, -.11], [.42, -.12, .42, .1, .3, .12], [.12, .19, -.12, .19, -.3, .12], [-.42, .1, -.42, -.12, -.27, -.11]]), '#C8503A', { r: .36, stitch: '#FFC29E' });
      [-.16, 0, .16].forEach(function (x) { thread(c, line([[x - .03, .11], [x + .03, .0]]), '#8C2C1E', .022); });
    },
    cupcake: function (c) {
      var cup = shape([[-.21, .08], [.21, .08], [.15, .37], [-.15, .37]]);
      felt(c, cup, '#6FC3D6', { r: .22, y: .22, stitch: '#FFFFFF' });
      [-.1, 0, .1].forEach(function (x) { thread(c, line([[x, .12], [x * .8, .34]]), '#3F93A8', .016); });
      felt(c, shape([[-.25, .1], [-.32, -.04, -.17, -.07], [-.2, -.2, -.05, -.19], [0, -.32, .06, -.19], [.2, -.2, .17, -.07], [.32, -.04, .25, .1], [0, .15, -.25, .1]]), '#FFE3EE', { r: .27, y: -.05, stitch: '#E58BB0' });
      felt(c, oval(.0, -.27, .065, .065), '#E2323E', { r: .07, y: -.27, n: 8 });
      [[-.12, -.02, '#8F6CC2'], [.06, -.09, '#4FA687'], [.14, .02, '#F2B431'], [-.03, .04, '#4C86C6']].forEach(function (d) { thread(c, line([[d[0], d[1]], [d[0] + .035, d[1] + .02]]), d[2], .024); });
    },
    pinecone: function (c) {
      felt(c, shape([[0, -.3], [.24, -.26, .3, .06, 0, .38], [-.3, .06, -.24, -.26, 0, -.3]]), '#7A4A26', { r: .32, y: .04 });
      for (var j = 0; j < 5; j++) for (var n = [2, 3, 3, 2, 1][j], i = 0; i < n; i++) {
        var x = (i - (n - 1) / 2) * .14, y = -.2 + j * .115;
        felt(c, shape([[x - .075, y - .02], [x - .06, y + .1, x, y + .1], [x + .06, y + .1, x + .075, y - .02], [x, y - .06, x - .075, y - .02]]), '#B07A46', { r: .08, x: x, y: y, n: 8, stitch: '#F0D2A2' });
      }
    },
    cherries: function (c) {
      thread(c, line([[-.13, .14], [-.1, -.12, .06, -.3]]), '#4E8A22', .03); thread(c, line([[.14, .1], [.16, -.12, .06, -.3]]), '#4E8A22', .03);
      felt(c, shape([[.05, -.3], [.16, -.42, .32, -.3], [.22, -.18, .05, -.3]]), '#58A83E', { r: .14, x: .18, y: -.3, n: 24 });
      [[-.14, .2], [.15, .16]].forEach(function (p) { felt(c, oval(p[0], p[1], .155, .15), '#C81E3A', { r: .16, x: p[0], y: p[1], n: 40, stitch: '#FF9DAA' }); blob(c, p[0] - .05, p[1] - .06, .05, '255,240,240', .8); });
    },
    pear: function (c) {
      tube(c, [[0, -.24], [0, -.3, .02, -.34, .06, -.37]], .04, '#7B4A22', '#4E2C12');
      felt(c, shape([[.03, -.3], [.12, -.42, .27, -.32], [.18, -.21, .03, -.3]]), '#58A83E', { r: .14, x: .14, y: -.3, n: 24 });
      felt(c, shape([[0, -.26], [.16, -.27, .1, -.06, .2, .04], [.34, .2, .2, .39, 0, .37], [-.2, .39, -.34, .2, -.2, .04], [-.1, -.06, -.16, -.27, 0, -.26]]), '#C9D645', { r: .32, y: .08, stitch: '#6F8414' });
      [[-.09, .2], [.05, .26], [.1, .14]].forEach(function (p) { ell(c, p[0], p[1], .012, .012); fill(c, '#7F8F1E'); });
    },
    pretzel: function (c) {
      c.translate(0, .07);
      var d = line([[-.05, .19], [.22, -.02, .3, -.24, .13, -.23], [.02, -.22, 0, -.1, 0, -.08], [0, -.1, -.02, -.22, -.13, -.23], [-.3, -.24, -.22, -.02, .05, .19]]), e = line([[-.24, .06], [-.2, .26, .2, .26, .24, .06], [.29, -.12, .24, -.24, .13, -.23]]);
      var e2 = line([[-.13, -.23], [-.24, -.24, -.29, -.12, -.24, .06]]);
      [['#7A3F12', .125], ['#C77A2E', .09], ['rgba(255,225,170,.4)', .03]].forEach(function (k) { [e, e2, d].forEach(function (p) { thread(c, p, k[0], k[1]); }); });
      [[-.2, -.1], [-.12, .17], [.1, .18], [.21, -.08], [.02, .06], [-.09, -.2], [.12, -.21]].forEach(function (p) { ell(c, p[0], p[1], .017, .014, .5); fill(c, '#FFFDF4'); });
    },
    melon: function (c) {
      c.translate(0, .02); c.rotate(-.12);
      felt(c, shape([[-.34, -.06], [.34, -.06], [.3, .38, -.3, .38, -.34, -.06]]), '#3E9A46', { r: .34, y: .1, stitch: '#BCE59A' });
      felt(c, shape([[-.29, -.06], [.29, -.06], [.26, .31, -.26, .31, -.29, -.06]]), '#F4F7DC', { shadow: false, r: .3, y: .08, n: 20 });
      felt(c, shape([[-.26, -.06], [.26, -.06], [.23, .27, -.23, .27, -.26, -.06]]), '#EE4B55', { shadow: false, r: .28, y: .06, n: 60, stitch: '#FFB3B0' });
      [[-.13, .02], [0, .0], [.13, .02], [-.06, .1], [.07, .1]].forEach(function (p) { ell(c, p[0], p[1], .014, .024, p[0]); fill(c, '#2A1416'); });
    },
    peas: function (c) {
      c.translate(0, .08); c.rotate(-.4);
      felt(c, shape([[-.36, -.02], [-.18, -.2, .18, -.2, .37, -.04], [.2, .22, -.2, .22, -.36, -.02]]), '#4FA033', { r: .36, stitch: '#D3F0A4' });
      thread(c, line([[.36, -.04], [.42, -.06, .43, -.12]]), '#3B7A24', .03);
      [-.2, -.07, .06, .19].forEach(function (x) { felt(c, oval(x, -.005, .072, .072), '#A6DB5C', { r: .07, x: x, n: 8, stitch: '#4E8A22' }); });
    },
    pumpkin: function (c) {
      tube(c, [[0, -.12], [0, -.2, .02, -.25, .08, -.27]], .06, '#5E8A34', '#36561A');
      [[-.17, .13], [.17, .13], [0, .06]].forEach(function (p) { felt(c, oval(p[0], .11, p[1], .22), '#F08A24', { r: .22, x: p[0], y: .11, n: 50, stitch: '#A34F08' }); });
      felt(c, oval(0, .11, .1, .225), '#F79A36', { shadow: false, r: .2, y: .11, n: 40, stitch: '#A34F08' });
    },
    pineapple: function (c) {
      c.translate(0, .06);
      [[-.13, -.36, -.5], [.13, -.36, .5], [0, -.42, 0]].forEach(function (l) { felt(c, shape([[-.06, -.14], [l[0] - .05, l[1] + .1, l[0], l[1]], [l[0] + .05, l[1] + .1, .06, -.14]]), '#3E9A46', { r: .16, x: l[0], y: l[1], n: 16 }); });
      var p = oval(0, .1, .2, .26); felt(c, p, '#F5B72E', { r: .27, y: .1, stitch: '#8F5E0A' });
      c.save(); p(c); c.clip(); c.beginPath();
      for (var i = -6; i <= 6; i++) { c.moveTo(i * .09 - .3, -.2); c.lineTo(i * .09 + .3, .4); c.moveTo(i * .09 + .3, -.2); c.lineTo(i * .09 - .3, .4); }
      c.strokeStyle = 'rgba(150,85,5,.6)'; c.lineWidth = .014; c.stroke(); c.restore();
    },
    raspberry: function (c) {
      [[-.13, -.03], [0, -.05], [.13, -.03], [-.18, .07], [-.06, .06], [.07, .06], [.18, .07], [-.13, .17], [0, .17], [.13, .17], [-.07, .27], [.07, .27], [0, .35]].forEach(function (g) {
        felt(c, oval(g[0], g[1], .083, .08), '#D92C63', { r: .08, x: g[0], y: g[1], n: 8, stitch: '#FFA5C0' });
      });
      var pts = [[-.2, -.14]];
      [[-.1, -.05], [-.04, -.12], [0, -.03], [.05, -.12], [.11, -.05], [.2, -.14], [.06, -.19], [0, -.29], [-.06, -.19]].forEach(function (p) { pts.push(p); });
      felt(c, shape(pts), '#4FA033', { r: .2, y: -.14, n: 30 });
    },
    lolly: function (c) {
      c.translate(0, .02); c.rotate(.16);
      felt(c, shape([[-.04, .2], [.04, .2], [.04, .44], [-.04, .44]]), '#E9C48C', { r: .12, y: .32, n: 14 });
      var p = shape([[-.17, .26], [-.17, -.14], [-.17, -.36, .17, -.36, .17, -.14], [.17, .26]]);
      felt(c, p, '#F2557A', { r: .32, stitch: '#FFFFFF' });
      c.save(); p(c); c.clip(); c.fillStyle = '#FFD35C'; c.fillRect(-.2, -.08, .4, .17); c.fillStyle = '#6FD0C0'; c.fillRect(-.2, .09, .4, .2); H.pile(c, H.rng(3), 60, -.2, -.1, .4, .4, ['#FFFFFF', '#3A1A0A'], .03, .15); c.restore();
      p(c); c.setLineDash([.03, .032]); c.strokeStyle = '#FFFFFF'; c.lineWidth = .014; c.stroke(); c.setLineDash([]);
      thread(c, line([[-.09, -.18], [-.1, .02]]), 'rgba(255,255,255,.55)', .035);
    }
  };

  /* ---- the partners: what changes from their friend ---- */
  var W = '#FFFFFF';
  var MATES = {
    praline: { id: 'nougat', name: 'Nougat', seed: 211, base: '#EBD3B0', fur: ['#FFF0D8', '#BD9A6C'], shade: '120,75,30', arm: '#F0DBBC', belly: '#FFF8EC', food: F.peanut },
    reglisse: { id: 'vanille', name: 'Vanille', seed: 223, base: '#F6E8D0', fur: [W, '#D8BE98'], shade: '130,90,50', arm: '#F8ECD8', gloss: .3, rim: null, rimEar: null, hair: '#F8EDDA', tail: '#7A5444', earCol: '#7A5444', belly: '#FFFBF2', food: F.milk,
      behind: function (c, rand, L) { tube(c, [[.5, .75], [1.12, .9, 1.16, .2, .92, -.1]], .19, L.tail, '#4A3028'); },
      mark: function (c, rand, L) {
        ell(c, 0, .5, .44, .5); fill(c, L.belly);
        blob(c, 0, -.44, .66, '122,84,68', .95); blob(c, 0, -.44, .45, '122,84,68', .6); /* the siamese mask */
      },
      eyes: { x: .39, y: -.535, sock: -.532, r: .072, big: .09, line: '#7CC4EE', iris: '#5AAEE4' }, face: K.muzzle({ whiskers: '#5A3C30', noseCol: '#8E5E5A' }) },
    guimauve: { id: 'cacao', name: 'Cacao', seed: 227, base: '#8A5638', fur: ['#B98260', '#5E3520'], shade: '45,15,5', arm: '#94603F', hair: '#8F5B3C', inner: '#EBB9A0', fold: '#9C6848', feet: '#EBC7A4', toes: '#9A6A48', food: F.radish, face: K.muzzle({ whiskers: '#F0DCC8', noseCol: '#E59A92' }),
      mark: function (c) { ell(c, 0, .52, .46, .5); fill(c, '#D9B08C'); } },
    biscotte: { id: 'brioche', name: 'Brioche', seed: 229, base: '#F7F1E8', fur: [W, '#D2C6B8'], shade: '110,90,80', arm: '#F9F4EC', hair: '#F8F3EB', flap: '#4A4350', belly: '#FFFDF8', food: F.sausage, feet: '#F3DEDA', toes: '#A8857F',
      mark: function (c, rand, L) {
        ell(c, .41, -.54, .25, .27, -.3); fill(c, L.flap);
        [[-.5, .12, .15, .12, .4], [.5, .3, .13, .17, .2], [-.36, .62, .17, .12, -.3], [-.12, -.86, .16, .1, .1]].forEach(function (p) { ell(c, p[0], p[1], p[2], p[3], p[4]); fill(c, L.flap); });
      } },
    meringue: { id: 'myrtille', name: 'Myrtille', seed: 233, base: '#CFC3F2', fur: ['#F0EAFF', '#9C8BD0'], shade: '70,45,140', arm: '#D8CDF6', hair: '#D5CAF5', mane: ['#6FC8EE', '#FFE07A', '#FF9FBC'], maneShade: ['#2F8DBE', '#C99A1C', '#D05F86'], horn: '#DCE6F2', food: F.cupcake, feet: '#9C8BD8', toes: '#5D4B9E' },
    noisette: { id: 'pignon', name: 'Pignon', seed: 239, base: '#8E95A0', fur: ['#C4CAD2', '#5C636E'], shade: '35,40,60', arm: '#989FAA', tail: ['#A4ABB6', '#565D68', '#E2E6EB', '#5E6570', 'rgba(245,247,250,.6)'], tuft: '#4A505A', belly: '#F7F5F1', food: F.pinecone, feet: '#E9D2C8', toes: '#8E6E68' },
    paprika: { id: 'sesame', name: 'Sésame', seed: 241, base: '#C9D6E2', fur: ['#F4F9FD', '#8FA2B4'], shade: '50,70,110', arm: '#D3DEE8', tail: '#C9D6E2', tip: '#5C6B7E', food: F.cherries, feet: '#7E8EA0', toes: '#43505F' },
    chataigne: { id: 'pepin', name: 'Pépin', seed: 251, base: '#F8D9CC', fur: ['#FFF0E8', '#D9A792'], shade: '150,75,55', arm: '#FADFD4', quills: ['#A8703C', '#E3B06C', '#C98F4E'], cap: '#D29A58', hairs: ['#8E5A28', '#F6DCA8'], food: F.pear },
    minuit: { id: 'aurore', name: 'Aurore', seed: 257, base: '#F2A79B', fur: ['#FFD3C8', '#C66E66'], shade: '140,45,50', arm: '#F7BDB0', wingStitch: '#A84E50', rim: '#FFDCD0', rimEar: '#FFE9DE', belly: '#FCE3D2', scallop: '#D8746C', disc: '#FFF9F0', food: F.pretzel, eyes: { x: .31, y: -.545, sock: -.542, r: .09, big: .115, line: '#1C1210', ring: '#5FB7C9' } },
    domino: { id: 'goji', name: 'Goji', animal: 'panda roux', seed: 263, base: '#C5502B', fur: ['#EE8A58', '#84290F'], shade: '80,20,5', arm: '#4A2620', armFur: ['#7A463A', '#28110D'], ear: '#F9EBDD', hair: '#C9572F', food: F.melon, feet: '#4A2620', toes: '#94685C', box: { x: -1.1, y: -1.3, w: 2.45, h: 2.45 },
      behind: function (c, rand) {
        var d = [[.5, .72], [1.2, .86, 1.2, .2, 1.0, -.24]]; tube(c, d, .32, '#D9683E', '#7A2A12');
        c.save(); c.lineCap = 'butt'; line(d)(c); c.setLineDash([.12, .15]); c.lineDashOffset = -.1; c.strokeStyle = '#8E3418'; c.lineWidth = .32; c.stroke(); c.setLineDash([]); c.restore();
      },
      ears: function (c, rand, L) { K.roundEars(c, L, rand, .6, -.82, .26, '#8E3418'); },
      mark: function (c) {
        ell(c, 0, .56, .52, .54); fill(c, '#4A2620');
        [-1, 1].forEach(function (s) {
          shape([[.2, -.46], [.42, -.4, .74, -.52, .84, -.36], [.8, -.06, .4, -.08, .2, -.24]], s)(c); fill(c, '#FBEEDF'); /* cheeks */
          ell(c, s * .37, -.74, .13, .07, s * .3); fill(c, '#FBEEDF'); /* brows */
        });
      },
      eyes: { x: .375, y: -.55, sock: -.547, r: .062, big: .08, line: '#1C1210' } },
    citron: { id: 'coquille', name: 'Coquille', seed: 269, base: '#FBF4EA', fur: [W, '#DCCDB8'], shade: '140,105,75', arm: '#F6EADB', hair: '#FCF6EE', wingStitch: '#C08F6E', down: '#FFFFFF', food: F.peas,
      mark: function (c) { [-1, 1].forEach(function (s) { blob(c, s * .5, -.3, .2, '246,140,140', .75); }); } },
    truffe: { id: 'moka', name: 'Moka', seed: 271, base: '#6A4A46', fur: ['#977069', '#412A28'], shade: '30,8,10', arm: '#75534E', hair: '#70504B', earCol: '#7C5852', earFold: '#5A3C39', tailLine: '#3E2725', snout: '#E9A9A6', nostril: '#7A3A40', shade2: '40,10,10', food: F.pumpkin, feet: '#E9A9A6', toes: '#8E5452',
      mark: function (c) { shape([[-.9, -.2], [-.4, -.05, .4, -.05, .9, -.2], [.9, .36], [.4, .5, -.4, .5, -.9, .36]])(c); fill(c, '#F3D3CC'); } },
    menthe: { id: 'mangue', name: 'Mangue', seed: 277, base: '#F7A93B', fur: ['#FFD58A', '#C9761A'], shade: '130,55,0', arm: '#F9B550', belly: '#FFF0C4', lid: 'rgba(130,60,0,.4)', ring: '#B8691A', line: '#8A3F10', food: F.pineapple, feet: '#E2702A', toes: '#8E3A10' },
    cannelle: { id: 'chantilly', name: 'Chantilly', seed: 281, base: '#F5EFE4', fur: [W, '#CFC3B0'], shade: '100,90,95', arm: '#F7F2E9', hair: '#F7F2E9', belly: '#FFFDF8', inner: '#E9BEB4', food: F.raspberry, foodSize: 1.1, feet: '#E4D3C6', toes: '#8E7A70', face: K.muzzle({ rx: .32, ry: .215, col: '#FFFDF8', edge: '#D9CCBC', noseCol: '#38303A', nose: [.11, .07] }) },
    glacon: { id: 'sorbet', name: 'Sorbet', seed: 283, base: '#4FA9A6', fur: ['#8FD8D2', '#26716F'], shade: '0,55,60', arm: '#5CB6B2', wingStitch: '#D6F5EF', rim: '#B8E8E1', food: F.lolly, feet: '#F2795E', toes: '#A83F2A', mouth: K.beak({ w: .16, y: -.42, col: '#F58E6C', low: '#D2603F' }) }
  };
  B.duos = { coton: 'caramel', caramel: 'coton' };
  Object.keys(MATES).forEach(function (id) {
    var L = Object.assign({}, K.get(id), MATES[id]);
    K.add(L); B.duos[id] = L.id; B.duos[L.id] = id;
  });
})();
