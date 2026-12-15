/**
 * ProceduralSFX.js
 * Zero-asset Web Audio API sound effects synthesizer tuned to 2.5D diorama explainers.
 * All sounds route into a provided destination node (so they are included in WebM export).
 */

export class ProceduralSFX {
  constructor(audioCtx, destinationNode) {
    this.ctx = audioCtx;
    this.dest = destinationNode;
    this.noiseBuffer = this._createNoiseBuffer();
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.0;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  play(type, volume = 0.7) {
    const now = this.ctx.currentTime;
    switch (type) {
      case 'shovel_hit':
        this._playShovelHit(now, volume);
        break;
      case 'pop':
        this._playPop(now, volume);
        break;
      case 'whoosh':
        this._playWhoosh(now, volume);
        break;
      case 'beep':
        this._playBeep(now, volume);
        break;
      case 'metallic_clank':
        this._playMetallicClank(now, volume);
        break;
      case 'beat_tick':
        this._playBeatTick(now, volume);
        break;
      default:
        this._playPop(now, volume * 0.6);
    }
  }

  _playShovelHit(now, vol) {
    // Low impact thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol * 0.9, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g).connect(this.dest);
    osc.start(now);
    osc.stop(now + 0.2);

    // Dirt crunch noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(950, now);
    filt.Q.value = 1.2;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(filt).connect(ng).connect(this.dest);
    src.start(now);
    src.stop(now + 0.2);
  }

  _playPop(now, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.085);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol * 0.65, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(this.dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  _playWhoosh(now, vol) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(260, now);
    filt.frequency.exponentialRampToValueAtTime(1800, now + 0.16);
    filt.frequency.exponentialRampToValueAtTime(340, now + 0.36);
    filt.Q.value = 2.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol * 0.42, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    src.connect(filt).connect(g).connect(this.dest);
    src.start(now);
    src.stop(now + 0.4);
  }

  _playBeep(now, vol) {
    [0, 0.11].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 1180 : 1480, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(vol * 0.18, now + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);
      osc.connect(g).connect(this.dest);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  }

  _playMetallicClank(now, vol) {
    const freqs = [420, 685, 1140, 1790];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.32);
      g.gain.setValueAtTime(vol * (0.22 / (idx + 1)), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(g).connect(this.dest);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  _playBeatTick(now, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.03);
    g.gain.setValueAtTime(vol * 0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g).connect(this.dest);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}
