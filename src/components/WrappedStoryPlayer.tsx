import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  GraduationCap,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { WrappedAnalytics } from '../core/types';

interface WrappedStoryPlayerProps {
  analytics: WrappedAnalytics;
  compact?: boolean;
  onRequestDetailHint?: () => void;
}

const TOTAL_SLIDES = 6;
const SLIDE_DURATION_MS = 6500;

function formatTry(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatInt(n: number): string {
  return new Intl.NumberFormat('tr-TR').format(n);
}

export function WrappedStoryPlayer({
  analytics,
  compact = false,
  onRequestDetailHint,
}: WrappedStoryPlayerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, activeIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  const handleDownloadPng = async () => {
    if (!cardRef.current || isExporting) return;
    setIsExporting(true);
    setExportStatus(null);
    const wasPaused = isPaused;
    setIsPaused(true);

    try {
      // 360x640 taban karttan pixelRatio=3 ile 1080x1920 Instagram Story PNG üretir
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: '#07080f',
      });
      const link = document.createElement('a');
      link.download = `osym-wrapped-kart-${activeIndex + 1}.png`;
      link.href = dataUrl;
      link.click();
      setExportStatus('1080×1920 PNG indirildi');
    } catch {
      setExportStatus('PNG dışa aktarma sırasında bir hata oluştu.');
    } finally {
      setIsExporting(false);
      if (!wasPaused) setIsPaused(false);
    }
  };

  const slideTitles = [
    'ÖSYM Yatırımcısı',
    'Sınav Maratonu',
    'Net & Sıralama',
    'Sınav Turizmi',
    'Yerleştirme Özeti',
    'Aday Personası',
  ];

  const cardGradients = [
    'from-[#052e2b] via-[#0c1d38] to-[#080914]',
    'from-[#3b0b2e] via-[#1c0f38] to-[#080914]',
    'from-[#190e47] via-[#0d1d42] to-[#080914]',
    'from-[#361d08] via-[#1d142c] to-[#080914]',
    'from-[#062938] via-[#0c1a38] to-[#080914]',
    'from-[#1f103d] via-[#101c3a] to-[#080914]',
  ];

  return (
    <div className="flex flex-col items-center gap-4">
      {/* 9:16 Story Frame (360x640 base -> 1080x1920 export at 3x) */}
      <div className="relative flex items-center gap-3">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Önceki kart"
          className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          ref={cardRef}
          className={`relative overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-br ${cardGradients[activeIndex]} shadow-[0_24px_80px_rgba(0,0,0,0.65)] select-none ${
            compact ? 'h-[560px] w-[315px]' : 'h-[640px] w-[360px]'
          }`}
        >
          {/* Dekoratif arka plan ışıkları */}
          <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-fuchsia-500/15 blur-3xl" />

          {/* Üst Hikaye İlerleme Çubukları */}
          <div className="relative z-20 px-4 pt-4">
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
                <button
                  key={slideTitles[idx]}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`${idx + 1}. kart: ${slideTitles[idx]}`}
                  className="h-1 overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className={`h-full rounded-full bg-white transition-all duration-300 ${
                      idx < activeIndex
                        ? 'w-full'
                        : idx === activeIndex
                          ? 'w-full animate-pulse'
                          : 'w-0'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-white/75">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                <Sparkles className="h-3 w-3 text-emerald-300" />
                ÖSYM WRAPPED
              </span>
              <span className="inline-flex items-center gap-1 text-white/70">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                PII Maskeli
              </span>
            </div>
          </div>

          {/* Tıklama ile ileri/geri alanları */}
          <div className="absolute inset-y-16 left-0 z-10 w-1/4 cursor-pointer" onClick={goPrev} />
          <div className="absolute inset-y-16 right-0 z-10 w-1/4 cursor-pointer" onClick={goNext} />

          {/* Kart İçerikleri */}
          <div className="relative z-20 flex h-[calc(100%-96px)] flex-col justify-between px-5 pt-4 pb-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="flex flex-1 flex-col justify-between"
              >
                {activeIndex === 0 && <CostCard analytics={analytics} />}
                {activeIndex === 1 && <StreakCard analytics={analytics} />}
                {activeIndex === 2 && (
                  <EvolutionCard analytics={analytics} onRequestDetailHint={onRequestDetailHint} />
                )}
                {activeIndex === 3 && (
                  <TourismCard analytics={analytics} onRequestDetailHint={onRequestDetailHint} />
                )}
                {activeIndex === 4 && (
                  <PlacementCard analytics={analytics} onRequestDetailHint={onRequestDetailHint} />
                )}
                {activeIndex === 5 && <PersonaCard analytics={analytics} />}
              </motion.div>
            </AnimatePresence>

            {/* Resmi Olmayan Yasal Alt Bilgi */}
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] text-white/55">
              <span>Resmi ÖSYM belgesi değildir</span>
              <span>0 Sunucu · İstemci RAM</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Sonraki kart"
          className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Kontrol Çubuğu */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {isPaused ? 'Devam Et' : 'Duraklat'}
        </button>

        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isExporting}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {isExporting ? 'Hazırlanıyor...' : 'Bu Kartı PNG İndir (9:16)'}
        </button>

        {exportStatus && <span className="text-xs text-emerald-300">{exportStatus}</span>}
      </div>

      {/* Kart Seçici Haplar */}
      <div className="flex flex-wrap justify-center gap-1.5">
        {slideTitles.map((title, idx) => (
          <button
            key={title}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              idx === activeIndex
                ? 'bg-white text-slate-950'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
            }`}
          >
            {idx + 1}. {title}
          </button>
        ))}
      </div>
    </div>
  );
}

function CostCard({ analytics }: { analytics: WrappedAnalytics }) {
  const maxFee = Math.max(1, ...analytics.yearlyFees.map((y) => y.nominalTry));
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-300">
          <Wallet className="h-3.5 w-3.5" />
          Kart 1 · ÖSYM Yatırımcısı
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
          ÖSYM Bütçesine Sağlam Katkı
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Bugüne kadar toplam <strong className="text-white">{analytics.totalExams} sınava</strong>{' '}
          girdin, sınav salonlarına harç olarak şunları bıraktın:
        </p>
      </div>

      <div className="my-4 rounded-2xl border border-emerald-400/25 bg-black/30 p-4 backdrop-blur-md">
        <div className="text-[11px] uppercase tracking-wider text-emerald-300/80">
          Ödenen Toplam Tahmini Harç
        </div>
        <div className="mt-1 text-3xl font-black tracking-tight text-emerald-300">
          {formatTry(analytics.totalNominalFeeTry)}
        </div>
        <div className="mt-2 text-xs text-slate-300">
          2026 alım gücü karşılığı (tahmini):{' '}
          <span className="font-semibold text-white">
            ~{formatTry(analytics.totalInflationAdjustedTry)}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
          Yıllara Göre Sınav Harcaması
        </div>
        {analytics.yearlyFees.slice(-5).map((item) => (
          <div key={item.year} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">
                {item.year} ({item.examCount} sınav)
              </span>
              <span className="font-semibold text-emerald-300">{formatTry(item.nominalTry)}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300"
                style={{ width: `${Math.max(10, Math.round((item.nominalTry / maxFee) * 100))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StreakCard({ analytics }: { analytics: WrappedAnalytics }) {
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-400/15 px-3 py-1 text-xs font-semibold text-pink-300">
          <Flame className="h-3.5 w-3.5" />
          Kart 2 · Sınav Maratonu & Seri
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
          O Pazar Sabahı Alarmı
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Üst üste{' '}
          <strong className="text-white">{analytics.longestStreakYears} yıl</strong> o hafta sonu
          sabahı aynı sıraya oturdun.
        </p>
      </div>

      <div className="my-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
          <div className="text-[11px] text-pink-200/80">En Uzun Seri</div>
          <div className="mt-1 text-3xl font-black text-white">
            {analytics.longestStreakYears} <span className="text-sm font-semibold">Yıl</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">{analytics.streakRangeLabel}</div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
          <div className="text-[11px] text-pink-200/80">Aktif Sınav Yılı</div>
          <div className="mt-1 text-3xl font-black text-pink-300">
            {analytics.activeYears.length}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {analytics.activeYears[0] ?? '-'} – {analytics.activeYears.at(-1) ?? '-'}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
          Kategori Dağılımın
        </div>
        <div className="flex flex-wrap gap-2">
          {analytics.categoryCounts.map((item) => (
            <span
              key={item.category}
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-300/20 bg-pink-500/15 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <span>{item.category}</span>
              <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]">
                ×{item.count}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function EvolutionCard({
  analytics,
  onRequestDetailHint,
}: {
  analytics: WrappedAnalytics;
  onRequestDetailHint?: () => void;
}) {
  const hasDetails = analytics.highestScore || analytics.subjectSummaries.length > 0;

  if (!hasDetails) {
    return (
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-400/15 px-3 py-1 text-xs font-semibold text-indigo-300">
            <TrendingUp className="h-3.5 w-3.5" />
            Kart 3 · Net & Sıralama Evrimi
          </div>
          <h2 className="mt-3 text-2xl font-extrabold text-white">Detay Bekleniyor</h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Şu ana kadar AİS Sonuç Listesi tarandı. Ders netleri, en yüksek puan ve sıralama
            sıçramanı görmek için listedeki sınavlardan en az birinin sonuç detayını açıp tara.
          </p>
        </div>
        {onRequestDetailHint && (
          <button
            type="button"
            onClick={onRequestDetailHint}
            className="rounded-xl bg-indigo-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-indigo-300"
          >
            Sınav Detaylarını Nasıl Tararım?
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-400/15 px-3 py-1 text-xs font-semibold text-indigo-300">
          <TrendingUp className="h-3.5 w-3.5" />
          Kart 3 · Net & Sıralama Evrimi
        </div>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-white">
          {analytics.mostConsistentSubject
            ? `${analytics.mostConsistentSubject.subject} Netlerin Hiç Şaşmadı`
            : 'Puan ve Net Karnen'}
        </h2>
        {analytics.sharpestRankJump && (
          <p className="mt-1 text-xs text-indigo-200">
            {analytics.sharpestRankJump.fromYear} → {analytics.sharpestRankJump.toYear} arasında{' '}
            <strong>{analytics.sharpestRankJump.scoreType}</strong> sıralamanda{' '}
            <strong className="text-emerald-300">
              {formatInt(analytics.sharpestRankJump.improvement)} kişi
            </strong>{' '}
            öne fırladın!
          </p>
        )}
      </div>

      <div className="my-2 grid grid-cols-2 gap-2">
        {analytics.highestScore && (
          <div className="rounded-xl border border-white/10 bg-black/30 p-3">
            <div className="text-[10px] text-indigo-200/75">Zirve Puan</div>
            <div className="mt-0.5 text-xl font-black text-white">
              {analytics.highestScore.score.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">
              {analytics.highestScore.examLabel} ({analytics.highestScore.scoreType})
            </div>
          </div>
        )}
        {analytics.bestRank && analytics.bestRank.rank && (
          <div className="rounded-xl border border-white/10 bg-black/30 p-3">
            <div className="text-[10px] text-indigo-200/75">En İyi Sıralama</div>
            <div className="mt-0.5 text-xl font-black text-emerald-300">
              #{formatInt(analytics.bestRank.rank)}
            </div>
            <div className="text-[10px] text-slate-400">
              {analytics.bestRank.examLabel} ({analytics.bestRank.scoreType})
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
          Ders Net Ortalamaları
        </div>
        {analytics.subjectSummaries.slice(0, 4).map((sub) => (
          <div
            key={sub.subject}
            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
          >
            <div>
              <div className="font-semibold text-white">{sub.subject}</div>
              <div className="text-[10px] text-slate-400">
                En iyi: {sub.bestNet} net · İstikrar %{sub.consistencyScore}
              </div>
            </div>
            <div className="text-right font-bold text-indigo-300">{sub.averageNet} ort.</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TourismCard({
  analytics,
  onRequestDetailHint,
}: {
  analytics: WrappedAnalytics;
  onRequestDetailHint?: () => void;
}) {
  const hasLocations = analytics.cities.length > 0 || analytics.buildings.length > 0;

  return (
    <div className="flex flex-1 flex-col justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
          <MapPin className="h-3.5 w-3.5" />
          Kart 4 · Sınav Turizmi
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
          {hasLocations
            ? `${analytics.cities.length} Şehir, ${Math.max(1, analytics.buildings.length)} Bina`
            : 'Kampüs Rotan Henüz Boş'}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {hasLocations
            ? `Sınavlar için ${analytics.cities.length} farklı şehir gezdin: tam bir Kampüs Gezgini!`
            : 'Sınav merkezi (il/bina) bilgisi sonuç detaylarından veya Başvurularım sayfasından okunur.'}
        </p>
      </div>

      {hasLocations ? (
        <>
          <div className="my-3 flex flex-wrap gap-2">
            {analytics.cityCounts.map((c) => (
              <span
                key={c.city}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200"
              >
                <MapPin className="h-3 w-3" />
                {c.city} ({c.count})
              </span>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              Ter Döktüğün Sınav Binaları
            </div>
            <div className="max-h-40 space-y-1.5 overflow-hidden">
              {analytics.buildings.slice(0, 4).map((b) => (
                <div
                  key={b}
                  className="truncate rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-200"
                >
                  🏫 {b}
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        onRequestDetailHint && (
          <button
            type="button"
            onClick={onRequestDetailHint}
            className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            Sınav Detayı veya Başvurularım Tara
          </button>
        )
      )}
    </div>
  );
}

function PlacementCard({
  analytics,
  onRequestDetailHint,
}: {
  analytics: WrappedAnalytics;
  onRequestDetailHint?: () => void;
}) {
  const placement = analytics.primaryPlacement;

  return (
    <div className="flex flex-1 flex-col justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-semibold text-cyan-300">
          <GraduationCap className="h-3.5 w-3.5" />
          Kart 5 · Tercih & Yerleştirme
        </div>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
          {placement?.isPlaced ? 'Hedefe Varış' : 'Yerleştirme Kaydı Bekleniyor'}
        </h2>
      </div>

      {placement?.isPlaced ? (
        <>
          <div className="my-3 rounded-2xl border border-cyan-400/25 bg-black/35 p-4">
            <div className="text-[11px] font-medium text-cyan-300">
              {placement.year} · {placement.examName}
            </div>
            <div className="mt-1.5 text-lg font-extrabold leading-snug text-white">
              {placement.placedProgram}
            </div>
            {placement.institution && (
              <div className="mt-1 text-xs font-medium text-slate-300">{placement.institution}</div>
            )}
            {placement.placementScore && (
              <div className="mt-3 inline-block rounded-lg bg-cyan-400/15 px-2.5 py-1 text-xs font-semibold text-cyan-200">
                Yerleştirme Puanı: {placement.placementScore.toFixed(2)}
              </div>
            )}
          </div>

          <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-slate-200">
            {placement.totalPreferences && placement.preferenceRank
              ? `${placement.totalPreferences} tercihin arasından ${placement.preferenceRank}. sıradakini tek atışta vurdun.`
              : placement.preferenceRank
                ? `${placement.preferenceRank}. tercihine yerleştin — emeğinin karşılığını aldın!`
                : 'Yerleştirme sonucun Wrapped hikayende ölümsüzleşti.'}
          </p>
        </>
      ) : (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-300">
            Yerleştirme bilgisi görmek için AİS üzerinden <strong>Yerleştirmelerim</strong>{' '}
            sayfanı açıp eklentiden tarayabilirsin.
          </p>
          {onRequestDetailHint && (
            <button
              type="button"
              onClick={onRequestDetailHint}
              className="rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              Yerleştirmelerim Nasıl Eklenir?
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PersonaCard({ analytics }: { analytics: WrappedAnalytics }) {
  const { persona } = analytics;
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
          Kart 6 · Final Aday Personası
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${persona.accentGradient} text-3xl shadow-lg`}
          >
            {persona.badgeEmoji}
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              {persona.subtitle}
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">{persona.title}</h2>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-200">{persona.description}</p>
      </div>

      <div className="my-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/10 bg-black/35 p-3">
          <div className="text-[10px] text-slate-400">Toplam Sınav</div>
          <div className="text-lg font-extrabold text-white">{analytics.totalExams}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/35 p-3">
          <div className="text-[10px] text-slate-400">Tahmini Harç</div>
          <div className="text-lg font-extrabold text-emerald-300">
            {formatTry(analytics.totalNominalFeeTry)}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/35 p-3">
          <div className="text-[10px] text-slate-400">En Uzun Seri</div>
          <div className="text-lg font-extrabold text-pink-300">
            {analytics.longestStreakYears} Yıl
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/35 p-3">
          <div className="text-[10px] text-slate-400">Şehir / Zirve</div>
          <div className="text-lg font-extrabold text-amber-300">
            {analytics.cities.length > 0
              ? `${analytics.cities.length} Şehir`
              : analytics.bestRank?.rank
                ? `#${formatInt(analytics.bestRank.rank)}`
                : `${analytics.activeYears.length} Yıl`}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-[11px] text-emerald-200">
        🔒 {analytics.maskedPiiCount} hassas alan (T.C., barkod vb.) otomatik maskelendi.
      </div>
    </div>
  );
}
