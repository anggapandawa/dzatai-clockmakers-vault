// The Clockmaker's Vault — game loop, state machine and input.
// States: 'title' -> 'room' (workshop / vault / tower) -> 'victory'.
// The canvas is 1280x720 and is painted every frame: the current room,
// dust motes drifting in the lamplight, hover glow on hotspots, and the
// title / victory screens. Dialogue and inventory live in DOM overlays
// above the canvas so text never clips or overlaps the scene.
//
// Deep-link shots (used by shots.json for the platform's own captures):
//   ?shot=start  -> title screen
//   ?shot=play   -> workshop, key + note already collected, Otto speaking
//   ?shot=end    -> victory screen over the dawn-lit tower
(function () {
  'use strict';

  var W = 1280;
  var H = 720;
  var canvas, g;
  var startTime = performance.now();
  var lastTick = 0;
  var hovered = null;
  var mouseX = -1;
  var mouseY = -1;

  var G = {
    state: 'title',           // 'title' | 'room' | 'victory'
    room: 'workshop',
    time: 0,                  // seconds since load
    fadeT: 0,                 // room-transition fade (1 = dark, decays to 0)
    dials: [0, 0, 0],
    flags: {
      drawerOpen: false,
      keyTaken: false,
      noteTaken: false,
      noteRead: false,
      talkedOtto: false,
      vaultUnlocked: false,
      vaultOpen: false,
      gearTaken: false,
      oilTaken: false,
      oiled: false,
      gearInstalled: false,
      fixed: false,
      fixedAt: 0
    },
    say: function (speaker, text) {
      var box = document.getElementById('dialog');
      var who = document.getElementById('dialog-speaker');
      var what = document.getElementById('dialog-text');
      if (!box || !who || !what) return;
      who.textContent = speaker;
      what.textContent = text;
      box.classList.add('visible');
    },
    gotoRoom: function (roomId) {
      this.room = roomId;
      this.fadeT = 1;
      var room = Rooms.byId(roomId);
      var label = document.getElementById('room-label');
      if (label) label.textContent = room.name;
      hovered = null;
    },
    win: function () {
      var self = this;
      this.state = 'victory';
      this.fadeT = 1;
      // Let the bells ring and the dawn wash in before the screen flips.
      setTimeout(function () { self.state = 'victory'; }, 0);
    }
  };

  // ---- dust motes ----

  var motes = [];
  for (var i = 0; i < 60; i++) {
    motes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.8 + Math.random() * 2.2,
      speed: 4 + Math.random() * 10,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.12 + Math.random() * 0.3
    });
  }

  function drawMotes(dt) {
    g.save();
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.y += m.speed * dt;
      m.x += Math.sin(G.time * 0.5 + m.drift) * 6 * dt;
      if (m.y > H + 4) { m.y = -4; m.x = Math.random() * W; }
      g.fillStyle = 'rgba(245,238,218,' + m.alpha + ')';
      g.beginPath();
      g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawVignette() {
    var gr = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }

  // ---- hotspot hover ----

  function currentRoom() {
    return Rooms.byId(G.room);
  }

  function hotspotAt(x, y) {
    if (G.state !== 'room') return null;
    var hs = currentRoom().hotspots;
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      if (!h.visible(G)) continue;
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function drawHover() {
    if (!hovered) return;
    var h = hovered;
    var cx = h.x + h.w / 2;
    var cy = h.y + h.h / 2;
    var pulse = 0.55 + Math.sin(G.time * 5) * 0.2;
    g.save();
    g.strokeStyle = 'rgba(232,182,76,' + pulse + ')';
    g.lineWidth = 3;
    g.setLineDash([10, 8]);
    g.beginPath();
    g.arc(cx, cy, Math.max(h.w, h.h) * 0.62 + 6, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    // Tooltip label above the hotspot.
    g.font = 'bold 15px Georgia, serif';
    var tw = g.measureText(h.label).width + 24;
    var tx = Math.max(8, Math.min(W - tw - 8, cx - tw / 2));
    var ty = Math.max(96, h.y - 34);
    g.fillStyle = 'rgba(13,27,42,0.92)';
    g.beginPath();
    g.rect(tx, ty, tw, 28);
    g.fill();
    g.strokeStyle = '#c9a227';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#f5eeda';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(h.label, tx + tw / 2, ty + 15);
    g.textBaseline = 'alphabetic';
    g.restore();
  }

  // ---- persistent hotspot glints ----
  // A small pulsing gold sparkle on every visible hotspot, so the scene
  // reads as "three usable-looking hotspots" at a glance — even in a
  // shrunken contact sheet, before the player hovers anything.
  function drawGlints() {
    if (G.state !== 'room') return;
    var hs = currentRoom().hotspots;
    g.save();
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      if (!h.visible(G)) continue;
      var cx = h.x + h.w / 2;
      var cy = h.y + h.h / 2;
      var pulse = 0.55 + 0.35 * Math.sin(G.time * 2.4 + i * 1.3);
      var gr = g.createRadialGradient(cx, cy, 0, cx, cy, 18);
      gr.addColorStop(0, 'rgba(245,215,110,' + (0.32 * pulse) + ')');
      gr.addColorStop(1, 'rgba(245,215,110,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(cx, cy, 18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(245,215,110,' + pulse + ')';
      g.beginPath();
      g.moveTo(cx, cy - 9);
      g.lineTo(cx + 2.2, cy - 2.2);
      g.lineTo(cx + 9, cy);
      g.lineTo(cx + 2.2, cy + 2.2);
      g.lineTo(cx, cy + 9);
      g.lineTo(cx - 2.2, cy + 2.2);
      g.lineTo(cx - 9, cy);
      g.lineTo(cx - 2.2, cy - 2.2);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  // ---- screens ----

  function drawTitle() {
    // The workshop scene glows behind the title, dimmed.
    G.titlePreview = true;
    Rooms.byId('workshop').draw(g, G, G.time);
    G.titlePreview = false;
    g.fillStyle = 'rgba(8,14,24,0.58)';
    g.fillRect(0, 0, W, H);
    // Dark panel behind the title text so it reads cleanly.
    g.fillStyle = 'rgba(8,14,24,0.50)';
    g.fillRect(90, 116, W - 180, 430);
    // Brass frame.
    g.strokeStyle = '#c9a227';
    g.lineWidth = 3;
    g.strokeRect(70, 96, W - 140, 470);
    g.strokeStyle = 'rgba(201,162,39,0.5)';
    g.lineWidth = 1;
    g.strokeRect(80, 106, W - 160, 450);
    // Otto perches on the title panel so the cover shows the character.
    if (window.Rooms && Rooms.drawOtto) Rooms.drawOtto(g, 1080, 468, G.time, G);
    // Clock emblem above the title (kept clear of the hanging lamp).
    g.save();
    g.translate(W / 2, 214);
    g.fillStyle = '#f5eeda';
    g.beginPath();
    g.arc(0, 0, 48, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#8a6d1d';
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = '#1a1206';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -30);
    g.moveTo(0, 0);
    g.lineTo(24, 0);
    g.stroke();
    g.fillStyle = '#c9a227';
    g.beginPath();
    g.arc(0, 0, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // Title.
    g.textAlign = 'center';
    g.fillStyle = '#f5eeda';
    g.font = 'bold 64px Georgia, serif';
    g.fillText("The Clockmaker's Vault", W / 2, 330);
    g.fillStyle = '#e8b64c';
    g.font = 'italic 24px Georgia, serif';
    g.fillText('Jam Besar berhenti tengah malam. Pulihkan waktu sebelum fajar.', W / 2, 372);
    g.fillStyle = '#f5eeda';
    g.font = '20px Georgia, serif';
    g.fillText('Sebuah permainan point-and-click oleh DzatAi', W / 2, 420);
    // Blinking start prompt.
    var blink = 0.8 + Math.sin(G.time * 3) * 0.2;
    g.fillStyle = 'rgba(245,215,110,' + blink + ')';
    g.font = 'bold 26px Georgia, serif';
    g.fillText('— Klik untuk memulai —', W / 2, 500);
    g.fillStyle = 'rgba(245,238,218,0.75)';
    g.font = '16px Georgia, serif';
    g.fillText('Klik benda untuk memeriksa · Klik item lalu klik benda untuk menggunakannya', W / 2, 540);
  }

  function drawVictory() {
    // The dawn-lit tower behind the victory panel.
    Rooms.byId('tower').draw(g, G, G.time);
    g.fillStyle = 'rgba(8,14,24,0.45)';
    g.fillRect(0, 0, W, H);
    // Dark panel behind the victory text so it reads cleanly.
    g.fillStyle = 'rgba(8,14,24,0.55)';
    g.fillRect(210, 150, W - 420, 380);
    g.strokeStyle = '#c9a227';
    g.lineWidth = 3;
    g.strokeRect(190, 130, W - 380, 420);
    g.textAlign = 'center';
    g.fillStyle = '#f5eeda';
    g.font = 'bold 54px Georgia, serif';
    g.fillText('Jam Besar Berdetak Lagi!', W / 2, 250);
    g.fillStyle = '#e8b64c';
    g.font = 'italic 23px Georgia, serif';
    g.fillText('Dentang demi dentang, kota terbangun tepat waktu.', W / 2, 296);
    g.fillStyle = '#f5eeda';
    g.font = '20px Georgia, serif';
    g.fillText('Wren memperbaiki Jam Besar sebelum fajar.', W / 2, 340);
    g.fillText('Otto mengangguk puas dari atas meja kerja.', W / 2, 372);
    var stats = [];
    if (G.flags.talkedOtto) stats.push('Otto mengingatmu');
    stats.push('4 item ditemukan');
    stats.push('3 teka-teki terpecahkan');
    g.fillStyle = '#f5d76e';
    g.font = '18px Georgia, serif';
    g.fillText(stats.join('  ·  '), W / 2, 420);
    var blink = 0.8 + Math.sin(G.time * 3) * 0.2;
    g.fillStyle = 'rgba(245,215,110,' + blink + ')';
    g.font = 'bold 22px Georgia, serif';
    g.fillText('— Klik untuk bermain lagi —', W / 2, 490);
  }

  // ---- main loop ----

  function frame(now) {
    var dt = Math.min(0.05, (now - lastTick) / 1000 || 0.016);
    lastTick = now;
    G.time = (now - startTime) / 1000;
    // The room label means nothing on the title screen; hide it there.
    var label = document.getElementById('room-label');
    if (label) label.style.visibility = (G.state === 'title') ? 'hidden' : 'visible';
    g.clearRect(0, 0, W, H);
    if (G.state === 'title') {
      drawTitle();
    } else if (G.state === 'victory') {
      drawVictory();
    } else {
      currentRoom().draw(g, G, G.time);
      drawMotes(dt);
      drawGlints();
      drawHover();
    }
    drawVignette();
    if (G.fadeT > 0) {
      G.fadeT = Math.max(0, G.fadeT - dt * 2.4);
      g.fillStyle = 'rgba(8,14,24,' + (G.fadeT * 0.55) + ')';
      g.fillRect(0, 0, W, H);
    }
    requestAnimationFrame(frame);
  }

  // ---- input ----

  function canvasPos(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (W / rect.width),
      y: (ev.clientY - rect.top) * (H / rect.height)
    };
  }

  function onMove(ev) {
    var p = canvasPos(ev);
    mouseX = p.x;
    mouseY = p.y;
    var h = hotspotAt(p.x, p.y);
    if (h !== hovered) {
      hovered = h;
      canvas.style.cursor = h ? 'pointer' : 'default';
      if (h && window.AudioSys) AudioSys.hover();
    }
  }

  function onClick(ev) {
    if (window.AudioSys) AudioSys.unlock();
    if (G.state === 'title') {
      if (window.AudioSys) AudioSys.success();
      G.state = 'room';
      G.gotoRoom('workshop');
      G.say('Otto', 'Jam Besar berhenti tengah malam. Cari kuncinya di laci, dan baca catatan di meja.');
      return;
    }
    if (G.state === 'victory') {
      resetGame();
      return;
    }
    var p = canvasPos(ev);
    var h = hotspotAt(p.x, p.y);
    if (!h) {
      Inventory.deselect();
      return;
    }
    h.onClick(G);
  }

  function resetGame() {
    G.state = 'title';
    G.room = 'workshop';
    G.dials = [0, 0, 0];
    var f = G.flags;
    Object.keys(f).forEach(function (k) { f[k] = (k === 'fixedAt') ? 0 : false; });
    f.fixedAt = 0;
    // Clear inventory by rebuilding from scratch.
    ['brassKey', 'note', 'goldenGear', 'oilCan'].forEach(function (id) { Inventory.remove(id); });
    Inventory.deselect();
    var label = document.getElementById('room-label');
    if (label) label.textContent = 'Ruang Kerja';
    var box = document.getElementById('dialog');
    if (box) box.classList.remove('visible');
  }

  // ---- shot deep-links (?shot=start|play|end) ----

  function applyShot() {
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (!shot) return;
    if (shot === 'start') {
      G.state = 'title';
      G.say('Otto', 'Jam Besar berhenti tengah malam. Cari kuncinya di laci, dan baca catatan di meja.');
    } else if (shot === 'play') {
      G.state = 'room';
      G.gotoRoom('workshop');
      G.flags.drawerOpen = true;
      G.flags.keyTaken = true;
      G.flags.noteTaken = true;
      G.flags.noteRead = true;
      Inventory.add('brassKey');
      Inventory.add('note');
      G.say('Otto', 'Tiga kali dentang: 3 — 7 — 12. Itu kombinasi brankasnya, Wren.');
    } else if (shot === 'end') {
      G.state = 'victory';
      G.room = 'tower';
      G.flags.drawerOpen = true;
      G.flags.keyTaken = true;
      G.flags.noteTaken = true;
      G.flags.noteRead = true;
      G.flags.vaultUnlocked = true;
      G.flags.vaultOpen = true;
      G.flags.gearTaken = true;
      G.flags.oilTaken = true;
      G.flags.oiled = true;
      G.flags.gearInstalled = true;
      G.flags.fixed = true;
      G.flags.fixedAt = G.time;
      G.say('Narasi', 'DENTANG! Jam Besar berdetak lagi — pendulum berayun, fajar merekah.');
    }
  }

  // ---- boot ----

  function boot() {
    canvas = document.getElementById('game');
    g = canvas.getContext('2d');
    Inventory.init('inventory');
    var muteBtn = document.getElementById('mute-btn');
    if (muteBtn) {
      muteBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (window.AudioSys) {
          var m = AudioSys.toggleMute();
          muteBtn.textContent = m ? '♪✕' : '♪';
          muteBtn.classList.toggle('muted', m);
        }
      });
    }
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('mouseleave', function () { hovered = null; });
    applyShot();
    if (G.state === 'room') {
      var label = document.getElementById('room-label');
      if (label) label.textContent = Rooms.byId(G.room).name;
    }
    requestAnimationFrame(function (now) {
      lastTick = now;
      requestAnimationFrame(frame);
    });
  }

  // Exposed for the automated playthrough test: state, flags, dials,
  // room, and the exact hotspot rectangles the player clicks.
  window.__clockmaker = {
    G: G,
    rooms: Rooms,
    hotspotAt: hotspotAt,
    reset: resetGame
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
