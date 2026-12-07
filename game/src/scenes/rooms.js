// The Clockmaker's Vault — rooms, hotspots and the three chained puzzles.
// Every scene is painted procedurally on the canvas: no image files.
// Each room is { id, name, hotspots, draw(ctx, G, t) } where G is the
// shared game state and t is seconds since the game started.
// A hotspot is { id, x, y, w, h, label, visible(G), onClick(G) }.
// Puzzles chain: P1 brass key on the vault door (workshop) -> P2 the
// 3-7-12 dials (vault room) -> P3 oil, then gear, then the lever (tower).
(function () {
  'use strict';

  // ---------- shared painting helpers ----------

  function vGrad(g, x, y, w, h, top, bottom) {
    var gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, top);
    gr.addColorStop(1, bottom);
    return gr;
  }

  function rGrad(g, x, y, r, inner, outer) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, outer);
    return gr;
  }

  function plankWall(g, w, h, base, dark) {
    g.fillStyle = vGrad(g, 0, 0, w, h, base, dark);
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 2;
    for (var y = 40; y < h; y += 64) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  }

  function drawGear(g, cx, cy, r, teeth, rot, fill, stroke) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.fillStyle = fill;
    g.strokeStyle = stroke;
    g.lineWidth = 2;
    for (var i = 0; i < teeth; i++) {
      g.save();
      g.rotate((Math.PI * 2 * i) / teeth);
      g.beginPath();
      g.rect(-r * 0.14, -r * 1.18, r * 0.28, r * 0.3);
      g.fill();
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath();
    g.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = fill;
    g.beginPath();
    g.arc(-r * 0.35, -r * 0.35, r * 0.12, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Otto, the mechanical owl. He sits on the workbench and remembers.
  function drawOtto(g, x, y, t, G) {
    var bob = Math.sin(t * 1.4) * 2;
    var blink = (t % 4.2) < 0.15 ? 0.15 : 1;
    g.save();
    g.translate(x, y + bob);
    // Soft shadow.
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(0, 96, 52, 10, 0, 0, Math.PI * 2);
    g.fill();
    // Body.
    g.fillStyle = vGrad(g, -46, -90, 92, 180, '#8a6d3b', '#5d4520');
    g.beginPath();
    g.ellipse(0, 0, 46, 88, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3a2c12';
    g.lineWidth = 2;
    g.stroke();
    // Belly plates.
    g.fillStyle = '#c9a227';
    g.beginPath();
    g.ellipse(0, 22, 30, 48, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(58,44,18,0.6)';
    g.beginPath();
    g.moveTo(-24, 4);
    g.lineTo(24, 4);
    g.moveTo(-28, 26);
    g.lineTo(28, 26);
    g.moveTo(-24, 48);
    g.lineTo(24, 48);
    g.stroke();
    // Ear tufts.
    g.fillStyle = '#5d4520';
    g.beginPath();
    g.moveTo(-38, -72);
    g.lineTo(-30, -104);
    g.lineTo(-14, -76);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(38, -72);
    g.lineTo(30, -104);
    g.lineTo(14, -76);
    g.closePath();
    g.fill();
    // Wings.
    g.fillStyle = '#6b5228';
    g.beginPath();
    g.ellipse(-44, 6, 14, 52, 0.25, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(44, 6, 14, 52, -0.25, 0, Math.PI * 2);
    g.fill();
    // Eyes: brass rings, glowing amber irises.
    [-20, 20].forEach(function (ex) {
      g.fillStyle = '#e8b64c';
      g.beginPath();
      g.arc(ex, -48, 15, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#3a2c12';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#ffb347';
      g.beginPath();
      g.arc(ex, -48, 9 * blink + 1, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1a1206';
      g.beginPath();
      g.arc(ex, -48, 4, 0, Math.PI * 2);
      g.fill();
    });
    // Beak.
    g.fillStyle = '#d97b29';
    g.beginPath();
    g.moveTo(-8, -34);
    g.lineTo(8, -34);
    g.lineTo(0, -20);
    g.closePath();
    g.fill();
    // Little keyhole on his chest: Otto is wound, not born.
    g.fillStyle = '#2c2110';
    g.beginPath();
    g.arc(0, 52, 5, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-2, 52, 4, 9);
    // A tiny brass gear on his head spins when the clock is fixed.
    if (G.flags.fixed) drawGear(g, 0, -96, 10, 6, t * 2, '#e8b64c', '#8a6d1d');
    g.restore();
  }

  function drawWindowMoon(g, x, y, w, h) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    var sky = vGrad(g, x, y, w, h, '#0a1626', '#1d3a5f');
    g.fillStyle = sky;
    g.fillRect(x, y, w, h);
    // Stars.
    g.fillStyle = 'rgba(255,255,255,0.85)';
    [[24, 30], [70, 62], [120, 26], [150, 80], [44, 100], [96, 110], [160, 40]].forEach(function (p) {
      g.fillRect(x + p[0], y + p[1], 2.5, 2.5);
    });
    // Moon with glow.
    g.fillStyle = rGrad(g, x + w * 0.68, y + h * 0.34, 70, 'rgba(240,230,180,0.9)', 'rgba(240,230,180,0)');
    g.beginPath();
    g.arc(x + w * 0.68, y + h * 0.34, 70, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f0e6b4';
    g.beginPath();
    g.arc(x + w * 0.68, y + h * 0.34, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(180,170,120,0.5)';
    g.beginPath();
    g.arc(x + w * 0.68 - 10, y + h * 0.34 - 6, 7, 0, Math.PI * 2);
    g.arc(x + w * 0.68 + 10, y + h * 0.34 + 10, 5, 0, Math.PI * 2);
    g.fill();
    // Rooftops below.
    g.fillStyle = '#0b1524';
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + h * 0.82);
    g.lineTo(x + w * 0.3, y + h * 0.7);
    g.lineTo(x + w * 0.55, y + h * 0.84);
    g.lineTo(x + w * 0.8, y + h * 0.72);
    g.lineTo(x + w, y + h * 0.86);
    g.lineTo(x + w, y + h);
    g.closePath();
    g.fill();
    g.restore();
    // Frame.
    g.strokeStyle = '#3a2c12';
    g.lineWidth = 8;
    g.strokeRect(x, y, w, h);
    g.beginPath();
    g.moveTo(x + w / 2, y);
    g.lineTo(x + w / 2, y + h);
    g.moveTo(x, y + h / 2);
    g.lineTo(x + w, y + h / 2);
    g.stroke();
  }

  function drawWorkbench(g, x, y, w) {
    g.fillStyle = vGrad(g, x, y, w, 26, '#7a5a30', '#4a3416');
    g.fillRect(x, y, w, 26);
    g.fillStyle = '#3a2a12';
    g.fillRect(x, y + 26, w, 8);
    // Legs.
    g.fillStyle = '#2e2110';
    g.fillRect(x + 24, y + 34, 18, 96);
    g.fillRect(x + w - 42, y + 34, 18, 96);
    // Tools scattered on the bench.
    g.strokeStyle = '#c9a227';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + 660, y + 8);
    g.lineTo(x + 700, y + 8);
    g.moveTo(x + 680, y + 2);
    g.lineTo(x + 680, y + 14);
    g.stroke();
    drawGear(g, x + 760, y + 10, 12, 8, 0.4, '#8a6d3b', '#3a2c12');
    drawGear(g, x + 790, y + 12, 8, 6, 0.9, '#6b5228', '#3a2c12');
  }

  function drawLamp(g, cx, y, t) {
    var sway = Math.sin(t * 0.7) * 4;
    g.save();
    g.strokeStyle = '#2c2110';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, 96);
    g.lineTo(cx + sway, y);
    g.stroke();
    // Warm glow.
    g.fillStyle = rGrad(g, cx + sway, y + 26, 190, 'rgba(255,190,90,0.28)', 'rgba(255,190,90,0)');
    g.beginPath();
    g.arc(cx + sway, y + 26, 190, 0, Math.PI * 2);
    g.fill();
    // Shade.
    g.fillStyle = '#1f4d3a';
    g.beginPath();
    g.moveTo(cx + sway - 52, y + 6);
    g.lineTo(cx + sway + 52, y + 6);
    g.lineTo(cx + sway + 30, y - 26);
    g.lineTo(cx + sway - 30, y - 26);
    g.closePath();
    g.fill();
    g.strokeStyle = '#c9a227';
    g.lineWidth = 2;
    g.stroke();
    // Bulb.
    g.fillStyle = '#ffd98a';
    g.beginPath();
    g.arc(cx + sway, y + 16, 11, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // ---------- Otto's memory: dialogue changes with progress ----------

  function ottoLine(G) {
    var f = G.flags;
    if (f.fixed) return 'Otto: "Dentang! Jam Besar berdetak lagi. Fajar milik kita, Wren."';
    if (f.gearInstalled) return 'Otto: "Rodanya terpasang! Sekarang tarik tuasnya — dan jangan berkedip."';
    if (f.oiled) return 'Otto: "Karatnya lepas — dengar, rodanya berputar halus sekarang. Pasang Roda Gigi Emas itu, lalu tarik tuasnya."';
    if (f.gearTaken && f.oilTaken) return 'Otto: "Kau membawa gigi dan minyaknya. Di Menara Jam, minyaki dulu roda yang berkarat, baru pasang giginya — urutannya penting!"';
    if (f.vaultOpen) return 'Otto: "Brankas terbuka! Bawa gigi dan minyaknya ke Menara Jam. Tangga di kanan."';
    if (f.vaultUnlocked) return 'Otto: "Pintu brankas terbuka. Kombinasinya ada di catatan: 3 — 7 — 12."';
    if (f.keyTaken) return 'Otto: "Kau dapat kuncinya. Pintu brankas di kanan itu menunggumu."';
    if (f.noteRead) return 'Otto: "Tiga kali dentang: 3 — 7 — 12. Itu kombinasi brankasnya, Wren."';
    return 'Otto: "Jam Besar berhenti tengah malam. Cari kuncinya di laci, dan baca catatan di meja."';
  }

  // ---------- Room 1: Workshop ----------

  var workshop = {
    id: 'workshop',
    name: 'Ruang Kerja',
    draw: function (g, G, t) {
      plankWall(g, 1280, 720, '#2a1f14', '#17100a');
      drawWindowMoon(g, 64, 116, 190, 190);
      // Gear wall, upper right.
      drawGear(g, 1000, 180, 62, 10, t * 0.12, '#6b5228', '#3a2c12');
      drawGear(g, 1108, 250, 44, 8, -t * 0.18 + 0.5, '#8a6d3b', '#3a2c12');
      drawGear(g, 1180, 150, 30, 8, t * 0.25, '#5d4520', '#3a2c12');
      drawGear(g, 928, 268, 26, 6, -t * 0.3, '#7a5a30', '#3a2c12');
      drawLamp(g, 640, 150, t);
      drawWorkbench(g, 60, 560, 1160);
      // Drawer on the left of the bench.
      var drawerOpen = G.flags.drawerOpen;
      g.fillStyle = vGrad(g, 150, 500, 190, 60, '#6b4a22', '#4a3013');
      g.fillRect(150, 500, 190, 60);
      g.strokeStyle = '#2c2110';
      g.lineWidth = 3;
      g.strokeRect(150, 500, 190, 60);
      if (drawerOpen) {
        g.fillStyle = '#241a0c';
        g.fillRect(158, 470, 174, 30);
        g.strokeStyle = '#c9a227';
        g.strokeRect(158, 470, 174, 30);
        if (!G.flags.keyTaken) {
          Inventory.drawIcon(g, 'brassKey', 215, 438, 56);
        }
      } else {
        g.fillStyle = '#c9a227';
        g.beginPath();
        g.arc(245, 530, 7, 0, Math.PI * 2);
        g.fill();
      }
      // Note on the bench (hidden in the title preview so the start
      // prompt stays readable).
      if (!G.flags.noteTaken && !G.titlePreview) {
        g.save();
        g.translate(520, 520);
        g.rotate(-0.06);
        g.fillStyle = '#f5eeda';
        g.fillRect(-32, -22, 64, 44);
        g.strokeStyle = '#b09a5a';
        g.lineWidth = 2;
        g.strokeRect(-32, -22, 64, 44);
        g.strokeStyle = '#5a4a22';
        g.beginPath();
        g.moveTo(-24, -10);
        g.lineTo(20, -10);
        g.moveTo(-24, 2);
        g.lineTo(14, 2);
        g.moveTo(-24, 12);
        g.lineTo(20, 12);
        g.stroke();
        g.restore();
      }
      // Otto on the bench, right of centre (hidden on the title preview:
      // the title panel paints its own bright Otto instead).
      if (!G.titlePreview) drawOtto(g, 880, 470, t, G);
      // Vault door, right wall.
      var unlocked = G.flags.vaultUnlocked;
      g.save();
      g.fillStyle = vGrad(g, 1050, 330, 180, 290, unlocked ? '#4a3d28' : '#332612', '#1a1206');
      g.fillRect(1050, 330, 180, 290);
      g.strokeStyle = unlocked ? '#e8b64c' : '#8a6d3b';
      g.lineWidth = 6;
      g.strokeRect(1050, 330, 180, 290);
      g.strokeStyle = 'rgba(201,162,39,0.5)';
      g.lineWidth = 2;
      g.strokeRect(1066, 346, 148, 258);
      // Rivets.
      g.fillStyle = '#8a6d3b';
      for (var i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(1062, 360 + i * 80, 5, 0, Math.PI * 2);
        g.arc(1218, 360 + i * 80, 5, 0, Math.PI * 2);
        g.fill();
      }
      // Keyhole / wheel.
      drawGear(g, 1140, 475, 34, 8, unlocked ? t * 0.5 : 0, unlocked ? '#e8b64c' : '#7a5a30', '#2c2110');
      if (unlocked) {
        g.fillStyle = '#f5d76e';
        g.font = 'bold 15px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('TERBUKA', 1140, 580);
      }
      g.restore();
      // Floor shadow line.
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(0, 636, 1280, 84);
    },
    hotspots: [
      {
        id: 'drawer', x: 150, y: 470, w: 190, h: 90, label: 'Laci meja',
        visible: function (G) { return !G.flags.drawerOpen; },
        onClick: function (G) {
          G.flags.drawerOpen = true;
          AudioSys.click();
          G.say('Narasi', 'Laci berderit terbuka. Ada Kunci Kuningan di dalamnya.');
        }
      },
      {
        id: 'brassKey', x: 205, y: 428, w: 76, h: 76, label: 'Kunci Kuningan',
        visible: function (G) { return G.flags.drawerOpen && !G.flags.keyTaken; },
        onClick: function (G) {
          G.flags.keyTaken = true;
          Inventory.add('brassKey');
          AudioSys.pickup();
          G.say('Wren', 'Kunci Kuningan didapat! Beratnya pas di tangan.');
        }
      },
      {
        id: 'note', x: 480, y: 490, w: 90, h: 70, label: 'Catatan',
        visible: function (G) { return !G.flags.noteTaken; },
        onClick: function (G) {
          G.flags.noteTaken = true;
          G.flags.noteRead = true;
          Inventory.add('note');
          AudioSys.pickup();
          G.say('Catatan', '"Tiga kali dentang: 3 — 7 — 12." — Sang Pembuat Jam');
        }
      },
      {
        id: 'otto', x: 820, y: 360, w: 120, h: 220, label: 'Otto si burung hantu',
        visible: function () { return true; },
        onClick: function (G) {
          G.flags.talkedOtto = true;
          AudioSys.click();
          G.say('Otto', ottoLine(G).replace(/^Otto: /, ''));
        }
      },
      {
        id: 'gearWall', x: 900, y: 110, w: 320, h: 200, label: 'Dinding roda gigi',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          G.say('Wren', 'Roda gigi bekas dari jam-jam lama. Satu gigi emas hilang dari rak ini...');
        }
      },
      {
        id: 'vaultDoor', x: 1050, y: 330, w: 180, h: 290, label: 'Pintu brankas',
        visible: function () { return true; },
        onClick: function (G) { Rooms.tryVaultDoor(G); }
      },
      {
        id: 'window', x: 64, y: 116, w: 190, h: 190, label: 'Jendela bulan',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          G.say('Wren', 'Bulan purnama menggantung di atas kota yang diam. Jam Besar harus berdetak sebelum fajar.');
        }
      }
    ]
  };

  // ---------- Room 2: Vault Room ----------

  var VAULT_CX = 400;
  var VAULT_CY = 380;
  var VAULT_R = 210;
  var DIALS = [
    { x: 268, y: 268, w: 72, h: 72, idx: 0 },
    { x: 364, y: 268, w: 72, h: 72, idx: 1 },
    { x: 460, y: 268, w: 72, h: 72, idx: 2 }
  ];

  function dialHotspot(d) {
    return {
      id: 'dial' + d.idx, x: d.x, y: d.y, w: d.w, h: d.h,
      label: 'Dial ' + (d.idx + 1) + ' — klik untuk memutar',
      visible: function (G) { return !G.flags.vaultOpen; },
      onClick: function (G) {
        G.dials[d.idx] = (G.dials[d.idx] + 1) % 13;
        AudioSys.dialTick();
        G.say('Wren', 'Dial ' + (d.idx + 1) + ' berbunyi klik: ' + G.dials.join(' — ') + '.');
      }
    };
  }

  var vaultRoom = {
    id: 'vault',
    name: 'Ruang Brankas',
    draw: function (g, G, t) {
      plankWall(g, 1280, 720, '#1c2733', '#0e141c');
      // Shelves with boxes, right side.
      g.fillStyle = '#3a2c12';
      g.fillRect(760, 180, 260, 14);
      g.fillRect(760, 300, 260, 14);
      g.fillStyle = '#5d4520';
      g.fillRect(780, 130, 70, 50);
      g.fillRect(880, 140, 60, 40);
      g.fillRect(790, 250, 90, 50);
      g.fillStyle = '#7a5a30';
      g.fillRect(920, 240, 70, 60);
      g.strokeStyle = '#2c2110';
      g.lineWidth = 2;
      g.strokeRect(780, 130, 70, 50);
      g.strokeRect(790, 250, 90, 50);
      // Iron box under the shelves.
      g.fillStyle = vGrad(g, 800, 480, 150, 120, '#4a5560', '#232a33');
      g.fillRect(800, 480, 150, 120);
      g.strokeStyle = '#141a20';
      g.lineWidth = 3;
      g.strokeRect(800, 480, 150, 120);
      g.fillStyle = '#c9a227';
      g.fillRect(862, 528, 28, 20);
      // Stairs up, far right: a solid stepped silhouette with a rail.
      g.fillStyle = '#3a2c12';
      g.strokeStyle = '#241a0c';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(1060, 620);
      g.lineTo(1060, 586);
      g.lineTo(1094, 586);
      g.lineTo(1094, 552);
      g.lineTo(1128, 552);
      g.lineTo(1128, 518);
      g.lineTo(1162, 518);
      g.lineTo(1162, 484);
      g.lineTo(1196, 484);
      g.lineTo(1196, 450);
      g.lineTo(1230, 450);
      g.lineTo(1230, 620);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#c9a227';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(1072, 572);
      g.lineTo(1208, 462);
      g.stroke();
      g.fillStyle = '#c9a227';
      g.font = 'bold 14px Georgia, serif';
      g.textAlign = 'left';
      g.fillText('▲ MENARA JAM', 1062, 420);
      // Door back, left.
      g.fillStyle = '#241c10';
      g.fillRect(56, 440, 110, 180);
      g.strokeStyle = '#4a3416';
      g.lineWidth = 5;
      g.strokeRect(56, 440, 110, 180);
      g.fillStyle = '#c9a227';
      g.font = 'bold 13px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('◀ KERJA', 111, 530);
      // The great round vault door.
      var open = G.flags.vaultOpen;
      g.save();
      g.fillStyle = rGrad(g, VAULT_CX, VAULT_CY, VAULT_R + 40, 'rgba(201,162,39,0.25)', 'rgba(201,162,39,0)');
      g.beginPath();
      g.arc(VAULT_CX, VAULT_CY, VAULT_R + 40, 0, Math.PI * 2);
      g.fill();
      // Door body.
      g.fillStyle = open ? '#101820' : vGrad(g, VAULT_CX - VAULT_R, VAULT_CY - VAULT_R, VAULT_R * 2, VAULT_R * 2, '#5a6a7a', '#2c3846');
      g.beginPath();
      g.arc(VAULT_CX, VAULT_CY, VAULT_R, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#c9a227';
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = 'rgba(201,162,39,0.45)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(VAULT_CX, VAULT_CY, VAULT_R - 22, 0, Math.PI * 2);
      g.stroke();
      // Rivets around the rim.
      g.fillStyle = '#8a6d3b';
      for (var i = 0; i < 12; i++) {
        var a = (Math.PI * 2 * i) / 12;
        g.beginPath();
        g.arc(VAULT_CX + Math.cos(a) * (VAULT_R - 10), VAULT_CY + Math.sin(a) * (VAULT_R - 10), 6, 0, Math.PI * 2);
        g.fill();
      }
      if (!open) {
        // Three dials.
        DIALS.forEach(function (d) {
          var cx = d.x + d.w / 2;
          var cy = d.y + d.h / 2;
          g.fillStyle = '#101820';
          g.beginPath();
          g.arc(cx, cy, 36, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#e8b64c';
          g.lineWidth = 3;
          g.stroke();
          g.fillStyle = '#f5eeda';
          g.font = G.dials[d.idx] >= 10 ? 'bold 28px Georgia, serif' : 'bold 34px Georgia, serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(String(G.dials[d.idx]), cx, cy + 2);
          g.textBaseline = 'alphabetic';
        });
        // Handle / lock wheel.
        var correct = G.dials[0] === 3 && G.dials[1] === 7 && G.dials[2] === 12;
        drawGear(g, VAULT_CX, VAULT_CY + 84, 46, 8, correct ? t * 0.4 : 0, correct ? '#e8b64c' : '#7d8a99', '#1a222c');
        g.fillStyle = correct ? '#f5d76e' : '#f5eeda';
        g.font = 'bold 15px Georgia, serif';
        g.textAlign = 'center';
        g.fillText(correct ? 'KLIK RODA UNTUK MEMBUKA' : '3 — 7 — 12 ?', VAULT_CX, VAULT_CY + 150);
      } else {
        // Open vault: warm glow inside, gear + oil resting there.
        g.fillStyle = rGrad(g, VAULT_CX, VAULT_CY, 170, 'rgba(255,200,100,0.5)', 'rgba(255,200,100,0)');
        g.beginPath();
        g.arc(VAULT_CX, VAULT_CY, 170, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#2c2110';
        g.font = 'bold 16px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('— WAKTU KOTA —', VAULT_CX, VAULT_CY - 96);
        if (!G.flags.gearTaken) {
          drawGear(g, VAULT_CX - 70, VAULT_CY + 10, 44, 8, t * 0.2, '#e8b64c', '#8a6d1d');
        }
        if (!G.flags.oilTaken) {
          Inventory.drawIcon(g, 'oilCan', VAULT_CX + 20, VAULT_CY - 30, 72);
        }
        if (G.flags.gearTaken && G.flags.oilTaken) {
          g.fillStyle = '#f5eeda';
          g.font = '15px Georgia, serif';
          g.fillText('Brankas kosong. Waktunya ke Menara Jam.', VAULT_CX, VAULT_CY + 110);
        }
      }
      g.restore();
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(0, 636, 1280, 84);
    },
    hotspots: [
      dialHotspot(DIALS[0]),
      dialHotspot(DIALS[1]),
      dialHotspot(DIALS[2]),
      {
        id: 'vaultWheel', x: VAULT_CX - 60, y: VAULT_CY + 24, w: 120, h: 120,
        label: 'Roda pembuka brankas',
        visible: function (G) { return !G.flags.vaultOpen; },
        onClick: function (G) {
          if (G.dials[0] === 3 && G.dials[1] === 7 && G.dials[2] === 12) {
            G.flags.vaultOpen = true;
            AudioSys.vaultOpen();
            G.say('Narasi', 'KRAK... brankas terbuka! Di dalamnya: Roda Gigi Emas dan Kaleng Minyak.');
          } else {
            AudioSys.denied();
            G.say('Wren', 'Roda itu tidak bergerak. Kombinasinya salah — catatan bilang 3 — 7 — 12.');
          }
        }
      },
      {
        id: 'goldenGear', x: VAULT_CX - 120, y: VAULT_CY - 40, w: 100, h: 100,
        label: 'Roda Gigi Emas',
        visible: function (G) { return G.flags.vaultOpen && !G.flags.gearTaken; },
        onClick: function (G) {
          G.flags.gearTaken = true;
          Inventory.add('goldenGear');
          AudioSys.pickup();
          G.say('Wren', 'Roda Gigi Emas didapat! Inilah gigi yang hilang dari mekanisme Jam Besar.');
        }
      },
      {
        id: 'oilCan', x: VAULT_CX + 14, y: VAULT_CY - 36, w: 84, h: 84,
        label: 'Kaleng Minyak',
        visible: function (G) { return G.flags.vaultOpen && !G.flags.oilTaken; },
        onClick: function (G) {
          G.flags.oilTaken = true;
          Inventory.add('oilCan');
          AudioSys.pickup();
          G.say('Wren', 'Kaleng Minyak didapat. Roda gigi yang berkarat pasti butuh ini.');
        }
      },
      {
        id: 'rack', x: 760, y: 120, w: 260, h: 200, label: 'Rak perkakas',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          G.say('Wren', 'Rak perkakas Sang Pembuat Jam: obeng, tang, dan sebuah jam saku yang sudah lama mati.');
        }
      },
      {
        id: 'stairsUp', x: 1050, y: 400, w: 180, h: 220, label: 'Tangga ke Menara Jam',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          G.gotoRoom('tower');
          G.say('Narasi', 'Kau menaiki tangga spiral. Di atas, Jam Besar menunggu — diam dan berkarat.');
        }
      },
      {
        id: 'doorBack', x: 56, y: 440, w: 110, h: 180, label: 'Kembali ke Ruang Kerja',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          G.gotoRoom('workshop');
          G.say('Narasi', 'Kau kembali ke Ruang Kerja. Lampu gantung bergoyang pelan.');
        }
      }
    ]
  };

  // ---------- Room 3: Clock Tower ----------

  var tower = {
    id: 'tower',
    name: 'Menara Jam',
    draw: function (g, G, t) {
      var f = G.flags;
      // Dawn sky brightens with progress.
      var dawn = f.fixed ? 1 : (f.gearInstalled ? 0.55 : (f.oiled ? 0.35 : 0.12));
      var skyTop = f.fixed ? '#2c4a6b' : '#0a1626';
      var skyBot = f.fixed ? '#e8a34c' : '#1d3a5f';
      g.fillStyle = vGrad(g, 0, 0, 1280, 720, skyTop, skyBot);
      g.fillRect(0, 0, 1280, 720);
      // Stone wall arches.
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(0, 0, 60, 720);
      g.fillRect(1220, 0, 60, 720);
      // Dawn window, right.
      g.save();
      g.beginPath();
      g.rect(1000, 120, 170, 220);
      g.clip();
      var wsky = vGrad(g, 1000, 120, 170, 220,
        'rgb(' + Math.round(20 + dawn * 160) + ',' + Math.round(30 + dawn * 120) + ',' + Math.round(60 + dawn * 40) + ')',
        'rgb(' + Math.round(240 * dawn + 20) + ',' + Math.round(150 * dawn + 30) + ',' + Math.round(60 * dawn + 50) + ')');
      g.fillStyle = wsky;
      g.fillRect(1000, 120, 170, 220);
      g.fillStyle = 'rgba(255,220,140,' + (0.25 + dawn * 0.6) + ')';
      g.beginPath();
      g.arc(1085, 300, 34, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(10,20,35,0.85)';
      g.beginPath();
      g.moveTo(1000, 340);
      g.lineTo(1050, 290);
      g.lineTo(1100, 330);
      g.lineTo(1150, 300);
      g.lineTo(1170, 340);
      g.lineTo(1170, 340);
      g.closePath();
      g.fill();
      g.restore();
      g.strokeStyle = '#3a2c12';
      g.lineWidth = 8;
      g.strokeRect(1000, 120, 170, 220);
      // The great clock face.
      var cx = 640;
      var cy = 300;
      var r = 165;
      g.fillStyle = rGrad(g, cx, cy, r + 26, 'rgba(245,238,218,0.16)', 'rgba(245,238,218,0)');
      g.beginPath();
      g.arc(cx, cy, r + 26, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f5eeda';
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#8a6d1d';
      g.lineWidth = 10;
      g.stroke();
      g.fillStyle = '#1a1206';
      for (var h = 0; h < 12; h++) {
        var a = (Math.PI * 2 * h) / 12;
        var inner = h % 3 === 0 ? r - 30 : r - 18;
        g.save();
        g.translate(cx, cy);
        g.rotate(a);
        g.fillRect(-3, -r + 8, 6, r - 8 - inner);
        g.restore();
      }
      // Roman numerals at quarters.
      g.font = 'bold 26px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('XII', cx, cy - r + 42);
      g.fillText('III', cx + r - 42, cy);
      g.fillText('VI', cx, cy + r - 42);
      g.fillText('IX', cx - r + 42, cy);
      g.textBaseline = 'alphabetic';
      // Hands: stopped at midnight until fixed, then ticking.
      var minuteAngle, hourAngle;
      if (f.fixed) {
        var elapsed = t - f.fixedAt;
        var totalMinutes = (elapsed * 0.5) % 60;
        minuteAngle = -Math.PI / 2 + (totalMinutes / 60) * Math.PI * 2;
        hourAngle = -Math.PI / 2 + ((totalMinutes / 720)) * Math.PI * 2;
      } else {
        minuteAngle = -Math.PI / 2;
        hourAngle = -Math.PI / 2;
      }
      g.strokeStyle = '#1a1206';
      g.lineCap = 'round';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(hourAngle) * r * 0.55, cy + Math.sin(hourAngle) * r * 0.55);
      g.stroke();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(minuteAngle) * r * 0.85, cy + Math.sin(minuteAngle) * r * 0.85);
      g.stroke();
      g.fillStyle = '#c9a227';
      g.beginPath();
      g.arc(cx, cy, 12, 0, Math.PI * 2);
      g.fill();
      // Pendulum below the face.
      var swing = f.fixed ? Math.sin(t * 2.2) * 0.5 : 0;
      g.save();
      g.translate(cx, 470);
      g.rotate(swing);
      g.strokeStyle = '#c9a227';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 130);
      g.stroke();
      g.fillStyle = vGrad(g, -34, 110, 68, 60, '#e8b64c', '#8a6d1d');
      g.beginPath();
      g.arc(0, 140, 34, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#5d4520';
      g.lineWidth = 3;
      g.stroke();
      g.restore();
      g.fillStyle = '#c9a227';
      g.beginPath();
      g.arc(cx, 470, 9, 0, Math.PI * 2);
      g.fill();
      // The open mechanism, left.
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(120, 380, 360, 240);
      g.strokeStyle = '#8a6d3b';
      g.lineWidth = 4;
      g.strokeRect(120, 380, 360, 240);
      var spin = f.fixed ? t * 0.9 : 0;
      drawGear(g, 220, 470, 52, 10, spin, f.oiled ? '#a8873a' : '#6b4a2a', '#2c2110');
      drawGear(g, 330, 540, 42, 8, -spin * 1.2 + 0.4, f.oiled ? '#a8873a' : '#6b4a2a', '#2c2110');
      // Missing gear slot.
      if (!f.gearInstalled) {
        g.save();
        g.setLineDash([8, 6]);
        g.strokeStyle = '#e8b64c';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(410, 450, 40, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = '#f5d76e';
        g.font = 'bold 14px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('GIGI HILANG', 410, 454);
        g.restore();
      } else {
        drawGear(g, 410, 450, 40, 8, -spin * 1.5, '#e8b64c', '#8a6d1d');
      }
      if (!f.oiled) {
        // Rust patches.
        g.fillStyle = 'rgba(139,69,19,0.75)';
        g.beginPath();
        g.arc(250, 500, 26, 0, Math.PI * 2);
        g.arc(350, 480, 18, 0, Math.PI * 2);
        g.arc(300, 560, 20, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#f5d76e';
        g.font = 'bold 13px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('BERKARAT', 300, 420);
      }
      g.fillStyle = '#f5eeda';
      g.font = 'bold 15px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('MEKANISME JAM BESAR', 300, 600);
      // The great lever, right.
      var leverPulled = f.fixed;
      g.save();
      g.translate(1120, 500);
      g.fillStyle = '#3a2c12';
      g.fillRect(-50, -10, 100, 130);
      g.strokeStyle = '#8a6d3b';
      g.lineWidth = 3;
      g.strokeRect(-50, -10, 100, 130);
      g.rotate(leverPulled ? 0.5 : -0.5);
      g.strokeStyle = '#c9a227';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -110);
      g.stroke();
      g.fillStyle = '#d97b29';
      g.beginPath();
      g.arc(0, -118, 16, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.fillStyle = '#f5eeda';
      g.font = 'bold 15px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('TUAS UTAMA', 1120, 640);
      // Stairs down, bottom left.
      g.fillStyle = '#3a2c12';
      for (var s2 = 0; s2 < 4; s2++) {
        g.fillRect(70, 600 - s2 * 8, 130 - s2 * 22, 12);
      }
      g.fillStyle = '#c9a227';
      g.font = 'bold 13px Georgia, serif';
      g.textAlign = 'left';
      g.fillText('▼ TURUN', 76, 660);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(0, 636, 1280, 84);
    },
    hotspots: [
      {
        id: 'mechanism', x: 120, y: 380, w: 360, h: 240, label: 'Mekanisme Jam Besar',
        visible: function () { return true; },
        onClick: function (G) { Rooms.tryMechanism(G); }
      },
      {
        id: 'lever', x: 1050, y: 360, w: 150, h: 270, label: 'Tuas Utama',
        visible: function () { return true; },
        onClick: function (G) { Rooms.tryLever(G); }
      },
      {
        id: 'clockFace', x: 475, y: 135, w: 330, h: 330, label: 'Muka Jam Besar',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          if (G.flags.fixed) {
            G.say('Wren', 'Jarumnya bergerak lagi. Jam Besar berdetak — kota akan bangun tepat waktu.');
          } else {
            G.say('Wren', 'Jarumnya berhenti tepat tengah malam. Mekanisme di kiri itu kuncinya.');
          }
        }
      },
      {
        id: 'pendulum', x: 600, y: 470, w: 80, h: 180, label: 'Pendulum',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          if (G.flags.fixed) {
            G.say('Wren', 'Pendulum berayun, dentang demi dentang. Irama kota kembali.');
          } else {
            G.say('Wren', 'Pendulum diam membisu. Tanpa gigi dan minyak, ia takkan bergerak.');
          }
        }
      },
      {
        id: 'towerWindow', x: 1000, y: 120, w: 170, h: 220, label: 'Jendela fajar',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          if (G.flags.fixed) {
            G.say('Wren', 'Fajar merekah di atas kota. Kita berhasil — sebelum matahari terbit.');
          } else {
            G.say('Wren', 'Langit timur mulai pucat. Fajar makin dekat — cepat, Wren!');
          }
        }
      },
      {
        id: 'stairsDown', x: 60, y: 540, w: 150, h: 110, label: 'Tangga turun',
        visible: function () { return true; },
        onClick: function (G) {
          AudioSys.click();
          G.gotoRoom('vault');
          G.say('Narasi', 'Kau menuruni tangga spiral kembali ke Ruang Brankas.');
        }
      }
    ]
  };

  // ---------- Puzzle logic shared by hotspots ----------

  var Rooms = {
    list: [workshop, vaultRoom, tower],
    drawOtto: drawOtto,

    byId: function (id) {
      for (var i = 0; i < this.list.length; i++) {
        if (this.list[i].id === id) return this.list[i];
      }
      return this.list[0];
    },

    // P1: the brass key opens the workshop vault door.
    tryVaultDoor: function (G) {
      var f = G.flags;
      if (f.vaultUnlocked) {
        AudioSys.click();
        G.gotoRoom('vault');
        G.say('Narasi', 'Pintu brankas terbuka. Di dalamnya, brankas bundar raksasa menunggu.');
        return;
      }
      var sel = Inventory.selected();
      if (sel === 'brassKey') {
        f.vaultUnlocked = true;
        Inventory.deselect();
        AudioSys.unlockDoor();
        G.say('Narasi', 'KLIK-KLAK! Kunci Kuningan memutar. Pintu brankas terbuka — klik lagi untuk masuk.');
      } else if (sel) {
        AudioSys.denied();
        var itemName = Inventory.defs[sel] ? Inventory.defs[sel].name : sel;
        G.say('Wren', itemName + ' tidak cocok di lubang kunci ini. Kunci kuninganlah yang dibutuhkan.');
      } else {
        AudioSys.denied();
        G.say('Wren', 'Pintu brankas terkunci rapat. Lubang kuncinya berbentuk jam kecil — butuh Kunci Kuningan.');
      }
    },

    // P3a/b: oil then gear on the tower mechanism.
    tryMechanism: function (G) {
      var f = G.flags;
      var sel = Inventory.selected();
      if (f.gearInstalled) {
        AudioSys.click();
        G.say('Wren', 'Mekanisme sudah lengkap. Sekarang tarik Tuas Utama di kanan!');
        return;
      }
      if (sel === 'oilCan') {
        if (f.oiled) {
          AudioSys.denied();
          G.say('Wren', 'Sudah cukup minyak. Sekarang pasang Roda Gigi Emasnya.');
          return;
        }
        f.oiled = true;
        Inventory.remove('oilCan');
        AudioSys.oilSweep();
        G.say('Narasi', 'Minyak meresap ke sela roda gigi. Karat mengelupas — mekanismenya bisa berputar lagi.');
        return;
      }
      if (sel === 'goldenGear') {
        if (!f.oiled) {
          AudioSys.denied();
          G.say('Wren', 'Rodanya tidak mau masuk — karat menahan porosnya. Minyaki dulu dengan Kaleng Minyak.');
          return;
        }
        f.gearInstalled = true;
        Inventory.remove('goldenGear');
        AudioSys.gearClunk();
        G.say('Narasi', 'KLAK! Roda Gigi Emas terpasang sempurna. Mekanisme lengkap — tarik tuasnya!');
        return;
      }
      if (sel) {
        AudioSys.denied();
        var itemName = Inventory.defs[sel] ? Inventory.defs[sel].name : sel;
        G.say('Wren', itemName + ' tidak berguna di sini. Mekanisme ini butuh minyak, lalu roda gigi.');
        return;
      }
      AudioSys.click();
      if (!f.oiled) {
        G.say('Wren', 'Mekanisme berkarat dan satu giginya hilang. Butuh Kaleng Minyak dulu, baru Roda Gigi Emas.');
      } else {
        G.say('Wren', 'Karatnya sudah lepas. Tinggal pasang Roda Gigi Emas di tempat yang kosong itu.');
      }
    },

    // P3c: the lever finishes the game once oil + gear are done.
    tryLever: function (G) {
      var f = G.flags;
      if (f.fixed) {
        AudioSys.click();
        G.say('Wren', 'Jam Besar sudah berdetak. Tugas selesai, Wren.');
        return;
      }
      if (!f.oiled || !f.gearInstalled) {
        AudioSys.denied();
        var missing = [];
        if (!f.oiled) missing.push('minyak');
        if (!f.gearInstalled) missing.push('roda gigi');
        G.say('Wren', 'Tuasnya berat dan terkunci. Mekanisme masih butuh ' + missing.join(' dan ') + '.');
        return;
      }
      f.fixed = true;
      f.fixedAt = G.time;
      AudioSys.success();
      AudioSys.victoryBells();
      G.say('Narasi', 'DENTANG! DENTANG! Jam Besar berdetak lagi — pendulum berayun, fajar merekah.');
      G.win();
    },

    ottoLine: ottoLine
  };

  window.Rooms = Rooms;
})();
