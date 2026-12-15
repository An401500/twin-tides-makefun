'use strict';
/* Twin Tides — scene catalogue.
   Every harbour is a list of painted props on a 620x460 stage.
   The game picks seven props per round and quietly mutates them on
   the right-hand picture: one vanishes, one changes colour, one
   slides sideways, one grows or shrinks, one flips over.        */

const TT = (() => {
  const W = 620, H = 460;

  /* ---------- tiny canvas helpers ---------- */
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function tri(g, x1, y1, x2, y2, x3, y3) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath();
  }
  function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function fill(g, c) { g.fillStyle = c; g.fill(); }
  function ink(g, w) { g.strokeStyle = 'rgba(23,50,74,.55)'; g.lineWidth = w || 2; g.stroke(); }

  /* ---------- prop painters (drawn around origin, s = scale) ---------- */
  const P = {
    sun(g, it) {
      g.strokeStyle = '#f2b134'; g.lineWidth = 5; g.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.4;
        line(g, Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(a) * 48, Math.sin(a) * 48);
      }
      circ(g, 0, 0, 27); fill(g, it.c || '#ffd166'); ink(g, 2.5);
      circ(g, -9, -3, 3.4); fill(g, '#17324a');
      circ(g, 9, -3, 3.4); fill(g, '#17324a');
      g.beginPath(); g.arc(0, 3, 11, 0.25, Math.PI - 0.25);
      g.strokeStyle = '#17324a'; g.lineWidth = 3; g.stroke();
    },
    moon(g, it) {
      circ(g, 0, 0, 26); fill(g, it.c || '#f6ead2'); ink(g, 2.5);
      circ(g, 13, -7, 22); fill(g, it.c2 || '#2b3a67');
      circ(g, -12, 8, 4); fill(g, 'rgba(23,50,74,.18)');
      circ(g, -5, -12, 3); fill(g, 'rgba(23,50,74,.18)');
    },
    cloud(g, it) {
      g.fillStyle = it.c || '#ffffff';
      ell(g, -26, 6, 30, 15); g.fill();
      ell(g, 4, -4, 34, 21); g.fill();
      ell(g, 30, 7, 26, 13); g.fill();
      rr(g, -48, 2, 96, 16, 8); g.fill();
      g.strokeStyle = 'rgba(23,50,74,.22)'; g.lineWidth = 2;
      g.beginPath(); g.arc(4, -4, 34, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    },
    bird(g, it) {
      g.strokeStyle = it.c || '#33566e'; g.lineWidth = 3.4; g.lineCap = 'round';
      g.beginPath(); g.arc(-11, 0, 11, Math.PI * 1.15, Math.PI * 1.95); g.stroke();
      g.beginPath(); g.arc(11, 0, 11, Math.PI * 1.05, Math.PI * 1.85); g.stroke();
    },
    star(g, it) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); fill(g, it.c || '#ffe9a3'); ink(g, 1.6);
    },
    house(g, it) {
      const w = 92, h = 74;
      rr(g, -w / 2, -h / 2 + 14, w, h, 4); fill(g, it.c || '#f4e3c1'); ink(g, 2.5);
      tri(g, -w / 2 - 10, -h / 2 + 18, w / 2 + 10, -h / 2 + 18, 0, -h / 2 - 30);
      fill(g, it.c2 || '#c8553d'); ink(g, 2.5);
      rr(g, -13, 6, 26, 45, 8); fill(g, '#7a4a2b'); ink(g, 2);
      circ(g, 7, 29, 3); fill(g, '#f2b134');
      rr(g, -38, -14, 22, 22, 3); fill(g, '#bfe3ea'); ink(g, 2);
      line(g, -27, -14, -27, 8); line(g, -38, -3, -16, -3);
      rr(g, 17, -14, 22, 22, 3); fill(g, '#ffe9a3'); ink(g, 2);
      line(g, 28, -14, 28, 8); line(g, 17, -3, 39, -3);
      rr(g, 24, -h / 2 - 26, 14, 26, 2); fill(g, '#9a8c7a'); ink(g, 2);
    },
    lighthouse(g, it) {
      tri(g, -24, 78, 24, 78, 13, -62); fill(g, '#fdf6e9'); ink(g, 2.5);
      g.save(); g.beginPath();
      g.moveTo(-24, 78); g.lineTo(24, 78); g.lineTo(13, -62); g.lineTo(-13, -62);
      g.closePath(); g.clip();
      g.fillStyle = it.c || '#e4572e';
      g.fillRect(-26, 34, 52, 22); g.fillRect(-26, -16, 52, 22);
      g.restore();
      tri(g, -24, 78, 24, 78, 13, -62); ink(g, 2.5);
      rr(g, -16, -84, 32, 24, 4); fill(g, '#ffe9a3'); ink(g, 2.5);
      tri(g, -20, -84, 20, -84, 0, -104); fill(g, '#17324a'); ink(g, 2);
      rr(g, -8, 44, 16, 34, 7); fill(g, '#17324a');
      circ(g, 0, 8, 6); fill(g, '#bfe3ea'); ink(g, 2);
    },
    boat(g, it) {
      g.strokeStyle = '#7a4a2b'; g.lineWidth = 5; g.lineCap = 'round';
      line(g, 0, 6, 0, -74);
      tri(g, 4, -72, 4, -8, 46, -8); fill(g, it.c || '#fdf6e9'); ink(g, 2.5);
      tri(g, -4, -60, -4, -8, -36, -8); fill(g, it.c2 || '#f2b134'); ink(g, 2.5);
      g.beginPath();
      g.moveTo(-58, 6); g.lineTo(58, 6); g.lineTo(42, 34); g.lineTo(-40, 34);
      g.closePath(); fill(g, it.c3 || '#14707a'); ink(g, 2.5);
      g.fillStyle = '#fdf6e9'; g.fillRect(-58, 6, 116, 7);
      circ(g, -24, 21, 5); fill(g, '#ffe9a3'); ink(g, 1.8);
      circ(g, 0, 21, 5); fill(g, '#ffe9a3'); ink(g, 1.8);
      circ(g, 24, 21, 5); fill(g, '#ffe9a3'); ink(g, 1.8);
      tri(g, 0, -74, 0, -62, 18, -68); fill(g, '#e4572e');
    },
    tree(g, it) {
      rr(g, -6, 6, 12, 42, 5); fill(g, '#7a4a2b'); ink(g, 2);
      circ(g, 0, -26, 34); fill(g, it.c || '#4e9b47'); ink(g, 2.5);
      circ(g, -28, -4, 24); fill(g, it.c || '#4e9b47'); ink(g, 2.5);
      circ(g, 28, -4, 24); fill(g, it.c || '#4e9b47'); ink(g, 2.5);
      const fruit = it.c2 || '#e4572e';
      [[-18, -34], [14, -44], [26, -12], [-30, -8], [2, -18]].forEach(([x, y]) => {
        circ(g, x, y, 5.5); fill(g, fruit); ink(g, 1.6);
      });
    },
    pine(g, it) {
      rr(g, -5, 34, 10, 26, 4); fill(g, '#6b4226'); ink(g, 2);
      const c = it.c || '#2e6e4e';
      tri(g, -38, 40, 38, 40, 0, -6); fill(g, c); ink(g, 2.5);
      tri(g, -30, 8, 30, 8, 0, -38); fill(g, c); ink(g, 2.5);
      tri(g, -21, -24, 21, -24, 0, -66); fill(g, c); ink(g, 2.5);
      if (it.snow) {
        g.fillStyle = '#ffffff';
        tri(g, -21, -24, 21, -24, 0, -66); g.globalAlpha = .0; g.fill(); g.globalAlpha = 1;
        ell(g, 0, -58, 12, 6); g.fill();
        ell(g, -14, -30, 15, 6); g.fill();
        ell(g, 16, 2, 16, 6); g.fill();
      }
    },
    palm(g, it) {
      g.strokeStyle = '#8a5a33'; g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 52); g.quadraticCurveTo(6, 0, 20, -38); g.stroke();
      g.strokeStyle = it.c || '#3f9e4d'; g.lineWidth = 7;
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.08 + i * 0.17);
        g.beginPath(); g.moveTo(20, -38);
        g.quadraticCurveTo(20 + Math.cos(a) * 44, -38 - Math.sin(a) * 40,
          20 + Math.cos(a) * 66, -38 - Math.sin(a) * 40 + 30);
        g.stroke();
      }
      circ(g, 13, -30, 7); fill(g, '#7a4a2b'); ink(g, 1.8);
      circ(g, 27, -28, 7); fill(g, '#7a4a2b'); ink(g, 1.8);
    },
    lamp(g, it) {
      g.strokeStyle = '#33566e'; g.lineWidth = 6; g.lineCap = 'round';
      line(g, 0, 52, 0, -34);
      g.beginPath(); g.arc(14, -34, 14, Math.PI, Math.PI * 1.9); g.stroke();
      circ(g, 27, -24, 11); fill(g, it.c || '#ffe9a3'); ink(g, 2.5);
      tri(g, 14, -34, 40, -34, 27, -46); fill(g, '#33566e');
      rr(g, -11, 48, 22, 8, 3); fill(g, '#33566e');
    },
    lantern(g, it) {
      g.strokeStyle = 'rgba(23,50,74,.7)'; g.lineWidth = 2.5;
      line(g, 0, -34, 0, -18);
      ell(g, 0, 4, 19, 23); fill(g, it.c || '#e4572e'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.35)'; g.lineWidth = 2;
      [-11, 0, 11].forEach(x => {
        g.beginPath(); g.ellipse(0, 4, Math.abs(x) + 4, 23, 0, 0, Math.PI * 2); g.stroke();
      });
      rr(g, -9, -22, 18, 7, 2); fill(g, '#f2b134'); ink(g, 1.8);
      g.strokeStyle = '#f2b134'; g.lineWidth = 3;
      line(g, 0, 27, 0, 40);
    },
    crate(g, it) {
      rr(g, -26, -26, 52, 52, 4); fill(g, it.c || '#c98f4e'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.5)'; g.lineWidth = 3;
      line(g, -26, -26, 26, 26); line(g, 26, -26, -26, 26);
      rr(g, -26, -26, 52, 52, 4); ink(g, 2.5);
    },
    barrel(g, it) {
      g.beginPath();
      g.moveTo(-20, -30); g.quadraticCurveTo(-27, 0, -20, 30);
      g.lineTo(20, 30); g.quadraticCurveTo(27, 0, 20, -30);
      g.closePath(); fill(g, it.c || '#a9713d'); ink(g, 2.5);
      ell(g, 0, -30, 20, 6); fill(g, '#c98f4e'); ink(g, 2);
      g.strokeStyle = '#5d3d1e'; g.lineWidth = 4;
      line(g, -24, -12, 24, -12); line(g, -24, 14, 24, 14);
    },
    flag(g, it) {
      g.strokeStyle = '#7a4a2b'; g.lineWidth = 5; g.lineCap = 'round';
      line(g, 0, 48, 0, -48);
      g.beginPath();
      g.moveTo(0, -48);
      g.quadraticCurveTo(22, -42, 44, -46);
      g.quadraticCurveTo(22, -34, 0, -28);
      g.closePath(); fill(g, it.c || '#e4572e'); ink(g, 2.5);
      circ(g, 0, -50, 5); fill(g, '#f2b134'); ink(g, 1.8);
    },
    stall(g, it) {
      rr(g, -52, -6, 104, 52, 4); fill(g, it.c2 || '#8a5a33'); ink(g, 2.5);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#fdf6e9' : (it.c || '#e4572e');
        g.beginPath();
        g.moveTo(-58 + i * 19.4, -34); g.lineTo(-38.6 + i * 19.4, -34);
        g.lineTo(-34 + i * 19.4, -8); g.lineTo(-62 + i * 19.4, -8);
        g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(23,50,74,.55)'; g.lineWidth = 2.5;
      line(g, -62, -8, 62, -8);
      const goods = ['#f2b134', '#e4572e', '#4e9b47', '#c8553d', '#ffd166', '#7fb069'];
      for (let i = 0; i < 6; i++) {
        circ(g, -40 + i * 16, 8, 8); fill(g, goods[i]); ink(g, 1.8);
        circ(g, -32 + i * 16, 24, 8); fill(g, goods[(i + 3) % 6]); ink(g, 1.8);
      }
    },
    pot(g, it) {
      tri(g, -22, -6, 22, -6, 15, 34); fill(g, it.c || '#c8553d'); ink(g, 2.5);
      rr(g, -25, -16, 50, 13, 4); fill(g, it.c || '#c8553d'); ink(g, 2.5);
      g.strokeStyle = '#3f7d3a'; g.lineWidth = 4; g.lineCap = 'round';
      [[-14, -44], [0, -54], [14, -44]].forEach(([x, y]) => {
        g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(x / 2, -30, x, y); g.stroke();
        ell(g, x, y, 9, 6); fill(g, it.c2 || '#4e9b47'); ink(g, 1.8);
      });
      circ(g, 0, -56, 7); fill(g, '#f2b134'); ink(g, 1.8);
    },
    cactus(g, it) {
      const c = it.c || '#3f8e5a';
      rr(g, -13, -52, 26, 104, 13); fill(g, c); ink(g, 2.5);
      rr(g, -36, -26, 15, 40, 7); fill(g, c); ink(g, 2.5);
      rr(g, -36, 2, 26, 13, 6); fill(g, c);
      rr(g, 21, -40, 15, 44, 7); fill(g, c); ink(g, 2.5);
      rr(g, 10, -10, 26, 13, 6); fill(g, c);
      circ(g, 0, -56, 8); fill(g, it.c2 || '#ef6f9c'); ink(g, 2);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.4;
      line(g, -5, -40, -5, 40); line(g, 5, -40, 5, 40);
    },
    tent(g, it) {
      tri(g, -56, 40, 56, 40, 0, -44); fill(g, it.c || '#e8a13c'); ink(g, 2.5);
      tri(g, -19, 40, 19, 40, 0, -12); fill(g, '#5d3d1e'); ink(g, 2);
      tri(g, 0, -44, 0, -58, 20, -51); fill(g, it.c2 || '#e4572e'); ink(g, 1.8);
      g.strokeStyle = 'rgba(23,50,74,.4)'; g.lineWidth = 2.5;
      line(g, 0, -44, -56, 40); line(g, 0, -44, 56, 40);
    },
    rock(g, it) {
      g.beginPath();
      g.moveTo(-40, 26); g.lineTo(-26, -12); g.lineTo(-4, -30);
      g.lineTo(24, -18); g.lineTo(40, 26); g.closePath();
      fill(g, it.c || '#9aa5ad'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.35)'; g.lineWidth = 2.5;
      line(g, -4, -30, -2, 26); line(g, -26, -12, -2, 4);
    },
    fence(g, it) {
      g.fillStyle = it.c || '#a9713d';
      for (let i = 0; i < 5; i++) {
        const x = -52 + i * 26;
        rr(g, x - 6, -26, 12, 56, 3); g.fill(); ink(g, 2);
        tri(g, x - 6, -26, x + 6, -26, x, -36); g.fill(); ink(g, 2);
      }
      g.fillRect(-58, -14, 116, 8); g.fillRect(-58, 12, 116, 8);
    },
    sign(g, it) {
      rr(g, -4, -6, 8, 52, 3); fill(g, '#7a4a2b'); ink(g, 2);
      rr(g, -40, -38, 80, 36, 6); fill(g, it.c || '#14707a'); ink(g, 2.5);
      g.fillStyle = '#fdf6e9';
      g.font = 'bold 17px Trebuchet MS, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(it.word || 'PIER 9', 0, -19);
    },
    snowman(g, it) {
      circ(g, 0, 26, 30); fill(g, '#ffffff'); ink(g, 2.5);
      circ(g, 0, -16, 21); fill(g, '#ffffff'); ink(g, 2.5);
      tri(g, 2, -14, 30, -9, 2, -6); fill(g, '#e4572e'); ink(g, 1.8);
      circ(g, -7, -22, 3); fill(g, '#17324a');
      circ(g, 7, -22, 3); fill(g, '#17324a');
      rr(g, -24, -2, 48, 11, 5); fill(g, it.c || '#c8553d'); ink(g, 2);
      rr(g, 12, 6, 12, 26, 5); fill(g, it.c || '#c8553d'); ink(g, 2);
      circ(g, 0, 20, 3.4); fill(g, '#17324a');
      circ(g, 0, 34, 3.4); fill(g, '#17324a');
      g.strokeStyle = '#7a4a2b'; g.lineWidth = 4; g.lineCap = 'round';
      line(g, -24, 14, -50, -8); line(g, 24, 14, 48, -2);
    },
    cat(g, it) {
      const c = it.c || '#3a3f4a';
      ell(g, 0, 16, 24, 17); fill(g, c); ink(g, 2.2);
      circ(g, -20, -2, 15); fill(g, c); ink(g, 2.2);
      tri(g, -32, -12, -26, -26, -18, -14); fill(g, c); ink(g, 2);
      tri(g, -16, -15, -8, -27, -4, -12); fill(g, c); ink(g, 2);
      g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(22, 20); g.quadraticCurveTo(44, 12, 40, -16); g.stroke();
      circ(g, -25, -4, 2.6); fill(g, '#ffe9a3');
      circ(g, -14, -4, 2.6); fill(g, '#ffe9a3');
      rr(g, -14, 26, 9, 12, 4); fill(g, c);
      rr(g, 6, 26, 9, 12, 4); fill(g, c);
    },
    buoy(g, it) {
      tri(g, -20, 22, 20, 22, 9, -26); fill(g, it.c || '#e4572e'); ink(g, 2.5);
      g.fillStyle = '#fdf6e9'; g.fillRect(-15, -2, 30, 10);
      circ(g, 0, -34, 8); fill(g, '#f2b134'); ink(g, 2);
      ell(g, 0, 26, 30, 7); fill(g, 'rgba(255,255,255,.5)');
    },
    anchor(g, it) {
      g.strokeStyle = it.c || '#33566e'; g.lineWidth = 7; g.lineCap = 'round';
      circ(g, 0, -34, 10); g.stroke();
      line(g, 0, -24, 0, 34);
      line(g, -22, -12, 22, -12);
      g.beginPath(); g.arc(0, 6, 32, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      tri(g, -34, 12, -20, 26, -38, 30); fill(g, it.c || '#33566e');
      tri(g, 34, 12, 20, 26, 38, 30); fill(g, it.c || '#33566e');
    },
    mushroom(g, it) {
      rr(g, -9, -2, 18, 34, 7); fill(g, '#f4e3c1'); ink(g, 2.2);
      g.beginPath(); g.arc(0, 0, 34, Math.PI, 0); g.closePath();
      fill(g, it.c || '#c8553d'); ink(g, 2.5);
      circ(g, -16, -16, 6); fill(g, '#fdf6e9');
      circ(g, 8, -24, 7); fill(g, '#fdf6e9');
      circ(g, 20, -10, 5); fill(g, '#fdf6e9');
    },
    flower(g, it) {
      g.strokeStyle = '#3f7d3a'; g.lineWidth = 4; g.lineCap = 'round';
      line(g, 0, 34, 0, -6);
      ell(g, -10, 16, 10, 5); fill(g, '#4e9b47'); ink(g, 1.6);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ell(g, Math.cos(a) * 13, -16 + Math.sin(a) * 13, 10, 10);
        fill(g, it.c || '#ef6f9c'); ink(g, 1.8);
      }
      circ(g, 0, -16, 8); fill(g, '#f2b134'); ink(g, 1.8);
    },
    grass(g, it) {
      g.strokeStyle = it.c || '#4e9b47'; g.lineWidth = 4; g.lineCap = 'round';
      [[-16, -22], [-6, -32], [4, -26], [14, -34], [22, -20]].forEach(([x, y]) => {
        g.beginPath(); g.moveTo(x * 0.5, 16);
        g.quadraticCurveTo(x * 0.8, 0, x, y); g.stroke();
      });
    },
    cart(g, it) {
      rr(g, -46, -26, 92, 40, 5); fill(g, it.c || '#8a5a33'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.45)'; g.lineWidth = 3;
      line(g, -46, -6, 46, -6); line(g, -16, -26, -16, 14); line(g, 16, -26, 16, 14);
      circ(g, -28, 26, 15); fill(g, '#5d3d1e'); ink(g, 2.5);
      circ(g, 28, 26, 15); fill(g, '#5d3d1e'); ink(g, 2.5);
      circ(g, -28, 26, 5); fill(g, '#f2b134');
      circ(g, 28, 26, 5); fill(g, '#f2b134');
      circ(g, -22, -34, 13); fill(g, '#e8a13c'); ink(g, 2);
      circ(g, 4, -40, 15); fill(g, '#f2b134'); ink(g, 2);
      circ(g, 28, -32, 12); fill(g, '#c8553d'); ink(g, 2);
    },
    well(g, it) {
      rr(g, -34, 2, 68, 42, 5); fill(g, '#9aa5ad'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.4)'; g.lineWidth = 2.5;
      line(g, -34, 16, 34, 16); line(g, -34, 30, 34, 30);
      line(g, -12, 2, -12, 44); line(g, 14, 2, 14, 44);
      g.strokeStyle = '#7a4a2b'; g.lineWidth = 6; g.lineCap = 'round';
      line(g, -30, 4, -30, -44); line(g, 30, 4, 30, -44);
      tri(g, -44, -42, 44, -42, 0, -72); fill(g, it.c || '#c8553d'); ink(g, 2.5);
      g.strokeStyle = '#33566e'; g.lineWidth = 3;
      line(g, 0, -44, 0, -16);
      rr(g, -11, -16, 22, 18, 3); fill(g, '#a9713d'); ink(g, 2);
    },
    bunting(g, it) {
      g.strokeStyle = 'rgba(23,50,74,.65)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-70, -16);
      g.quadraticCurveTo(0, 16, 70, -16); g.stroke();
      const cols = [it.c || '#e4572e', '#f2b134', '#14707a', '#ef6f9c', '#4e9b47', '#f2b134', '#e4572e'];
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7;
        const x = -70 + 140 * t;
        const y = -16 + 32 * (2 * t * (1 - t)) * 1.0 + 4 * t * (1 - t) * 8;
        tri(g, x - 10, y - 2, x + 10, y - 2, x, y + 20);
        fill(g, cols[i]); ink(g, 1.8);
      }
    },
    kite(g, it) {
      tri(g, 0, -40, 30, 0, 0, 44); fill(g, it.c || '#ef6f9c'); ink(g, 2.5);
      tri(g, 0, -40, -30, 0, 0, 44); fill(g, it.c2 || '#f2b134'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.6)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(0, 44);
      g.quadraticCurveTo(-16, 66, 4, 84); g.stroke();
      tri(g, -8, 60, 4, 56, -2, 68); fill(g, '#14707a');
      tri(g, -4, 78, 8, 74, 2, 86); fill(g, '#e4572e');
    },
    shell(g, it) {
      g.beginPath(); g.arc(0, 14, 30, Math.PI, 0); g.closePath();
      fill(g, it.c || '#f6c6a5'); ink(g, 2.5);
      g.strokeStyle = 'rgba(23,50,74,.4)'; g.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) line(g, 0, 14, i * 13, -12 + Math.abs(i) * 5);
      ell(g, 0, 16, 32, 7); fill(g, '#e8a13c'); ink(g, 2);
    },
  };

  function paint(g, it) {
    g.save();
    g.translate(it.x, it.y);
    if (it.flip) g.scale(-1, 1);
    const s = it.s || 1;
    g.scale(s, s);
    (P[it.k] || P.rock)(g, it);
    g.restore();
  }

  /* ---------- the five harbours ---------- */
  const SCENES = [
    {
      name: 'Dawn Fisherfolk', sub: ' — first light over the little harbour.',
      sky: ['#a8d8e8', '#fdeecb'], far: '#8fc3cf', ground: '#2e7d8c', groundY: 330,
      items: [
        { k: 'sun', x: 96, y: 84, s: 1.05 },
        { k: 'cloud', x: 300, y: 62, s: 1 },
        { k: 'cloud', x: 492, y: 96, s: 0.8, c: '#fff6e6' },
        { k: 'bird', x: 206, y: 118, s: 0.9 },
        { k: 'bird', x: 420, y: 54, s: 0.7, c: '#4a7a94' },
        { k: 'lighthouse', x: 552, y: 238, s: 1 },
        { k: 'house', x: 128, y: 262, s: 1.05, c: '#f4e3c1', c2: '#c8553d' },
        { k: 'house', x: 268, y: 272, s: 0.88, c: '#f9e8d8', c2: '#14707a' },
        { k: 'house', x: 404, y: 258, s: 0.95, c: '#fdeecb', c2: '#e4572e' },
        { k: 'tree', x: 44, y: 282, s: 0.95 },
        { k: 'tree', x: 486, y: 286, s: 0.8, c: '#3f8e4d', c2: '#f2b134' },
        { k: 'lamp', x: 196, y: 292, s: 0.9 },
        { k: 'flag', x: 340, y: 236, s: 0.95, c: '#14707a' },
        { k: 'sign', x: 64, y: 356, s: 0.95, word: 'PIER 9' },
        { k: 'crate', x: 150, y: 360, s: 0.95 },
        { k: 'crate', x: 196, y: 372, s: 0.75, c: '#b57f42' },
        { k: 'barrel', x: 258, y: 362, s: 0.95 },
        { k: 'barrel', x: 296, y: 374, s: 0.8, c: '#8a5a33' },
        { k: 'boat', x: 150, y: 416, s: 0.95 },
        { k: 'boat', x: 392, y: 424, s: 0.8, c: '#ffe9a3', c2: '#e4572e', c3: '#c8553d' },
        { k: 'buoy', x: 516, y: 404, s: 0.95 },
        { k: 'buoy', x: 288, y: 430, s: 0.7, c: '#f2b134' },
        { k: 'anchor', x: 472, y: 356, s: 0.85 },
        { k: 'cat', x: 356, y: 352, s: 0.9 },
        { k: 'shell', x: 96, y: 428, s: 0.8 },
        { k: 'bunting', x: 310, y: 168, s: 1.15 },
        { k: 'kite', x: 452, y: 150, s: 0.85 },
        { k: 'grass', x: 36, y: 330, s: 0.9 },
        { k: 'grass', x: 330, y: 322, s: 0.8 },
        { k: 'flower', x: 226, y: 326, s: 0.85 },
        { k: 'flower', x: 448, y: 330, s: 0.75, c: '#f2b134' },
        { k: 'pot', x: 420, y: 348, s: 0.85 },
      ],
    },
    {
      name: 'Lantern Night Market', sub: ' — the stalls glow after dark.',
      sky: ['#232c52', '#4a3a6b'], far: '#372e57', ground: '#5d4a72', groundY: 348,
      items: [
        { k: 'moon', x: 86, y: 80, s: 1.05, c2: '#2b3a67' },
        { k: 'star', x: 210, y: 56, s: 0.9 },
        { k: 'star', x: 330, y: 96, s: 0.7, c: '#ffd166' },
        { k: 'star', x: 470, y: 52, s: 1 },
        { k: 'star', x: 556, y: 122, s: 0.75 },
        { k: 'cloud', x: 300, y: 140, s: 0.85, c: '#3d4470' },
        { k: 'house', x: 96, y: 262, s: 0.95, c: '#e8d8c8', c2: '#7a3b4f' },
        { k: 'house', x: 522, y: 258, s: 0.92, c: '#f0dfc9', c2: '#33566e' },
        { k: 'stall', x: 222, y: 292, s: 1.1, c: '#e4572e' },
        { k: 'stall', x: 402, y: 292, s: 1.1, c: '#14707a' },
        { k: 'lantern', x: 140, y: 168, s: 1, c: '#e4572e' },
        { k: 'lantern', x: 252, y: 146, s: 0.9, c: '#f2b134' },
        { k: 'lantern', x: 362, y: 168, s: 1, c: '#ef6f9c' },
        { k: 'lantern', x: 472, y: 146, s: 0.9, c: '#7fb069' },
        { k: 'bunting', x: 310, y: 196, s: 1.5, c: '#f2b134' },
        { k: 'lamp', x: 52, y: 330, s: 0.95, c: '#ffd166' },
        { k: 'lamp', x: 566, y: 330, s: 0.95, c: '#ffd166' },
        { k: 'crate', x: 128, y: 386, s: 0.9 },
        { k: 'barrel', x: 186, y: 392, s: 0.9 },
        { k: 'cart', x: 316, y: 398, s: 0.95 },
        { k: 'pot', x: 440, y: 388, s: 0.9, c: '#14707a' },
        { k: 'cat', x: 506, y: 398, s: 0.9, c: '#e8e2d4' },
        { k: 'sign', x: 316, y: 226, s: 0.9, c: '#c8553d', word: 'NOODLES' },
        { k: 'tree', x: 170, y: 238, s: 0.75, c: '#2e5e46', c2: '#ffd166' },
        { k: 'tree', x: 458, y: 232, s: 0.7, c: '#2e5e46', c2: '#ef6f9c' },
        { k: 'mushroom', x: 84, y: 424, s: 0.8, c: '#7a5fa0' },
        { k: 'flower', x: 248, y: 432, s: 0.8, c: '#ffd166' },
        { k: 'grass', x: 548, y: 430, s: 0.85, c: '#3f7d5a' },
        { k: 'kite', x: 150, y: 96, s: 0.7, c: '#f2b134', c2: '#e4572e' },
      ],
    },
    {
      name: 'The Glasshouse', sub: ' — warm glass, sleepy bees.',
      sky: ['#cdeac0', '#f6f3d8'], far: '#a9d69a', ground: '#7a5a3a', groundY: 372,
      items: [
        { k: 'sun', x: 540, y: 76, s: 0.95 },
        { k: 'cloud', x: 140, y: 66, s: 0.9 },
        { k: 'bird', x: 330, y: 84, s: 0.85, c: '#5a7d4a' },
        { k: 'tree', x: 84, y: 250, s: 1.2 },
        { k: 'tree', x: 540, y: 256, s: 1.05, c: '#3f8e4d', c2: '#f2b134' },
        { k: 'pine', x: 196, y: 262, s: 0.95 },
        { k: 'pine', x: 428, y: 268, s: 0.85, c: '#357a52' },
        { k: 'fence', x: 310, y: 318, s: 1.5 },
        { k: 'pot', x: 110, y: 368, s: 1.05 },
        { k: 'pot', x: 196, y: 392, s: 0.9, c: '#14707a', c2: '#7fb069' },
        { k: 'pot', x: 430, y: 392, s: 0.9, c: '#e8a13c' },
        { k: 'pot', x: 514, y: 364, s: 1.05, c: '#7a5fa0', c2: '#4e9b47' },
        { k: 'flower', x: 262, y: 372, s: 1 },
        { k: 'flower', x: 322, y: 398, s: 0.9, c: '#f2b134' },
        { k: 'flower', x: 378, y: 368, s: 0.95, c: '#c8553d' },
        { k: 'mushroom', x: 150, y: 428, s: 0.9 },
        { k: 'mushroom', x: 472, y: 430, s: 0.75, c: '#e8a13c' },
        { k: 'well', x: 310, y: 252, s: 0.95 },
        { k: 'cat', x: 386, y: 424, s: 0.9, c: '#e8a13c' },
        { k: 'crate', x: 64, y: 420, s: 0.85 },
        { k: 'barrel', x: 566, y: 416, s: 0.85 },
        { k: 'grass', x: 226, y: 430, s: 1 },
        { k: 'grass', x: 530, y: 330, s: 0.9 },
        { k: 'grass', x: 96, y: 330, s: 0.9 },
        { k: 'bunting', x: 310, y: 130, s: 1.35, c: '#4e9b47' },
        { k: 'lantern', x: 226, y: 176, s: 0.85, c: '#f2b134' },
        { k: 'lantern', x: 398, y: 176, s: 0.85, c: '#ef6f9c' },
        { k: 'sign', x: 310, y: 352, s: 0.85, c: '#3f7d3a', word: 'HERBS' },
        { k: 'kite', x: 440, y: 120, s: 0.8 },
      ],
    },
    {
      name: 'Snowline Cabin', sub: ' — woodsmoke and quiet pines.',
      sky: ['#b8d4ea', '#eef4fa'], far: '#d7e6f2', ground: '#f4f8fc', groundY: 344,
      items: [
        { k: 'sun', x: 84, y: 78, s: 0.9, c: '#ffe3a3' },
        { k: 'cloud', x: 280, y: 64, s: 0.95 },
        { k: 'cloud', x: 500, y: 104, s: 0.8 },
        { k: 'bird', x: 400, y: 62, s: 0.8, c: '#5a7d94' },
        { k: 'house', x: 310, y: 268, s: 1.25, c: '#a9713d', c2: '#7a3b2e' },
        { k: 'pine', x: 84, y: 272, s: 1.15, snow: true },
        { k: 'pine', x: 164, y: 300, s: 0.9, snow: true, c: '#357a52' },
        { k: 'pine', x: 470, y: 292, s: 1, snow: true },
        { k: 'pine', x: 552, y: 262, s: 1.2, snow: true, c: '#2e6e4e' },
        { k: 'snowman', x: 150, y: 388, s: 1 },
        { k: 'snowman', x: 492, y: 402, s: 0.8, c: '#14707a' },
        { k: 'lamp', x: 228, y: 366, s: 0.95 },
        { k: 'lamp', x: 404, y: 366, s: 0.95 },
        { k: 'fence', x: 310, y: 352, s: 1.3, c: '#8a5a33' },
        { k: 'crate', x: 250, y: 420, s: 0.85 },
        { k: 'barrel', x: 382, y: 424, s: 0.85 },
        { k: 'cat', x: 318, y: 428, s: 0.85, c: '#e8e2d4' },
        { k: 'rock', x: 64, y: 424, s: 0.9, c: '#b8c4cc' },
        { k: 'rock', x: 566, y: 428, s: 0.8, c: '#aebbc4' },
        { k: 'flag', x: 310, y: 168, s: 0.9, c: '#c8553d' },
        { k: 'sign', x: 196, y: 424, s: 0.85, c: '#33566e', word: 'SKI →' },
        { k: 'bunting', x: 310, y: 196, s: 1.2, c: '#14707a' },
        { k: 'lantern', x: 120, y: 180, s: 0.85, c: '#f2b134' },
        { k: 'lantern', x: 506, y: 186, s: 0.85, c: '#e4572e' },
        { k: 'star', x: 452, y: 56, s: 0.7, c: '#ffffff' },
        { k: 'grass', x: 440, y: 344, s: 0.8, c: '#8fb8a8' },
      ],
    },
    {
      name: 'Dune Caravanserai', sub: ' — shade, water, and one last hill.',
      sky: ['#f7c873', '#fdeecb'], far: '#eebd7e', ground: '#e8b96a', groundY: 336,
      items: [
        { k: 'sun', x: 520, y: 82, s: 1.15, c: '#ffb347' },
        { k: 'cloud', x: 160, y: 70, s: 0.9, c: '#fff3da' },
        { k: 'bird', x: 320, y: 96, s: 0.85, c: '#8a5a33' },
        { k: 'tent', x: 150, y: 296, s: 1.15 },
        { k: 'tent', x: 330, y: 310, s: 0.95, c: '#c8553d', c2: '#f2b134' },
        { k: 'tent', x: 492, y: 296, s: 1.05, c: '#14707a', c2: '#e4572e' },
        { k: 'palm', x: 64, y: 300, s: 1.05 },
        { k: 'palm', x: 566, y: 310, s: 0.9 },
        { k: 'cactus', x: 238, y: 330, s: 0.95 },
        { k: 'cactus', x: 430, y: 338, s: 0.8, c: '#357a52', c2: '#f2b134' },
        { k: 'well', x: 310, y: 392, s: 0.9, c: '#a9713d' },
        { k: 'cart', x: 128, y: 404, s: 0.95, c: '#7a4a2b' },
        { k: 'crate', x: 468, y: 402, s: 0.9 },
        { k: 'barrel', x: 524, y: 410, s: 0.85 },
        { k: 'cat', x: 216, y: 420, s: 0.85, c: '#e8c39a' },
        { k: 'rock', x: 392, y: 428, s: 0.85, c: '#c9a06a' },
        { k: 'flag', x: 150, y: 216, s: 0.9, c: '#e4572e' },
        { k: 'flag', x: 492, y: 220, s: 0.85, c: '#f2b134' },
        { k: 'sign', x: 310, y: 268, s: 0.9, c: '#8a5a33', word: 'OASIS' },
        { k: 'lantern', x: 248, y: 210, s: 0.85, c: '#f2b134' },
        { k: 'lantern', x: 386, y: 210, s: 0.85, c: '#e4572e' },
        { k: 'bunting', x: 310, y: 168, s: 1.3 },
        { k: 'grass', x: 90, y: 356, s: 0.85, c: '#a8a04e' },
        { k: 'grass', x: 540, y: 362, s: 0.85, c: '#a8a04e' },
        { k: 'shell', x: 272, y: 438, s: 0.75 },
        { k: 'kite', x: 412, y: 128, s: 0.85, c: '#14707a', c2: '#e4572e' },
      ],
    },
  ];

  /* backdrop: sky gradient, far hills, ground, scene flavour */
  function backdrop(g, scene, idx) {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, scene.sky[0]);
    grad.addColorStop(1, scene.sky[1]);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    g.fillStyle = scene.far;
    g.beginPath();
    g.moveTo(0, scene.groundY);
    g.quadraticCurveTo(120, scene.groundY - 86, 270, scene.groundY - 34);
    g.quadraticCurveTo(420, scene.groundY - 96, 620, scene.groundY - 40);
    g.lineTo(620, scene.groundY);
    g.closePath(); g.fill();
    g.fillStyle = scene.ground;
    g.fillRect(0, scene.groundY, W, H - scene.groundY);
    if (idx === 0) { /* harbour water sparkle */
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const x = (i * 97) % 600 + 10, y = scene.groundY + 18 + ((i * 53) % 96);
        line(g, x, y, x + 22, y);
      }
      g.fillStyle = '#c9a86a';
      g.fillRect(0, scene.groundY - 14, W, 16);
      g.strokeStyle = 'rgba(23,50,74,.35)'; g.lineWidth = 2;
      for (let x = 24; x < W; x += 48) line(g, x, scene.groundY - 14, x, scene.groundY + 2);
    }
    if (idx === 1) { /* market cobbles */
      g.fillStyle = 'rgba(255,233,163,.16)';
      for (let i = 0; i < 30; i++) {
        ell(g, (i * 83) % 610 + 8, scene.groundY + 16 + ((i * 41) % 92), 17, 6); g.fill();
      }
    }
    if (idx === 2) { /* glasshouse ribs */
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5;
      for (let i = 0; i <= 4; i++) {
        g.beginPath();
        g.moveTo(i * 155, H);
        g.quadraticCurveTo(i * 155 + 30, 120, 310, -30);
        g.stroke();
      }
      g.fillStyle = '#8a6a44';
      g.fillRect(0, scene.groundY, W, 12);
    }
    if (idx === 3) { /* snow drifts */
      g.fillStyle = 'rgba(184,212,234,.5)';
      for (let i = 0; i < 12; i++) {
        ell(g, (i * 113) % 620, scene.groundY + 22 + ((i * 37) % 84), 44, 9); g.fill();
      }
    }
    if (idx === 4) { /* dune ridges */
      g.strokeStyle = 'rgba(160,105,40,.45)'; g.lineWidth = 3.5; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const y = scene.groundY + 20 + i * 13;
        g.beginPath(); g.moveTo((i * 67) % 300, y);
        g.quadraticCurveTo((i * 67) % 300 + 90, y - 12, (i * 67) % 300 + 190, y);
        g.stroke();
      }
    }
  }

  return { W, H, SCENES, paint, backdrop };
})();
