import type { AlarmSoundId, AmbientSoundId } from '../types/study';

interface ActiveSoundNodes {
  gain: GainNode;
  stop: () => void;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private active: Partial<Record<AmbientSoundId, ActiveSoundNodes>> = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    }
    return buffer;
  }

  private startSound(id: AmbientSoundId, ctx: AudioContext, initialVolume: number): ActiveSoundNodes {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.0001, initialVolume * 0.35), ctx.currentTime);
    masterGain.connect(ctx.destination);

    const stoppables: Array<{ stop: () => void }> = [];
    const intervals: number[] = [];

    const playLoopingNoise = (type: 'white' | 'pink' | 'brown') => {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, type);
      source.loop = true;
      source.start();
      stoppables.push(source);
      return source;
    };

    switch (id) {
      case 'whiteNoise': {
        const src = playLoopingNoise('white');
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 4200;
        src.connect(filter);
        filter.connect(masterGain);
        break;
      }
      case 'brownNoise': {
        const src = playLoopingNoise('brown');
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 500;
        src.connect(filter);
        filter.connect(masterGain);
        break;
      }
      case 'rain': {
        const src = playLoopingNoise('pink');
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 600;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3400;
        src.connect(hp);
        hp.connect(lp);
        lp.connect(masterGain);
        break;
      }
      case 'fireplace': {
        const src = playLoopingNoise('brown');
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 320;
        src.connect(lp);
        lp.connect(masterGain);
        // Gentle crackle impulses
        const crackleTimer = window.setInterval(() => {
          if (!this.ctx || this.ctx.state !== 'running') return;
          if (Math.random() > 0.45) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1400 + Math.random() * 1800, this.ctx.currentTime);
          g.gain.setValueAtTime(0.08 + Math.random() * 0.14, this.ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.025);
          osc.connect(g);
          g.connect(masterGain);
          osc.start();
          osc.stop(this.ctx.currentTime + 0.03);
        }, 210);
        intervals.push(crackleTimer);
        break;
      }
      case 'ocean': {
        const src = playLoopingNoise('brown');
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 650;
        const waveGain = ctx.createGain();
        waveGain.gain.value = 0.55;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 0.4;
        lfo.connect(lfoGain);
        lfoGain.connect(waveGain.gain);
        lfo.start();
        stoppables.push(lfo);
        src.connect(lp);
        lp.connect(waveGain);
        waveGain.connect(masterGain);
        break;
      }
      case 'wind': {
        const src = playLoopingNoise('pink');
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 450;
        bp.Q.value = 3.2;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.09;
        lfoGain.gain.value = 260;
        lfo.connect(lfoGain);
        lfoGain.connect(bp.frequency);
        lfo.start();
        stoppables.push(lfo);
        src.connect(bp);
        bp.connect(masterGain);
        break;
      }
      case 'forest': {
        const src = playLoopingNoise('pink');
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900;
        bp.Q.value = 0.8;
        const subGain = ctx.createGain();
        subGain.gain.value = 0.4;
        src.connect(bp);
        bp.connect(subGain);
        subGain.connect(masterGain);
        // Subtle distant birdsong chirps
        const birdTimer = window.setInterval(() => {
          if (!this.ctx || this.ctx.state !== 'running') return;
          if (Math.random() > 0.25) return;
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          const baseFreq = 2600 + Math.random() * 1400;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, t);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, t + 0.09);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.95, t + 0.18);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.04, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(t);
          osc.stop(t + 0.22);
        }, 1400);
        intervals.push(birdTimer);
        break;
      }
      case 'thunder': {
        const src = playLoopingNoise('brown');
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 220;
        const base = ctx.createGain();
        base.gain.value = 0.55;
        src.connect(lp);
        lp.connect(base);
        base.connect(masterGain);
        const rumbleTimer = window.setInterval(() => {
          if (!this.ctx || this.ctx.state !== 'running') return;
          if (Math.random() > 0.22) return;
          const t = this.ctx.currentTime;
          const rSrc = this.ctx.createBufferSource();
          rSrc.buffer = this.createNoiseBuffer(this.ctx, 'brown');
          const rLp = this.ctx.createBiquadFilter();
          rLp.type = 'lowpass';
          rLp.frequency.setValueAtTime(160, t);
          rLp.frequency.exponentialRampToValueAtTime(60, t + 2.5);
          const rG = this.ctx.createGain();
          rG.gain.setValueAtTime(0.001, t);
          rG.gain.linearRampToValueAtTime(1.1, t + 0.25);
          rG.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
          rSrc.connect(rLp);
          rLp.connect(rG);
          rG.connect(masterGain);
          rSrc.start(t);
          rSrc.stop(t + 3);
        }, 3500);
        intervals.push(rumbleTimer);
        break;
      }
      case 'cafe': {
        const src = playLoopingNoise('pink');
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 520;
        bp.Q.value = 0.9;
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.25;
        lfoGain.gain.value = 140;
        lfo.connect(lfoGain);
        lfoGain.connect(bp.frequency);
        lfo.start();
        stoppables.push(lfo);
        src.connect(bp);
        bp.connect(masterGain);
        break;
      }
      case 'keyboard': {
        const keyTimer = window.setInterval(() => {
          if (!this.ctx || this.ctx.state !== 'running') return;
          if (Math.random() > 0.55) return;
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(180 + Math.random() * 140, t);
          osc.frequency.exponentialRampToValueAtTime(80, t + 0.035);
          g.gain.setValueAtTime(0.35 + Math.random() * 0.25, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(t);
          osc.stop(t + 0.045);
        }, 160);
        intervals.push(keyTimer);
        break;
      }
      case 'fan': {
        const src = playLoopingNoise('pink');
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 390;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 60;
        const oscG = ctx.createGain();
        oscG.gain.value = 0.06;
        osc.connect(oscG);
        oscG.connect(masterGain);
        osc.start();
        stoppables.push(osc);
        src.connect(lp);
        lp.connect(masterGain);
        break;
      }
      case 'theta': {
        // Gentle binaural theta beat (200 Hz left, 206 Hz right)
        const left = ctx.createOscillator();
        const right = ctx.createOscillator();
        const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        left.type = 'sine';
        right.type = 'sine';
        left.frequency.value = 200;
        right.frequency.value = 206;
        const g = ctx.createGain();
        g.gain.value = 0.25;
        if (panL && panR) {
          panL.pan.value = -0.85;
          panR.pan.value = 0.85;
          left.connect(panL);
          right.connect(panR);
          panL.connect(g);
          panR.connect(g);
        } else {
          left.connect(g);
          right.connect(g);
        }
        g.connect(masterGain);
        left.start();
        right.start();
        stoppables.push(left, right);
        break;
      }
    }

    return {
      gain: masterGain,
      stop: () => {
        intervals.forEach((timerId) => window.clearInterval(timerId));
        stoppables.forEach((node) => {
          try {
            node.stop();
          } catch {
            // Already stopped
          }
        });
        masterGain.disconnect();
      },
    };
  }

  public setVolume(id: AmbientSoundId, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (clamped <= 0.001) {
      const existing = this.active[id];
      if (existing) {
        existing.stop();
        delete this.active[id];
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const existing = this.active[id];
    if (existing) {
      existing.gain.gain.setTargetAtTime(clamped * 0.35, ctx.currentTime, 0.08);
    } else {
      this.active[id] = this.startSound(id, ctx, clamped);
    }
  }

  public stopAll(): void {
    (Object.keys(this.active) as AmbientSoundId[]).forEach((id) => {
      this.active[id]?.stop();
      delete this.active[id];
    });
  }

  public playAlarm(sound: AlarmSoundId, volume = 0.65): void {
    if (sound === 'none') return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const safeVol = Math.max(0.05, Math.min(1, volume));

    const playNote = (freq: number, startOffset: number, duration: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(safeVol * 0.25, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.05);
    };

    if (sound === 'chime') {
      playNote(523.25, 0, 1.0, 'sine');
      playNote(659.25, 0.2, 1.1, 'sine');
      playNote(783.99, 0.4, 1.4, 'sine');
    } else if (sound === 'bell') {
      playNote(880, 0, 1.6, 'sine');
      playNote(1760, 0, 0.8, 'triangle');
      playNote(880, 0.7, 1.6, 'sine');
    } else if (sound === 'marimba') {
      playNote(440, 0, 0.35, 'triangle');
      playNote(554.37, 0.14, 0.35, 'triangle');
      playNote(659.25, 0.28, 0.5, 'triangle');
      playNote(880, 0.44, 0.8, 'triangle');
    } else if (sound === 'soft-pulse') {
      playNote(392, 0, 0.65, 'sine');
      playNote(392, 0.8, 0.65, 'sine');
    }
  }
}

export const audioEngine = new AmbientAudioEngine();

export const AMBIENT_SOUNDS: Array<{ id: AmbientSoundId; label: string; group: string }> = [
  { id: 'rain', label: 'Yağmur', group: 'Doğa' },
  { id: 'fireplace', label: 'Şömine', group: 'Sıcak' },
  { id: 'ocean', label: 'Okyanus', group: 'Doğa' },
  { id: 'forest', label: 'Orman', group: 'Doğa' },
  { id: 'thunder', label: 'Gök Gürültüsü', group: 'Doğa' },
  { id: 'wind', label: 'Rüzgâr', group: 'Doğa' },
  { id: 'cafe', label: 'Kafe', group: 'Ortam' },
  { id: 'keyboard', label: 'Klavye', group: 'Ortam' },
  { id: 'fan', label: 'Fan Sesi', group: 'Ortam' },
  { id: 'brownNoise', label: 'Kahverengi Gürültü', group: 'Odak' },
  { id: 'whiteNoise', label: 'Beyaz Gürültü', group: 'Odak' },
  { id: 'theta', label: 'Teta Dalgaları', group: 'Odak' },
];

export const ALARM_SOUNDS: Array<{ id: AlarmSoundId; label: string }> = [
  { id: 'chime', label: 'Akustik Çan' },
  { id: 'bell', label: 'Berrak Zil' },
  { id: 'marimba', label: 'Marimba' },
  { id: 'soft-pulse', label: 'Yumuşak Nabız' },
  { id: 'none', label: 'Sessiz' },
];
