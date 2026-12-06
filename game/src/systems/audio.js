// The Clockmaker's Vault — sound system.
// All sound is synthesized live with the Web Audio API. No audio files,
// no network, no dependencies. The AudioContext is created lazily on the
// first user gesture (browser autoplay policy) and a mute toggle silences
// everything without destroying the context.
(function () {
  'use strict';

  var ctx = null;
  var muted = false;
  var masterGain = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(ctx.destination);
    } catch (e) {
      ctx = null;
      return false;
    }
    return true;
  }

  // One short oscillator note with a quick attack and exponential decay.
  function tone(freq, startAt, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + startAt;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.25, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  // A filtered noise burst, used for clunks, rumbles and the oil sweep.
  function noise(startAt, duration, filterFreq, volume, slideTo) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + startAt;
    var len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq || 800, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.3, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(t0);
  }

  var AudioSys = {
    // Call from the first pointer interaction so later sounds are allowed.
    unlock: function () { ensureContext(); },

    isMuted: function () { return muted; },

    toggleMute: function () {
      muted = !muted;
      if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
      return muted;
    },

    click: function () { if (ensureContext()) tone(880, 0, 0.07, 'triangle', 0.18); },

    hover: function () { if (ensureContext()) tone(1320, 0, 0.03, 'sine', 0.05); },

    pickup: function () {
      if (!ensureContext()) return;
      tone(660, 0, 0.12, 'sine', 0.25);
      tone(990, 0.09, 0.18, 'sine', 0.25);
    },

    unlockDoor: function () {
      if (!ensureContext()) return;
      noise(0, 0.18, 300, 0.5);
      tone(140, 0.05, 0.25, 'square', 0.15, 90);
      tone(520, 0.22, 0.08, 'triangle', 0.2);
    },

    dialTick: function () { if (ensureContext()) tone(1500, 0, 0.04, 'square', 0.12); },

    vaultOpen: function () {
      if (!ensureContext()) return;
      noise(0, 0.9, 500, 0.45, 120);
      tone(70, 0, 0.9, 'sine', 0.3, 45);
      tone(392, 0.55, 0.2, 'triangle', 0.18);
      tone(523, 0.7, 0.25, 'triangle', 0.18);
    },

    gearClunk: function () {
      if (!ensureContext()) return;
      noise(0, 0.12, 900, 0.4);
      tone(220, 0, 0.15, 'square', 0.18, 160);
      tone(330, 0.12, 0.2, 'triangle', 0.2);
    },

    oilSweep: function () {
      if (!ensureContext()) return;
      noise(0, 0.6, 2400, 0.22, 300);
      tone(500, 0, 0.5, 'sine', 0.12, 180);
    },

    denied: function () {
      if (!ensureContext()) return;
      tone(220, 0, 0.12, 'sawtooth', 0.12);
      tone(180, 0.12, 0.18, 'sawtooth', 0.12);
    },

    success: function () {
      if (!ensureContext()) return;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) tone(notes[i], i * 0.11, 0.22, 'triangle', 0.22);
    },

    // Four clock bells for the victory: C5, E5, G5, C6 with a long tail.
    victoryBells: function () {
      if (!ensureContext()) return;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], i * 0.45, 1.4, 'sine', 0.28);
        tone(notes[i] * 2.76, i * 0.45, 0.5, 'sine', 0.06);
      }
    },

    tickTock: function (high) {
      if (ensureContext()) tone(high ? 1200 : 900, 0, 0.05, 'square', 0.08);
    }
  };

  window.AudioSys = AudioSys;
})();
