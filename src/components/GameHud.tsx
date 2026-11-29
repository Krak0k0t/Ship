import React, { useEffect, useRef, useState } from 'react';
import {
  CloudLightning,
  Compass,
  Disc3,
  Flame,
  HeartHandshake,
  HeartPulse,
  Home,
  ListMusic,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Skull,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { MusicCarouselState, MusicTrackSpec } from '../game/musicCatalog';
import { MAX_ACTIVE_OFFICERS, WEATHER_SPECS } from '../game/campaign';
import { computeContractModifiers } from '../game/contracts';
import { MINE_COOLDOWN_SEC, type AmmoType, type PointOfSail } from '../game/sailingPhysics';
import type { KeyBindings } from '../game/settings';
import { getExtraT } from '../i18n/extraTranslations';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  getLanguageMeta,
  type LanguageCode,
} from '../i18n/translations';
import {
  BOSS_HP_THRESHOLDS,
  STREAK_WINDOW_SEC,
  classifyHullDelta,
  dispatchSparkBurst,
  getColorblindHullSymbol,
  getCrossedBossThresholds,
} from '../game/uiEffects';
import {
  RUN_RELIC_SPECS,
  type EndlessMutatorId,
  type RunRelicId,
  type WaveBountyId,
} from '../game/voyageSystems';
import { HARPOON_COOLDOWN_SEC, SMOKE_COOLDOWN_SEC } from '../game/abilities';
import type { HudSnapshot } from '../scene/NavalGymScene';
import { BrassCorners } from './BrassCorners';
import { HeadingChronometerTape } from './HeadingChronometerTape';
import { HUD } from './HUD';
import { RollingNumber } from './RollingNumber';

interface GameHudProps {
  hud: HudSnapshot;
  language: LanguageCode;
  doubloons: number;
  bindings: KeyBindings;
  muted: boolean;
  tuningOpen: boolean;
  isFullscreen: boolean;
  isMobile: boolean;
  colorblindMode?: boolean;
  reduceEffects?: boolean;
  uiScaleFactor?: number;
  onChangeLanguage: (lang: LanguageCode) => void;
  onStepSail: (delta: -1 | 1) => void;
  onSelectAmmo: (ammo: AmmoType) => void;
  onFire: (side: 'port' | 'starboard') => void;
  onFirePrimary: () => void;
  onTriggerSurge: () => void;
  onTriggerHarpoon: () => void;
  onTriggerSmoke: () => void;
  onTriggerStormWake: () => void;
  onDropMine: () => void;
  onBoard: () => void;
  onInteract: () => void;
  onClearWaypoint: () => void;
  onTouchSteer: (steer: number) => void;
  onToggleTuning: () => void;
  onOpenControls: () => void;
  onOpenChapters: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onReset: () => void;
  onReturnMenu: () => void;
  onPause: () => void;
  musicState?: MusicCarouselState;
  tracks?: readonly MusicTrackSpec[];
  onSelectTrack?: (index: number) => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
  onToggleMusicPlay?: () => void;
  onChangeMusicVolume?: (vol: number) => void;
  onSliderRustle?: () => void;
  onGramophoneClick?: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  language,
  doubloons,
  bindings,
  muted,
  tuningOpen,
  isFullscreen,
  isMobile,
  colorblindMode = false,
  reduceEffects = false,
  uiScaleFactor = 1,
  onChangeLanguage,
  onStepSail,
  onSelectAmmo,
  onFire,
  onFirePrimary,
  onTriggerSurge,
  onTriggerHarpoon,
  onTriggerSmoke,
  onTriggerStormWake,
  onDropMine,
  onBoard,
  onInteract,
  onClearWaypoint,
  onTouchSteer,
  onToggleTuning,
  onOpenControls,
  onOpenChapters,
  onToggleMute,
  onToggleFullscreen,
  onReset,
  onReturnMenu,
  onPause,
  musicState,
  tracks,
  onSelectTrack,
  onNextTrack,
  onPrevTrack,
  onToggleMusicPlay,
  onChangeMusicVolume,
  onSliderRustle,
  onGramophoneClick,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rtl = getLanguageMeta(language).rtl;
  const contractMods = computeContractModifiers(hud.activeContracts);

  const pointLabels: Record<PointOfSail, string> = {
    irons: t.pointHead,
    close: t.pointClose,
    beam: t.pointBeam,
    broad: t.pointBroad,
    run: t.pointRun,
  };

  const relicLabels: Record<RunRelicId, { name: string; desc: string }> = {
    stormCompass: { name: et.relicStormCompassName, desc: et.relicStormCompassDesc },
    alchemistPowder: { name: et.relicAlchemistPowderName, desc: et.relicAlchemistPowderDesc },
    vampiricTimber: { name: et.relicVampiricTimberName, desc: et.relicVampiricTimberDesc },
    thunderRod: { name: et.relicThunderRodName, desc: et.relicThunderRodDesc },
    corsairBounty: { name: et.relicCorsairBountyName, desc: et.relicCorsairBountyDesc },
    ironKeel: { name: et.relicIronKeelName, desc: et.relicIronKeelDesc },
    phantomSails: { name: et.relicPhantomSailsName, desc: et.relicPhantomSailsDesc },
    cursedLedger: { name: et.relicCursedLedgerName, desc: et.relicCursedLedgerDesc },
  };

  const mutatorLabels: Record<EndlessMutatorId, { name: string; desc: string }> = {
    galeForce: { name: et.mutatorGaleName, desc: et.mutatorGaleDesc },
    glassPowder: { name: et.mutatorGlassName, desc: et.mutatorGlassDesc },
    goldenTide: { name: et.mutatorGoldenName, desc: et.mutatorGoldenDesc },
    lightningSea: { name: et.mutatorLightningName, desc: et.mutatorLightningDesc },
  };

