import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Infinity as InfinityIcon,
  Lock,
  Map as MapIcon,
  Play,
  X,
} from 'lucide-react';
import {
  ACT_IDS,
  ACT_SPECS,
  type ActId,
  type CaptainProfile,
} from '../game/campaign';
import { slicePage } from '../game/modalPagination';
import { useModalViewportFit } from '../game/useModalViewportFit';
import { applySpecularVarsToTarget } from '../game/uiEffects';
import { getExtraT } from '../i18n/extraTranslations';
import { TRANSLATIONS, getLanguageMeta, type LanguageCode } from '../i18n/translations';
import { BrassCorners } from './BrassCorners';
import { ModalPager } from './ModalPager';

interface ChapterSelectModalProps {
  language: LanguageCode;
  profile: CaptainProfile;
  inMidVoyage: boolean;
  onLaunchChapter: (mode: 'campaign' | 'endless', actId?: ActId) => void;
  onClose: () => void;
}

type ChapterItem =
  | { kind: 'act'; actId: ActId }
  | { kind: 'endless' };

const CHAPTER_ITEMS: ChapterItem[] = [
  ...ACT_IDS.map((actId): ChapterItem => ({ kind: 'act', actId })),
  { kind: 'endless' },
];

export const ChapterSelectModal: React.FC<ChapterSelectModalProps> = ({
  language,
  profile,
  inMidVoyage,
  onLaunchChapter,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rtl = getLanguageMeta(language).rtl;
  const { isCompactWidth, isShortHeight } = useModalViewportFit();
  const [page, setPage] = useState(0);
  const [pendingTarget, setPendingTarget] = useState<{
    mode: 'campaign' | 'endless';
    actId?: ActId;
  } | null>(null);

  const pageSize = isCompactWidth || isShortHeight ? 2 : CHAPTER_ITEMS.length;
  const paged = slicePage(CHAPTER_ITEMS, page, pageSize);

  const handleChoose = (mode: 'campaign' | 'endless', actId?: ActId) => {
    if (inMidVoyage) {
      setPendingTarget({ mode, actId });
      return;
    }
    onLaunchChapter(mode, actId);
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chapters-modal-title"
      data-testid="chapters-modal"
      className="pointer-events-auto animate-backdrop-in absolute inset-0 z-50 flex items-center justify-center bg-[#040712]/76 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pendingTarget) onClose();
      }}
    >
      <div
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') {
            applySpecularVarsToTarget(e.currentTarget, e.clientX, e.clientY);
          }
        }}
        className="landscape-modal-card glass-obsidian-strong specular-glass animate-panel-in relative box-border flex max-h-[92dvh] w-full max-w-[min(48rem,calc(100vw-1rem))] min-w-0 flex-col overflow-hidden rounded-2xl p-4 sm:p-5"
      >
        <BrassCorners size={15} />

        {/* Header */}
        <div className="mb-3.5 flex shrink-0 items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#FFD27D]/55 bg-gradient-to-br from-[#232F5C] to-[#0D132B] text-[#FFD27D] glow-amber sm:h-10 sm:w-10">
              <MapIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="chapters-modal-title"
                className="font-display truncate text-lg font-black tracking-[0.04em] text-[#FFF8EA] sm:text-xl"
              >
                {et.chaptersTitle}
              </h2>
              <p className="truncate text-[11px] text-[#E2D9C8]/85 sm:text-xs">{et.chaptersSub}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label={t.close}
            onClick={onClose}
            className="btn-premium shrink-0 cursor-pointer rounded-xl border border-[#F4C97A]/25 bg-[#0E1532]/90 p-2 text-[#D8D0C2] hover:border-[#FFB84D] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mid-Voyage Switch Confirmation */}
        {pendingTarget ? (
          <div
            data-testid="chapter-switch-confirm"
            className="mb-3 rounded-xl border border-[#FF7B54]/70 bg-gradient-to-r from-[#4B1814]/92 to-[#220B10]/95 p-4 glow-crimson"
          >
            <div className="mb-1.5 flex items-center gap-2 text-sm font-black text-[#FFE0C4]">
              <AlertTriangle className="h-4 w-4 text-[#FF8A5C]" />
              <span>{et.switchConfirmTitle}</span>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-[#E7D8CD]">{et.switchConfirmBody}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="confirm-chapter-switch-btn"
                onClick={() => {
                  const chosen = pendingTarget;
                  setPendingTarget(null);
                  onLaunchChapter(chosen.mode, chosen.actId);
                }}
                className="btn-premium cursor-pointer rounded-lg border border-[#FFD27D]/80 bg-gradient-to-r from-[#B82D24] to-[#E0792C] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8EC]"
              >
                {et.confirmSwitchBtn}
              </button>
              <button
                type="button"
                onClick={() => setPendingTarget(null)}
                className="btn-premium cursor-pointer rounded-lg border border-white/20 bg-[#0D132B]/90 px-3.5 py-1.5 text-xs font-bold text-[#E2D9C8]"
              >
                {et.cancelBtn}
              </button>
            </div>
          </div>
        ) : (
          /* Acts 1–3 + Endless Maelstrom */
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            {paged.items.map((item) => {
              if (item.kind === 'endless') {
                return (
                  <div
                    key="endless"
                    data-testid="chapter-modal-endless"
                    className="flex flex-col justify-between rounded-xl border border-[#7BE0FF]/40 bg-gradient-to-br from-[#0F2448]/92 to-[#070E22]/95 p-3.5 sm:p-4"
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.14em] text-[#8CE2FF] uppercase">
                          <InfinityIcon className="h-3.5 w-3.5" />
                          {t.endlessBadge}
                        </span>
                        {profile.endlessBestWave > 0 && (
                          <span className="font-mono-num rounded-md border border-[#FFD27D]/35 bg-[#090F24] px-2 py-0.5 text-[10px] font-extrabold text-[#FFD27D]">
                            {t.bestWaveLabel}: {profile.endlessBestWave}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mb-1 text-sm font-black text-[#FFF8EA] sm:text-base">
                        {t.endlessName}
                      </h3>
                      <p className="font-prose mb-2.5 line-clamp-2 text-xs leading-relaxed text-[#D8D0C2]/85">
                        {t.endlessDesc}
                      </p>
                    </div>

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        data-testid="chapter-play-endless"
                        onClick={() => handleChoose('endless')}
                        className="btn-premium flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#7BE0FF]/70 bg-gradient-to-r from-[#1A4B7C] to-[#2778A8] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8EA] glow-azure"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{et.playChapterBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              }

              const actId = item.actId;
              const spec = ACT_SPECS[actId];
              const cleared =
                actId < profile.unlockedAct || (actId === 3 && profile.campaignCleared);
              const available = actId <= profile.unlockedAct;

              return (
                <div
                  key={actId}
                  data-testid={`chapter-modal-act-${actId}`}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 sm:p-4 ${
                    available
                      ? 'border-[#F4C97A]/35 bg-gradient-to-br from-[#121C40]/92 to-[#080D20]/95'
                      : 'border-white/10 bg-[#070B18]/85 opacity-70'
                  }`}
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold tracking-[0.14em] text-[#FFD27D] uppercase">
                        {t.actLabel} {actId}
                      </span>
                      {cleared ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 uppercase">
                          <CheckCircle2 className="h-3 w-3" />
                          {et.statusCleared}
                        </span>
                      ) : available ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#7BE0FF]/45 bg-[#12305A]/60 px-2 py-0.5 text-[10px] font-extrabold text-[#9CE6FF] uppercase">
                          {et.statusAvailable}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0A0E1E] px-2 py-0.5 text-[10px] font-extrabold text-[#9AA5BE] uppercase">
                          <Lock className="h-3 w-3" />
                          {et.statusLocked}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display mb-1 text-sm font-black text-[#FFF8EA] sm:text-base">
                      {available ? t[spec.nameKey] : `${t.actLabel} ${actId} · ${et.statusLocked}`}
                    </h3>
                    <p className="font-prose mb-2.5 line-clamp-2 text-xs leading-relaxed text-[#D8D0C2]/85">
                      {available ? t[spec.descKey] : et.lockedTeaser}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFE082]">
                      <Coins className="h-3.5 w-3.5 text-[#FFB84D]" />
                      <span>{et.rewardLabel}:</span>
                      <span className="font-mono-num">{spec.rewardDoubloons}</span>
                    </div>

                    <button
                      type="button"
                      data-testid={`chapter-play-${actId}`}
                      disabled={!available}
                      onClick={() => handleChoose('campaign', actId)}
                      className={`btn-premium flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                        available
                          ? 'cursor-pointer border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                          : 'border-white/10 bg-[#0D132B]/70 text-[#8F98B0] opacity-50'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{et.playChapterBtn}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#F4C97A]/15 pt-3">
          {!pendingTarget && (
            <ModalPager
              page={paged.page}
              totalPages={paged.totalPages}
              prevLabel={et.prevPageBtn}
              nextLabel={et.nextPageBtn}
              onPrev={() => setPage((p) => Math.max(0, p - 1))}
              onNext={() => setPage((p) => Math.min(paged.totalPages - 1, p + 1))}
            />
          )}

          <button
            type="button"
            onClick={onClose}
            className="btn-premium ml-auto cursor-pointer rounded-xl border border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3E] to-[#090E22] px-5 py-2 text-xs font-extrabold tracking-[0.08em] text-[#F4C97A] uppercase hover:border-[#FFB84D] hover:text-white"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
