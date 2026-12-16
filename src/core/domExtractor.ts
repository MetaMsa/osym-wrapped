import type {
  AisAuthStatus,
  ExamApplication,
  ExamCategory,
  ExamResult,
  ListedExamItem,
  PlacementRecord,
  ScannedPageSummary,
  ScoreEntry,
  SubjectNet,
} from './types';

export interface DomExtractionPayload {
  authStatus: AisAuthStatus;
  pageType: ScannedPageSummary['pageType'];
  pageTitle: string;
  currentUrl: string;
  isSonucListelePage: boolean;
  listedExams: ListedExamItem[];
  applications: ExamApplication[];
  results: ExamResult[];
  placements: PlacementRecord[];
  maskedPiiCount: number;
  warnings: string[];
}

/**
 * DİKKAT: Bu fonksiyon `chrome.scripting.executeScript` ile doğrudan aktif sekme DOM'una
 * enjekte edilir. Bu nedenle dış modüllerden/closure'lardan HİÇBİR değişken veya import
 * referansı almamalıdır — tamamen kendi içinde (self-contained) olmalıdır.
 *
 * Güvenlik ve KVKK kuralı:
 * - Kesinlikle fetch / XHR / ağ isteği yapmaz.
 * - <img> etiketlerini (aday fotoğrafı) okumaz.
 * - T.C. Kimlik No, barkod, kontrol kodu, telefon, e-posta ve adres bilgilerini yerinde maskeler.
 */
