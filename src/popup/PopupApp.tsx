import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Lock,
  Play,
  RefreshCw,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DEMO_DATASET } from '../core/demoData';
import { extractOsymPageInTab } from '../core/domExtractor';
import {
  appendDomExtractionToSession,
  clearSessionDataset,
  EMPTY_DATASET,
  loadSessionDataset,
  saveSessionDataset,
} from '../core/sessionStore';
import type { AisAuthStatus, WrappedDataset } from '../core/types';

const AIS_SONUC_LISTELE_URL = 'https://ais.osym.gov.tr/Sonuc/Listele';

export function PopupApp() {
  const [dataset, setDataset] = useState<WrappedDataset>(EMPTY_DATASET);
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [activeTabUrl, setActiveTabUrl] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<AisAuthStatus | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isBusy, setIsBusy] = useState(false);

  const refreshActiveTabAndStore = useCallback(async () => {
    const stored = await loadSessionDataset();
    setDataset(stored);

    if (typeof chrome === 'undefined' || !chrome.tabs) {
      setAuthStatus('not-osym');
      return;
    }

    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab?.id) return;

    setActiveTabId(tab.id);
    const url = tab.url ?? '';
    setActiveTabUrl(url);

    const lower = url.toLowerCase();
    if (!lower.includes('osym.gov.tr')) {
      setAuthStatus('not-osym');
    } else if (lower.includes('giris') || lower.includes('login')) {
      setAuthStatus('unauthenticated');
    } else {
      setAuthStatus('authenticated');
    }
  }, []);

  useEffect(() => {
    void refreshActiveTabAndStore();
  }, [refreshActiveTabAndStore]);

  const handleOpenAisSonucListele = async () => {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      if (activeTabId && activeTabUrl.toLowerCase().includes('ais.osym.gov.tr')) {
        await chrome.tabs.update(activeTabId, { url: AIS_SONUC_LISTELE_URL });
      } else {
        await chrome.tabs.create({ url: AIS_SONUC_LISTELE_URL });
      }
      window.close();
      return;
    }
    window.open(AIS_SONUC_LISTELE_URL, '_blank', 'noopener,noreferrer');
  };

  const handleScanActiveTab = async () => {
    if (!activeTabId || typeof chrome === 'undefined' || !chrome.scripting) {
      setStatusMessage('Aktif sekme taranamadı. Lütfen ÖSYM AİS sekmesini açın.');
      return;
    }

    setIsBusy(true);
    setStatusMessage('');
    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: activeTabId },
        func: extractOsymPageInTab,
      });

      if (!result) {
        setStatusMessage('Sayfa içeriği okunamadı.');
        return;
      }

      setAuthStatus(result.authStatus);

      if (result.authStatus !== 'authenticated') {
        setStatusMessage(result.warnings[0] ?? 'Lütfen önce ÖSYM AİS’e giriş yapın.');
        return;
      }

      const next = await appendDomExtractionToSession(result);
      setDataset(next);

      const addedCount =
        result.listedExams.length +
        result.results.length +
        result.placements.length +
        result.applications.length;

      if (addedCount === 0) {
        setStatusMessage(
          result.warnings[0] ?? 'Bu sayfada yeni sınav verisi bulunamadı.',
        );
      } else {
        setStatusMessage(
          `Tarama tamamlandı! ${result.listedExams.length} listelenen sınav, ${result.results.length} sonuç detayı RAM'e eklendi.`,
        );
      }
    } catch {
      setStatusMessage(
        'Bu sayfaya erişilemedi. Lütfen https://ais.osym.gov.tr/Sonuc/Listele sekmesinde tekrar deneyin.',
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenExamDetail = async (detailUrl: string) => {
    if (!activeTabId || typeof chrome === 'undefined' || !chrome.tabs) return;
    await chrome.tabs.update(activeTabId, { url: detailUrl });
    setStatusMessage('Detay sayfası açılıyor; yüklendikten sonra tekrar "Bu Sayfayı Tara"ya basın.');
  };

  const handleOpenWrappedStudio = async () => {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.runtime) {
      const url = chrome.runtime.getURL('wrapped.html');
      await chrome.tabs.create({ url });
      window.close();
      return;
    }
    window.open('./wrapped.html', '_blank', 'noopener,noreferrer');
  };

  const handleStartDemo = async () => {
    await saveSessionDataset(DEMO_DATASET);
    setDataset(DEMO_DATASET);
    await handleOpenWrappedStudio();
  };

  const handleClearMemory = async () => {
    const empty = await clearSessionDataset();
    setDataset(empty);
    setStatusMessage("RAM'deki tüm veriler temizlendi.");
  };

  const isOnAis = activeTabUrl.toLowerCase().includes('ais.osym.gov.tr');
  const isOnSonucListele = activeTabUrl.toLowerCase().includes('/sonuc/listele');
  const totalCollected =
    dataset.listedExams.length + dataset.results.length + dataset.placements.length;

  return (
    <div className="flex min-h-[480px] w-[380px] flex-col justify-between bg-[#07080f] p-4 text-slate-100">
      <div>
        {/* Başlık */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-fuchsia-500 text-xs font-black text-slate-950">
              ÖW
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white">ÖSYM Wrapped</h1>
              <p className="text-[10px] text-emerald-300">0 Sunucu · 0 DB · RAM Oturumu</p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshActiveTabAndStore}
            title="Sekme durumunu yenile"
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Durum Kartı */}
        {!isOnAis || authStatus === 'not-osym' ? (
          <div className="mt-3 rounded-2xl border border-cyan-400/25 bg-cyan-400/10 p-3.5">
            <div className="text-xs font-bold text-cyan-200">
              Adım 1: ÖSYM AİS Sonuç Listesini Aç
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              Başlamak için <code className="text-white">ais.osym.gov.tr/Sonuc/Listele</code>{' '}
              sayfasına gitmen gerekiyor. Giriş yaptıktan sonra eklentiyi tekrar açıp sınavlarını
              tarayabilirsin.
            </p>
            <button
              type="button"
              onClick={handleOpenAisSonucListele}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-300"
            >
              AİS Sonuç Listesine Git
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : authStatus === 'unauthenticated' ? (
          <div className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
              <Lock className="h-3.5 w-3.5" />
              Önce ÖSYM AİS’e Giriş Yapmalısın
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              Güvenliğin için asla T.C. Kimlik veya şifre istemiyoruz. Açık sekmedeki resmi giriş
              ekranından e-Devlet/AİS girişini tamamla, ardından taramayı başlat.
            </p>
            <button
              type="button"
              onClick={handleScanActiveTab}
              disabled={isBusy}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
            >
              <ScanSearch className="h-3.5 w-3.5" />
              Giriş Yaptım, Sayfayı Tara
            </button>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-200">
                {isOnSonucListele
                  ? '✓ Sonuç Listesi Sayfasındasın'
                  : '✓ ÖSYM AİS Oturumu Aktif'}
              </span>
              <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px] text-emerald-300">
                Pasif DOM
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              {isOnSonucListele
                ? 'Listelenen tüm sınavlarını okumak için aşağıdaki tarama butonuna bas.'
                : 'Bu sayfadaki sınav sonucu veya yerleştirme tablosunu eklemek için tara.'}
            </p>
            <button
              type="button"
              onClick={handleScanActiveTab}
              disabled={isBusy}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3 py-2.5 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-60"
            >
              <ScanSearch className="h-4 w-4" />
              {isBusy
                ? 'Taranıyor...'
                : isOnSonucListele
                  ? 'Listelenen Sınavları Tara'
                  : 'Bu Sayfayı Tara & Ekle'}
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="mt-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-slate-200">
            {statusMessage}
          </div>
        )}

        {/* Listelenen Sınavlar İlerleme Listesi */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
            <span>RAM’deki Sınavlar ({dataset.listedExams.length})</span>
            <span className="text-emerald-300">
              {dataset.results.length} detay · {dataset.maskedPiiCount} PII maskeli
            </span>
          </div>

          {dataset.listedExams.length > 0 ? (
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {dataset.listedExams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">{exam.examName}</div>
                    <div className="text-[10px] text-slate-400">
                      {exam.year} · {exam.category}
                      {exam.detailScanned ? ' · Detay eklendi' : ' · Liste kaydı'}
                    </div>
                  </div>
                  {exam.detailScanned ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : exam.detailUrl ? (
                    <button
                      type="button"
                      onClick={() => handleOpenExamDetail(exam.detailUrl!)}
                      className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-white/20"
                    >
                      Detayı Aç
                    </button>
                  ) : (
                    <span className="shrink-0 text-[10px] text-slate-500">Listede</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-2 rounded-xl border border-dashed border-white/15 p-3 text-center text-[11px] text-slate-400">
              Henüz sınav taranmadı. AİS Sonuç Listesi’ni tara veya Demo ile önizle.
            </div>
          )}
        </div>
      </div>

      {/* Alt Aksiyonlar */}
      <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={handleOpenWrappedStudio}
          disabled={totalCollected === 0}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-fuchsia-400 px-4 py-2.5 text-xs font-black text-slate-950 transition hover:opacity-95 disabled:opacity-40"
        >
          <Sparkles className="h-4 w-4" />
          Wrapped Hikayeni Aç
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleStartDemo}
            className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <Play className="h-3 w-3" />
            Demo Önizle
          </button>
          <button
            type="button"
            onClick={handleClearMemory}
            title="RAM'deki tüm verileri sil"
            className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/15"
          >
            <Trash2 className="h-3 w-3" />
            Sıfırla
          </button>
        </div>

        <div className="flex items-center justify-center gap-1 text-[10px] text-slate-500">
          <ShieldCheck className="h-3 w-3 text-emerald-400" />
          Veriler yalnızca tarayıcı oturum belleğinde (RAM) tutulur.
        </div>
      </div>
    </div>
  );
}
