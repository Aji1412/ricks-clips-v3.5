/**
 * FrameExporter.js (v1.2)
 * Composites WebGL 3D canvas + cross-dissolve veil + 2D Style Bible captions
 * AND muxes live Web Audio (Voiceover + BGM + Procedural SFX) into exported WebM!
 */

export class FrameExporter {
  constructor(engine) {
    this.engine = engine;
    this.compCanvas = document.createElement('canvas');
    this.compCtx = this.compCanvas.getContext('2d');
    this.isExporting = false;
  }

  renderCompositeFrame(width, height) {
    if (this.compCanvas.width !== width || this.compCanvas.height !== height) {
      this.compCanvas.width = width;
      this.compCanvas.height = height;
    }
    const ctx = this.compCtx;
    ctx.clearRect(0, 0, width, height);

    // 1. Copy WebGL render
    ctx.drawImage(this.engine.canvas, 0, 0, width, height);

    // 2. Apply cross-dissolve fade if active
    const alpha = this.engine.director.dissolveAlpha || 0;
    if (alpha > 0.005) {
      ctx.fillStyle = `rgba(11, 15, 25, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 3. Bake 2D captions on top
    this.engine.captionOverlay.drawToCanvas2D(ctx, width, height);
    return this.compCanvas;
  }

  downloadSnapshot(filename = 'diorama-frame.png') {
    const w = this.engine.rendererSetup.width;
    const h = this.engine.rendererSetup.height;
    this.engine.renderCurrentFrame();
    const canvas = this.renderCompositeFrame(w, h);
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  downloadSyncManifest(filename = 'diorama-sync-manifest.json') {
    const manifest = this.engine.director.exportSyncManifest();
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /**
   * Records the full episode from t=0 to duration as WebM WITH baked captions + Web Audio (VO + BGM + SFX).
   */
  async recordEpisodeWebM({ fps = 30, includeAudio = true, onProgress = null } = {}) {
    if (this.isExporting) return;
    if (typeof MediaRecorder === 'undefined') {
      alert('MediaRecorder tidak didukung di browser ini.');
      return;
    }

    this.isExporting = true;
    const prevPlaying = this.engine.isPlaying;
    this.engine.pause();

    if (includeAudio && this.engine.audioSync) {
      this.engine.audioSync.ensureContext();
    }

    const w = this.engine.rendererSetup.width;
    const h = this.engine.rendererSetup.height;
    this.renderCompositeFrame(w, h);

    const videoStream = this.compCanvas.captureStream(fps);
    let combinedStream = videoStream;

    if (includeAudio && this.engine.audioSync) {
      const audioStream = this.engine.audioSync.getOutputAudioStream();
      combinedStream = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks(),
      ]);
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ];
    const mime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

    const recorder = new MediaRecorder(combinedStream, {
      mimeType: mime,
      videoBitsPerSecond: 8_000_000,
      audioBitsPerSecond: 192_000,
    });

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `diorama-episode-${fps}fps.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        resolve();
      };
    });

    const duration = this.engine.director.duration;
    const startPerf = performance.now();

    // Reset audio & timeline cleanly to 0
    this.engine.director.evaluateAt(0, { isPlaying: false });
    recorder.start();

    await new Promise((resolve) => {
      const step = () => {
        if (!this.isExporting) {
          resolve();
          return;
        }
        const elapsedSec = (performance.now() - startPerf) / 1000;
        const clamped = Math.min(duration, elapsedSec);

        this.engine.director.evaluateAt(clamped, { isPlaying: includeAudio });
        this.engine.renderCurrentFrame();
        this.renderCompositeFrame(w, h);

        if (onProgress) {
          onProgress(Math.min(100, Math.round((clamped / Math.max(0.01, duration)) * 100)), clamped, duration);
        }

        if (elapsedSec >= duration) {
          // Stop live audio sources
          if (this.engine.audioSync) this.engine.audioSync.syncPlayback(duration, false);
          resolve();
        } else {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    });

    recorder.stop();
    await donePromise;
    this.isExporting = false;
    if (prevPlaying) this.engine.play();
  }

  getFFmpegConvertCommand(fps = 30) {
    return `ffmpeg -y -i diorama-episode-${fps}fps.webm -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -pix_fmt yuv420p -crf 18 -r ${fps} -c:a aac -b:a 192k output_9x16.mp4`;
  }
}