export function extractOsymPageInTab(
  targetDoc?: Document,
  targetUrl?: string,
): DomExtractionPayload {
  const doc = targetDoc ?? document;
  const pageUrl = targetUrl ?? window.location.href;
  const pageTitle = (doc.title || '').replace(/\s+/g, ' ').trim();
  const lowerUrl = pageUrl.toLowerCase();
  const bodyText = doc.body?.innerText || doc.body?.textContent || '';
  const lowerBody = bodyText.toLocaleLowerCase('tr-TR');

  const isOsymHost =
    lowerUrl.includes('ais.osym.gov.tr') ||
    lowerUrl.includes('osym.gov.tr') ||
    lowerBody.includes('aday işlemleri sistemi');

  const hasPasswordField = Boolean(doc.querySelector('input[type="password"]'));
  const hasLoginIndicators =
    lowerUrl.includes('/giris') ||
    lowerUrl.includes('/login') ||
    lowerUrl.includes('giris.osym.gov.tr') ||
    lowerUrl.includes('giris.turkiye.gov.tr') ||
    (hasPasswordField && (lowerBody.includes('t.c. kimlik') || lowerBody.includes('şifre'))) ||
    (lowerBody.includes('e-devlet ile giriş') && !lowerBody.includes('çıkış'));

  let authStatus: AisAuthStatus = 'authenticated';
  if (!isOsymHost) {
    authStatus = 'not-osym';
  } else if (hasLoginIndicators) {
    authStatus = 'unauthenticated';
  }

  let maskedPiiCount = 0;

  const maskPii = (raw: string): string => {
    let out = raw.replace(/\s+/g, ' ').trim();
    const patterns: Array<[RegExp, string]> = [
      [/\b[1-9]\d{10}\b/g, '***********'],
      [
        /((?:Kontrol|Doğrulama|Barkod)\s*(?:Kodu|No|Numarası)?\s*[:\-]?\s*)([A-Z0-9-]{4,})/gi,
        '$1***-****',
      ],
      [/(?:\+?90|0)?\s*\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g, '*** *** ** **'],
      [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '***@***.***'],
    ];
    for (const [regex, replacement] of patterns) {
      out = out.replace(regex, (...args) => {
        maskedPiiCount += 1;
        if (replacement.includes('$1') && typeof args[1] === 'string') {
          return `${args[1]}***-****`;
        }
        return replacement;
      });
    }
    return out;
  };

  const detectCategory = (text: string): ExamCategory => {
    const u = text.toLocaleUpperCase('tr-TR');
    if (u.includes('E-YDS') || u.includes('ELEKTRONİK YABANCI DİL')) return 'E-YDS';
    if (u.includes('YÖKDİL') || u.includes('YOKDIL')) return 'YOKDIL';
    if (u.includes('YDS')) return 'YDS';
    if (u.includes('MSÜ') || u.includes('MSU') || u.includes('MİLLİ SAVUNMA')) return 'MSU';
    if (u.includes('ALES')) return 'ALES';
    if (u.includes('KPSS')) return 'KPSS';
    if (u.includes('DGS') || u.includes('DİKEY GEÇİŞ')) return 'DGS';
    if (u.includes('TUS')) return 'TUS';
    if (u.includes('DUS')) return 'DUS';
    if (u.includes('YGS')) return 'YGS';
    if (u.includes('LYS')) return 'LYS';
    if (u.includes('TYT') && !u.includes('YKS')) return 'TYT';
    if (u.includes('AYT') && !u.includes('YKS')) return 'AYT';
    if (u.includes('YDT') && !u.includes('YKS')) return 'YDT';
    if (u.includes('YKS') || u.includes('YÜKSEKÖĞRETİM KURUMLARI')) return 'YKS';
    return 'DIGER';
  };

  const parseYear = (text: string): number | undefined => {
    const m = text.match(/\b(201[5-9]|202[0-6])\b/);
    return m ? Number(m[1]) : undefined;
  };

  const parseNumber = (text: string): number | undefined => {
    const cleaned = text.replace(/[^\d,.-]/g, '').trim();
    if (!cleaned) return undefined;
    const normalized =
      cleaned.includes(',') && cleaned.includes('.')
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.includes(',')
          ? cleaned.replace(',', '.')
          : cleaned.replace(/\.(?=\d{3}\b)/g, '');
    const num = Number(normalized);
    return Number.isFinite(num) ? num : undefined;
  };

  const parseInteger = (text: string): number | undefined => {
    const digits = text.replace(/[^\d]/g, '');
    if (!digits) return undefined;
    const n = Number(digits);
    return Number.isFinite(n) ? n : undefined;
  };

  const resolveSameOriginUrl = (href: string | null): string | undefined => {
    if (!href) return undefined;
    const trimmed = href.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.toLowerCase().startsWith('javascript:')) {
      return undefined;
    }
    try {
      const resolved = new URL(trimmed, pageUrl);
      if (resolved.hostname.endsWith('osym.gov.tr')) {
        return resolved.toString();
      }
      return undefined;
    } catch {
      return undefined;
    }
  };

  const isPiiHeader = (h: string): boolean => {
    const l = h.toLocaleLowerCase('tr-TR');
    return (
      l.includes('t.c.') ||
      l.includes('tc kimlik') ||
      l.includes('kimlik no') ||
      l.includes('adı soyadı') ||
      l.includes('fotoğraf') ||
      l.includes('kontrol kodu') ||
      l.includes('barkod') ||
      l.includes('adres') ||
      l.includes('telefon')
    );
  };

  const listedExams: ListedExamItem[] = [];
  const applications: ExamApplication[] = [];
  const results: ExamResult[] = [];
  const placements: PlacementRecord[] = [];
  const warnings: string[] = [];

  const isSonucListelePage =
    lowerUrl.includes('/sonuc/listele') ||
    (lowerUrl.includes('sonuc') && lowerBody.includes('sonuç açıklama'));

  if (authStatus !== 'authenticated') {
    warnings.push(
      authStatus === 'unauthenticated'
        ? 'ÖSYM AİS oturumunuz açık görünmüyor. Lütfen kendi e-Devlet / AİS bilgilerinizle giriş yaptıktan sonra tekrar deneyin.'
        : 'Aktif sekme ais.osym.gov.tr üzerinde değil. ÖSYM AİS Sonuçlarım sayfasını açarak devam edin.',
    );

    return {
      authStatus,
      pageType: 'sonuc-listele',
      pageTitle: maskPii(pageTitle || 'ÖSYM AİS'),
      currentUrl: pageUrl,
      isSonucListelePage: false,
      listedExams,
      applications,
      results,
      placements,
      maskedPiiCount,
      warnings,
    };
  }

  const headingNodes = Array.from(doc.querySelectorAll('h1, h2, h3, .page-title, .baslik, caption'));
  const headingContext = headingNodes
    .map((n) => (n.textContent || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' | ');
  const contextExamTitle =
    headingNodes
      .map((n) => (n.textContent || '').replace(/\s+/g, ' ').trim())
      .find((t) =>
        /\b(YKS|TYT|AYT|YDT|KPSS|ALES|YDS|E-YDS|YÖKDİL|DGS|MSÜ|YGS|LYS|TUS|DUS)\b/i.test(t),
      ) || pageTitle;
  const contextYear = parseYear(`${contextExamTitle} ${headingContext}`) ?? new Date().getFullYear();

  let detectedPageType: ScannedPageSummary['pageType'] = isSonucListelePage
    ? 'sonuc-listele'
    : 'sonuc-detay';

  if (lowerUrl.includes('basvuru') || lowerBody.includes('başvurularım')) {
    detectedPageType = 'basvurularim';
  } else if (lowerUrl.includes('yerlestirme') || lowerBody.includes('yerleştirmelerim')) {
    detectedPageType = 'yerlestirmelerim';
  }

  let pageCity: string | undefined;
  let pageDistrict: string | undefined;
  let pageBuilding: string | undefined;

  const centerMatch = bodyText.match(
    /Sınav\s*Merkezi\s*[:\-]?\s*([A-ZÇĞİÖŞÜa-zçğıöşü\s]+?)(?:\s*\/\s*([A-ZÇĞİÖŞÜa-zçğıöşü\s]+?))?(?:\n|\r|$)/i,
  );
  if (centerMatch) {
    pageCity = maskPii(centerMatch[1]).split('/')[0]?.trim();
    if (centerMatch[2]) pageDistrict = maskPii(centerMatch[2]).trim();
  }
  const buildingMatch = bodyText.match(/(?:Bina|Okul)\s*(?:Adı)?\s*[:\-]\s*([^\n\r]{3,90})/i);
  if (buildingMatch) {
    pageBuilding = maskPii(buildingMatch[1]);
  }

  const detailScores: ScoreEntry[] = [];
  const detailSubjects: SubjectNet[] = [];
  const tables = Array.from(doc.querySelectorAll('table'));

  for (const table of tables) {
    const rows = Array.from(table.querySelectorAll('tr'));
    if (rows.length === 0) continue;

    const firstRowCells = Array.from(rows[0].querySelectorAll('th, td')).map((c) =>
      (c.textContent || '').replace(/\s+/g, ' ').trim(),
    );
    const hasTh = rows[0].querySelectorAll('th').length > 0;
    const headersLower = firstRowCells.map((h) => h.toLocaleLowerCase('tr-TR'));

    if (!hasTh && firstRowCells.length === 2) {
      for (const r of rows) {
        const cols = Array.from(r.querySelectorAll('td, th')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim(),
        );
        if (cols.length < 2) continue;
        const label = cols[0].toLocaleLowerCase('tr-TR');
        const val = cols[1];
        if (isPiiHeader(label)) {
          maskedPiiCount += 1;
          continue;
        }
        if (label.includes('sınav merkezi') || label === 'il' || label.includes('il / ilçe')) {
          const parts = maskPii(val).split('/').map((s) => s.trim());
          if (parts[0]) pageCity = parts[0];
          if (parts[1]) pageDistrict = parts[1];
        } else if (label.includes('bina') || label.includes('okul')) {
          pageBuilding = maskPii(val);
        } else if (
          label.includes('yerleştiği') ||
          label.includes('yerleşilen program') ||
          label.includes('program adı')
        ) {
          const isNotPlaced = val.toLocaleLowerCase('tr-TR').includes('yerleşemedi');
          placements.push({
            id: `ais-kv-place-${contextYear}-${placements.length}`,
            examName: maskPii(contextExamTitle || 'ÖSYM Yerleştirme'),
            category: detectCategory(contextExamTitle || 'YKS'),
            year: contextYear,
            placedProgram: isNotPlaced ? undefined : maskPii(val),
            isPlaced: !isNotPlaced,
            source: 'ais-dom',
          });
        }
      }
      continue;
    }

    if (
      headersLower.some((h) => h.includes('t.c.') || h.includes('kimlik')) &&
      !headersLower.some((h) => h.includes('sınav') || h.includes('puan') || h.includes('doğru'))
    ) {
      maskedPiiCount += 1;
      continue;
    }

    const dataRows = rows.slice(1);
    const findCol = (...keywords: string[]): number => {
      const exactIdx = headersLower.findIndex(
        (h) => !isPiiHeader(h) && keywords.some((k) => h === k),
      );
      if (exactIdx !== -1) return exactIdx;
      return headersLower.findIndex(
        (h) => !isPiiHeader(h) && keywords.some((k) => h.includes(k)),
      );
    };
    const findColExcluding = (keywords: string[], exclude: string[]): number =>
      headersLower.findIndex(
        (h) =>
          !isPiiHeader(h) &&
          !exclude.some((ex) => h.includes(ex)) &&
          keywords.some((k) => h.includes(k)),
      );

    const isSubjectTable =
      findCol('doğru') !== -1 && (findCol('yanlış') !== -1 || findCol('net') !== -1);
    const isScoreTable =
      findCol('puan türü') !== -1 ||
      (findCol('puan') !== -1 && (findCol('başarı sırası') !== -1 || findCol('sıra') !== -1));
    const isPlacementTable =
      findCol('yerleştiği', 'yerleşilen', 'program') !== -1 ||
      findCol('tercih sırası', 'tercih') !== -1;
    const isResultsListTable =
      (isSonucListelePage && findCol('sınav', 'açıklama', 'sonuç') !== -1) ||
      (findCol('sınav adı', 'sınav') !== -1 &&
        (findCol('açıklanma') !== -1 || findCol('sonuç') !== -1 || findCol('işlem') !== -1));
    const isApplicationTable =
      !isResultsListTable &&
      findCol('sınav adı', 'sınav') !== -1 &&
      (findCol('başvuru') !== -1 || findCol('ücret') !== -1 || findCol('durum') !== -1);

    if (isSubjectTable) {
      const testCol = Math.max(0, findCol('test', 'ders', 'bölüm', 'alan'));
      const correctCol = findCol('doğru');
      const wrongCol = findCol('yanlış');
      const netCol = findCol('net');

      for (const r of dataRows) {
        const cells = Array.from(r.querySelectorAll('td, th')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim(),
        );
        if (cells.length < 3) continue;
        const subjectName = maskPii(cells[testCol] || '');
        if (!subjectName || subjectName.toLocaleLowerCase('tr-TR').includes('toplam')) continue;
        const correct = parseNumber(cells[correctCol] ?? '') ?? 0;
        const wrong = wrongCol !== -1 ? (parseNumber(cells[wrongCol] ?? '') ?? 0) : 0;
        const net =
          netCol !== -1 && parseNumber(cells[netCol] ?? '') !== undefined
            ? (parseNumber(cells[netCol] ?? '') as number)
            : Number((correct - wrong / 4).toFixed(2));
        detailSubjects.push({ subject: subjectName, correct, wrong, net });
      }
      continue;
    }

    if (isScoreTable) {
      const typeCol = Math.max(0, findCol('puan türü', 'tür', 'puan adı'));
      const scoreCol = findColExcluding(['puanı', 'puan'], ['tür', 'adı', 'sıra']);
      const rankCol = findCol('başarı sırası', 'sırası', 'sıra');
      const totalCol = findCol('aday sayısı', 'toplam aday');

      for (const r of dataRows) {
        const cells = Array.from(r.querySelectorAll('td, th')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim(),
        );
        if (cells.length < 2) continue;
        const scoreType = maskPii(cells[typeCol] || '');
        const score = scoreCol !== -1 ? parseNumber(cells[scoreCol] ?? '') : undefined;
        if (!scoreType || score === undefined) continue;
        const rank = rankCol !== -1 ? parseInteger(cells[rankCol] ?? '') : undefined;
        const totalCandidates = totalCol !== -1 ? parseInteger(cells[totalCol] ?? '') : undefined;
        detailScores.push({ scoreType, score, rank, totalCandidates });
      }
      continue;
    }

    if (isPlacementTable) {
      detectedPageType = 'yerlestirmelerim';
      const examCol = findCol('sınav', 'yerleştirme');
      const progCol = findCol('yerleştiği', 'yerleşilen', 'program');
      const instCol = findCol('üniversite', 'kurum');
      const prefRankCol = findCol('tercih sırası', 'kaçıncı tercih');
      const totalPrefCol = findCol('tercih sayısı', 'toplam tercih');
      const scoreCol = findCol('yerleştirme puanı', 'puan');
      const yearCol = findCol('yıl', 'tarih');

      for (const r of dataRows) {
        const cells = Array.from(r.querySelectorAll('td, th')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim(),
        );
        if (cells.length < 2) continue;
        const examName = maskPii(
          (examCol !== -1 ? cells[examCol] : contextExamTitle) || 'ÖSYM Yerleştirme',
        );
        const prog = progCol !== -1 ? maskPii(cells[progCol] || '') : '';
        const inst = instCol !== -1 ? maskPii(cells[instCol] || '') : undefined;
        const year =
          (yearCol !== -1 ? parseYear(cells[yearCol] || '') : undefined) ??
          parseYear(examName) ??
          contextYear;
        const isNotPlaced =
          prog.toLocaleLowerCase('tr-TR').includes('yerleşemedi') || prog === '-' || prog === '';
        placements.push({
          id: `ais-place-${year}-${placements.length}`,
          examName,
          category: detectCategory(examName),
          year,
          placedProgram: isNotPlaced ? undefined : prog,
          institution: inst,
          preferenceRank: prefRankCol !== -1 ? parseInteger(cells[prefRankCol] ?? '') : undefined,
          totalPreferences: totalPrefCol !== -1 ? parseInteger(cells[totalPrefCol] ?? '') : undefined,
          placementScore: scoreCol !== -1 ? parseNumber(cells[scoreCol] ?? '') : undefined,
          isPlaced: !isNotPlaced,
          source: 'ais-dom',
        });
      }
      continue;
    }

    if (isResultsListTable) {
      detectedPageType = 'sonuc-listele';
      const examCol = Math.max(0, findCol('sınav adı', 'sınav', 'açıklama'));
      const dateCol = findCol('tarih', 'açıklanma', 'yıl');

      for (const r of dataRows) {
        const cellEls = Array.from(r.querySelectorAll('td, th'));
        const cells = cellEls.map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim());
        if (cells.length === 0) continue;

        const examName = maskPii(cells[examCol] || '');
        if (!examName || examName.length < 3) continue;

        const rawDate = dateCol !== -1 ? cells[dateCol] || '' : '';
        const year = parseYear(`${examName} ${rawDate}`) ?? contextYear;
        const category = detectCategory(examName);

        // Satırdaki sonuç detay linkini yakala (kullanıcı tıkladığında açmak için)
        const anchor =
          r.querySelector('a[href*="Sonuc"]') ||
          r.querySelector('a[href*="sonuc"]') ||
          r.querySelector('a[href]');
        const detailUrl = resolveSameOriginUrl(anchor?.getAttribute('href') ?? null);

        const itemId = `${category}-${year}-${examName.toLocaleLowerCase('tr-TR').replace(/\s+/g, '-')}`;

        listedExams.push({
          id: itemId,
          examName,
          category,
          year,
          announcedDate: rawDate ? maskPii(rawDate) : undefined,
          detailUrl,
          detailScanned: false,
        });

        applications.push({
          id: `ais-list-app-${itemId}`,
          examName,
          category,
          year,
          date: rawDate ? maskPii(rawDate) : undefined,
          status: 'Sonuç Listelendi',
          source: 'ais-dom',
        });
      }
      continue;
    }

    if (isApplicationTable) {
      detectedPageType = 'basvurularim';
      const examCol = findCol('sınav adı', 'sınav');
      const dateCol = findCol('tarih', 'yıl');
      const feeCol = findCol('ücret', 'tutar');
      const centerCol = findCol('merkez', 'il', 'yer');
      const buildingCol = findCol('bina', 'okul');
      const statusCol = findCol('durum');

      for (const r of dataRows) {
        const cells = Array.from(r.querySelectorAll('td, th')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim(),
        );
        if (cells.length < 2) continue;
        const examName = maskPii(cells[examCol] || '');
        if (!examName) continue;
        const rawDate = dateCol !== -1 ? cells[dateCol] || '' : '';
        const year = parseYear(`${examName} ${rawDate}`) ?? contextYear;
        const category = detectCategory(examName);
        const centerRaw = centerCol !== -1 ? maskPii(cells[centerCol] || '') : '';
        const centerParts = centerRaw.split('/').map((s) => s.trim());

        applications.push({
          id: `ais-app-${category}-${year}-${applications.length}`,
          examName,
          category,
          year,
          date: rawDate ? maskPii(rawDate) : undefined,
          feePaid: feeCol !== -1 ? parseNumber(cells[feeCol] ?? '') : undefined,
          city: centerParts[0] || undefined,
          district: centerParts[1] || undefined,
          building: buildingCol !== -1 ? maskPii(cells[buildingCol] || '') : undefined,
          status: statusCol !== -1 ? maskPii(cells[statusCol] || '') : undefined,
          source: 'ais-dom',
        });
      }
    }
  }

  if (detailScores.length > 0 || detailSubjects.length > 0) {
    detectedPageType = 'sonuc-detay';
    const examName = maskPii(contextExamTitle || 'ÖSYM Sınav Sonucu');
    results.push({
      id: `ais-res-${detectCategory(examName)}-${contextYear}`,
      examName,
      category: detectCategory(examName),
      year: contextYear,
      scores: detailScores,
      subjects: detailSubjects,
      city: pageCity,
      district: pageDistrict,
      building: pageBuilding,
      source: 'ais-dom',
    });
  }

  if (
    listedExams.length === 0 &&
    applications.length === 0 &&
    results.length === 0 &&
    placements.length === 0
  ) {
    warnings.push(
      'Bu sayfada okunabilir bir sınav listesi veya sonuç tablosu bulunamadı. ais.osym.gov.tr/Sonuc/Listele sayfasında veya bir sınav sonuç detayında tekrar deneyin.',
    );
  }

  return {
    authStatus,
    pageType: detectedPageType,
    pageTitle: maskPii(pageTitle || 'ÖSYM AİS'),
    currentUrl: pageUrl,
    isSonucListelePage,
    listedExams,
    applications,
    results,
    placements,
    maskedPiiCount,
    warnings,
  };
}
