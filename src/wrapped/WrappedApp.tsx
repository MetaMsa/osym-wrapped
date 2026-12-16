import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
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

const AIS_SONUC_LISTELE_URL = 'https://ais.osym.gov.tr/Sonuc/Listele';

export function WrappedApp() {
  const [dataset, setDataset] = useState<WrappedDataset>(EMPTY_DATASET);
  const [showHintModal, setShowHintModal] = useState(false);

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
      {/* Üst Bar */}
      <header className="border-b border-white/10 bg-[#07080f]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-fuchsia-500 text-xs font-black text-slate-950">
              ÖW
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white">ÖSYM Wrapped Stüdyosu</h1>
              <p className="text-[11px] text-emerald-300">
                0 Sunucu · 0 Veritabanı · {analytics.maskedPiiCount} PII Maskelendi
              </p>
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

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12">
        {/* Sol Panel: AİS Sınav Takip Listesi */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">AİS Sınav Takip Listesi</h2>
              <button
                type="button"
                onClick={() => handleOpenUrlInTab(AIS_SONUC_LISTELE_URL)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
              >
                AİS’e Git <ExternalLink className="h-3 w-3" />
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              <code className="text-slate-200">ais.osym.gov.tr/Sonuc/Listele</code> üzerinden
              okunan sınavların aşağıda listelenir. Net, sıralama ve bina detaylarını eklemek için
              sınavın detay sayfasını açıp eklentiden <strong>“Bu Sayfayı Tara”</strong> butonuna
              basabilirsin.
            </p>

            {dataset.listedExams.length > 0 ? (
              <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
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
                    {exam.detailScanned ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Detaylı
                      </span>
                    ) : exam.detailUrl ? (
                      <button
                        type="button"
                        onClick={() => handleOpenUrlInTab(exam.detailUrl!)}
                        className="shrink-0 rounded-full bg-cyan-400/15 px-2.5 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-400/25"
                      >
                        Detaya Git
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-slate-400">
                        Liste
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-slate-400">
                RAM’de henüz taranmış sınav yok. AİS Sonuç Listesi sekmesinde eklenti ikonuna basarak
                sınavlarını aktarabilir ya da sağdan Demo Verisi yükleyebilirsin.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-xs text-emerald-200">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4" />
              Sıfır Sunucu & Oturum RAM Güvencesi
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/80">
              Tüm hesaplamalar bu sekmenin belleğinde ve <code>chrome.storage.session</code>{' '}
              üzerinde çalışır. Tarayıcıyı kapattığında veriler otomatik silinir.
            </p>
          </div>
        </aside>

        {/* Sağ Panel: 6 Hikaye Kartı */}
        <section className="flex flex-col items-center justify-center lg:col-span-7">
          {analytics.hasData ? (
            <WrappedStoryPlayer
              analytics={analytics}
              onRequestDetailHint={() => setShowHintModal(true)}
            />
          ) : (
            <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-white">
                Hikayen Oluşturulmaya Hazır
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                AİS Sonuç Listesi sayfasını açıp eklentiyi çalıştırdığında 6 kartlık animasyonlu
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
        </section>
      </main>

      {showHintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-w-md rounded-3xl border border-white/15 bg-[#0e1222] p-6">
            <h3 className="text-base font-extrabold text-white">
              Sınav Detayları Nasıl Taranır?
            </h3>
            <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
              <li>
                1. Soldaki <strong>AİS Sınav Takip Listesi</strong>’nden bir sınavın{' '}
                <em>Detaya Git</em> linkine tıkla (veya AİS’te istediğin sonuç/yerleştirme sayfasını
                aç).
              </li>
              <li>
                2. Sonuç belgesi ekrana geldiğinde tarayıcı sağ üstündeki{' '}
                <strong>ÖSYM Wrapped</strong> eklenti ikonuna bas ve{' '}
                <strong>“Bu Sayfayı Tara &amp; Ekle”</strong> butonuna tıkla.
              </li>
              <li>
                3. Bu sekmeye dönüp <strong>RAM’i Yenile</strong> butonuna bas; netlerin, sıralaman
                ve okul bilgilerin anında kartlara yansır!
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowHintModal(false)}
              className="mt-5 w-full rounded-xl bg-emerald-400 py-2.5 text-xs font-extrabold text-slate-950"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