  const sailPct = `${Math.round(hud.sailLevel * 100)}%`;
  const headingDeg = Math.round(((hud.headingRad * 180) / Math.PI + 360) % 360);
  const windDeg = Math.round(((hud.windAngleRad * 180) / Math.PI + 360) % 360);
  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hullHp / Math.max(1, hud.hullMaxHp)) * 100)));
  const isLowHull = hpPct > 0 && hpPct <= 30;
  const isIdealWind = hud.pointOfSail === 'beam' || hud.pointOfSail === 'broad';
  const portCrestReady = hud.crestReady && hud.portCooldown <= 0.05;
  const stbdCrestReady = hud.crestReady && hud.stbdCooldown <= 0.05;
  const portLockedReady = hud.portTargetInArc && hud.portCooldown <= 0.05;
  const stbdLockedReady = hud.stbdTargetInArc && hud.stbdCooldown <= 0.05;

  const bossBarRef = useRef<HTMLDivElement | null>(null);
  const prevBossRef = useRef<{ hp: number | null; max: number | null }>({
    hp: hud.bossHp,
    max: hud.bossMaxHp,
  });
  const [bossShake, setBossShake] = useState(false);

  const prevCooldownsRef = useRef({
    port: hud.portCooldown,
    stbd: hud.stbdCooldown,
    harpoon: hud.harpoonCooldown,
    smoke: hud.smokeCooldown,
  });
  const portBtnRef = useRef<HTMLButtonElement | null>(null);
  const stbdBtnRef = useRef<HTMLButtonElement | null>(null);
  const [readyFlash, setReadyFlash] = useState({
    port: false,
    stbd: false,
    harpoon: false,
    smoke: false,
  });
  const [recoil, setRecoil] = useState({ port: false, stbd: false });

  const prevHpPctRef = useRef(hpPct);
  const [trailHpPct, setTrailHpPct] = useState(hpPct);
  const [hullHitFlash, setHullHitFlash] = useState(false);
  const [hullHealFlash, setHullHealFlash] = useState(false);

  useEffect(() => {
    const prevHp = prevHpPctRef.current;
    prevHpPctRef.current = hpPct;
    const delta = classifyHullDelta(prevHp, hpPct);
    if (delta === 'none') return;

    if (delta === 'damage') {
      setTrailHpPct(prevHp);
      if (!reduceEffects) {
        setHullHitFlash(true);
        if (typeof window !== 'undefined') {
          dispatchSparkBurst(20, window.innerHeight * 0.48, '#FF7256');
          dispatchSparkBurst(window.innerWidth - 20, window.innerHeight * 0.52, '#FFB84D');
        }
      }
      const dropTimer = window.setTimeout(() => setTrailHpPct(hpPct), 150);
      const flashTimer = window.setTimeout(() => setHullHitFlash(false), 430);
      return () => {
        window.clearTimeout(dropTimer);
        window.clearTimeout(flashTimer);
      };
    }

    setTrailHpPct(hpPct);
    if (!reduceEffects) {
      setHullHealFlash(true);
    }
    const healTimer = window.setTimeout(() => setHullHealFlash(false), 440);
    return () => window.clearTimeout(healTimer);
  }, [hpPct, reduceEffects]);

  useEffect(() => {
    const prev = prevCooldownsRef.current;
    const justFinished: Array<'port' | 'stbd' | 'harpoon' | 'smoke'> = [];
    if (prev.port > 0.05 && hud.portCooldown <= 0.05) justFinished.push('port');
    if (prev.stbd > 0.05 && hud.stbdCooldown <= 0.05) justFinished.push('stbd');
    if (prev.harpoon > 0.05 && hud.harpoonCooldown <= 0.05) justFinished.push('harpoon');
    if (prev.smoke > 0.05 && hud.smokeCooldown <= 0.05) justFinished.push('smoke');

    const portFired = hud.portCooldown > prev.port + 0.25;
    const stbdFired = hud.stbdCooldown > prev.stbd + 0.25;

    prevCooldownsRef.current = {
      port: hud.portCooldown,
      stbd: hud.stbdCooldown,
      harpoon: hud.harpoonCooldown,
      smoke: hud.smokeCooldown,
    };

    const timers: number[] = [];

    if (portFired || stbdFired) {
      setRecoil((cur) => ({
        port: cur.port || portFired,
        stbd: cur.stbd || stbdFired,
      }));
      if (portFired && portBtnRef.current) {
        const rect = portBtnRef.current.getBoundingClientRect();
        dispatchSparkBurst(rect.left + rect.width * 0.25, rect.top + rect.height * 0.5, '#FFD27D');
      }
      if (stbdFired && stbdBtnRef.current) {
        const rect = stbdBtnRef.current.getBoundingClientRect();
        dispatchSparkBurst(rect.right - rect.width * 0.25, rect.top + rect.height * 0.5, '#FFD27D');
      }
      timers.push(
        window.setTimeout(() => {
          setRecoil((cur) => ({
            port: portFired ? false : cur.port,
            stbd: stbdFired ? false : cur.stbd,
          }));
        }, 250),
      );
    }

    if (justFinished.length > 0) {
      setReadyFlash((cur) => {
        const next = { ...cur };
        for (const k of justFinished) next[k] = true;
        return next;
      });
      timers.push(
        window.setTimeout(() => {
          setReadyFlash((cur) => {
            const next = { ...cur };
            for (const k of justFinished) next[k] = false;
            return next;
          });
        }, 500),
      );
    }

    if (timers.length === 0) return;
    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [hud.portCooldown, hud.stbdCooldown, hud.harpoonCooldown, hud.smokeCooldown]);

  useEffect(() => {
    const prev = prevBossRef.current;
    const crossed = getCrossedBossThresholds(prev.hp, prev.max, hud.bossHp, hud.bossMaxHp);
    prevBossRef.current = { hp: hud.bossHp, max: hud.bossMaxHp };

    if (crossed.length === 0) return;
    setBossShake(true);
    const barEl = bossBarRef.current;
    if (barEl) {
      const rect = barEl.getBoundingClientRect();
      crossed.forEach((threshold) => {
        dispatchSparkBurst(
          rect.left + rect.width * threshold,
          rect.top + rect.height * 0.5,
          '#FFE082',
        );
      });
    }
    const timer = window.setTimeout(() => setBossShake(false), 260);
    return () => window.clearTimeout(timer);
  }, [hud.bossHp, hud.bossMaxHp]);

  const reloadMax = Math.max(0.2, hud.reloadMaxTime);
  const portFusePct = Math.max(0, Math.min(100, (1 - hud.portCooldown / reloadMax) * 100));
  const stbdFusePct = Math.max(0, Math.min(100, (1 - hud.stbdCooldown / reloadMax) * 100));
  const harpoonFusePct = Math.max(0, Math.min(100, (1 - hud.harpoonCooldown / HARPOON_COOLDOWN_SEC) * 100));
  const smokeFusePct = Math.max(0, Math.min(100, (1 - hud.smokeCooldown / SMOKE_COOLDOWN_SEC) * 100));
  const mineFusePct = Math.max(0, Math.min(100, (1 - hud.mineCooldown / MINE_COOLDOWN_SEC) * 100));
  const streakPct = Math.max(0, Math.min(100, (hud.comboTimer / STREAK_WINDOW_SEC) * 100));
  const moraleRounded = Math.round(hud.morale);
  const [minimapLegendOpen, setMinimapLegendOpen] = useState(false);
  const [gramophoneOpen, setGramophoneOpen] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const gramophoneWrapRef = useRef<HTMLDivElement | null>(null);
  const gramophoneDrawerRef = useRef<HTMLDivElement | null>(null);
  const activeTrack =
    musicState && tracks && tracks.length > 0
      ? tracks[musicState.currentIndex] ?? tracks[0]
      : null;

  useEffect(() => {
    if (!gramophoneOpen) return;
    const handleOutsidePointer = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      const inBtn = gramophoneWrapRef.current?.contains(target) ?? false;
      const inDrawer = gramophoneDrawerRef.current?.contains(target) ?? false;
      if (!inBtn && !inDrawer) {
        setGramophoneOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutsidePointer);
    return () => window.removeEventListener('pointerdown', handleOutsidePointer);
  }, [gramophoneOpen]);

  const cornerScale = isMobile ? Math.min(1.04, Math.max(0.9, uiScaleFactor)) : uiScaleFactor;

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="landscape-hud-root pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2 sm:p-3 lg:p-4"
    >
      {isLowHull && !reduceEffects && (
        <div
          aria-hidden="true"
          data-testid="low-hull-vignette"
          className="low-hull-vignette pointer-events-none fixed inset-0 z-0"
        />
      )}
      {hullHitFlash && !reduceEffects && (
        <div
          aria-hidden="true"
          data-testid="hull-hit-rim"
          className="hull-hit-rim pointer-events-none fixed inset-0 z-0"
        />
      )}
      {hud.offscreenTarget && (
        <div
          aria-hidden="true"
          data-testid="offscreen-target-marker"
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-100"
          style={{
            left: `${hud.offscreenTarget.xPct}%`,
            top: `${hud.offscreenTarget.yPct}%`,
          }}
        >
          <div
            className={`flex items-center gap-1 rounded-full border px-2 py-0.5 shadow-[0_6px_18px_rgba(2,5,16,0.72)] ${
              hud.offscreenTarget.isBoss
                ? 'border-[#FF7B54]/85 bg-[#2A0E12]/88 text-[#FFD27D]'
                : 'border-[#F4C97A]/55 bg-[#090F24]/86 text-[#F7EEDB]'
            }`}
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 12 12"
              className="shrink-0"
              style={{ transform: `rotate(${hud.offscreenTarget.angleDeg}deg)` }}
            >
              <polygon
                points="11,6 2,1.5 4.2,6 2,10.5"
                fill={hud.offscreenTarget.isBoss ? '#FF7B54' : '#FFD27D'}
              />
            </svg>
            <span className="font-mono-num text-[9.5px] font-extrabold tracking-tight">
              {hud.offscreenTarget.distMeters}m
            </span>
          </div>
        </div>
      )}
      {/* Top Group: Row + Chronometer Tape + Optional Boss Banner */}
      <div className="landscape-hud-top flex flex-col gap-1.5">
        <div className="landscape-hud-top flex flex-wrap items-start justify-between gap-2 min-[860px]:flex-nowrap">
          {/* Top-Left Compass + Speed + Hull + Sails (+ Combo Streak + Run Relics/Mutators) */}
          <div
            className="flex shrink-0 flex-col items-start gap-1.5"
            style={{
              transform: cornerScale !== 1 ? `scale(${cornerScale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            <div className="landscape-hud-card pointer-events-auto glass-obsidian animate-panel-in flex items-center gap-2 rounded-xl px-2.5 py-1.5 xl:gap-3 xl:rounded-2xl xl:px-3.5 xl:py-2">
              <svg
                width="42"
                height="42"
                viewBox="0 0 44 44"
                role="img"
                aria-label={`${headingDeg}° / ${windDeg}°`}
                className={`landscape-hud-compass h-8 w-8 shrink-0 transition-all duration-300 xl:h-[42px] xl:w-[42px] ${
                  isIdealWind
                    ? 'drop-shadow-[0_0_12px_rgba(123,224,255,0.65)]'
                    : 'drop-shadow-[0_0_8px_rgba(255,184,77,0.3)]'
                }`}
              >
                <defs>
                  <radialGradient id="compassFace" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#141E42" />
                    <stop offset="100%" stopColor="#070B19" />
                  </radialGradient>
                </defs>
                <circle
                  cx="22"
                  cy="22"
                  r="20"
                  fill="url(#compassFace)"
                  stroke={isIdealWind ? '#7BE0FF' : '#F4C97A'}
                  strokeOpacity={isIdealWind ? '0.85' : '0.55'}
                  strokeWidth={isIdealWind ? '1.8' : '1.5'}
                />
                <circle cx="22" cy="22" r="15.5" fill="none" stroke="#F4C97A" strokeOpacity="0.18" strokeDasharray="2 3" />
                <g transform={`translate(22 22) rotate(${windDeg})`}>
                  <polygon points="0,-17 3.8,-8.5 -3.8,-8.5" fill="#70C2FF" />
                </g>
                <g transform={`translate(22 22) rotate(${headingDeg})`}>
                  <polygon points="0,-14.5 4.2,6 0,3 -4.2,6" fill="#FFB84D" />
                </g>
                <circle cx="22" cy="22" r="2.6" fill="#FFF7E6" />
              </svg>

              <div className="flex flex-col gap-0.5 xl:gap-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-num text-base font-extrabold text-[#FFF8EA] xl:text-xl">
                    {hud.speedKnots.toFixed(1)}
                  </span>
                  <span className="text-[10.5px] font-semibold text-[#D8D0C2] xl:text-xs">{t.knots}</span>
                  <span aria-hidden="true" className="text-[#F4C97A]/45">
                    ·
                  </span>
                  <span className="text-[10.5px] font-bold tracking-wide text-[#84CEFF] xl:text-xs">
                    {pointLabels[hud.pointOfSail]}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] xl:gap-2 xl:text-xs">
                  <div className="flex items-center gap-1" aria-label={t.hull}>
                    <span className="landscape-hide hidden font-semibold text-[#D8D0C2] xl:inline">{t.hull}</span>
                    {colorblindMode && (
                      <span
                        data-testid="colorblind-hull-shape"
                        aria-hidden="true"
                        className={`text-[10px] leading-none font-black ${
                          hpPct > 50 ? 'text-emerald-300' : hpPct > 25 ? 'text-amber-300' : 'text-rose-300'
                        }`}
                      >
                        {getColorblindHullSymbol(hpPct)}
                      </span>
                    )}
                    <div
                      className={`ui-rope-track h-2 w-12 overflow-hidden rounded-full p-[1px] ring-1 transition-shadow duration-200 xl:h-2.5 xl:w-16 ${
                        hullHealFlash
                          ? 'ring-[#54F2A8] shadow-[0_0_12px_rgba(84,242,168,0.65)]'
                          : hullHitFlash
                            ? 'ring-[#FF6B54] shadow-[0_0_12px_rgba(255,107,84,0.65)]'
                            : 'ring-[#F4C97A]/35'
                      }`}
                    >
                      <div className="relative h-full w-full overflow-hidden rounded-full">
                        <div
                          data-testid="hull-damage-trail"
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#FFF1C4] to-[#FF7B54] opacity-85 transition-all duration-500 ease-out"
                          style={{ width: `${trailHpPct}%` }}
                        />
                        <div
                          className={`relative h-full rounded-full transition-all duration-150 ${
                            hpPct > 50
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                              : hpPct > 25
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-300 shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                                : 'bg-gradient-to-r from-rose-600 to-orange-400 shadow-[0_0_10px_rgba(244,63,94,0.55)]'
                          }`}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <span aria-hidden="true" className="text-[#F4C97A]/35">
                    ·
                  </span>

                  <div className="flex items-center gap-1">
                    <span className="landscape-hide hidden font-semibold text-[#D8D0C2] xl:inline">{t.sails}</span>
                    <button
                      type="button"
                      aria-label="Sails -"
                      onClick={() => onStepSail(-1)}
                      disabled={hud.sailLevel <= 0}
                      className="btn-premium flex h-4 w-4 cursor-pointer items-center justify-center rounded border border-[#F4C97A]/30 bg-gradient-to-b from-[#131C3E] to-[#090E22] text-[11px] font-bold text-[#F5EAD2] hover:border-[#FFB84D] disabled:opacity-35 xl:h-5 xl:w-5 xl:rounded-md xl:text-xs"
                    >
                      −
                    </button>
                    <span className="font-mono-num min-w-[28px] text-center text-[10.5px] font-bold text-[#F4C97A] xl:min-w-[34px] xl:text-xs">
                      {sailPct}
                    </span>
                    <button
                      type="button"
                      aria-label="Sails +"
                      onClick={() => onStepSail(1)}
                      disabled={hud.sailLevel >= 1}
                      className="btn-premium flex h-4 w-4 cursor-pointer items-center justify-center rounded border border-[#F4C97A]/30 bg-gradient-to-b from-[#131C3E] to-[#090E22] text-[11px] font-bold text-[#F5EAD2] hover:border-[#FFB84D] disabled:opacity-35 xl:h-5 xl:w-5 xl:rounded-md xl:text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {hud.comboStreak >= 2 && (
              <div
                data-testid="combo-streak-badge"
                className="pointer-events-none glass-obsidian-strong animate-panel-in glow-amber relative overflow-hidden rounded-xl border border-[#FFD27D]/60 px-2.5 py-1"
              >
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-num text-xs font-black text-[#FFE082] xl:text-sm">
                    ×{hud.comboStreak}
                  </span>
                  <span className="text-[9.5px] font-extrabold tracking-[0.14em] text-[#F4C97A] uppercase">
                    {t.streakLabel}
                  </span>
                </div>
                <div className="mt-0.5 h-[2px] w-full overflow-hidden rounded-full bg-[#070B19]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF9838] to-[#FFF2B2] transition-all duration-100"
                    style={{ width: `${streakPct}%` }}
                  />
                </div>
              </div>
            )}

            {(hud.activeRelics.length > 0 || hud.activeMutators.length > 0) && (
              <div
                data-testid="hud-relics-mutators-strip"
                className="landscape-hide pointer-events-auto flex max-w-[390px] flex-wrap items-center gap-1"
              >
                {hud.activeRelics.map((relicId) => {
                  const accent = RUN_RELIC_SPECS[relicId]?.accent ?? 'gold';
                  const chipStyle =
                    accent === 'crimson'
                      ? 'border-[#FF7B54]/55 bg-[#2A1014]/90 text-[#FFB48A]'
                      : accent === 'azure'
                        ? 'border-[#7BE0FF]/55 bg-[#0D2138]/90 text-[#9CE6FF]'
                        : accent === 'emerald'
                          ? 'border-emerald-400/55 bg-[#0D2620]/90 text-emerald-300'
                          : accent === 'violet'
                            ? 'border-[#C77DFF]/55 bg-[#201235]/90 text-[#E0B3FF]'
                            : 'border-[#FFD27D]/55 bg-[#251C0E]/90 text-[#FFE082]';
                  return (
                    <div
                      key={relicId}
                      data-testid={`hud-relic-${relicId}`}
                      className={`hud-tip-host flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold shadow-[0_4px_12px_rgba(2,5,16,0.55)] ${chipStyle}`}
                    >
                      <Sparkles className="h-2.5 w-2.5 shrink-0" />
                      <span>{relicLabels[relicId].name}</span>
                      <span
                        className="hud-tooltip"
                        style={{ bottom: 'auto', top: 'calc(100% + 6px)' }}
                      >
                        {et.hudRelicsLabel}: {relicLabels[relicId].desc}
                      </span>
                    </div>
                  );
                })}
                {hud.activeMutators.map((mutId) => (
                  <div
                    key={mutId}
                    data-testid={`hud-mutator-${mutId}`}
                    className="hud-tip-host flex items-center gap-1 rounded-lg border border-[#C77DFF]/55 bg-[#1D0F30]/92 px-2 py-0.5 text-[10px] font-extrabold text-[#E5C2FF] shadow-[0_4px_12px_rgba(2,5,16,0.55)]"
                  >
                    <Zap className="h-2.5 w-2.5 shrink-0 text-[#D99BFF]" />
                    <span>{mutatorLabels[mutId].name}</span>
                    <span
                      className="hud-tooltip"
                      style={{ bottom: 'auto', top: 'calc(100% + 6px)' }}
                    >
                      {mutatorLabels[mutId].desc}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {hud.windGustActive && (
              <div
                data-testid="hud-wind-gust-badge"
                className="landscape-hide pointer-events-none flex items-center gap-1.5 rounded-lg border border-[#7BE0FF]/65 bg-[#0C2136]/92 px-2.5 py-1 text-[11px] font-extrabold text-[#9CE6FF] shadow-[0_6px_16px_rgba(2,5,16,0.65)]"
              >
                <Wind className="h-3.5 w-3.5 text-[#7BE0FF]" />
                <span>{et.windGustActiveLabel}</span>
              </div>
            )}
            {hud.vortexBoostActive && (
              <div
                data-testid="hud-vortex-boost-badge"
                className="landscape-hide pointer-events-none flex items-center gap-1.5 rounded-lg border border-[#54F2D0]/65 bg-[#0A2628]/92 px-2.5 py-1 text-[11px] font-extrabold text-[#8EFCE8] shadow-[0_6px_16px_rgba(2,5,16,0.65)]"
              >
                <Waves className="h-3.5 w-3.5 text-[#54F2D0]" />
                <span>{et.vortexBoostLabel}</span>
              </div>
            )}
          </div>

        {/* Top-Right Wind Compass, Telemetry & System Actions */}
        <div
          className="landscape-hud-top pointer-events-auto flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end min-[860px]:flex-nowrap"
          style={{
            transform: cornerScale !== 1 ? `scale(${cornerScale})` : undefined,
            transformOrigin: 'top right',
          }}
        >
          {/* Top-Right Dedicated Wind Compass */}
          <div
            data-testid="wind-compass-badge"
            className={`landscape-hud-card glass-obsidian animate-panel-in flex shrink-0 items-center gap-1.5 rounded-xl border px-2 py-1 xl:gap-2 xl:rounded-2xl xl:px-3 xl:py-1.5 ${
              isIdealWind
                ? 'border-[#7BE0FF]/55 shadow-[0_0_12px_rgba(123,224,255,0.28)]'
                : 'border-[#F4C97A]/25'
            }`}
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              role="img"
              aria-label={`${t.windLabel ?? 'Wind'} ${windDeg}° ${hud.windSpeedKnots} ${t.knots}`}
              className="h-7 w-7 shrink-0 xl:h-[32px] xl:w-[32px]"
            >
              <circle
                cx="18"
                cy="18"
                r="16"
                fill="#070B19"
                stroke={isIdealWind ? '#7BE0FF' : '#F4C97A'}
                strokeOpacity="0.5"
                strokeWidth="1.4"
              />
              <circle cx="18" cy="18" r="11.5" fill="none" stroke="#7BE0FF" strokeOpacity="0.18" strokeDasharray="2 2.5" />
              <text x="18" y="6.8" textAnchor="middle" fill="#F4C97A" fillOpacity="0.72" fontSize="5" fontWeight="700">
                N
              </text>
              <g transform={`translate(18 18) rotate(${(windDeg + 180) % 360})`} style={{ transition: 'transform 160ms linear' }}>
                <polygon points="0,-12 3.4,-2 0,-4.4 -3.4,-2" fill="#7BE0FF" />
                <line x1="0" y1="-4" x2="0" y2="10.5" stroke="#7BE0FF" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.78" />
                <circle cx="0" cy="0" r="1.9" fill="#FFF8EA" />
              </g>
            </svg>
            <div className="leading-tight">
              <p className="hidden text-[10px] font-bold tracking-[0.12em] text-[#7BE0FF]/90 uppercase xl:block">
                {t.windLabel ?? 'Wind'}
              </p>
              <div className="flex flex-col leading-none xl:flex-row xl:items-baseline xl:gap-1">
                <div className="flex items-baseline gap-0.5">
                  <span className="font-mono-num text-[11px] font-extrabold text-[#FFF7E6] xl:text-sm">
                    {hud.windSpeedKnots}
                  </span>
                  <span className="text-[9.5px] font-semibold text-[#D8D0C2] xl:text-[10px]">{t.knots}</span>
                </div>
                <span className="font-mono-num text-[9.5px] font-bold text-[#7BE0FF]/85 xl:text-[10px]">
                  {windDeg}°
                </span>
              </div>
            </div>
          </div>

          <div className="landscape-hud-card glass-obsidian animate-panel-in flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-1 xl:gap-2.5 xl:rounded-2xl xl:px-3.5 xl:py-1.5">
            <div>
              <p className="text-[8.5px] font-bold tracking-[0.1em] text-[#F4C97A]/80 uppercase xl:text-[10px]">
                {t.actLabel}
              </p>
              <p className="font-mono-num text-[11px] font-extrabold text-[#FFD27D] xl:text-sm">
                {hud.playMode === 'endless' ? '∞' : `${hud.act}/3`}
              </p>
            </div>
            <div className="h-5 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:h-6" />
            <div>
              <p className="text-[8.5px] font-bold tracking-[0.1em] text-[#F4C97A]/80 uppercase xl:text-[10px]">
                {t.waveLabel}
              </p>
              <p className="font-mono-num text-[11px] font-extrabold text-[#8CE2FF] xl:text-sm">
                {hud.playMode === 'endless' ? hud.wave : `${hud.wave}/2`}
              </p>
            </div>
            <div className="h-5 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:h-6" />
            <div>
              <p className="text-[8.5px] font-bold tracking-[0.1em] text-[#F4C97A]/80 uppercase xl:text-[10px]">
                {t.ships}
              </p>
              <p className="font-mono-num text-[11px] font-extrabold text-[#FFF7E6] xl:text-sm">
                {hud.sunkCount}/{hud.targetShips}
              </p>
            </div>
            <div className="h-5 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:h-6" />
            <div>
              <p className="text-[8.5px] font-bold tracking-[0.1em] text-[#F4C97A]/80 uppercase xl:text-[10px]">
                {t.score}
              </p>
              <p className="font-mono-num text-[11px] font-extrabold text-[#FFB84D] xl:text-sm">
                <RollingNumber value={hud.score} />
              </p>
            </div>
            <div className="landscape-hide hidden h-6 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:block" />
            <div data-testid="hud-weather-badge" className="landscape-hide hidden items-center gap-1 text-xs font-bold text-[#9CE6FF] xl:flex">
              {hud.weather === 'calm' ? (
                <Sun className="h-3.5 w-3.5 text-[#FFD27D]" />
              ) : hud.weather === 'tailwind' ? (
                <Wind className="h-3.5 w-3.5 text-[#7BE0FF]" />
              ) : (
                <CloudLightning className="h-3.5 w-3.5 text-[#D98CFF]" />
              )}
              <span>{t[WEATHER_SPECS[hud.weather].labelKey]}</span>
            </div>
            {hud.activeOfficers.length > 0 && (
              <>
                <div className="landscape-hide hidden h-6 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:block" />
                <div className="landscape-hide hidden items-center gap-1 text-xs font-bold text-[#FFD27D] xl:flex">
                  <Users className="h-3.5 w-3.5" />
                  <span className="font-mono-num">
                    {hud.activeOfficers.length}/{MAX_ACTIVE_OFFICERS}
                  </span>
                  {hud.surgeonActive && (
                    <span
                      title={et.officerSurgeonName}
                      data-testid="hud-surgeon-badge"
                      className="inline-flex items-center text-emerald-300"
                    >
                      <HeartPulse className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </>
            )}
            {hud.merchantBuffs.purchasesCount > 0 && (
              <>
                <div className="landscape-hide hidden h-6 w-px bg-gradient-to-b from-transparent via-emerald-400/35 to-transparent xl:block" />
                <div
                  data-testid="hud-merchant-buffs-badge"
                  title={et.merchantBuffsActive}
                  className="landscape-hide hidden items-center gap-1 text-xs font-extrabold text-emerald-300 xl:flex"
                >
                  <Store className="h-3.5 w-3.5" />
                  <span className="font-mono-num">×{hud.merchantBuffs.purchasesCount}</span>
                </div>
              </>
            )}
            {hud.activeContracts.length > 0 && (
              <>
                <div className="h-5 w-px bg-gradient-to-b from-transparent via-[#FF7B54]/40 to-transparent xl:h-6" />
                <div
                  data-testid="hud-contracts-badge"
                  className="flex items-center gap-0.5 text-[11px] font-extrabold text-[#FF9C7A] xl:gap-1 xl:text-xs"
                >
                  <Skull className="h-3 w-3 text-[#FF7B54] xl:h-3.5 xl:w-3.5" />
                  <span className="font-mono-num">+{contractMods.doubloonBonusPct}%</span>
                </div>
              </>
            )}
            <div className="landscape-hide hidden h-6 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:block" />
            <div
              data-testid="hud-morale-badge"
              tabIndex={-1}
              className="hud-tip-host landscape-hide hidden items-center gap-1 text-xs font-bold xl:flex"
            >
              <HeartHandshake
                className={`h-3.5 w-3.5 ${
                  moraleRounded >= 75
                    ? 'text-emerald-300'
                    : moraleRounded >= 40
                      ? 'text-[#FFD27D]'
                      : 'text-rose-400'
                }`}
              />
              <span
                className={`font-mono-num ${
                  moraleRounded >= 75
                    ? 'text-emerald-300'
                    : moraleRounded >= 40
                      ? 'text-[#FFE082]'
                      : 'text-rose-300'
                }`}
              >
                {moraleRounded}%
              </span>
              <span className="hud-tooltip" style={{ bottom: 'auto', top: 'calc(100% + 8px)' }}>
                {et.moraleLabel} · {moraleRounded >= 75 ? et.moraleHigh : moraleRounded < 40 ? et.moraleLow : `${moraleRounded}%`} — {et.tipMorale}
              </span>
            </div>
            <div className="landscape-hide h-5 w-px bg-gradient-to-b from-transparent via-[#F4C97A]/30 to-transparent xl:h-6" />
            <div
              data-doubloons-wallet="true"
              className="landscape-hide rounded-lg px-0.5 py-0.5 transition-shadow xl:px-1.5"
            >
              <p className="text-[8.5px] font-bold tracking-[0.1em] text-[#F4C97A]/80 uppercase xl:text-[10px]">
                {t.doubloonsLabel}
              </p>
              <p className="font-mono-num text-[11px] font-extrabold text-[#FFE082] xl:text-sm">
                <RollingNumber value={doubloons + hud.runDoubloonsBonus} />
              </p>
            </div>
          </div>

          <div className="landscape-hud-card glass-obsidian animate-panel-in flex shrink-0 flex-nowrap items-center gap-0.5 rounded-xl p-1 xl:gap-1 xl:rounded-2xl xl:p-1.5">
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none flex items-center gap-0.5 rounded-lg bg-[#0A0F24]/80 px-1.5 py-1 text-[10.5px] font-bold text-[#F7EEDB] xl:hidden"
              >
                {LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.shortCode ??
                  language.toUpperCase()}
                <span className="text-[8px] opacity-70">▾</span>
              </span>
              <select
                aria-label={t.languageLabel}
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="absolute inset-0 h-full w-full cursor-pointer rounded-lg bg-[#0A0F24]/80 px-1 py-1 text-[10.5px] font-semibold text-[#F7EEDB] opacity-0 outline-none xl:static xl:h-auto xl:w-auto xl:max-w-[112px] xl:truncate xl:px-2 xl:py-1.5 xl:text-xs xl:opacity-100"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-[#0B1024] text-[#F5EAD2]">
                    {opt.shortCode} · {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label={t.tuning}
              onClick={onToggleTuning}
              className={`btn-premium flex cursor-pointer items-center gap-1.5 rounded-lg border p-1 text-xs font-bold xl:p-1.5 2xl:px-2.5 ${
                tuningOpen
                  ? 'border-[#FFB84D] bg-gradient-to-b from-[#FFB84D]/25 to-[#D97224]/20 text-[#FFF7E6] glow-amber'
                  : 'border-transparent text-[#E6DEC8] hover:bg-[#17224B]/80'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">{t.tuning}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-chapters-btn"
              aria-label={et.chaptersBtn}
              onClick={onOpenChapters}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#9CE6FF] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              <MapIcon className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-controls-btn"
              aria-label={et.controlsBtn}
              onClick={onOpenControls}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#FFD27D] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              <Sliders className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
            </button>

            {musicState && activeTrack && tracks && (
              <div ref={gramophoneWrapRef} className="relative flex items-center">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-soundtrack-btn"
                  data-gramophone-btn="true"
                  aria-label={et.gramophoneLabel}
                  aria-expanded={gramophoneOpen}
                  title={et.gramophoneLabel}
                  onClick={() => {
                    onGramophoneClick?.();
                    setGramophoneOpen((v) => !v);
                  }}
                  className={`btn-premium cursor-pointer rounded-lg p-1 hover:bg-[#17224B]/80 xl:p-1.5 ${
                    gramophoneOpen || musicState.playing
                      ? 'text-[#FFB84D] hover:text-[#FFE082]'
                      : 'text-[#D8D0C2] hover:text-white'
                  }`}
                >
                  <Disc3
                    data-testid="hud-gramophone-disc"
                    className={`h-3.5 w-3.5 xl:h-4 xl:w-4 ${
                      musicState.playing && !reduceEffects ? 'animate-gramophone-spin' : ''
                    }`}
                  />
                </button>
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
              onClick={onToggleFullscreen}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#E6DEC8] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5 xl:h-4 xl:w-4" /> : <Maximize2 className="h-3.5 w-3.5 xl:h-4 xl:w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? t.unmute : t.mute}
              onClick={onToggleMute}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#E6DEC8] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400 xl:h-4 xl:w-4" /> : <Volume2 className="h-3.5 w-3.5 xl:h-4 xl:w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={t.reset}
              onClick={onReset}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#E6DEC8] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={t.menu}
              onClick={onReturnMenu}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#E6DEC8] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              <Home className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={t.pause}
              onClick={onPause}
              className="btn-premium cursor-pointer rounded-lg p-1 text-[#E6DEC8] hover:bg-[#17224B]/80 hover:text-white xl:p-1.5"
            >
              <Pause className="h-3.5 w-3.5 xl:h-4 xl:w-4" />
            </button>
          </div>
        </div>
      </div>

      {gramophoneOpen && musicState && activeTrack && tracks && (
        <div
          ref={gramophoneDrawerRef}
          data-testid="hud-soundtrack-drawer"
          className="pointer-events-auto glass-obsidian-strong animate-panel-in fixed top-14 right-2 z-50 flex w-[274px] max-w-[calc(100vw-1rem)] flex-col gap-1.5 rounded-2xl border border-[#F4C97A]/35 px-3 py-2.5 shadow-[0_14px_34px_rgba(2,5,16,0.88)] backdrop-blur-md sm:top-13 sm:right-3 sm:w-[292px]"
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.08em] text-[#F4C97A]/85 uppercase">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Disc3
                className={`h-3.5 w-3.5 shrink-0 text-[#FFB84D] ${
                  musicState.playing && !reduceEffects ? 'animate-gramophone-spin' : ''
                }`}
              />
              {et.gramophoneLabel}
            </span>
            <span className="font-mono-num whitespace-nowrap text-[#D6D0C4]/80">
              {musicState.currentIndex + 1}/{tracks.length}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p
              data-testid="hud-soundtrack-current-title"
              className="min-w-0 flex-1 truncate text-xs font-extrabold text-[#FFF7E6]"
            >
              {et[activeTrack.titleKey] ?? activeTrack.defaultTitle}
            </p>

            <div className="flex items-center gap-1">
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-soundtrack-prev-btn"
                data-gramophone-btn="true"
                aria-label={et.musicPrevTrack}
                onClick={() => {
                  onGramophoneClick?.();
                  onPrevTrack?.();
                }}
                className="cursor-pointer rounded-lg p-1 text-[#E5DEC9] transition-all hover:scale-105 hover:bg-white/10 hover:text-[#FFF7E6]"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-soundtrack-play-btn"
                data-gramophone-btn="true"
                aria-label={musicState.playing ? et.musicPause : et.musicPlay}
                onClick={() => {
                  onGramophoneClick?.();
                  onToggleMusicPlay?.();
                }}
                className="cursor-pointer rounded-lg border border-[#F4C97A]/40 bg-[#1B1626]/80 p-1 text-[#FFE082] transition-all hover:scale-105 hover:border-[#FFB84D] hover:text-white"
              >
                {musicState.playing ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-soundtrack-next-btn"
                data-gramophone-btn="true"
                aria-label={et.musicNextTrack}
                onClick={() => {
                  onGramophoneClick?.();
                  onNextTrack?.();
                }}
                className="cursor-pointer rounded-lg p-1 text-[#E5DEC9] transition-all hover:scale-105 hover:bg-white/10 hover:text-[#FFF7E6]"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-soundtrack-playlist-toggle"
                data-gramophone-btn="true"
                aria-label={et.musicListToggle}
                aria-expanded={playlistOpen}
                onClick={() => {
                  onGramophoneClick?.();
                  setPlaylistOpen((v) => !v);
                }}
                className={`cursor-pointer rounded-lg p-1 transition-all hover:scale-105 ${
                  playlistOpen
                    ? 'bg-[#12253E] text-[#8CE2FF]'
                    : 'text-[#D2CCC0] hover:bg-white/10 hover:text-white'
                }`}
              >
                <ListMusic className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-[10px] font-bold text-[#D6D0C4]">
            <Volume2 className="h-3 w-3 shrink-0 text-[#F4C97A]" />
            <input
              type="range"
              data-testid="hud-soundtrack-volume-slider"
              aria-label={et.musicVolLabel}
              min={0}
              max={100}
              value={Math.round(musicState.musicVolume * 100)}
              onChange={(e) => {
                onChangeMusicVolume?.(Number(e.target.value) / 100);
                onSliderRustle?.();
              }}
              className="wax-slider w-full cursor-pointer"
            />
            <span className="font-mono-num w-7 text-right text-[#FFE082]">
              {Math.round(musicState.musicVolume * 100)}%
            </span>
          </label>

          {playlistOpen && (
            <div
              data-testid="hud-soundtrack-playlist-drawer"
              className="mt-1 flex max-h-44 flex-col gap-1 overflow-y-auto rounded-xl border border-[#F4C97A]/25 bg-[#080D20]/92 p-1.5"
            >
              {tracks.map((tr, idx) => {
                const selected = idx === musicState.currentIndex;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`hud-soundtrack-item-${tr.id}`}
                    data-gramophone-btn="true"
                    onClick={() => {
                      onGramophoneClick?.();
                      onSelectTrack?.(idx);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2 py-1 text-left transition ${
                      selected
                        ? 'border-[#F4C97A]/60 bg-[#1B172C] text-[#FFF7E6]'
                        : 'border-white/5 bg-[#0D132B]/70 text-[#D0CABF] hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold leading-tight">
                        {idx + 1}. {et[tr.titleKey] ?? tr.defaultTitle}
                      </p>
                      <p className="truncate text-[9px] text-[#8CE2FF]/80 leading-tight">
                        {et[tr.situationKey] ?? tr.defaultSituation}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Centered Sliding Compass Tape (xl+) & Optional Flagship Galleon Boss HP Banner */}
      <div className="pointer-events-none mx-auto flex w-full max-w-xs flex-col items-center gap-1.5 xl:max-w-sm">
        <div className="landscape-hide hidden xl:block">
          <HeadingChronometerTape
            headingDeg={headingDeg}
            windDeg={windDeg}
            idealWind={isIdealWind}
          />
        </div>

        {hud.bossHp !== null && hud.bossMaxHp !== null && (
          <div
            className={`landscape-hud-card glass-obsidian-strong animate-panel-in relative w-full rounded-xl border px-3 py-1.5 xl:rounded-2xl xl:px-4 xl:py-2.5 ${
              hud.bossEnraged
                ? 'border-[#FF5A42]/85 glow-crimson'
                : 'border-[#FFB84D]/50'
            } ${bossShake ? 'animate-boss-hit' : ''}`}
          >
            <BrassCorners size={10} />
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-extrabold tracking-wide text-[#FFD27D] xl:mb-1.5 xl:text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-display tracking-[0.06em]">{t[hud.bossKey]}</span>
                {hud.bossEnraged && (
                  <span
                    data-testid="boss-enraged-tag"
                    className="inline-flex items-center gap-0.5 rounded bg-[#9E1C16]/80 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-[#FFE0C4] uppercase"
                  >
                    <Flame className="h-2.5 w-2.5 text-[#FF8A5C]" />
                    <span>II</span>
                  </span>
                )}
              </div>
              <span className="font-mono-num text-[#FFF7E6]">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div
              ref={bossBarRef}
              className="ui-rope-track relative h-2 w-full overflow-hidden rounded-full p-[1px] ring-1 ring-[#FFB84D]/40 xl:h-2.5"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B8241C] via-[#E85B38] to-[#FFD27D] shadow-[0_0_14px_rgba(255,148,56,0.6)] transition-all duration-200"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                }}
              />
              {BOSS_HP_THRESHOLDS.map((tick) => (
                <span
                  key={tick}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-px bg-[#FFF3C4]/45"
                  style={{ left: `${tick * 100}%` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>

      {/* Left-Bottom Tactical Stack above Radar (desktop only, avoids mobile joystick/minimap collision) */}
      {!isMobile && (
      <div className="pointer-events-none fixed bottom-[112px] left-3 z-20 hidden flex-col items-start gap-1.5 md:flex xl:bottom-[124px] xl:left-4">
        {hud.waveBounty && (() => {
          const bountyTitleMap: Record<WaveBountyId, string> = {
            crestHits: et.bountyCrestHits,
            ramOrBoard: et.bountyRamOrBoard,
            rideGusts: et.bountyRideGusts,
            kegOrMine: et.bountyKegOrMine,
            huntCaptain: et.bountyHuntCaptain,
            destroyBeacon: et.bountyDestroyBeacon,
            stormHold: et.bountyStormHold,
          };
          const b = hud.waveBounty;
          const pct = Math.max(0, Math.min(100, (b.progress / Math.max(1, b.target)) * 100));
          return (
            <div
              data-testid="hud-wave-bounty-card"
              className={`flex min-w-[186px] max-w-[228px] flex-col gap-1 rounded-xl border px-3 py-1.5 text-xs shadow-[0_8px_22px_rgba(2,5,16,0.72)] ${
                b.completed
                  ? 'border-emerald-400/60 bg-[#0A1E1B]/92 text-emerald-200'
                  : 'border-[#F4C97A]/45 bg-[#090E24]/92 text-[#F5EAD2]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.1em] uppercase">
                <span className={b.completed ? 'text-emerald-300' : 'text-[#F4C97A]'}>
                  {et.waveBountyHeader}
                </span>
                <span className="font-mono-num text-[#FFE082]">
                  {b.completed ? `+${b.doubloonsReward}g` : `${b.progress}/${b.target}`}
                </span>
              </div>
              <p className="truncate text-[11px] font-semibold">
                {bountyTitleMap[b.id]}
              </p>
              <div className="ui-rope-track h-1.5 w-full overflow-hidden rounded-full">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    b.completed
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                      : 'bg-gradient-to-r from-[#F4C97A] to-[#FFB84D]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })()}

        {hud.convoyHp !== null && hud.convoyMaxHp !== null && (
          <div
            data-testid="hud-convoy-pill"
            className="flex min-w-[172px] flex-col gap-1 rounded-xl border border-emerald-400/55 bg-[#08151A]/92 px-3 py-1.5 text-xs font-extrabold text-emerald-200 shadow-[0_8px_22px_rgba(2,5,16,0.72)]"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Store className="h-3.5 w-3.5" />
                {et.convoyHpLabel}
              </span>
              <span className="font-mono-num text-[#E8FFF5]">
                {Math.max(0, Math.round(hud.convoyHp))}/{Math.round(hud.convoyMaxHp)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#060C12]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.convoyHp / Math.max(1, hud.convoyMaxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {hud.treasureDistMeters !== null && (
          <div
            data-testid="hud-treasure-pill"
            className="flex items-center gap-2 rounded-xl border border-[#FFD27D]/60 bg-[#1B1409]/92 px-3 py-1.5 text-xs font-extrabold text-[#FFE082] shadow-[0_8px_22px_rgba(2,5,16,0.72)]"
          >
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#FFD27D]/20 text-[10px] font-black text-[#FFD27D]">
              X
            </span>
            <span className="font-mono-num">
              {et.treasureDistLabel}:{' '}
              {hud.treasureBearingDeg !== null
                ? `${String(hud.treasureBearingDeg).padStart(3, '0')}° · `
                : ''}
              {hud.treasureDistMeters}m
            </span>
          </div>
        )}

        {hud.waypointDistMeters !== null && (
          <div
            data-testid="hud-waypoint-pill"
            className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#FFD27D]/55 bg-[#090E24]/92 px-3 py-1.5 text-xs font-extrabold text-[#FFE082] shadow-[0_8px_22px_rgba(2,5,16,0.72)]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#FFD27D]" />
            <span className="font-mono-num">
              {et.waypointDistLabel}: {hud.waypointDistMeters}m
            </span>
            <button
              type="button"
              aria-label="Clear waypoint"
              onClick={onClearWaypoint}
              className="btn-premium ml-0.5 cursor-pointer rounded p-0.5 text-[#D8D0C2] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {minimapLegendOpen && (
          <div
            data-testid="minimap-legend-popover"
            className="pointer-events-auto animate-panel-in w-52 rounded-xl border border-[#F4C97A]/45 bg-[#070B19]/96 p-3 text-[11px] shadow-[0_12px_28px_rgba(2,5,16,0.85)]"
          >
            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="font-display text-[11px] font-black tracking-[0.08em] text-[#FFD27D] uppercase">
                {et.minimapLegendTitle}
              </span>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => setMinimapLegendOpen(false)}
                className="cursor-pointer rounded p-0.5 text-[#D8D0C2] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <ul className="grid grid-cols-1 gap-1.5 font-semibold text-[#E8DFCE]">
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#FF5A42] ring-1 ring-white/40" />
                <span>{et.legendEnemy}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rotate-45 bg-[#FFB84D] ring-1 ring-[#FF5A42]" />
                <span>{et.legendBoss}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#4ADE80] ring-1 ring-emerald-200/70" />
                <span>{et.legendMerchant}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#FBBF24]" />
                <span>{et.legendWreck}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-flex h-3 w-3 shrink-0 items-center justify-center text-[10px] font-black text-[#FFE082]">
                  ×
                </span>
                <span>{et.legendTreasure}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#54F2D0]" />
                <span>{et.legendWhirlpool}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF2A2A] ring-1 ring-[#FF9C7A]" />
                <span>{et.legendMine}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#6E7FA6]" />
                <span>{et.legendReef}</span>
              </li>
            </ul>
          </div>
        )}

        <button
          type="button"
          data-testid="minimap-legend-btn"
          aria-expanded={minimapLegendOpen}
          onClick={() => setMinimapLegendOpen((v) => !v)}
          className={`pointer-events-auto btn-premium flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold shadow-[0_6px_16px_rgba(2,5,16,0.75)] ${
            minimapLegendOpen
              ? 'border-[#FFD27D] bg-[#1D1628] text-[#FFE082]'
              : 'border-[#F4C97A]/40 bg-[#080D20]/94 text-[#E6DEC8] hover:border-[#FFB84D] hover:text-white'
          }`}
        >
          <Compass className="h-3.5 w-3.5 text-[#FFD27D]" />
          <span>{et.minimapLegendBtn}</span>
        </button>
      </div>
      )}

      <HUD
        isMobile={isMobile}
        hud={hud}
        language={language}
        bindings={bindings}
        portBtnRef={portBtnRef}
        stbdBtnRef={stbdBtnRef}
        portLockedReady={portLockedReady}
        stbdLockedReady={stbdLockedReady}
        portCrestReady={portCrestReady}
        stbdCrestReady={stbdCrestReady}
        portFusePct={portFusePct}
        stbdFusePct={stbdFusePct}
        harpoonFusePct={harpoonFusePct}
        smokeFusePct={smokeFusePct}
        mineFusePct={mineFusePct}
        readyFlash={readyFlash}
        recoil={recoil}
        colorblindMode={colorblindMode}
        uiScaleFactor={uiScaleFactor}
        onSelectAmmo={onSelectAmmo}
        onFire={onFire}
        onFirePrimary={onFirePrimary}
        onTriggerSurge={onTriggerSurge}
        onTriggerHarpoon={onTriggerHarpoon}
        onTriggerSmoke={onTriggerSmoke}
        onTriggerStormWake={onTriggerStormWake}
        onDropMine={onDropMine}
        onBoard={onBoard}
        onInteract={onInteract}
        onTouchSteer={onTouchSteer}
        onStepSail={onStepSail}
      />
    </div>
  );
};
