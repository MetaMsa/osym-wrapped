import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  DatabaseZap,
  ExternalLink,
  Lock,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { WrappedStoryPlayer } from '../components/WrappedStoryPlayer';
import { computeWrappedAnalytics } from '../core/analytics';
import { DEMO_DATASET } from '../core/demoData';
import {
  clearSessionDataset,
  EMPTY_DATASET,
  loadSessionDataset,
  saveSessionDataset,
} from '../core/sessionStore';
import type { WrappedDataset } from '../core/types';
import { motion } from 'framer-motion';

const AIS_SONUC_LISTELE_URL = 'https://ais.osym.gov.tr/Sonuc/Listele';

export function WrappedApp() {
  const [dataset, setDataset] = useState<WrappedDataset>(EMPTY_DATASET);
  const [isOpen, setIsOpen] = useState(false);

  const reloadStore = useCallback(async () => {
    const stored = await loadSessionDataset();
    setDataset(stored);
  }, []);

  useEffect(() => {
    void reloadStore();
  }, [reloadStore]);

  const analytics = useMemo(() => computeWrappedAnalytics(dataset), [dataset]);

  const handleLoadDemo = async () => {
    await saveSessionDataset(DEMO_DATASET);
    setDataset(DEMO_DATASET);
  };

  const handleReset = async () => {
    const empty = await clearSessionDataset();
    setDataset(empty);
  };

  const handleOpenUrlInTab = async (url: string) => {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      await chrome.tabs.create({ url });
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-[#07080f] text-slate-100">
      {/* Üst Nav (Web arayüzü ile birebir uyumlu) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07080f]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-emerald-400 via-cyan-400 to-fuchsia-500 text-slate-950 font-black shadow-lg">
              <img src="./favicon.ico" alt="logo" className="h-6 w-6 object-contain" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">ÖSYM Wrapped</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={reloadStore}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              RAM’i Yenile
            </button>
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            >
              <Play className="h-3.5 w-3.5" />
              Demo Verisi
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Verileri Sil
            </button>
          </div>
        </div>
      </header>

      <main className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="pointer-events-none absolute top-20 right-1/4 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-[120px]" />

        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12">
          {/* Sol Panel: Özet & AİS Sınav Listesi */}
          <motion.aside
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-5 lg:col-span-6"
          >
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Wrapped Tadında ÖSYM Özeti
              </div>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl lg:leading-[1.1]">
                Pazar Sabahlarının{' '}
                <span className="bg-linear-to-r from-emerald-300 via-cyan-300 to-fuchsia-400 bg-clip-text text-transparent">
                  Hesabı Çıktı.
                </span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-emerald-300">
                  ais.osym.gov.tr/Sonuc/Listele
                </code>{' '}
                üzerinden okunan sınavların tarayıcı belleğinde (RAM) işlenir.
              </p>
            </div>

            {/* Hızlı İstatistik Şeridi (LandingApp ile aynı kart dili) */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <div className="text-xl font-black text-emerald-300">0</div>
                <div className="mt-0.5 text-xs text-slate-400">Veri Depolama</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <div className="text-xl font-black text-cyan-300">3 Kart</div>
                <div className="mt-0.5 text-xs text-slate-400">9:16 PNG Hikaye</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <div className="text-xl font-black text-fuchsia-300">%100</div>
                <div className="mt-0.5 text-xs text-slate-400">İstemci Taraflı</div>
              </div>
            </div>

            {/* AİS Sınav Listesi */}
            <div className="rounded-3xl border border-white/10 bg-white/3 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  AİS Sınav Listesi ({dataset.listedExams.length})
                </h2>
                <button
                  type="button"
                  onClick={() => handleOpenUrlInTab(AIS_SONUC_LISTELE_URL)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
                >
                  AİS’e Git <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>

              {dataset.listedExams.length > 0 ? (
                <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {dataset.listedExams.map((exam) => (
                    <div
                      key={exam.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{exam.examName}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {exam.year} · {exam.category}
                          {exam.announcedDate ? ` · ${exam.announcedDate}` : ''}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Eklendi
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-slate-400">
                  RAM’de henüz taranmış sınav yok. AİS Sonuç Listesi sekmesinde eklenti ikonuna
                  basarak sınavlarını aktarabilir ya da Demo Verisi yükleyebilirsin.
                </div>
              )}
            </div>

            {/* KVKK & 0 Backend Kartları (LandingApp ile aynı) */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/2 p-4">
                <DatabaseZap className="h-5 w-5 text-emerald-300" />
                <h3 className="mt-2.5 text-sm font-bold text-white">0 Sunucu · 0 Veritabanı</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Tüm veriler yalnız oturum RAM’inde tutulur; dış ağ bağlantısı yoktur.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/2 p-4">
                <Lock className="h-5 w-5 text-cyan-300" />
                <h3 className="mt-2.5 text-sm font-bold text-white">Şifre & Çerez Toplamaz</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  AİS girişini resmi sitede yaparsın; T.C. Kimlik ve şifre asla istenmez.
                </p>
              </div>
            </div>
          </motion.aside>

          {/* Sağ Panel: 3 Hikaye Kartı */}
          <motion.section
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="flex flex-col items-center justify-center lg:col-span-6"
          >
            {analytics.hasData ? (
              <div className="relative w-full max-w-md aspect-[9/16] mx-auto">
                <motion.div
                  layout
                  transition={{ type: "spring", stiffness: 280, damping: 28 }}
                  className={
                    isOpen
                      ? "fixed inset-0 z-50 w-screen h-[100dvh] bg-black overflow-hidden flex items-center justify-center"
                      : "relative w-full h-full rounded-2xl overflow-hidden flex items-center justify-center"
                  }
                >
                  {/* Sağ Üst Aç/Kapat Butonu */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsOpen(!isOpen);
                    }}
                    className="absolute top-5 right-5 z-20 px-3 py-1.5 rounded-full bg-black/50 hover:bg-black/80 text-white text-sm font-medium backdrop-blur-md transition"
                  >
                    {isOpen ? "✕" : "Tam Ekran ⛶"}
                  </button>

                  <WrappedStoryPlayer analytics={analytics} isOpen={isOpen} />
                </motion.div>
              </div>

            ) : (
              <div className="flex max-w-md flex-col items-center rounded-3xl border border-emerald-400/30 bg-[#0b101d] p-8 text-center shadow-[0_24px_90px_rgba(16,185,129,0.12)]">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-xl font-extrabold text-white">
                  Hikayen Oluşturulmaya Hazır
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  AİS Sonuç Listesi sayfasını açıp eklentiyi çalıştırdığında 3 kartlık animasyonlu
                  ÖSYM Wrapped hikayen burada belirecek.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenUrlInTab(AIS_SONUC_LISTELE_URL)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-300"
                  >
                    AİS Sonuç Listesini Aç
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemo}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Demo ile Önizle
                  </button>
                </div>
              </div>
            )}
          </motion.section>
        </div>
      </main>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            ÖSYM Wrapped
          </span>
          <span>Resmi ÖSYM hizmeti değildir. Hiçbir veri cihaz dışına çıkmaz.</span>
        </div>
      </footer>
    </div>
  );
}
