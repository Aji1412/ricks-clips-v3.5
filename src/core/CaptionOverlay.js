/**
 * CaptionOverlay.js
 * Style Bible caption system:
 * - Centered at 74% viewport height
 * - Heavy bold sans-serif, sentence-case
 * - Pure white fill (#FFFFFF), thick solid black stroke (#000000)
 * - 1-3 words per chunk, snappy pop entrance
 * Also supports drawing directly onto an offscreen 2D Canvas for baked video export!
 */

export class CaptionOverlay {
  constructor(domElement) {
    this.el = domElement;
    this.currentText = '';
    this.popProgress = 1;
  }

  setText(text, popScale = 1.0) {
    const clean = text || '';
    this.popProgress = popScale;
    if (clean === this.currentText) {
      if (this.el) {
        this.el.style.transform = `translate(-50%, -50%) scale(${popScale.toFixed(3)})`;
      }
      return;
    }
    this.currentText = clean;
    if (this.el) {
      this.el.textContent = clean;
      this.el.style.opacity = clean ? '1' : '0';
      this.el.style.transform = `translate(-50%, -50%) scale(${popScale.toFixed(3)})`;
    }
  }

  /**
   * Draws the exact same caption onto a 2D export canvas (for PNG / WebM baking).
   */
  drawToCanvas2D(ctx, width, height) {
    if (!this.currentText) return;
    const fontSize = Math.round(width * 0.072 * this.popProgress);
    ctx.save();
    ctx.font = `900 ${fontSize}px Montserrat, Rubik, Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const cx = width * 0.5;
    const cy = height * 0.74;

    // Soft drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = Math.round(width * 0.015);
    ctx.shadowOffsetY = Math.round(width * 0.008);

    // Heavy black outer stroke
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(4, Math.round(width * 0.013));
    ctx.strokeText(this.currentText, cx, cy);

    // Pure white fill
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(this.currentText, cx, cy);
    ctx.restore();
  }
}
