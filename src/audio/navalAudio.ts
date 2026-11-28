import {
  DEFAULT_SUBDUED_MUSIC_VOLUME,
  MUSIC_TRACKS,
  buildTrackAudioUrl,
  clampMusicVolume,
  findNextCarouselIndex,
  getInstalledMusicFiles,
  isTrackAvailable,
  resolvePlayableTrackFilename,
  type MusicCarouselState,
} from '../game/musicCatalog';

export type MusicCondition = 'title' | 'cruising' | 'combat' | 'storm';

export class NavalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private seaGain: GainNode | null = null;
  private seaFilter: BiquadFilterNode | null = null;
  private muted = false;
  private volumeLevel = 0.72;
  private lastHoverAt = 0;
  private lastRustleAt = 0;

  // Streaming OGG/MP3 Soundtrack Carousel
  private availableFiles: string[] = getInstalledMusicFiles();
  private musicEl: HTMLAudioElement | null = null;
  private currentTrackIndex = 0;
  private musicVolume = DEFAULT_SUBDUED_MUSIC_VOLUME;
  private musicPlaying = false;
  private userPausedMusic = false;
  private autoplayBlocked = false;
  private forceMp3Fallback = false;
  private disposed = false;
  private fadeTimer: number | null = null;
  private fadeScale = 1;
  private gestureAttached = false;
  private boundGestureUnlock: (() => void) | null = null;
  private musicListeners = new Set<(state: MusicCarouselState) => void>();

  constructor() {
    this.initMusicCarousel();
  }

  private supportsOggAudio(): boolean {
    if (this.forceMp3Fallback) return false;
    if (typeof Audio === 'undefined') return true;
    try {
      const probe = new Audio();
      const canOpus = probe.canPlayType('audio/ogg; codecs="opus"');
      const canOgg = probe.canPlayType('audio/ogg');
      return canOpus === 'probably' || canOgg === 'probably' || canOgg === 'maybe';
    } catch {
      return false;
    }
  }

  private initMusicCarousel(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!this.supportsOggAudio()) {
      this.forceMp3Fallback = true;
    }
    const firstAvail = MUSIC_TRACKS.findIndex((t) => isTrackAvailable(t, this.availableFiles));
    if (firstAvail >= 0) {
      this.currentTrackIndex = firstAvail;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.loop = false;
    audio.volume = this.computeEffectiveMusicGain();
    audio.addEventListener('ended', this.handleTrackEnded);
    audio.addEventListener('error', this.handleTrackError);
    this.musicEl = audio;

    if (this.availableFiles.length > 0) {
      this.loadAndStartTrack(this.currentTrackIndex, true);
    }
    this.attachAutoplayUnlockListeners();
  }

  private attachAutoplayUnlockListeners(): void {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;
    const onGesture = (ev: Event) => {
      if (this.disposed) {
        this.removeAutoplayUnlockListeners();
        return;
      }
      const targetEl = ev.target instanceof Element ? ev.target : null;
      const isTransportBtn = Boolean(
        targetEl?.closest(
          '[data-testid="soundtrack-play-btn"], [data-testid="soundtrack-next-btn"], [data-testid="soundtrack-prev-btn"], [data-testid="controls-music-play-btn"], [data-testid="controls-music-next-btn"], [data-testid="controls-music-prev-btn"]',
        ),
      );
      if (
        !isTransportBtn &&
        !this.musicPlaying &&
        !this.userPausedMusic &&
        this.availableFiles.length > 0
      ) {
        this.autoplayBlocked = false;
        this.playCurrentTrack(true);
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    };
    this.boundGestureUnlock = onGesture as () => void;
    window.addEventListener('click', onGesture, { capture: true, passive: true });
    window.addEventListener('touchend', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });
    window.addEventListener('pointerup', onGesture, { capture: true, passive: true });
  }

  private removeAutoplayUnlockListeners(): void {
    if (!this.gestureAttached || !this.boundGestureUnlock || typeof window === 'undefined') return;
    window.removeEventListener('click', this.boundGestureUnlock, { capture: true });
    window.removeEventListener('touchend', this.boundGestureUnlock, { capture: true });
    window.removeEventListener('keydown', this.boundGestureUnlock, { capture: true });
    window.removeEventListener('pointerup', this.boundGestureUnlock, { capture: true });
    this.boundGestureUnlock = null;
    this.gestureAttached = false;
  }

  private handleTrackEnded = (): void => {
    if (this.userPausedMusic || this.disposed) return;
    this.nextMusicTrack();
  };

  private handleTrackError = (): void => {
    if (this.disposed) return;
    if (!this.forceMp3Fallback) {
      const track = MUSIC_TRACKS[this.currentTrackIndex];
      const mp3 = resolvePlayableTrackFilename(track.filename, this.availableFiles, true);
      if (mp3 && mp3.toLowerCase().endsWith('.mp3')) {
        this.forceMp3Fallback = true;
        this.loadAndStartTrack(this.currentTrackIndex, !this.userPausedMusic);
        return;
      }
    }
    this.musicPlaying = false;
    this.notifyMusicListeners();
  };

  private computeEffectiveMusicGain(): number {
    if (this.muted) return 0;
    const shapedMusic = Math.min(1, this.musicVolume * 1.55);
    return Math.max(
      0,
      Math.min(1, this.volumeLevel * shapedMusic * this.fadeScale),
    );
  }

  private applyMusicVolume(): void {
    if (this.musicEl) {
      this.musicEl.volume = this.computeEffectiveMusicGain();
    }
  }

  private startFadeIn(): void {
    if (typeof window === 'undefined') return;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.fadeScale = 0.35;
    this.applyMusicVolume();
    this.fadeTimer = window.setInterval(() => {
      this.fadeScale = Math.min(1, this.fadeScale + 0.16);
      this.applyMusicVolume();
      if (this.fadeScale >= 1 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 45);
  }

  private getResolvedTrackUrl(trackIndex: number): string | null {
    const track = MUSIC_TRACKS[trackIndex];
    const resolvedFile = resolvePlayableTrackFilename(
      track.filename,
      this.availableFiles,
      this.forceMp3Fallback || !this.supportsOggAudio(),
    );
    return resolvedFile ? buildTrackAudioUrl(resolvedFile) : null;
  }

  private loadAndStartTrack(index: number, autoStart: boolean): void {
    const safeIdx = ((index % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    this.currentTrackIndex = safeIdx;
    const nextSrc = this.getResolvedTrackUrl(safeIdx);

    if (!this.musicEl || !nextSrc) {
      if (this.musicEl) {
        this.musicEl.pause();
      }
      this.musicPlaying = false;
      this.notifyMusicListeners();
      return;
    }

    let resolvedHref = nextSrc;
    try {
      resolvedHref = new URL(nextSrc, window.location.href).href;
    } catch {
      // keep relative path
    }
    if (this.musicEl.src !== resolvedHref) {
      this.musicEl.src = nextSrc;
      this.musicEl.currentTime = 0;
    }

    if (autoStart && !this.userPausedMusic) {
      this.playCurrentTrack(true);
    } else {
      this.notifyMusicListeners();
    }
  }

  private playCurrentTrack(withFade: boolean): void {
    if (!this.musicEl || this.disposed) return;
    const nextSrc = this.getResolvedTrackUrl(this.currentTrackIndex);
    if (!nextSrc) {
      this.musicPlaying = false;
      this.notifyMusicListeners();
      return;
    }
    if (!this.musicEl.src) {
      this.musicEl.src = nextSrc;
    }
    if (withFade) {
      this.startFadeIn();
    } else {
      this.fadeScale = 1;
      this.applyMusicVolume();
    }
    const playPromise = this.musicEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (this.disposed) return;
          this.musicPlaying = true;
          this.autoplayBlocked = false;
          this.removeAutoplayUnlockListeners();
          this.notifyMusicListeners();
        })
        .catch((err: unknown) => {
          if (this.disposed) return;
          const errName =
            typeof err === 'object' && err !== null && 'name' in err
              ? String((err as { name?: unknown }).name)
              : '';
          if (errName === 'NotSupportedError' && !this.forceMp3Fallback) {
            const track = MUSIC_TRACKS[this.currentTrackIndex];
            const mp3 = resolvePlayableTrackFilename(track.filename, this.availableFiles, true);
            if (mp3 && mp3.toLowerCase().endsWith('.mp3')) {
              this.forceMp3Fallback = true;
              this.loadAndStartTrack(this.currentTrackIndex, !this.userPausedMusic);
              return;
            }
          }
          this.musicPlaying = false;
          this.autoplayBlocked = true;
          this.attachAutoplayUnlockListeners();
          this.notifyMusicListeners();
        });
    } else {
      this.musicPlaying = true;
      this.removeAutoplayUnlockListeners();
      this.notifyMusicListeners();
    }
  }

  public getMusicState(): MusicCarouselState {
    return {
      currentIndex: this.currentTrackIndex,
      playing: this.musicPlaying,
      musicVolume: this.musicVolume,
      availableCount: this.availableFiles.length,
      hasAudioFiles: this.availableFiles.length > 0,
      blockedByAutoplay: this.autoplayBlocked,
    };
  }

  public subscribeMusicState(listener: (state: MusicCarouselState) => void): () => void {
    this.musicListeners.add(listener);
    listener(this.getMusicState());
    return () => {
      this.musicListeners.delete(listener);
    };
  }

  private notifyMusicListeners(): void {
    const snap = this.getMusicState();
    for (const cb of this.musicListeners) cb(snap);
  }

  public selectMusicTrack(index: number): void {
    this.userPausedMusic = false;
    this.loadAndStartTrack(index, true);
  }

  public nextMusicTrack(): void {
    this.userPausedMusic = false;
    const nextIdx = findNextCarouselIndex(this.currentTrackIndex, 1, this.availableFiles);
    this.loadAndStartTrack(nextIdx, true);
  }

  public prevMusicTrack(): void {
    this.userPausedMusic = false;
    const prevIdx = findNextCarouselIndex(this.currentTrackIndex, -1, this.availableFiles);
    this.loadAndStartTrack(prevIdx, true);
  }

  public toggleMusicPlay(): void {
    if (this.musicPlaying) {
      this.userPausedMusic = true;
      this.musicEl?.pause();
      this.musicPlaying = false;
      this.notifyMusicListeners();
    } else {
      this.userPausedMusic = false;
      this.playCurrentTrack(true);
    }
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = clampMusicVolume(vol);
    this.applyMusicVolume();
    this.notifyMusicListeners();
  }

  public unlock(): void {
    if (typeof window === 'undefined' || this.disposed) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volumeLevel;
      this.masterGain.connect(this.ctx.destination);

      this.startSeaBed();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.musicPlaying && !this.userPausedMusic && this.availableFiles.length > 0) {
      this.autoplayBlocked = false;
      this.playCurrentTrack(true);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volumeLevel, this.ctx.currentTime, 0.06);
    }
    this.applyMusicVolume();
    if (!muted && !this.musicPlaying && !this.userPausedMusic && this.availableFiles.length > 0) {
      this.playCurrentTrack(true);
    }
  }

  public setMasterVolume(vol: number): void {
    this.volumeLevel = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.72));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volumeLevel, this.ctx.currentTime, 0.05);
    }
    this.applyMusicVolume();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicCondition(_cond: MusicCondition): void {
    // Real OGG soundtrack streams in sequential carousel mode independently of synth moods.
  }

  private startSeaBed(): void {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.seaFilter = filter;

    this.seaGain = this.ctx.createGain();
    this.seaGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(this.seaGain);
    this.seaGain.connect(this.masterGain);
    noise.start();
  }

  public updateSeaAmbience(speedRatio: number, stormIntensity: number): void {
    if (!this.ctx || !this.seaGain || !this.seaFilter || this.muted || this.ctx.state !== 'running') {
      return;
    }
    const clampedSpeed = Math.max(0, Math.min(1.4, speedRatio));
    const clampedStorm = Math.max(0, Math.min(1, stormIntensity));
    const targetCutoff = 280 + clampedSpeed * 420 + clampedStorm * 680;
    const targetGain = 0.1 + clampedSpeed * 0.08 + clampedStorm * 0.11;
    const now = this.ctx.currentTime;
    this.seaFilter.frequency.setTargetAtTime(targetCutoff, now, 0.18);
    this.seaGain.gain.setTargetAtTime(targetGain, now, 0.18);
  }

  public playCannon(crestBoosted: boolean): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const thump = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(crestBoosted ? 160 : 120, now);
    thump.frequency.exponentialRampToValueAtTime(32, now + 0.32);
    tg.gain.setValueAtTime(crestBoosted ? 0.45 : 0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.36);

    const len = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = crestBoosted ? 760 : 520;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playHit(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCollision(heavy: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(heavy ? 118 : 94, now);
    thud.frequency.exponentialRampToValueAtTime(28, now + 0.34);
    tg.gain.setValueAtTime(heavy ? 0.38 : 0.24, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.38);

    const len = Math.floor(this.ctx.sampleRate * 0.24);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.26));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = heavy ? 420 : 320;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.3 : 0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playSplash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playSurge(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.42);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playUiClick(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Tactile oak latch tap + taut hemp rope snap
    const wood = this.ctx.createOscillator();
    const wg = this.ctx.createGain();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(290, now);
    wood.frequency.exponentialRampToValueAtTime(118, now + 0.042);
    wg.gain.setValueAtTime(0.085, now);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    wood.connect(wg);
    wg.connect(this.masterGain);
    wood.start(now);
    wood.stop(now + 0.052);

    const len = Math.floor(this.ctx.sampleRate * 0.018);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    const snap = this.ctx.createBufferSource();
    snap.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2150;
    bp.Q.value = 2.4;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.048, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    snap.connect(bp);
    bp.connect(sg);
    sg.connect(this.masterGain);
    snap.start(now);
  }

  public playUiHover(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = performance.now();
    if (t - this.lastHoverAt < 75) return;
    this.lastHoverAt = t;
    const now = this.ctx.currentTime;
    // Soft parchment / canvas sail rustle
    const len = Math.floor(this.ctx.sampleRate * 0.032);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1480;
    filt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.022, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.034);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playSliderRustle(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = performance.now();
    if (t - this.lastRustleAt < 50) return;
    this.lastRustleAt = t;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.025);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playGramophoneClick(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const brass = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    brass.type = 'sine';
    brass.frequency.setValueAtTime(1180, now);
    brass.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    brass.connect(g);
    g.connect(this.masterGain);
    brass.start(now);
    brass.stop(now + 0.045);
  }

  public playBoarding(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 440, 587.33];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1800;
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.14, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.3);
    });
  }

  public playPickup(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.11, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.22);
    });
  }

  public playExplosion(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.65);
    sg.gain.setValueAtTime(0.5, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.7);

    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.32));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 650;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.36, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playThunder(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.1);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 260;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playBossHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [73.42, 110.0]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.96, now + 1.1);
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.2);
    }
  }

  public playHarpoon(reelSnap = false): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Metallic chain clink & heavy launch thump
    const clinkFreqs = reelSnap ? [880, 1174, 1568] : [640, 960];
    clinkFreqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + idx * 0.04 + 0.14);
      g.gain.setValueAtTime(0.16, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.18);
    });
  }

  public playSmoke(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.48));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1100, now);
    filt.frequency.exponentialRampToValueAtTime(320, now + 0.5);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    noise.connect(filt);
    filt.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);

    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(392, now);
    chime.frequency.exponentialRampToValueAtTime(246.94, now + 0.45);
    cg.gain.setValueAtTime(0.12, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    chime.connect(cg);
    cg.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.48);
  }

  public playStormWake(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [146.83, 220.0, 293.66, 440.0];
    chord.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.42);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1800;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.75);
    });
  }

  public playFireShot(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.36);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.34));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.setValueAtTime(1150, now);
    nf.frequency.exponentialRampToValueAtTime(420, now + 0.34);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.3, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playMineDrop(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.16);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
    this.playSplash();
  }

  public playKrakenRoar(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const f of [58, 86]) {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 1.25);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(340, now);
      filt.frequency.exponentialRampToValueAtTime(120, now + 1.25);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.35);
    }
  }

  public playWoodCreak(intensity = 0.6): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const amp = Math.max(0.1, Math.min(1, intensity));
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(112 + Math.random() * 28, now);
    osc.frequency.linearRampToValueAtTime(78 + Math.random() * 18, now + 0.28);
    filt.type = 'bandpass';
    filt.frequency.value = 340;
    filt.Q.value = 4.2;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075 * amp, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playRakingCrit(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.035);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + idx * 0.035 + 0.16);
      g.gain.setValueAtTime(0.14, now + idx * 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.2);
    });
  }

  public playLightningZap(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(185, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);

    const len = Math.floor(this.ctx.sampleRate * 0.18);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1600;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public dispose(): void {
    this.disposed = true;
    this.removeAutoplayUnlockListeners();
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl.removeEventListener('ended', this.handleTrackEnded);
      this.musicEl.removeEventListener('error', this.handleTrackError);
      this.musicEl.src = '';
      this.musicEl = null;
    }
    this.musicListeners.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
