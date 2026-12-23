// Web Audio API physical acoustic synthesizer for:
// 1. Hollow camphor-wood Muyu (木鱼)
// 2. Bronze temple bell (古寺铜钟)
// 3. 44.1kHz sample-accurate Bamboo Fortune-Stick Bundle in Rosewood Cylinder (签筒数十根扁竹签“哗啦—哗啦”摩擦群击 + 单签滑脱掉桌“啪·嗒嗒”弹跳声)
// 4. Heavy Cinnabar Seal stamp on Xuan rice paper (朱砂宝印落纸声)

class BiquadBandpass {
  private b0 = 0;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  constructor(freq: number, q: number, sr: number) {
    const w0 = (2 * Math.PI * freq) / sr;
    const alpha = Math.sin(w0) / (2 * q);
    const cosw0 = Math.cos(w0);
    const a0 = 1 + alpha;
    this.b0 = alpha / a0;
    this.b1 = 0;
    this.b2 = -alpha / a0;
    this.a1 = (-2 * cosw0) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  process(x: number): number {
    const y =
      this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

class TempleSoundEngine {
  private ctx: AudioContext | null = null;
  private bambooShakeBuffer: AudioBuffer | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Build a 44.1kHz stereo PCM buffer modeling 44 flat bamboo slats sliding & clattering
   * inside a tilted hollow wooden cylinder across 5 gentle axial wrist shakes (0.26s..2.06s),
   * followed by ONE bamboo stick sliding over the rim and bouncing flat onto the wooden altar (2.15s..2.38s).
   */
  private getOrCreateBambooShakeBuffer(ctx: AudioContext): AudioBuffer {
    if (this.bambooShakeBuffer && this.bambooShakeBuffer.sampleRate === ctx.sampleRate) {
      return this.bambooShakeBuffer;
    }

    const sr = ctx.sampleRate;
    const duration = 2.52;
    const totalSamples = Math.floor(sr * duration);
    const buffer = ctx.createBuffer(2, totalSamples, sr);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    // Deterministic fast PRNG so texture is rich, natural, and glitch-free
    let seed = 20261223;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const white = () => rand() * 2 - 1;

    // -------------------------------------------------------------------------
    // Helper: Add one flat-bamboo slat modal collision (Euler-Bernoulli beam modes 1 : 2.756 : 5.404)
    // Uses woody noise-burst excitation + damped woody modes (NEVER pure dice/xylophone sine pings!)
    // -------------------------------------------------------------------------
    const addBambooSlatHit = (
      startTime: number,
      amp: number,
      f0: number,
      pan: number,
      decayScale = 1.0,
    ) => {
      const startIdx = Math.floor(startTime * sr);
      if (startIdx < 0 || startIdx >= totalSamples) return;

      const hitLen = Math.min(totalSamples - startIdx, Math.floor(sr * 0.042 * decayScale));
      const bp1 = new BiquadBandpass(f0, 5.2, sr);
      const bp2 = new BiquadBandpass(Math.min(sr * 0.42, f0 * 2.58), 6.4, sr);
      const bp3 = new BiquadBandpass(Math.min(sr * 0.45, f0 * 4.65), 7.5, sr);
      const cavity = new BiquadBandpass(340, 3.2, sr);

      const gL = amp * Math.sqrt(0.5 * (1 - pan));
      const gR = amp * Math.sqrt(0.5 * (1 + pan));

      for (let i = 0; i < hitLen; i++) {
        const t = i / sr;
        // Very short 2.6ms fibrous wood-contact broadband burst exciting the bamboo strip resonators
        const exciteEnv = t < 0.0028 ? Math.exp(-t * 950) : 0;
        const raw = white() * exciteEnv;

        const m1 = bp1.process(raw) * 1.9 * Math.exp(-t * (95 / decayScale));
        const m2 = bp2.process(raw) * 1.35 * Math.exp(-t * (145 / decayScale));
        const m3 = bp3.process(raw) * 0.75 * Math.exp(-t * (220 / decayScale));
        const woodTube = cavity.process(m1 + raw * 0.25) * 0.85 * Math.exp(-t * 85);

        const sample = m1 + m2 + m3 + woodTube;
        left[startIdx + i] += sample * gL;
        right[startIdx + i] += sample * gR;
      }
    };

    // Helper: Muffled hollow wooden cylinder bottom thump when the stick bundle slides back to base
    const addCylinderBottomSettle = (startTime: number, amp: number) => {
      const startIdx = Math.floor(startTime * sr);
      if (startIdx < 0 || startIdx >= totalSamples) return;
      const len = Math.min(totalSamples - startIdx, Math.floor(sr * 0.055));
      const woodBody = new BiquadBandpass(215, 2.6, sr);
      const woodRim = new BiquadBandpass(465, 3.4, sr);

      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const ex = t < 0.006 ? white() * Math.exp(-t * 420) : 0;
        const s =
          (woodBody.process(ex) * 1.8 + woodRim.process(ex) * 0.9) * Math.exp(-t * 68) * amp;
        left[startIdx + i] += s;
        right[startIdx + i] += s;
      }
    };

    // -------------------------------------------------------------------------
    // 1. CONTINUOUS FIBROUS BAMBOO-BUNDLE SLIDING FRICTION ("唰——沙沙" 竹签束筒内滑动摩擦声)
    //    Locked to the exact 5 axial wrist shakes: start = 0.26s, period = 0.36s (0.26..2.06s)
    // -------------------------------------------------------------------------
    const fricLow = new BiquadBandpass(980, 1.4, sr);
    const fricMid = new BiquadBandpass(2350, 1.9, sr);
    const fricHigh = new BiquadBandpass(4200, 2.4, sr);

    const shakeStart = 0.26;
    const shakePeriod = 0.36;
    const numShakes = 5;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      let frictionEnv = 0;

      if (t >= shakeStart && t <= shakeStart + numShakes * shakePeriod) {
        const local = ((t - shakeStart) % shakePeriod) / shakePeriod; // 0..1 within each wrist shake
        // Two smooth sliding velocity lobes per cycle: upward slide (0.04..0.44) + downward return slide (0.50..0.92)
        const upSlide = Math.exp(-Math.pow((local - 0.22) / 0.13, 2));
        const downSlide = 0.82 * Math.exp(-Math.pow((local - 0.68) / 0.15, 2));
        frictionEnv = (upSlide + downSlide) * 0.085;
      } else if (t > 2.04 && t < 2.15) {
        // Lone stick scraping smoothly over the wooden cylinder lip before dropping ("嚓—")
        const u = (t - 2.04) / 0.11;
        frictionEnv = Math.sin(u * Math.PI) * 0.075;
      }

      if (frictionEnv > 0.0005) {
        const n = white();
        // Grainy micro-asperity modulation of bamboo fibers rubbing lengthwise
        const grain = 0.72 + 0.28 * Math.sin(t * 310 + n * 1.4);
        const fSample =
          (fricLow.process(n) * 0.55 + fricMid.process(n) * 0.85 + fricHigh.process(n) * 0.4) *
          frictionEnv *
          grain;
        left[i] += fSample * 0.96;
        right[i] += fSample * 1.04;
      }
    }

    // -------------------------------------------------------------------------
    // 2. DENSE SWARM OF 42 FLAT-BAMBOO SLAT COLLISIONS PER WRIST SHAKE ("哗啦——哗啦——")
    // -------------------------------------------------------------------------
    for (let k = 0; k < numShakes; k++) {
      const cycleT0 = shakeStart + k * shakePeriod;
      const intensity = k === 0 ? 0.82 : k === numShakes - 1 ? 0.95 : 1.0;

      // A) Upward bundle toss & fan-out clatter swarm (~24 overlapping bamboo slat impacts)
      for (let m = 0; m < 24; m++) {
        const offset = 0.04 + (m / 24) * 0.16 + (rand() - 0.5) * 0.022;
        const f0 = 640 + rand() * 760; // Varied natural bamboo slat lengths/thicknesses
        const amp = (0.075 + rand() * 0.085) * intensity;
        const pan = (rand() - 0.5) * 0.55;
        addBambooSlatHit(cycleT0 + offset, amp, f0, pan, 0.9);
      }

      // B) Downward bundle return & wooden base settle clatter (~20 overlapping slat impacts + hollow base thump)
      addCylinderBottomSettle(cycleT0 + 0.235, 0.24 * intensity);
      for (let m = 0; m < 20; m++) {
        const offset = 0.19 + (m / 20) * 0.14 + (rand() - 0.5) * 0.02;
        const f0 = 590 + rand() * 680;
        const amp = (0.068 + rand() * 0.075) * intensity;
        const pan = (rand() - 0.5) * 0.5;
        addBambooSlatHit(cycleT0 + offset, amp, f0, pan, 0.95);
      }
    }

    // -------------------------------------------------------------------------
    // 3. SINGLE CHOSEN BAMBOO STICK DROPPING & BOUNCING ON THE WOODEN ALTAR ("啪—嗒·嗒")
    //    Matches visual stick tip-over & landing at t = 2.16s!
    // -------------------------------------------------------------------------
    addBambooSlatHit(2.155, 0.44, 880, 0.08, 1.35);  // Primary flat-slat table impact ("啪")
    addBambooSlatHit(2.242, 0.22, 960, 0.12, 1.1);   // First natural wooden bounce ("嗒")
    addBambooSlatHit(2.298, 0.11, 1020, 0.14, 0.9);  // Second quick settle bounce ("嗒")
    addBambooSlatHit(2.334, 0.05, 1060, 0.14, 0.75); // Final micro-rest tap

    // Soft limiter / normalization so output is crisp, warm, and never clips
    let peak = 0;
    for (let i = 0; i < totalSamples; i++) {
      const a = Math.max(Math.abs(left[i]), Math.abs(right[i]));
      if (a > peak) peak = a;
    }
    if (peak > 0.001) {
      const norm = 0.78 / peak;
      for (let i = 0; i < totalSamples; i++) {
        left[i] *= norm;
        right[i] *= norm;
      }
    }

    this.bambooShakeBuffer = buffer;
    return buffer;
  }

  /** Authentic hollow wooden fish (木鱼 / Muyu) physical acoustic model */
  playWoodenFish() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const trigger = () => {
      const now = ctx.currentTime + 0.004;
      const f0 = 385 * (0.975 + Math.random() * 0.05);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.15, now);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      master.connect(ctx.destination);

      const bufLen = Math.max(1, Math.floor(ctx.sampleRate * 0.0045));
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      const modes = [
        { mul: 1.0, q: 14, gain: 2.2 },
        { mul: 2.38, q: 20, gain: 0.85 },
        { mul: 3.72, q: 24, gain: 0.35 },
      ];

      modes.forEach(({ mul, q, gain }) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(f0 * mul, now);
        bp.Q.setValueAtTime(q, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(gain, now);

        noise.connect(bp);
        bp.connect(g);
        g.connect(master);
      });

      noise.start(now);

      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(f0, now);
      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.linearRampToValueAtTime(0.32, now + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.085);

      const tapOsc = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tapOsc.type = 'sine';
      tapOsc.frequency.setValueAtTime(f0 * 2.42, now);
      tapGain.gain.setValueAtTime(0.14, now);
      tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

      tapOsc.connect(tapGain);
      tapGain.connect(ctx.destination);
      tapOsc.start(now);
      tapOsc.stop(now + 0.03);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger);
    } else {
      trigger();
    }
  }

  /** Deep bronze temple bell / singing bowl (钵/钟声) */
  playTempleBell() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const partials = [
      { freq: 220, amp: 0.22, decay: 2.6 },
      { freq: 442, amp: 0.12, decay: 2.0 },
      { freq: 665, amp: 0.07, decay: 1.5 },
      { freq: 1108, amp: 0.035, decay: 1.0 },
    ];

    partials.forEach(({ freq, amp, decay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    });
  }

  /** Authentic bamboo fortune-stick bundle swish & clatter ("哗啦—哗啦—啪·嗒嗒") */
  playBambooShake() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const trigger = () => {
      const buf = this.getOrCreateBambooShakeBuffer(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      // Subtle ±2.5% playback-rate variation so consecutive draws feel organically live
      src.playbackRate.value = 0.985 + Math.random() * 0.03;

      const gain = ctx.createGain();
      gain.gain.value = 0.95;

      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(ctx.currentTime + 0.005);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger);
    } else {
      trigger();
    }
  }

  /** Ceremonial heavy Cinnabar Seal stamp thud on rice paper (朱砂大印落纸盖章声) */
  playSealStamp() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const trigger = () => {
      const now = ctx.currentTime + 0.005;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      const bufLen = Math.max(1, Math.floor(ctx.sampleRate * 0.018));
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 2);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(620, now);
      lp.Q.setValueAtTime(1.8, now);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      noise.connect(lp);
      lp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger);
    } else {
      trigger();
    }
  }
}

export const soundEngine = new TempleSoundEngine();
