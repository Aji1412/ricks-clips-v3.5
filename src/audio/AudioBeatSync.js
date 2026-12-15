/**
 * AudioBeatSync.js
 * Unified Web Audio API engine for:
 *  - Voiceover / TTS playback + 60Hz deterministic PCM speech envelope (works during scrubbing!)
 *  - BGM playback + Built-in procedural explainer pizzicato synth BGM
 *  - BPM Beat Grid (phase, downbeat, exponential visual pulse) + Auto-BPM estimator
 *  - Procedural SFX scheduling (zero external assets)
 *  - MediaStreamAudioDestinationNode output for audio-baked WebM video recording
 */

import { ProceduralSFX } from './ProceduralSFX.js';

export class AudioBeatSync {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.voGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.mediaStreamDest = null;
    this.sfx = null;

    this.muted = false;
    this.voVolume = 1.0;
    this.bgmVolume = 0.32;
    this.sfxVolume = 0.65;

    // Uploaded AudioBuffers & precomputed 60Hz deterministic RMS envelopes
    this.voBuffer = null;
    this.voEnvelope = null;
    this.voFileName = '';
    this.bgmBuffer = null;
    this.bgmEnvelope = null;
    this.bgmFileName = '';
    this.envelopeHz = 60;

    // Active BufferSourceNodes
    this._voSource = null;
    this._bgmSource = null;
    this._isAudioPlaying = false;
    this._audioAnchorCtxTime = 0;
    this._audioAnchorTimeline = 0;

    // Beat Grid & Synth BGM settings
    this.bpm = 122;
    this.beatOffsetSec = 0.0;
    this.synthBgmEnabled = true;
    this.sfxEnabled = true;
    this.mouthSyncEnabled = true;
    this.beatCameraPulse = 0.45; // 0..1
    this.stepFps = 10;

    this._lastSynthStep = -1;
    this._lastTriggeredSfxKeys = new Set();
    this._lastTimelineT = -1;

    // Quirky explainer pizzicato bass/marimba pattern (16 eighth-note steps, MIDI notes)
    this._bassPattern = [48, null, 55, null, 51, null, 55, 53, 48, null, 55, null, 58, null, 55, null];
    this._pluckPattern = [72, null, 75, 72, null, 79, null, 75, 72, null, 75, 79, 82, null, 79, 75];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.voGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.voGain.gain.value = this.voVolume;
      this.bgmGain.gain.value = this.bgmVolume;
      this.sfxGain.gain.value = this.sfxVolume;
      this.masterGain.gain.value = this.muted ? 0 : 1;

