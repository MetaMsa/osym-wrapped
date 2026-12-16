import type { DomExtractionPayload } from './domExtractor';
import type { ListedExamItem, ScannedPageSummary, WrappedDataset } from './types';

const SESSION_KEY = 'osym_wrapped_ram_dataset_v1';

export const EMPTY_DATASET: WrappedDataset = {
  listedExams: [],
  applications: [],
  results: [],
  placements: [],
  scannedPages: [],
  maskedPiiCount: 0,
};

let inMemoryFallback: WrappedDataset = structuredClone(EMPTY_DATASET);

function hasChromeSessionStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.storage) &&
    Boolean(chrome.storage.session)
  );
}

/**
 * Verileri YALNIZCA tarayıcı oturum belleğinden (RAM - chrome.storage.session) okur.
 * Diske, localStorage'a, IndexedDB'ye veya herhangi bir sunucuya yazmaz.
 */
export async function loadSessionDataset(): Promise<WrappedDataset> {
  if (!hasChromeSessionStorage()) {
    return structuredClone(inMemoryFallback);
  }
  const result = await chrome.storage.session.get(SESSION_KEY);
  const stored = result[SESSION_KEY] as WrappedDataset | undefined;
  return stored ? structuredClone(stored) : structuredClone(EMPTY_DATASET);
}

export async function saveSessionDataset(dataset: WrappedDataset): Promise<void> {
  const cloned = structuredClone(dataset);
  if (!hasChromeSessionStorage()) {
    inMemoryFallback = cloned;
    return;
  }
  await chrome.storage.session.set({ [SESSION_KEY]: cloned });
}

export async function clearSessionDataset(): Promise<WrappedDataset> {
  const empty = structuredClone(EMPTY_DATASET);
  if (!hasChromeSessionStorage()) {
    inMemoryFallback = empty;
    return empty;
  }
  await chrome.storage.session.remove(SESSION_KEY);
  return empty;
}

function mergeListedExams(
  existing: ListedExamItem[],
  incoming: ListedExamItem[],
  scannedResults: DomExtractionPayload['results'],
): ListedExamItem[] {
  const map = new Map<string, ListedExamItem>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    const prev = map.get(item.id);
    map.set(item.id, {
      ...prev,
      ...item,
      detailScanned: Boolean(prev?.detailScanned || item.detailScanned),
    });
  }
  for (const res of scannedResults) {
    for (const [key, item] of map.entries()) {
      if (item.year === res.year && item.category === res.category) {
        map.set(key, { ...item, detailScanned: true });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.year - a.year);
}

export async function appendDomExtractionToSession(
  payload: DomExtractionPayload,
): Promise<WrappedDataset> {
  const current = await loadSessionDataset();
  const base =
    current.scannedPages.length === 1 && current.scannedPages[0].pageType === 'demo'
      ? structuredClone(EMPTY_DATASET)
      : current;

  const itemCount =
    payload.listedExams.length +
    payload.applications.length +
    payload.results.length +
    payload.placements.length;

  const pageSummary: ScannedPageSummary = {
    id: `scan-${Date.now()}`,
    pageType: payload.pageType,
    label: payload.pageTitle || 'ÖSYM AİS Sayfası',
    itemCount,
    scannedAt: new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };

  const next: WrappedDataset = {
    listedExams: mergeListedExams(base.listedExams, payload.listedExams, payload.results),
    applications: [...base.applications, ...payload.applications],
    results: [...base.results, ...payload.results],
    placements: [...base.placements, ...payload.placements],
    scannedPages: [...base.scannedPages, pageSummary],
    maskedPiiCount: base.maskedPiiCount + payload.maskedPiiCount,
  };

  await saveSessionDataset(next);
  return next;
}
