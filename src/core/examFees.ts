import examFeesRaw from '../data/exam_fees.json';
import type { ExamCategory } from './types';

interface ExamFeesJson {
  baseYear: number;
  cpiMultipliersTo2026: Record<string, number>;
  feesByCategoryAndYear: Record<string, Record<string, number>>;
}

const feesData = examFeesRaw as ExamFeesJson;

function toAsciiUpper(text: string): string {
  return text
    .replace(/[İIıiîÎ]/g, 'I')
    .replace(/[Üü]/g, 'U')
    .replace(/[Öö]/g, 'O')
    .replace(/[Şş]/g, 'S')
    .replace(/[Çç]/g, 'C')
    .replace(/[Ğğ]/g, 'G')
    .toUpperCase();
}

/**
 * Sınav kategorisini kullanıcı dostu Türkçe etiketle döndürür.
 */
export function formatCategoryLabel(category: ExamCategory): string {
  switch (category) {
    case 'MSU':
      return 'MSÜ';
    case 'E-YDS':
      return 'e-YDS';
    case 'YOKDIL':
      return 'YÖKDİL';
    case 'DIGER':
      return 'Diğer';
    default:
      return category;
  }
}

/**
 * Sınav metninden standart ÖSYM sınav kategorisini çıkarır.
 */
export function detectExamCategory(examName: string): ExamCategory {
  const upper = toAsciiUpper(examName);

  if (upper.includes('E-YDS') || upper.includes('ELEKTRONIK YABANCI DIL')) return 'E-YDS';
  if (
    upper.includes('YOKDIL') ||
    upper.includes('YOK-DIL') ||
    upper.includes('YUKSEKOGRETIM KURUMLARI YABANCI DIL')
  ) {
    return 'YOKDIL';
  }
  if (/\bYDS\b/.test(upper)) return 'YDS';
  if (/\bMSU\b/.test(upper) || upper.includes('MILLI SAVUNMA')) return 'MSU';
  if (/\bALES\b/.test(upper)) return 'ALES';
  if (upper.includes('KPSS')) return 'KPSS';
  if (/\bDGS\b/.test(upper) || upper.includes('DIKEY GECIS')) return 'DGS';
  if (/\bTUS\b/.test(upper)) return 'TUS';
  if (/\bDUS\b/.test(upper)) return 'DUS';
  if (/\bYGS\b/.test(upper)) return 'YGS';
  if (/\bLYS\b/.test(upper)) return 'LYS';
  if (/\bTYT\b/.test(upper) && !/\bYKS\b/.test(upper)) return 'TYT';
  if (/\bAYT\b/.test(upper) && !/\bYKS\b/.test(upper)) return 'AYT';
  if (/\bYDT\b/.test(upper) && !/\bYKS\b/.test(upper)) return 'YDT';
  if (/\bYKS\b/.test(upper) || upper.includes('YUKSEKOGRETIM KURUMLARI SINAVI')) return 'YKS';

  return 'DIGER';
}

/**
 * YKS oturum sayısını (TYT + AYT + YDT) sınav adından tahmin eder.
 */
export function inferSessionCount(examName: string, category: ExamCategory): number {
  const upper = toAsciiUpper(examName);
  if (category === 'YKS') {
    let count = 0;
    if (upper.includes('TYT')) count += 1;
    if (upper.includes('AYT')) count += 1;
    if (upper.includes('YDT')) count += 1;
    if (count > 0) return count;
    return 2;
  }
  return 1;
}

/**
 * Verilen sınav kategorisi ve yıl için statik tablodan tek oturum / toplam ücret tahmini döndürür.
 */
export function lookupExamFeeTry(
  category: ExamCategory,
  year: number,
  sessionCount = 1,
): number {
  const categoryTable =
    feesData.feesByCategoryAndYear[category] ?? feesData.feesByCategoryAndYear.DIGER;

  const yearKey = String(year);
  let unitFee = categoryTable[yearKey];

  if (unitFee === undefined) {
    const years = Object.keys(categoryTable)
      .map(Number)
      .filter((y) => !Number.isNaN(y))
      .sort((a, b) => a - b);

    if (years.length === 0) {
      unitFee = 500;
    } else if (year <= years[0]) {
      unitFee = categoryTable[String(years[0])];
    } else if (year >= years[years.length - 1]) {
      unitFee = categoryTable[String(years[years.length - 1])];
    } else {
      const closest = years.reduce((prev, curr) =>
        Math.abs(curr - year) < Math.abs(prev - year) ? curr : prev,
      );
      unitFee = categoryTable[String(closest)];
    }
  }

  return Math.round(unitFee * Math.max(1, sessionCount));
}

/**
 * Nominal tutarı 2026 tahmini alım gücüne dönüştürür.
 */
export function adjustFeeToBaseYear(nominalTry: number, year: number): number {
  const multipliers = feesData.cpiMultipliersTo2026;
  const direct = multipliers[String(year)];
  if (direct !== undefined) {
    return Math.round(nominalTry * direct);
  }
  const years = Object.keys(multipliers)
    .map(Number)
    .sort((a, b) => a - b);
  if (year <= years[0]) return Math.round(nominalTry * multipliers[String(years[0])]);
  return Math.round(nominalTry * multipliers[String(years[years.length - 1])]);
}
