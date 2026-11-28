import React, { useRef, useState } from 'react';
import {
  Anchor,
  Bomb,
  CircleDot,
  CloudFog,
  Compass,
  Crosshair,
  Flame,
  Link2,
  PackageOpen,
  Skull,
  Sparkles,
  Store,
  Swords,
  Target,
  Waves,
  Zap,
} from 'lucide-react';
import type { AmmoType } from '../game/sailingPhysics';
import { computeRadialWheelOffset, getColorblindAmmoShape } from '../game/uiEffects';
import { getExtraT } from '../i18n/extraTranslations';
import { TRANSLATIONS } from '../i18n/translations';
import type { AdaptiveHudControlsProps } from './DesktopControls';

const ALL_AMMO_TYPES: AmmoType[] = [
  'round',
  'chain',
  'grape',
  'incendiary',
  'mortar',
  'harpoonBolt',
  'cursed',
];

function stripKeyTag(label: string): string {
  return label.replace(/\[.*?\]\s*/g, '').trim();
}

export const MobileControls: React.FC<AdaptiveHudControlsProps> = ({
  hud,
  language,
  portLockedReady,
  stbdLockedReady,
  colorblindMode = false,
  onSelectAmmo,
  onFirePrimary,
  onTriggerSurge,
  onTriggerHarpoon,
  onTriggerSmoke,
  onTriggerStormWake,
  onDropMine,
  onBoard,
  onInteract,
  onTouchSteer,
  onStepSail,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);

  const [ammoWheelOpen, setAmmoWheelOpen] = useState(false);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);

  const anyLocked = portLockedReady || stbdLockedReady;
  const primaryCooldown = Math.min(hud.portCooldown, hud.stbdCooldown);
  const primaryReady = primaryCooldown <= 0.05;

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(22, rect.width * 0.34);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const clampedX = dx * scale;
    const clampedY = dy * scale;
    setStickOffset({ x: clampedX, y: clampedY });
    const normX = Math.max(-1, Math.min(1, clampedX / maxR));
    onTouchSteer(Math.abs(normX) < 0.08 ? 0 : normX);
  };

  const resetStick = () => {
    setStickActive(false);
    setStickOffset({ x: 0, y: 0 });
    onTouchSteer(0);
  };

  const renderAmmoIcon = (type: AmmoType, sizeClass = 'h-5 w-5') => {
    switch (type) {
      case 'round':
        return <CircleDot className={`${sizeClass} text-[#FFD27D]`} />;
      case 'chain':
        return <Link2 className={`${sizeClass} text-[#7BE0FF]`} />;
      case 'grape':
        return <Target className={`${sizeClass} text-[#FF9C7A]`} />;
      case 'incendiary':
        return <Flame className={`${sizeClass} text-[#FF7B3D]`} />;
      case 'mortar':
        return <Bomb className={`${sizeClass} text-[#FFE082]`} />;
      case 'harpoonBolt':
        return <Anchor className={`${sizeClass} text-[#5CE8D8]`} />;
      case 'cursed':
        return <Sparkles className={`${sizeClass} text-[#D99BFF]`} />;
    }
  };

  const getShortAmmoName = (type: AmmoType): string => {
    switch (type) {
      case 'round':
        return stripKeyTag(t.ammoRound);
      case 'chain':
        return stripKeyTag(t.ammoChain);
      case 'grape':
        return stripKeyTag(t.ammoGrape);
      case 'incendiary':
        return stripKeyTag(et.ammoFire);
      case 'mortar':
        return stripKeyTag(et.ammoMortar);
      case 'harpoonBolt':
        return stripKeyTag(et.ammoHarpoonBolt);
      case 'cursed':
        return stripKeyTag(et.ammoCursed);
    }
  };

  const renderAbilityBar = () => (
    <div
      data-testid="mobile-abilities-row"
      className="pointer-events-auto glass-obsidian flex flex-nowrap items-center justify-center gap-1.5 rounded-full px-2 py-1.5 shadow-[0_8px_24px_rgba(2,5,16,0.72)]"
    >
      <button
        type="button"
        data-testid="ability-harpoon-btn"
        aria-label={stripKeyTag(t.harpoonBtn)}
        title={stripKeyTag(t.harpoonBtn)}
        disabled={!hud.harpoonActive && hud.harpoonCooldown > 0.05}
        onClick={onTriggerHarpoon}
        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-all active:scale-95 disabled:opacity-50 ${
          hud.harpoonActive
            ? 'crest-ready-btn border-[#FFD27D] bg-gradient-to-b from-[#6B3B12] to-[#3D1D08] text-[#FFF7E6]'
            : 'border-[#F4C97A]/40 bg-[#131C3F]/90 text-[#FFE082]'
        }`}
      >
        <Anchor className="h-4 w-4" />
        {!hud.harpoonActive && hud.harpoonCooldown > 0.05 && (
          <span className="font-mono-num absolute -bottom-0.5 rounded-full bg-[#060916]/95 px-1 text-[8px] font-black text-[#FFE082]">
            {Math.ceil(hud.harpoonCooldown)}
          </span>
        )}
      </button>

      <button
        type="button"
        data-testid="ability-smoke-btn"
        aria-label={stripKeyTag(t.smokeBtn)}
        title={stripKeyTag(t.smokeBtn)}
        disabled={!hud.smokeActive && hud.smokeCooldown > 0.05}
        onClick={onTriggerSmoke}
        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-all active:scale-95 disabled:opacity-50 ${
          hud.smokeActive
            ? 'border-[#5CE8D8] bg-[#10494A] text-[#C6FFF6] shadow-[0_0_12px_rgba(92,232,216,0.5)]'
            : 'border-[#5CE8D8]/40 bg-[#0D2B36]/90 text-[#9BF4EA]'
        }`}
      >
        <CloudFog className="h-4 w-4" />
        {!hud.smokeActive && hud.smokeCooldown > 0.05 && (
          <span className="font-mono-num absolute -bottom-0.5 rounded-full bg-[#060916]/95 px-1 text-[8px] font-black text-[#9BF4EA]">
            {Math.ceil(hud.smokeCooldown)}
          </span>
        )}
      </button>

      <button
        type="button"
        data-testid="ability-storm-btn"
        aria-label={stripKeyTag(t.stormWakeBtn)}
        title={stripKeyTag(t.stormWakeBtn)}
        disabled={!hud.stormWakeActive && hud.stormRage < 100}
        onClick={onTriggerStormWake}
        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-all active:scale-95 disabled:opacity-65 ${
          hud.stormWakeActive
            ? 'crest-ready-btn border-[#7BE0FF] bg-gradient-to-b from-[#13426B] to-[#8F5914] text-[#FFF8EA]'
            : hud.stormRage >= 100
              ? 'crest-ready-btn border-[#FFD27D] bg-gradient-to-b from-[#193B68] to-[#8D4F12] text-[#FFF8EA]'
              : 'border-[#7BE0FF]/35 bg-[#112A4E]/90 text-[#8CE2FF]'
        }`}
      >
        <Zap
          className={`h-4 w-4 ${
            hud.stormWakeActive || hud.stormRage >= 100 ? 'text-[#FFE082]' : 'text-[#7BE0FF]'
          }`}
        />
        {!hud.stormWakeActive && hud.stormRage < 100 && (
          <span className="font-mono-num absolute -bottom-0.5 rounded-full bg-[#060916]/95 px-1 text-[8px] font-black text-[#8CE2FF]">
            {hud.stormRage}%
          </span>
        )}
      </button>

      <button
        type="button"
        data-testid="ability-mine-btn"
        aria-label={stripKeyTag(et.mineBtn)}
        title={stripKeyTag(et.mineBtn)}
        disabled={hud.mineCooldown > 0.05}
        onClick={onDropMine}
        className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FF7B54]/45 bg-[#2A1416]/90 text-[#FF8A5C] transition-all active:scale-95 disabled:opacity-50"
      >
        <Skull className="h-4 w-4" />
        {hud.mineCooldown > 0.05 && (
          <span className="font-mono-num absolute -bottom-0.5 rounded-full bg-[#060916]/95 px-1 text-[8px] font-black text-[#FFE0C4]">
            {Math.ceil(hud.mineCooldown)}
          </span>
        )}
      </button>

      <button
        type="button"
        data-testid="ability-surge-mobile-btn"
        aria-label={stripKeyTag(t.surgeReady)}
        title={stripKeyTag(t.surgeReady)}
        disabled={hud.surgeCooldown > 0.05}
        onClick={onTriggerSurge}
        className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#6CD4FF]/45 bg-[#0F2442]/90 text-[#9CE6FF] transition-all active:scale-95 disabled:opacity-50"
      >
        <Waves className="h-4 w-4" />
        {hud.surgeCooldown > 0.05 && (
          <span className="font-mono-num absolute -bottom-0.5 rounded-full bg-[#060916]/95 px-1 text-[8px] font-black text-[#9CE6FF]">
            {Math.ceil(hud.surgeCooldown)}
          </span>
        )}
      </button>
    </div>
  );

  return (
    <div
      data-testid="mobile-controls"
      className="pointer-events-none flex w-full flex-col gap-2"
    >
      {/* Top-center contextual interact / board CTA (no keyboard hints) */}
      {(hud.nearbyInteract !== null || hud.canBoard) && (
        <div className="pointer-events-none flex flex-col items-center gap-1.5">
          {hud.nearbyInteract !== null && (
            <button
              type="button"
              data-testid="hud-interact-btn"
              onClick={onInteract}
              className="pointer-events-auto btn-premium sheen-gold flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FFD27D]/90 bg-gradient-to-r from-[#7C3914] via-[#B8541E] to-[#DF8B2B] px-3.5 py-2 text-xs font-black text-[#FFF8EA] shadow-[0_8px_22px_rgba(2,5,16,0.8)]"
            >
              {hud.nearbyInteract === 'merchant' ? (
                <Store className="h-4 w-4 text-emerald-200" />
              ) : (
                <PackageOpen className="h-4 w-4 text-[#FFE082]" />
              )}
              <span>
                {stripKeyTag(
                  hud.nearbyInteract === 'merchant' ? et.merchantPrompt : et.wreckagePrompt,
                )}
              </span>
            </button>
          )}

          {hud.canBoard && (
            <button
              type="button"
              data-testid="mobile-board-btn"
              onClick={onBoard}
              className="pointer-events-auto btn-premium sheen-gold glow-crimson flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FFD27D] bg-gradient-to-r from-[#C83228] via-[#DF532B] to-[#E8842E] px-4 py-2 text-xs font-black text-[#FFF7E6]"
            >
              <Swords className="h-4 w-4" />
              <span>{stripKeyTag(t.boardBtn)}</span>
            </button>
          )}
        </div>
      )}

      {/* Tap-outside backdrop while radial ammo wheel is open */}
      {ammoWheelOpen && (
        <button
          type="button"
          aria-label={t.close}
          onClick={() => setAmmoWheelOpen(false)}
          className="pointer-events-auto fixed inset-0 z-30 cursor-default bg-transparent"
        />
      )}

      {/* Portrait (<560px): compact circular ability icons centered cleanly above Joystick & Fire */}
      <div
        className={`flex justify-center transition-opacity duration-150 min-[560px]:hidden ${
          ammoWheelOpen ? 'pointer-events-none opacity-15' : ''
        }`}
      >
        {renderAbilityBar()}
      </div>

      {/* Main Bottom Mobile Ergonomic Row: Left Joystick | Center Circular Abilities (>=560px) | Right Ammo Circle + Fire */}
      <div className="pointer-events-none flex items-end justify-between gap-2 pb-1">
        {/* Bottom-Left: Virtual Analog Steering Stick + Sail +/- */}
        <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
          <div
            ref={stickRef}
            data-testid="mobile-virtual-stick"
            aria-label={et.mobileHelmStick}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setStickActive(true);
              updateStickFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!stickActive) return;
              updateStickFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            className="glass-obsidian-strong relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#F4C97A]/45 shadow-[0_10px_28px_rgba(2,5,16,0.78)] sm:h-28 sm:w-28"
          >
            <Compass className="pointer-events-none h-10 w-10 text-[#F4C97A]/22 sm:h-11 sm:w-11" />
            <div
              className={`pointer-events-none absolute flex h-11 w-11 items-center justify-center rounded-full border transition-transform duration-75 sm:h-12 sm:w-12 ${
                stickActive
                  ? 'border-[#FFD27D] bg-gradient-to-br from-[#DA422B] to-[#8C1D18] shadow-[0_0_16px_rgba(255,184,77,0.55)]'
                  : 'border-[#F4C97A]/70 bg-gradient-to-br from-[#1C2854] to-[#0D142C]'
              }`}
              style={{
                transform: `translate3d(${stickOffset.x}px, ${stickOffset.y}px, 0)`,
              }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[#FFE082]" />
            </div>
          </div>

          {/* Quick vertical sail controls beside helm */}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Raise Sail"
              onClick={() => onStepSail(1)}
              className="glass-obsidian btn-premium flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F4C97A]/35 text-sm font-black text-[#FFF7E6] sm:h-9 sm:w-9"
            >
              +
            </button>
            <button
              type="button"
              aria-label="Lower Sail"
              onClick={() => onStepSail(-1)}
              className="glass-obsidian btn-premium flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F4C97A]/35 text-sm font-black text-[#FFF7E6] sm:h-9 sm:w-9"
            >
              −
            </button>
          </div>
        </div>

        {/* Landscape / Wide Phone (>=560px): compact circular ability icons centered between Joystick & Fire */}
        <div
          className={`hidden transition-opacity duration-150 min-[560px]:flex min-[560px]:flex-1 min-[560px]:justify-center ${
            ammoWheelOpen ? 'pointer-events-none opacity-15' : ''
          }`}
        >
          {renderAbilityBar()}
        </div>

        {/* Bottom-Right: Small Circular Current-Ammo Button above Large Circular Fire Button */}
        <div className="pointer-events-auto relative z-40 flex flex-col items-center gap-2">
          {/* Circular Ammo Selector Trigger & Radial Wheel (No text labels) */}
          <div className="relative flex items-center justify-center">
            {ALL_AMMO_TYPES.map((type, idx) => {
              const offset = computeRadialWheelOffset(idx, ALL_AMMO_TYPES.length, 92, -180, -82);
              const active = hud.ammo === type;
              return (
                <button
                  key={type}
                  type="button"
                  data-testid={`mobile-ammo-radial-${type}`}
                  aria-label={getShortAmmoName(type)}
                  aria-hidden={!ammoWheelOpen}
                  tabIndex={ammoWheelOpen ? 0 : -1}
                  onClick={() => {
                    onSelectAmmo(type);
                    setAmmoWheelOpen(false);
                  }}
                  style={{
                    transform: ammoWheelOpen
                      ? `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1)`
                      : 'translate3d(0px, 0px, 0) scale(0)',
                  }}
                  className={`absolute right-0 bottom-0 flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded-full border text-[9px] font-extrabold shadow-[0_8px_20px_rgba(2,5,16,0.85)] transition-transform duration-200 ease-out ${
                    ammoWheelOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                  } ${
                    active
                      ? 'border-[#FFD27D] bg-gradient-to-br from-[#C83228] to-[#7C1A16] text-[#FFF8EA]'
                      : 'border-[#F4C97A]/45 bg-[#0A1026]/95 text-[#E6DEC8]'
                  }`}
                >
                  {renderAmmoIcon(type, 'h-4 w-4')}
                  {colorblindMode && (
                    <span
                      data-testid={`mobile-colorblind-shape-${type}`}
                      aria-hidden="true"
                      className="text-[8px] leading-none text-[#FFE082]"
                    >
                      {getColorblindAmmoShape(type)}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              data-testid="mobile-ammo-toggle"
              aria-label={`${et.mobileAmmoWheel}: ${getShortAmmoName(hud.ammo)}`}
              title={getShortAmmoName(hud.ammo)}
              aria-expanded={ammoWheelOpen}
              onClick={() => setAmmoWheelOpen((v) => !v)}
              className={`glass-obsidian-strong btn-premium relative z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border shadow-[0_6px_18px_rgba(2,5,16,0.75)] ${
                ammoWheelOpen
                  ? 'border-[#FFD27D] text-[#FFE082]'
                  : 'border-[#F4C97A]/50 text-[#FFF7E6]'
              }`}
            >
              {renderAmmoIcon(hud.ammo, 'h-5 w-5')}
              {colorblindMode && (
                <span aria-hidden="true" className="absolute -bottom-0.5 text-[8px] text-[#FFE082]">
                  {getColorblindAmmoShape(hud.ammo)}
                </span>
              )}
            </button>
          </div>

          {/* Single Large Fire Button */}
          <button
            type="button"
            data-testid="mobile-fire-btn"
            aria-label={et.mobileFireBtn}
            disabled={!primaryReady}
            onClick={onFirePrimary}
            className={`btn-premium sheen-gold font-mono-num flex h-[76px] w-[76px] cursor-pointer flex-col items-center justify-center rounded-full border-2 text-xs font-black tracking-wider uppercase shadow-[0_12px_30px_rgba(2,5,16,0.85)] disabled:opacity-60 sm:h-20 sm:w-20 ${
              anyLocked && primaryReady
                ? 'crest-ready-btn border-[#FFE082] bg-gradient-to-br from-[#D9432F] via-[#B8281D] to-[#7C1612] text-[#FFF9EC]'
                : 'border-[#FFD27D]/75 bg-gradient-to-br from-[#A6281E] via-[#7A1815] to-[#4A0E0E] text-[#FFF7E6]'
            }`}
          >
            {anyLocked && primaryReady ? (
              <Crosshair className="mb-0.5 h-5 w-5 text-[#FFE082]" />
            ) : (
              <Flame className="mb-0.5 h-5 w-5 text-[#FFD27D]" />
            )}
            <span>{primaryReady ? et.mobileFireBtn : `${primaryCooldown.toFixed(1)}s`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
