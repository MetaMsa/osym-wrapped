import { describe, expect, it } from 'vitest';
import { computeWrappedAnalytics } from '../analytics';
import { DEMO_DATASET } from '../demoData';
import { detectExamCategory, lookupExamFeeTry } from '../examFees';

describe('examFees & analytics', () => {
  it('detects exam categories and estimates YKS multi-session fee', () => {
    expect(detectExamCategory('2024 KPSS Lisans')).toBe('KPSS');
    expect(detectExamCategory('2025 e-YDS İngilizce')).toBe('E-YDS');
    expect(lookupExamFeeTry('YKS', 2024, 2)).toBe(590);
  });

  it('computes all 6 wrapped card metrics accurately for DEMO_DATASET', () => {
    const analytics = computeWrappedAnalytics(DEMO_DATASET);

    expect(analytics.hasData).toBe(true);
    expect(analytics.totalExams).toBe(8);
    expect(analytics.totalNominalFeeTry).toBe(3100);
    expect(analytics.longestStreakYears).toBe(6); // 2020..2025
    expect(analytics.streakRangeLabel).toBe('2020–2025');
    expect(analytics.cities).toEqual(expect.arrayContaining(['Ankara', 'İstanbul', 'İzmir']));
    expect(analytics.bestRank?.rank).toBe(2150);
    expect(analytics.sharpestRankJump?.toRank).toBe(46200);
    expect(analytics.sharpestRankJump?.improvement).toBe(102320);
    expect(analytics.primaryPlacement?.institution).toBe('İstanbul Teknik Üniversitesi');
    expect(analytics.persona.id).toBe('optik-form-gazisi');
  });
});
