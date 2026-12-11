import { RadioStationId, WeaponId } from '../types/game';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private radioStation: RadioStationId = 'wave103';
  private radioTimer: number | null = null;
  private radioStep = 0;
  private muted = false;

  public unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.28;
    this.masterGain.connect(this.ctx.destination);

    // Continuous Vehicle Engine Synthesizer
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 260;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc.start();

    // Police Siren Synth
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 680;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0.0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);
    this.sirenOsc.start();

    this.startRadioLoop();
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.28, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setRadioStation(station: RadioStationId) {
    this.radioStation = station;
    this.radioStep = 0;
  }

  public updateDrivingAudio(inVehicle: boolean, rpmRatio: number, sirenIntensity: number, timeSec: number) {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineFilter || !this.sirenGain || !this.sirenOsc) return;
    const now = this.ctx.currentTime;

    if (inVehicle && !this.muted) {
      const freq = 48 + rpmRatio * 145;
      this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
      this.engineFilter.frequency.setTargetAtTime(220 + rpmRatio * 950, now, 0.05);
      this.engineGain.gain.setTargetAtTime(0.08 + rpmRatio * 0.1, now, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }

    if (sirenIntensity > 0.01 && !this.muted) {
      const wail = 660 + Math.sin(timeSec * 5.2) * 230;
      this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.055 * sirenIntensity, now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public playHorn() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.value = 349.23;
    osc2.frequency.value = 440.0;
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc1.connect(g);
    osc2.connect(g);
    g.connect(this.masterGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.3);
    osc2.stop(now + 0.3);
  }

  public playWeaponFire(weapon: WeaponId) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    if (weapon === 'emp') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
      return;
    }

    // Punchy filtered noise burst for Pistol / SMG / Melee
    const dur = weapon === 'unarmed' ? 0.09 : 0.14;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = weapon === 'smg' ? 1400 : weapon === 'pistol' ? 980 : 400;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(weapon === 'unarmed' ? 0.18 : 0.35, now);
    g.gain.exponentialRampToValueAtTime(0.01, now + dur);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  public playExplosion(heavy = true) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = heavy ? 0.85 : 0.45;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 480 : 680, now);
    filter.frequency.exponentialRampToValueAtTime(75, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.55 : 0.35, now);
    g.gain.exponentialRampToValueAtTime(0.01, now + dur);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);

    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(heavy ? 115 : 140, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    bg.gain.setValueAtTime(heavy ? 0.42 : 0.25, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    boom.connect(bg);
    bg.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.46);
  }

  public playChime(type: 'mission' | 'switch') {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = type === 'mission' ? [523.25, 659.25, 783.99, 1046.5] : [392, 523.25];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t0 = now + i * 0.08;
      g.gain.setValueAtTime(0.16, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  private startRadioLoop() {
    if (this.radioTimer !== null) return;
    // 120 BPM 16th-note pulse (~185ms step)
    this.radioTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.muted || this.radioStation === 'off') return;
      if (this.ctx.state !== 'running') return;

      const step = this.radioStep % 16;
      this.radioStep++;
      const now = this.ctx.currentTime;

      if (this.radioStation === 'wave103') {
        // 80s Miami Synthwave Arpeggio + Kick
        const arp = [220, 261.63, 329.63, 392, 329.63, 261.63, 220, 196];
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.value = arp[(step / 2) % arp.length];
          const f = this.ctx.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.value = 1100;
          g.gain.setValueAtTime(0.045, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(f);
          f.connect(g);
          g.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.24);
        }
        if (step % 4 === 0) {
          this.triggerKick(now, 0.09);
        }
      } else if (this.radioStation === 'vice_bounce') {
        // Bass-heavy Miami club groove
        const bass = [98, 98, 116.54, 130.81, 98, 98, 146.83, 130.81];
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = bass[(step / 2) % bass.length];
          g.gain.setValueAtTime(0.09, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.28);
        }
        if (step % 4 === 0) this.triggerKick(now, 0.12);
      } else if (this.radioStation === 'leonida_lofi') {
        // Warm sunset electric piano chords
        if (step === 0 || step === 8) {
          const chord = step === 0 ? [261.63, 329.63, 392, 493.88] : [220, 261.63, 329.63, 392];
          for (const freq of chord) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            g.gain.setValueAtTime(0.025, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.95);
          }
        }
      }
    }, 185);
  }

  private triggerKick(now: number, level: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public dispose() {
    if (this.radioTimer !== null) {
      clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