      this.voGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);

      // Parallel stream destination so FrameExporter records real audio!
      this.mediaStreamDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.mediaStreamDest);

      this.sfx = new ProceduralSFX(this.ctx, this.sfxGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getOutputAudioStream() {
    this.ensureContext();
    return this.mediaStreamDest.stream;
  }

  setMuted(isMuted) {
    this.muted = isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(isMuted ? 0 : 1, this.ctx.currentTime, 0.02);
    }
  }

  setVolumes({ vo, bgm, sfx } = {}) {
    if (vo !== undefined) {
      this.voVolume = vo;
      if (this.voGain) this.voGain.gain.setTargetAtTime(vo, this.ctx.currentTime, 0.02);
    }
    if (bgm !== undefined) {
      this.bgmVolume = bgm;
      if (this.bgmGain) this.bgmGain.gain.setTargetAtTime(bgm, this.ctx.currentTime, 0.02);
    }
    if (sfx !== undefined) {
      this.sfxVolume = sfx;
      if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(sfx, this.ctx.currentTime, 0.02);
    }
  }

  async loadVoiceoverFile(file) {
    const ctx = this.ensureContext();
    const arrayBuf = await file.arrayBuffer();
    this.voBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
    this.voFileName = file.name;
    this.voEnvelope = this._computeEnvelope(this.voBuffer, this.envelopeHz);
    this._stopSources();
    return { duration: this.voBuffer.duration, name: file.name };
  }

  async loadBgmFile(file) {
    const ctx = this.ensureContext();
    const arrayBuf = await file.arrayBuffer();
    this.bgmBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
    this.bgmFileName = file.name;
    this.bgmEnvelope = this._computeEnvelope(this.bgmBuffer, this.envelopeHz);
    this.synthBgmEnabled = false;
    this._stopSources();
    const detectedBpm = this.estimateBPMFromBuffer(this.bgmBuffer);
    return { duration: this.bgmBuffer.duration, name: file.name, detectedBpm };
  }

  clearVoiceover() {
    this._stopSources();
    this.voBuffer = null;
    this.voEnvelope = null;
    this.voFileName = '';
  }

  clearBgm() {
    this._stopSources();
    this.bgmBuffer = null;
    this.bgmEnvelope = null;
    this.bgmFileName = '';
  }

  /**
   * Computes a normalized 60Hz deterministic RMS loudness envelope from an AudioBuffer.
   */
  _computeEnvelope(audioBuffer, hz = 60) {
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
    const stepSamples = Math.max(1, Math.floor(audioBuffer.sampleRate / hz));
    const count = Math.ceil(ch0.length / stepSamples);
    const env = new Float32Array(count);

    let peak = 0.0001;
    for (let i = 0; i < count; i++) {
      const start = i * stepSamples;
      const end = Math.min(ch0.length, start + stepSamples);
      let sumSq = 0;
      for (let j = start; j < end; j++) {
        const s = ch1 ? 0.5 * (ch0[j] + ch1[j]) : ch0[j];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - start));
      env[i] = rms;
      if (rms > peak) peak = rms;
    }

    // Normalize with slight compression curve so quiet syllables stay legible
    for (let i = 0; i < count; i++) {
      env[i] = Math.min(1, Math.pow(env[i] / peak, 0.72));
    }
    return env;
  }

  /**
   * Lightweight onset-interval autocorrelation BPM estimator (90-165 BPM range).
   */
  estimateBPMFromBuffer(audioBuffer) {
    if (!audioBuffer) return this.bpm;
    const env = this._computeEnvelope(audioBuffer, 40); // 40 Hz = 25ms bins
    const flux = new Float32Array(env.length);
    for (let i = 1; i < env.length; i++) {
      flux[i] = Math.max(0, env[i] - env[i - 1]);
    }

    let bestBpm = 120;
    let bestScore = -1;
    // Test integer BPMs from 85 to 165
    for (let candidate = 85; candidate <= 165; candidate++) {
      const lag = Math.round((60 / candidate) * 40);
      if (lag < 5 || lag >= flux.length) continue;
      let score = 0;
      const limit = Math.min(flux.length - lag, 40 * 25); // up to first 25s
      for (let i = 0; i < limit; i++) {
        score += flux[i] * flux[i + lag];
      }
      if (score > bestScore) {
        bestScore = score;
        bestBpm = candidate;
      }
    }
    return bestBpm;
  }

  /**
   * Deterministic BPM beat math at any timeline timestamp.
   */
  getBeatStateAt(timeSec) {
    const safeBpm = Math.max(40, Math.min(240, this.bpm || 120));
    const beatsPerSec = safeBpm / 60;
    const rel = Math.max(0, timeSec - (this.beatOffsetSec || 0));
    const beatFloat = rel * beatsPerSec;
    const beatIndex = Math.floor(beatFloat);
    const beatPhase = beatFloat - beatIndex;
    const barIndex = Math.floor(beatIndex / 4);
    const beatInBar = beatIndex % 4;
    const isDownbeat = beatInBar === 0;

    // Sharp exponential visual pulse: 1.0 right on beat, fast clean decay
    const pulse = Math.exp(-beatPhase * 6.8);
    const downbeatPulse = isDownbeat ? pulse : pulse * 0.35;

    return {
      bpm: safeBpm,
      beatFloat,
      beatIndex,
      beatPhase,
      barIndex,
      beatInBar,
      isDownbeat,
      pulse,
      downbeatPulse,
    };
  }

  /**
   * Deterministic speech level (0..1) at timeSec.
   * Uses real VO PCM envelope when loaded, or realistic syllable synthesis from active caption.
   */
  getSpeechLevelAt(timeSec, activeCaption = null) {
    if (this.voEnvelope) {
      const idx = Math.floor(timeSec * this.envelopeHz);
      if (idx >= 0 && idx < this.voEnvelope.length) {
        return this.voEnvelope[idx];
      }
      return 0;
    }

    // Fallback: synthesize realistic syllable cadence from active caption text
    if (activeCaption && activeCaption.text) {
      const dur = Math.max(0.15, activeCaption.end - activeCaption.start);
      const local = timeSec - activeCaption.start;
      if (local < 0 || local > dur) return 0;
      const syllables = Math.max(1, Math.round(activeCaption.text.replace(/[^a-zA-Z0-9]/g, '').length / 2.6));
      const phase = (local / dur) * syllables * Math.PI;
      const envelope = Math.abs(Math.sin(phase)) * (1 - Math.max(0, (local / dur - 0.85) * 5));
      return Math.max(0, Math.min(1, envelope * 0.92));
    }
    return 0;
  }

  /**
   * Complete audio/beat snapshot passed to TimelineDirector, CameraRig, and Characters.
   */
  evaluateAt(timeSec, activeCaption = null) {
    const beatState = this.getBeatStateAt(timeSec);
    const speechLevel = this.getSpeechLevelAt(timeSec, activeCaption);

    // Quantize mouth open state at 10fps for authentic stepped 2.5D talking
    const steppedT = Math.floor(timeSec * this.stepFps) / this.stepFps;
    const steppedSpeech = this.getSpeechLevelAt(steppedT, activeCaption);

    let mouthLevel = 0;
    if (this.mouthSyncEnabled) {
      if (steppedSpeech > 0.52) mouthLevel = 2;
      else if (steppedSpeech > 0.16) mouthLevel = 1;
    }

    return {
      timeSec,
      speechLevel,
      isTalking: speechLevel > 0.15,
      mouthLevel,
      beatState,
      beatCameraPulse: this.beatCameraPulse,
    };
  }

  /**
   * Syncs live Web Audio BufferSources, procedural synth BGM, and shot SFX cues.
   */
  syncPlayback(timeSec, isPlaying, shotSfxCues = [], shotStartSec = 0) {
    // Detect backward seek / loop reset
    if (timeSec < this._lastTimelineT - 0.15 || Math.abs(timeSec - this._lastTimelineT) > 0.45) {
      this._lastTriggeredSfxKeys.clear();
      this._lastSynthStep = -1;
      if (isPlaying && this.ctx) {
        this._restartBufferSources(timeSec);
      }
    }

    if (!isPlaying) {
      if (this._isAudioPlaying) {
        this._stopSources();
      }
      this._lastTimelineT = timeSec;
      return;
    }

    if (!this.ctx || this.ctx.state !== 'running') {
      this._lastTimelineT = timeSec;
      return;
    }

    if (!this._isAudioPlaying) {
      this._restartBufferSources(timeSec);
    }

    // 1. Procedural Explainer Synth BGM (when enabled & no custom BGM file loaded)
    if (this.synthBgmEnabled && !this.bgmBuffer) {
      const eighthNoteSec = 60 / Math.max(40, this.bpm) / 2;
      const stepIdx = Math.floor(Math.max(0, timeSec - this.beatOffsetSec) / eighthNoteSec);
      if (stepIdx !== this._lastSynthStep) {
        this._lastSynthStep = stepIdx;
        this._triggerSynthBgmStep(stepIdx);
      }
    }

    // 2. Shot SFX Cues
    if (this.sfxEnabled && this.sfx && Array.isArray(shotSfxCues)) {
      const localT = timeSec - shotStartSec;
      const prevLocalT = this._lastTimelineT - shotStartSec;
      for (let i = 0; i < shotSfxCues.length; i++) {
        const cue = shotSfxCues[i];
        const key = `${shotStartSec.toFixed(2)}_${i}_${cue.type}`;
        if (
          !this._lastTriggeredSfxKeys.has(key) &&
          localT >= cue.at &&
          (prevLocalT < cue.at || localT - cue.at < 0.09)
        ) {
          this._lastTriggeredSfxKeys.add(key);
          this.sfx.play(cue.type, cue.volume ?? 0.7);
        }
      }
    }

    this._lastTimelineT = timeSec;
  }

  _restartBufferSources(offsetSec) {
    this._stopSources();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this._audioAnchorCtxTime = now;
    this._audioAnchorTimeline = offsetSec;
    this._isAudioPlaying = true;

    if (this.voBuffer && offsetSec < this.voBuffer.duration) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.voBuffer;
      src.connect(this.voGain);
      src.start(now, Math.max(0, offsetSec));
      this._voSource = src;
    }

    if (this.bgmBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.bgmBuffer;
      src.loop = true;
      src.connect(this.bgmGain);
      src.start(now, Math.max(0, offsetSec % this.bgmBuffer.duration));
      this._bgmSource = src;
    }
  }

  _stopSources() {
    this._isAudioPlaying = false;
    for (const key of ['_voSource', '_bgmSource']) {
      if (this[key]) {
        try {
          this[key].stop();
          this[key].disconnect();
        } catch (_) {}
        this[key] = null;
      }
    }
  }

  _midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _triggerSynthBgmStep(stepIdx) {
    const now = this.ctx.currentTime;
    const pIdx = ((stepIdx % 16) + 16) % 16;

    // Quirky muted pizzicato bass
    const bassMidi = this._bassPattern[pIdx];
    if (bassMidi !== null) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this._midiToHz(bassMidi), now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.42, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(g).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    // Soft marimba / pluck melody
    const pluckMidi = this._pluckPattern[pIdx];
    if (pluckMidi !== null) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this._midiToHz(pluckMidi), now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    // Soft brushed kick on beats 0, 4, 8, 12
    if (pIdx % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  /**
   * Browser-native Web Speech API scratch audition (useful for checking hook pacing).
   */
  previewWebSpeech(text, { rate = 1.12, lang = 'en-US' } = {}) {
    if (!('speechSynthesis' in window) || !text) return false;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = rate;
    utt.lang = lang;
    window.speechSynthesis.speak(utt);
    return true;
  }

  stopWebSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Renders the VO or BGM RMS waveform + playhead + beat markers onto a 2D canvas.
   */
  drawWaveformVisualizer(canvas, currentTime, totalDuration) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#090d15';
    ctx.fillRect(0, 0, W, H);

    const dur = Math.max(0.5, totalDuration);

    // Draw BPM beat grid lines
    const beatSec = 60 / Math.max(40, this.bpm);
    for (let t = this.beatOffsetSec; t <= dur; t += beatSec) {
      const x = (t / dur) * W;
      const beatNum = Math.round((t - this.beatOffsetSec) / beatSec);
      const isBar = beatNum % 4 === 0;
      ctx.strokeStyle = isBar ? 'rgba(255, 159, 28, 0.45)' : 'rgba(86, 204, 242, 0.16)';
      ctx.lineWidth = isBar ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Draw VO RMS envelope (or placeholder synth beat wave)
    const env = this.voEnvelope || this.bgmEnvelope;
    if (env && env.length) {
      ctx.fillStyle = this.voEnvelope ? 'rgba(86, 204, 242, 0.78)' : 'rgba(255, 159, 28, 0.55)';
      const bars = 96;
      const barW = W / bars;
      for (let i = 0; i < bars; i++) {
        const t = (i / bars) * dur;
        const idx = Math.floor(t * this.envelopeHz);
        const val = idx >= 0 && idx < env.length ? env[idx] : 0;
        const h = Math.max(2, val * (H * 0.82));
        ctx.fillRect(i * barW, (H - h) * 0.5, Math.max(1, barW - 1), h);
      }
    } else {
      ctx.fillStyle = 'rgba(139, 155, 180, 0.35)';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Beat Grid Aktif • Upload MP3/WAV VO atau BGM untuk Waveform', W * 0.5, H * 0.54);
    }

    // Playhead
    const px = Math.max(0, Math.min(W, (currentTime / dur) * W));
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, H);
    ctx.stroke();
  }
}
