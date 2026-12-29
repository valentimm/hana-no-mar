/* Chiptune procedural via Web Audio API. */
(function (global) {
  function createAudio() {
    let ctx = null;
    let master = null;
    let musicGain = null;
    let sfxGain = null;
    let muted = false;
    let musicTimer = null;
    let step = 0;
    let started = false;

    const melody = [
      392, 440, 494, 523, 494, 440, 392, 330,
      349, 392, 440, 392, 349, 330, 294, 330,
      392, 494, 587, 523, 494, 440, 392, 440,
      349, 330, 294, 330, 349, 392, 330, 294,
    ];
    const bass = [
      98, 98, 110, 110, 123, 123, 98, 98,
      87, 87, 98, 98, 110, 110, 82, 82,
    ];

    function ensure() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.gain.value = 0.12;
      sfxGain.gain.value = 0.22;
      master.gain.value = muted ? 0 : 1;
      musicGain.connect(master);
      sfxGain.connect(master);
      master.connect(ctx.destination);
    }

    function tone(freq, dur, type, gainNode, when, vol) {
      if (!ctx) return;
      const t = when || ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(gainNode || sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    function noise(dur, vol) {
      if (!ctx) return;
      const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      const f = ctx.createBiquadFilter();
      src.buffer = buffer;
      f.type = "lowpass";
      f.frequency.value = 900;
      g.gain.value = vol || 0.08;
      src.connect(f);
      f.connect(g);
      g.connect(sfxGain);
      src.start();
    }

    function tickMusic() {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const note = melody[step % melody.length];
      tone(note, 0.18, "square", musicGain, t, 0.18);
      if (step % 2 === 0) tone(bass[(step / 2) % bass.length], 0.28, "triangle", musicGain, t, 0.22);
      if (step % 4 === 0) tone(note * 2, 0.08, "square", musicGain, t, 0.05);
      step++;
    }

    return {
      unlock() {
        ensure();
        if (ctx.state === "suspended") ctx.resume();
        if (!started) {
          started = true;
          musicTimer = setInterval(tickMusic, 220);
        }
      },
      setMuted(v) {
        muted = !!v;
        if (master) master.gain.value = muted ? 0 : 1;
      },
      isMuted() { return muted; },
      toggle() {
        this.setMuted(!muted);
        return muted;
      },
      bark() {
        ensure();
        tone(520, 0.08, "square", sfxGain, ctx.currentTime, 0.25);
        tone(340, 0.12, "square", sfxGain, ctx.currentTime + 0.07, 0.22);
      },
      step() { ensure(); noise(0.05, 0.05); },
      dig() { ensure(); noise(0.12, 0.12); tone(180, 0.08, "triangle", sfxGain, ctx.currentTime, 0.15); },
      coin() {
        ensure();
        tone(880, 0.08, "square", sfxGain, ctx.currentTime, 0.18);
        tone(1320, 0.12, "square", sfxGain, ctx.currentTime + 0.07, 0.16);
      },
      treasure() {
        ensure();
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "square", sfxGain, ctx.currentTime + i * 0.09, 0.18));
      },
      buy() {
        ensure();
        tone(660, 0.1, "triangle", sfxGain, ctx.currentTime, 0.2);
        tone(880, 0.14, "triangle", sfxGain, ctx.currentTime + 0.08, 0.18);
      },
      wave() { ensure(); noise(0.18, 0.04); },
      sail() { ensure(); noise(0.1, 0.03); },
      bump() { ensure(); tone(90, 0.12, "sawtooth", sfxGain, ctx.currentTime, 0.12); },
      dock() { ensure(); tone(300, 0.1, "triangle", sfxGain, ctx.currentTime, 0.16); },
    };
  }

  global.HanaAudio = { create: createAudio };
})(window);
