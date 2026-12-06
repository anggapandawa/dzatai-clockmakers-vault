// The Clockmaker's Vault — inventory system.
// Owns the player's items, the selected (active) item, and the inventory
// strip at the bottom of the screen. Item icons are drawn procedurally on
// small canvases, so the inventory needs no image files at all.
//
// An item is { id, name, desc, draw(ctx, x, y, s) } where draw paints the
// icon into a square of side s. The game code calls Inventory.add /
// Inventory.has / Inventory.useOn to drive the puzzles; the strip itself
// is rebuilt from the item list whenever it changes.
(function () {
  'use strict';

  var items = [];
  var selectedId = null;
  var barEl = null;

  // ---- Procedural icon painters (each draws inside a 64x64 box) ----

  function drawBrassKey(g, s) {
    var u = s / 64;
    g.save();
    g.translate(6 * u, 6 * u);
    g.strokeStyle = '#e8b64c';
    g.fillStyle = '#c9a227';
    g.lineWidth = 5 * u;
    g.lineCap = 'round';
    // Bow (ring).
    g.beginPath();
    g.arc(14 * u, 14 * u, 10 * u, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#f5d76e';
    g.lineWidth = 2 * u;
    g.beginPath();
    g.arc(14 * u, 14 * u, 10 * u, 0, Math.PI * 2);
    g.stroke();
    // Shaft.
    g.strokeStyle = '#e8b64c';
    g.lineWidth = 6 * u;
    g.beginPath();
    g.moveTo(21 * u, 21 * u);
    g.lineTo(46 * u, 46 * u);
    g.stroke();
    // Teeth.
    g.lineWidth = 4.5 * u;
    g.beginPath();
    g.moveTo(38 * u, 38 * u);
    g.lineTo(44 * u, 32 * u);
    g.moveTo(44 * u, 44 * u);
    g.lineTo(50 * u, 38 * u);
    g.stroke();
    g.restore();
  }

  function drawNote(g, s) {
    var u = s / 64;
    g.save();
    g.translate(10 * u, 6 * u);
    g.fillStyle = '#f5eeda';
    g.strokeStyle = '#b09a5a';
    g.lineWidth = 2 * u;
    g.beginPath();
    g.rect(0, 0, 44 * u, 52 * u);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(10 * u, 0);
    g.lineTo(0, 10 * u);
    g.closePath();
    g.fillStyle = '#d9c98f';
    g.fill();
    g.strokeStyle = '#5a4a22';
    g.lineWidth = 2.5 * u;
    g.beginPath();
    for (var i = 0; i < 4; i++) {
      var y = (16 + i * 9) * u;
      g.moveTo(6 * u, y);
      g.lineTo((38 - (i % 2) * 8) * u, y);
    }
    g.stroke();
    g.restore();
  }

  function drawGoldenGear(g, s) {
    var u = s / 64;
    g.save();
    g.translate(32 * u, 32 * u);
    g.fillStyle = '#e8b64c';
    g.strokeStyle = '#8a6d1d';
    g.lineWidth = 2 * u;
    for (var i = 0; i < 8; i++) {
      g.save();
      g.rotate((Math.PI * 2 * i) / 8);
      g.beginPath();
      g.rect(-4.5 * u, -26 * u, 9 * u, 10 * u);
      g.fill();
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, 19 * u, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#0d1b2a';
    g.beginPath();
    g.arc(0, 0, 7 * u, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f5d76e';
    g.beginPath();
    g.arc(-6 * u, -6 * u, 3 * u, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawOilCan(g, s) {
    var u = s / 64;
    g.save();
    g.translate(8 * u, 10 * u);
    // Spout.
    g.strokeStyle = '#9aa5b1';
    g.lineWidth = 5 * u;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(34 * u, 14 * u);
    g.lineTo(48 * u, 2 * u);
    g.stroke();
    // Body.
    g.fillStyle = '#7d8a99';
    g.strokeStyle = '#4a5560';
    g.lineWidth = 2 * u;
    g.beginPath();
    g.moveTo(6 * u, 18 * u);
    g.lineTo(38 * u, 18 * u);
    g.lineTo(42 * u, 44 * u);
    g.lineTo(2 * u, 44 * u);
    g.closePath();
    g.fill();
    g.stroke();
    // Handle.
    g.strokeStyle = '#4a5560';
    g.lineWidth = 4 * u;
    g.beginPath();
    g.arc(22 * u, 12 * u, 9 * u, Math.PI, 0);
    g.stroke();
    // Oil drop.
    g.fillStyle = '#e8b64c';
    g.beginPath();
    g.moveTo(48 * u, 8 * u);
    g.quadraticCurveTo(54 * u, 16 * u, 48 * u, 18 * u);
    g.quadraticCurveTo(42 * u, 16 * u, 48 * u, 8 * u);
    g.fill();
    g.restore();
  }

  var ICONS = {
    brassKey: drawBrassKey,
    note: drawNote,
    goldenGear: drawGoldenGear,
    oilCan: drawOilCan
  };

  var ITEM_DEFS = {
    brassKey: { id: 'brassKey', name: 'Kunci Kuningan', desc: 'Kunci kecil berukir jam. Pasti membuka sesuatu yang penting.' },
    note: { id: 'note', name: 'Catatan', desc: 'Tulisan tangan Sang Pembuat Jam: "Tiga kali dentang: 3 — 7 — 12".' },
    goldenGear: { id: 'goldenGear', name: 'Roda Gigi Emas', desc: 'Roda gigi emas yang hilang dari mekanisme Jam Besar.' },
    oilCan: { id: 'oilCan', name: 'Kaleng Minyak', desc: 'Minyak pelumas untuk roda gigi yang berkarat.' }
  };

  function renderBar() {
    if (!barEl) return;
    barEl.innerHTML = '';
    if (items.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'inv-empty';
      empty.textContent = 'Inventaris kosong — klik benda di ruangan untuk mengambilnya.';
      barEl.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var slot = document.createElement('button');
      slot.className = 'inv-slot' + (item.id === selectedId ? ' selected' : '');
      slot.type = 'button';
      slot.setAttribute('aria-label', item.name);
      slot.title = item.name + ' — ' + item.desc;
      var cv = document.createElement('canvas');
      cv.width = 56;
      cv.height = 56;
      var g = cv.getContext('2d');
      ICONS[item.id](g, 56);
      slot.appendChild(cv);
      var label = document.createElement('span');
      label.className = 'inv-label';
      label.textContent = item.name;
      slot.appendChild(label);
      slot.addEventListener('click', function (ev) {
        ev.stopPropagation();
        Inventory.toggleSelect(item.id);
      });
      barEl.appendChild(slot);
    });
  }

  var Inventory = {
    defs: ITEM_DEFS,

    init: function (elementId) {
      barEl = document.getElementById(elementId);
      renderBar();
    },

    // Draw an item icon into any 2D context (used by the scene for
    // items lying in the world, e.g. the key in the drawer).
    drawIcon: function (g, itemId, x, y, s) {
      var fn = ICONS[itemId];
      if (!fn) return;
      g.save();
      g.translate(x, y);
      fn(g, s);
      g.restore();
    },

    add: function (itemId) {
      if (this.has(itemId)) return false;
      var def = ITEM_DEFS[itemId];
      if (!def) return false;
      items.push({ id: def.id, name: def.name, desc: def.desc });
      renderBar();
      return true;
    },

    remove: function (itemId) {
      var before = items.length;
      items = items.filter(function (it) { return it.id !== itemId; });
      if (selectedId === itemId) selectedId = null;
      if (items.length !== before) renderBar();
      return items.length !== before;
    },

    has: function (itemId) {
      return items.some(function (it) { return it.id === itemId; });
    },

    list: function () {
      return items.map(function (it) { return it.id; });
    },

    count: function () { return items.length; },

    selected: function () { return selectedId; },

    toggleSelect: function (itemId) {
      if (!this.has(itemId)) return;
      selectedId = (selectedId === itemId) ? null : itemId;
      if (window.AudioSys) AudioSys.click();
      renderBar();
    },

    deselect: function () {
      selectedId = null;
      renderBar();
    },

    // Rebuild the strip (used after a scene change resets selection).
    refresh: function () { renderBar(); }
  };

  window.Inventory = Inventory;
})();
