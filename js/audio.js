// Sonidos generados con Web Audio: no se descarga ningún archivo.
const Sound = (() => {
  let ctx = null;
  let master = null;
  let noise = null;
  let enabled = true;

  // Debe llamarse desde un toque del usuario, si no el navegador lo bloquea.
  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);

      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
  }

  function setEnabled(value) {
    enabled = value;
  }

  function ready() {
    return enabled && ctx && ctx.state === 'running';
  }

  // Volumen que sube, se mantiene y baja, para evitar chasquidos.
  function envelope(start, duration, peak) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.03, duration / 3));
    gain.gain.setValueAtTime(peak, start + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(master);
    return gain;
  }

  function tone({ type, from, to = from, start, duration, peak, wobble, depth, cutoff }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);

    if (wobble) {
      const lfo = ctx.createOscillator();
      const amount = ctx.createGain();
      lfo.frequency.value = wobble;
      amount.gain.value = depth;
      lfo.connect(amount).connect(osc.frequency);
      lfo.start(start);
      lfo.stop(start + duration);
    }

    let output = osc;
    if (cutoff) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      output = osc.connect(filter);
    }
    output.connect(envelope(start, duration, peak));
    osc.start(start);
    osc.stop(start + duration);
  }

  function hiss({ start, duration, peak, filterType, frequency }) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(start, duration, peak));
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration);
  }

  const voices = {
    bee(t) {
      tone({ type: 'sawtooth', from: 210, to: 240, start: t, duration: 0.8, peak: 0.16, wobble: 28, depth: 18, cutoff: 1400 });
    },
    fly(t) {
      tone({ type: 'sawtooth', from: 380, to: 460, start: t, duration: 0.55, peak: 0.11, wobble: 45, depth: 60, cutoff: 2600 });
    },
    // Chirrido tipo grillo
    beetle(t) {
      for (let i = 0; i < 4; i++) {
        tone({ type: 'sine', from: 4200, start: t + i * 0.07, duration: 0.045, peak: 0.14 });
      }
    },
    ladybug(t) {
      for (let i = 0; i < 3; i++) {
        tone({ type: 'triangle', from: 2600, to: 3100, start: t + i * 0.11, duration: 0.06, peak: 0.16 });
      }
    },
    butterfly(t) {
      for (let i = 0; i < 6; i++) {
        hiss({ start: t + i * 0.09, duration: 0.05, peak: 0.2, filterType: 'bandpass', frequency: 1800 });
      }
    },
    dragonfly(t) {
      for (let i = 0; i < 12; i++) {
        hiss({ start: t + i * 0.035, duration: 0.03, peak: 0.22, filterType: 'highpass', frequency: 3000 });
      }
    },
  };

  function insect(type) {
    if (ready() && voices[type]) voices[type](ctx.currentTime);
  }

  // Golpe de ruido seco: ataca al instante y se apaga rápido
  function crack({ start, duration, peak, filterType = 'bandpass', frequency, to = frequency, q = 1 }) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(frequency, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration);
  }

  // Crujido al aplastar. Lleva azar para que nunca suene igual.
  function splat() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const random = (min, max) => min + Math.random() * (max - min);

    // Chasquido del caparazón al romperse
    crack({ start: t, duration: 0.03, peak: 1, filterType: 'highpass', frequency: 1800 });

    // Muchos crujidos pequeños, más juntos y fuertes al principio
    for (let i = 0; i < 22; i++) {
      const when = Math.random() ** 1.6 * 0.2;
      crack({
        start: t + 0.008 + when,
        duration: random(0.005, 0.018),
        peak: random(0.5, 1.3) * (1 - when * 3.5),
        frequency: random(900, 5500),
        q: random(0.8, 3),
      });
    }

    // Golpe grave de la pata
    tone({ type: 'sine', from: 170, to: 45, start: t, duration: 0.13, peak: 0.6 });

    // Final húmedo
    crack({ start: t + 0.05, duration: 0.22, peak: 0.55, filterType: 'lowpass', frequency: 2200, to: 250, q: 4 });
  }

  return { unlock, setEnabled, insect, splat };
})();
