import examFeesRaw from '../data/exam_fees.json';
import type { ExamCategory } from './types';

interface ExamFeesJson {
  baseYear: number;
  cpiMultipliersTo2026: Record<string, number>;
  feesByCategoryAndYear: Record<string, Record<string, number>>;
}

const feesData = examFeesRaw as ExamFeesJson;

/**
 * Sınav metninden standart ÖSYM sınav kategorisini çıkarır.
 */
export function detectExamCategory(examName: string): ExamCategory {
  const upper = examName.toLocaleUpperCase('tr-TR');

  if (upper.includes('E-YDS') || upper.includes('ELEKTRONİK YABANCI DİL')) return 'E-YDS';
  if (upper.includes('YÖKDİL') || upper.includes('YOKDIL')) return 'YOKDIL';
  if (upper.includes('YDS')) return 'YDS';
  if (upper.includes('MSÜ') || upper.includes('MSU') || upper.includes('MİLLİ SAVUNMA')) return 'MSU';
  if (upper.includes('ALES')) return 'ALES';
  if (upper.includes('KPSS')) return 'KPSS';
  if (upper.includes('DGS') || upper.includes('DİKEY GEÇİŞ')) return 'DGS';
  if (upper.includes('TUS')) return 'TUS';
  if (upper.includes('DUS')) return 'DUS';
  if (upper.includes('YGS')) return 'YGS';
  if (upper.includes('LYS')) return 'LYS';
  if (upper.includes('TYT') && !upper.includes('YKS')) return 'TYT';
  if (upper.includes('AYT') && !upper.includes('YKS')) return 'AYT';
  if (upper.includes('YDT') && !upper.includes('YKS')) return 'YDT';
  if (upper.includes('YKS') || upper.includes('YÜKSEKÖĞRETİM KURUMLARI SINAVI')) return 'YKS';

  return 'DIGER';
}

/**
 * YKS oturum sayısını (TYT + AYT + YDT) sınav adından tahmin eder.
 */
export function inferSessionCount(examName: string, category: ExamCategory): number {
  const upper = examName.toLocaleUpperCase('tr-TR');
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
