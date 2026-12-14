import { STYLE_BIBLE } from '../style-bible.js';

export const EXPRESSIONS = ['neutral', 'shocked', 'angry', 'suspicious', 'panicked', 'happy', 'greedy'];

/**
 * ExpressionStateMachine
 * Drives independent facial feature interpolation (brows, eyes, eyelids, pupils, mouth, sweatdrop)
 * and fires damped squash-and-stretch impulses on every emotion transition.
 */
export class ExpressionStateMachine {
  constructor(initialEmotion = 'neutral') {
    this.current = initialEmotion;
    this.previous = initialEmotion;
    this.transitionProgress = 1.0;
    this.time = 0;

    // Squash & stretch spring state
    this.torsoSpring = { pos: 0, vel: 0 };
    this.headSpring = { pos: 0, vel: 0 };
    this.pendingHeadImpulse = 0;
    this.headDelayTimer = 0;

    // Blink cycle state
    this.blinkTimer = 2.2 + Math.random() * 1.8;
    this.blinkValue = 0;
  }

  setEmotion(nextEmotion, forceImpulse = false) {
    if (!EXPRESSIONS.includes(nextEmotion)) return;
    if (this.current === nextEmotion && !forceImpulse) return;

    this.previous = this.current;
    this.current = nextEmotion;
    this.transitionProgress = 0.0;

    const { emotionImpulse, headFollowDelaySec } = STYLE_BIBLE.squashStretch;
    this.torsoSpring.vel += emotionImpulse * 18.0;
    this.pendingHeadImpulse = emotionImpulse * 22.0;
    this.headDelayTimer = headFollowDelaySec;
  }

  update(dt, isTalking = false) {
    this.time += dt;

    if (this.transitionProgress < 1.0) {
      this.transitionProgress = Math.min(1.0, this.transitionProgress + dt / 0.07);
    }

    if (this.current === 'shocked' || this.current === 'panicked') {
      this.blinkValue = 0;
    } else {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkTimer = 2.6 + Math.random() * 2.2;
      }
      this.blinkValue = this.blinkTimer < 0.11 ? Math.sin((this.blinkTimer / 0.11) * Math.PI) : 0;
    }

    if (this.pendingHeadImpulse !== 0) {
      this.headDelayTimer -= dt;
      if (this.headDelayTimer <= 0) {
        this.headSpring.vel += this.pendingHeadImpulse;
        this.pendingHeadImpulse = 0;
      }
    }

    if (isTalking) {
      this.headSpring.vel += Math.sin(this.time * 38.0) * 0.45;
    }

    const { springFrequency: w, springDamping: d } = STYLE_BIBLE.squashStretch;
    this._stepSpring(this.torsoSpring, w, d, dt);
    this._stepSpring(this.headSpring, w * 1.08, d * 0.92, dt);
  }

  _stepSpring(spring, w, d, dt) {
    const force = -w * w * spring.pos - d * spring.vel;
    spring.vel += force * dt;
    spring.pos += spring.vel * dt;
  }

  getSquashScale() {
    const t = Math.max(-0.22, Math.min(0.22, this.torsoSpring.pos));
    const h = Math.max(-0.26, Math.min(0.26, this.headSpring.pos));
    return {
      torsoScaleX: 1 - t * 0.65,
      torsoScaleY: 1 + t,
      headScaleX: 1 - h * 0.65,
      headScaleY: 1 + h,
    };
  }

  getVisualParams(isTalking = false) {
    const presets = {
      neutral: {
        eyeScale: 1.0,
        pupilScale: 1.0,
        lidTop: 0.0,
        browAngle: 0.0,
        browOffsetY: 0.0,
        browAsymmetry: 0.0,
        furrow: 0.0,
        mouthType: 'neutral',
        sweatdrop: 0.0,
      },
      shocked: {
        eyeScale: 1.48,
        pupilScale: 0.45,
        lidTop: 0.0,
        browAngle: -0.22,
        browOffsetY: -16.0,
        browAsymmetry: 0.0,
        furrow: 0.0,
        mouthType: 'shocked',
        sweatdrop: 0.25,
      },
      angry: {
        eyeScale: 0.95,
        pupilScale: 0.85,
        lidTop: 0.18,
        browAngle: 0.46,
        browOffsetY: 9.0,
        browAsymmetry: 0.0,
        furrow: 1.0,
        mouthType: 'angry',
        sweatdrop: 0.0,
      },
      suspicious: {
        eyeScale: 0.92,
        pupilScale: 0.82,
        lidTop: 0.48,
        browAngle: 0.12,
        browOffsetY: 3.0,
        browAsymmetry: 1.0,
        furrow: 0.35,
        mouthType: 'suspicious',
        sweatdrop: 0.0,
      },
      panicked: {
        eyeScale: 1.32,
        pupilScale: 0.58,
        lidTop: 0.0,
        browAngle: -0.36,
        browOffsetY: -10.0,
        browAsymmetry: 0.15,
        furrow: 0.4,
        mouthType: 'panicked',
        sweatdrop: 1.0,
      },
      happy: {
        eyeScale: 1.06,
        pupilScale: 1.05,
        lidTop: 0.0,
        browAngle: -0.14,
        browOffsetY: -8.0,
        browAsymmetry: 0.0,
        furrow: 0.0,
        mouthType: 'happy',
        sweatdrop: 0.0,
      },
      greedy: {
        eyeScale: 1.15,
        pupilScale: 0.65,
        lidTop: 0.26,
        browAngle: 0.34,
        browOffsetY: 4.0,
        browAsymmetry: 0.2,
        furrow: 0.65,
        mouthType: 'greedy',
        sweatdrop: 0.0,
      },
    };

    const a = presets[this.previous] || presets.neutral;
    const b = presets[this.current] || presets.neutral;
    const k = this.transitionProgress;
    const lerp = (x, y) => x + (y - x) * k;

    return {
      eyeScale: lerp(a.eyeScale, b.eyeScale),
      pupilScale: lerp(a.pupilScale, b.pupilScale),
      lidTop: Math.max(this.blinkValue, lerp(a.lidTop, b.lidTop)),
      browAngle: lerp(a.browAngle, b.browAngle),
      browOffsetY: lerp(a.browOffsetY, b.browOffsetY),
      browAsymmetry: lerp(a.browAsymmetry, b.browAsymmetry),
      furrow: lerp(a.furrow, b.furrow),
      mouthType: k > 0.45 ? b.mouthType : a.mouthType,
      sweatdrop: lerp(a.sweatdrop, b.sweatdrop),
      talkOpen: isTalking ? Math.abs(Math.sin(this.time * 24.0)) : 0,
      time: this.time,
    };
  }
}
