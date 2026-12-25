import {
  adjustFeeToBaseYear,
  formatCategoryLabel,
  inferSessionCount,
  lookupExamFeeTry,
} from './examFees';
import type {
  CandidatePersona,
  ExamApplication,
  ExamCategory,
  ExamResult,
  PlacementRecord,
  ScoreEvolutionPoint,
  SubjectSummary,
  SubjectTrendPoint,
  WrappedAnalytics,
  WrappedDataset,
  YearlyFeeBreakdown,
} from './types';

function normalizeKey(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSubjectName(raw: string): string {
  const lower = raw.toLocaleLowerCase('tr-TR').trim();
  if (lower.includes('türkçe') || lower.includes('türk dili')) return 'Türkçe';
  if (lower.includes('matematik') && !lower.includes('ayt')) return 'Matematik';
  if (lower.includes('geometri')) return 'Geometri';
  if (lower.includes('sosyal')) return 'Sosyal Bilimler';
  if (lower.includes('fen')) return 'Fen Bilimleri';
  if (lower.includes('fizik')) return 'Fizik';
  if (lower.includes('kimya')) return 'Kimya';
  if (lower.includes('biyoloji')) return 'Biyoloji';
  if (lower.includes('tarih')) return 'Tarih';
  if (lower.includes('coğrafya')) return 'Coğrafya';
  if (lower.includes('genel yetenek')) return 'Genel Yetenek';
  if (lower.includes('genel kültür')) return 'Genel Kültür';
  if (lower.includes('sayısal')) return 'Sayısal';
  if (lower.includes('sözel')) return 'Sözel';
  if (lower.includes('yabancı dil') || lower.includes('ingilizce')) return 'Yabancı Dil';
  return raw.trim();
}

function choosePersona(params: {
  totalExams: number;
  activeYears: number[];
  longestStreakYears: number;
  categoryCounts: Array<{ category: ExamCategory; count: number }>;
  primaryPlacement?: PlacementRecord;
}): CandidatePersona {
  const { totalExams, activeYears, longestStreakYears, categoryCounts, primaryPlacement } = params;
  const distinctCategories = new Set(categoryCounts.map((c) => c.category));
  const hasYksGroup = ['YKS', 'TYT', 'AYT', 'YDT', 'YGS', 'LYS'].some((c) =>
    distinctCategories.has(c as ExamCategory),
  );
  const hasKpss = distinctCategories.has('KPSS');
  const hasGradOrLang = ['ALES', 'YDS', 'E-YDS', 'YOKDIL', 'DGS'].some((c) =>
    distinctCategories.has(c as ExamCategory),
  );

  if (
    primaryPlacement?.isPlaced &&
    (primaryPlacement.preferenceRank ?? 99) <= 3 &&
    activeYears.length <= 2
  ) {
    return {
      id: 'tek-atista-tam-isabet',
      title: 'Tek Atışta Tam İsabet',
      subtitle: 'Keskin Nişancı Aday',
      badgeEmoji: '🎯',
      description:
        'Fazla uzatmadan hedefi 12’den vurdun. İlk denemelerde istediğin sırayı alıp tercih listeni nokta atışıyla kapattın.',
      accentGradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    };
  }

  if (hasYksGroup && hasKpss && hasGradOrLang) {
    return {
      id: 'optik-form-gazisi',
      title: 'Optik Form Gazisi',
      subtitle: 'Çok Kulvarlı Maratoncu',
      badgeEmoji: '🎖️',
      description:
        'YKS’den KPSS’ye, ALES/YDS kulvarlarına kadar ÖSYM’nin neredeyse her optik formunda iz bıraktın.',
      accentGradient: 'from-amber-400 via-orange-500 to-rose-600',
    };
  }

  if (activeYears.length >= 5 || longestStreakYears >= 4) {
    return {
      id: 'kadrolu-aday',
      title: 'Kadrolu Aday',
      subtitle: 'ÖSYM Kıdemlisi',
      badgeEmoji: '🏛️',
      description:
        'Yıllar geçti, müfredat değişti ama hafta sonu sabahları o sınav salonundaki yerin hiç değişmedi.',
      accentGradient: 'from-fuchsia-500 via-purple-600 to-indigo-700',
    };
  }

  if (distinctCategories.size >= 3 || totalExams >= 6) {
    return {
      id: 'sinav-koleksiyoneri',
      title: 'Sınav Koleksiyoneri',
      subtitle: 'Branş Kaşifi',
      badgeEmoji: '🗂️',
      description:
        'Farklı sınav türlerini deneyimleyip neredeyse her kategoriden bir sonuç belgesi biriktirdin.',
      accentGradient: 'from-sky-400 via-blue-600 to-violet-700',
    };
  }

  return {
    id: 'puan-avcisi',
    title: 'Puan Avcısı',
    subtitle: 'Stratejik Yarışmacı',
    badgeEmoji: '⚡',
    description:
      'Her netin hesabını yapan, sıralama basamaklarını adım adım tırmanan odaklı bir sınav yolculuğu.',
    accentGradient: 'from-lime-400 via-emerald-500 to-teal-700',
  };
}

/**
 * İstemci RAM'indeki tüm başvuru, listelenen sınav, sonuç ve yerleştirme verilerini
 * tekilleştirip 6 Wrapped kartı için tüm istatistikleri hesaplar.
 */
export function computeWrappedAnalytics(dataset: WrappedDataset): WrappedAnalytics {
  const appMap = new Map<string, ExamApplication>();
  for (const app of dataset.applications) {
    const key = `${app.category}-${app.year}-${normalizeKey(app.examName)}`;
    const existing = appMap.get(key);
    if (!existing) {
      appMap.set(key, app);
    } else {
      appMap.set(key, {
        ...existing,
        ...app,
        feePaid: app.feePaid ?? existing.feePaid,
        city: app.city ?? existing.city,
        district: app.district ?? existing.district,
        building: app.building ?? existing.building,
      });
    }
  }

  const resMap = new Map<string, ExamResult>();
  for (const res of dataset.results) {
    const key = `${res.category}-${res.year}-${normalizeKey(res.examName)}`;
    const existing = resMap.get(key);
    if (!existing) {
      resMap.set(key, res);
    } else {
      resMap.set(key, {
        ...existing,
        ...res,
        scores: res.scores.length >= existing.scores.length ? res.scores : existing.scores,
        subjects:
          res.subjects.length >= existing.subjects.length ? res.subjects : existing.subjects,
        city: res.city ?? existing.city,
        district: res.district ?? existing.district,
        building: res.building ?? existing.building,
      });
    }
  }

  for (const [key, res] of resMap.entries()) {
    if (appMap.has(key)) continue;

    // Aynı yıl ve aynı kategoriye sahip mevcut başvuru varsa (ör. "2020 YKS (TYT + AYT)" vs "2020 YKS")
    // çift saymak yerine mevcut başvuruyu konum bilgisiyle zenginleştir.
    const matchingAppEntry = Array.from(appMap.entries()).find(
      ([, app]) => app.year === res.year && app.category === res.category,
    );

    if (matchingAppEntry) {
      const [appKey, existingApp] = matchingAppEntry;
      appMap.set(appKey, {
        ...existingApp,
        city: existingApp.city ?? res.city,
        district: existingApp.district ?? res.district,
        building: existingApp.building ?? res.building,
      });
      continue;
    }

    const sessions = inferSessionCount(res.examName, res.category);
    appMap.set(key, {
      id: `derived-${res.id}`,
      examName: res.examName,
      category: res.category,
      year: res.year,
      date: res.date,
      sessionCount: sessions,
      feePaid: lookupExamFeeTry(res.category, res.year, sessions),
      city: res.city,
      district: res.district,
      building: res.building,
      source: res.source,
    });
  }

  const applications = Array.from(appMap.values()).sort((a, b) => a.year - b.year);
  const results = Array.from(resMap.values()).sort((a, b) => a.year - b.year);
  const placements = [...dataset.placements].sort((a, b) => b.year - a.year);
  const listedExams = dataset.listedExams ?? [];

  const hasData =
    listedExams.length > 0 ||
    applications.length > 0 ||
    results.length > 0 ||
    placements.length > 0;

  // 1. Maliyet analizi
  const yearFeeMap = new Map<number, YearlyFeeBreakdown>();
  let totalNominalFeeTry = 0;
  let totalInflationAdjustedTry = 0;

  for (const app of applications) {
    const sessions = app.sessionCount ?? inferSessionCount(app.examName, app.category);
    const nominal = app.feePaid ?? lookupExamFeeTry(app.category, app.year, sessions);
    const adjusted = adjustFeeToBaseYear(nominal, app.year);

    totalNominalFeeTry += nominal;
    totalInflationAdjustedTry += adjusted;

    const current = yearFeeMap.get(app.year) ?? {
      year: app.year,
      nominalTry: 0,
      inflationAdjustedTry: 0,
      examCount: 0,
    };
    current.nominalTry += nominal;
    current.inflationAdjustedTry += adjusted;
    current.examCount += 1;
    yearFeeMap.set(app.year, current);
  }

  const yearlyFees = Array.from(yearFeeMap.values()).sort((a, b) => a.year - b.year);

  // 2. Seri (Streak) & Kategori Dağılımı
  const yearSet = new Set<number>();
  listedExams.forEach((e) => yearSet.add(e.year));
  applications.forEach((a) => yearSet.add(a.year));
  results.forEach((r) => yearSet.add(r.year));
  placements.forEach((p) => yearSet.add(p.year));
  const activeYears = Array.from(yearSet).sort((a, b) => a - b);

  let longestStreakYears = activeYears.length > 0 ? 1 : 0;
  let streakStart = activeYears[0] ?? 0;
  let streakEnd = activeYears[0] ?? 0;
  let currLen = activeYears.length > 0 ? 1 : 0;
  let currStart = activeYears[0] ?? 0;

  for (let i = 1; i < activeYears.length; i += 1) {
    if (activeYears[i] === activeYears[i - 1] + 1) {
      currLen += 1;
      if (currLen > longestStreakYears) {
        longestStreakYears = currLen;
        streakStart = currStart;
        streakEnd = activeYears[i];
      }
    } else {
      currLen = 1;
      currStart = activeYears[i];
    }
  }

  const streakRangeLabel =
    activeYears.length === 0
      ? '-'
      : longestStreakYears === 1
        ? `${streakStart}`
        : `${streakStart}–${streakEnd}`;

  const catCounter = new Map<ExamCategory, number>();
  const categorySource = applications.length > 0 ? applications : listedExams;
  for (const item of categorySource) {
    catCounter.set(item.category, (catCounter.get(item.category) ?? 0) + 1);
  }
  const totalCategoryExams = Math.max(1, categorySource.length);
  const categoryCounts = Array.from(catCounter.entries())
    .map(([category, count]) => ({
      category,
      count,
      percentage: Math.round((count / totalCategoryExams) * 100),
    }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        formatCategoryLabel(a.category).localeCompare(formatCategoryLabel(b.category), 'tr-TR'),
    );

  // 3. Net ve Sıralama Evrimi
  const scoreTimeline: ScoreEvolutionPoint[] = [];
  for (const res of results) {
    for (const s of res.scores) {
      scoreTimeline.push({
        year: res.year,
        examLabel: `${res.year} ${res.category}`,
        scoreType: s.scoreType,
        score: s.score,
        rank: s.rank,
      });
    }
  }

  const highestScore = scoreTimeline.reduce<ScoreEvolutionPoint | undefined>(
    (best, curr) => (!best || curr.score > best.score ? curr : best),
    undefined,
  );

  const rankedPoints = scoreTimeline.filter((p) => p.rank !== undefined && p.rank > 0);
  const bestRank = rankedPoints.reduce<ScoreEvolutionPoint | undefined>(
    (best, curr) => (!best || (curr.rank ?? Infinity) < (best.rank ?? Infinity) ? curr : best),
    undefined,
  );

  let sharpestRankJump: WrappedAnalytics['sharpestRankJump'];
  const byScoreType = new Map<string, ScoreEvolutionPoint[]>();
  for (const pt of rankedPoints) {
    const list = byScoreType.get(pt.scoreType) ?? [];
    list.push(pt);
    byScoreType.set(pt.scoreType, list);
  }
  for (const [scoreType, list] of byScoreType.entries()) {
    const sorted = [...list].sort((a, b) => a.year - b.year);
    for (let i = 1; i < sorted.length; i += 1) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      if (prev.rank && curr.rank && prev.rank > curr.rank) {
        const improvement = prev.rank - curr.rank;
        if (!sharpestRankJump || improvement > sharpestRankJump.improvement) {
          sharpestRankJump = {
            fromYear: prev.year,
            toYear: curr.year,
            fromRank: prev.rank,
            toRank: curr.rank,
            improvement,
            scoreType,
          };
        }
      }
    }
  }

  const subjectMap = new Map<string, SubjectTrendPoint[]>();
  for (const res of results) {
    for (const sub of res.subjects) {
      const normalizedName = normalizeSubjectName(sub.subject);
      const list = subjectMap.get(normalizedName) ?? [];
      list.push({
        year: res.year,
        examLabel: `${res.year} ${res.category}`,
        net: sub.net,
        correct: sub.correct,
        wrong: sub.wrong,
      });
      subjectMap.set(normalizedName, list);
    }
  }

  const subjectSummaries: SubjectSummary[] = Array.from(subjectMap.entries())
    .map(([subject, rawPoints]) => {
      const points = [...rawPoints].sort((a, b) => a.year - b.year);
      const nets = points.map((p) => p.net);
      const avg = nets.reduce((acc, n) => acc + n, 0) / nets.length;
      const variance =
        nets.reduce((acc, n) => acc + (n - avg) ** 2, 0) / Math.max(1, nets.length);
      const stdDev = Math.sqrt(variance);
      const consistencyScore = Math.max(0, Math.min(100, Math.round(100 - stdDev * 10)));

      return {
        subject,
        averageNet: Number(avg.toFixed(2)),
        bestNet: Math.max(...nets),
        worstNet: Math.min(...nets),
        consistencyScore,
        points,
      };
    })
    .sort((a, b) => b.points.length - a.points.length || b.averageNet - a.averageNet);

  const multiPointSubjects = subjectSummaries.filter((s) => s.points.length >= 2);
  const mostConsistentSubject = [...multiPointSubjects].sort(
    (a, b) => b.consistencyScore - a.consistencyScore,
  )[0];
  const mostVolatileSubject = [...multiPointSubjects].sort(
    (a, b) => a.consistencyScore - b.consistencyScore,
  )[0];

  // 4. Coğrafi Dağılım (Sınav Turizmi)
  const cityCountMap = new Map<string, number>();
  const districtSet = new Set<string>();
  const buildingSet = new Set<string>();

  const registerLocation = (city?: string, district?: string, building?: string) => {
    if (city && city.trim()) {
      const cleanCity = city.trim();
      cityCountMap.set(cleanCity, (cityCountMap.get(cleanCity) ?? 0) + 1);
    }
    if (district && district.trim()) districtSet.add(district.trim());
    if (building && building.trim()) buildingSet.add(building.trim());
  };

  for (const app of applications) {
    registerLocation(app.city, app.district, app.building);
  }
  for (const res of results) {
    if (res.building && !buildingSet.has(res.building.trim())) {
      buildingSet.add(res.building.trim());
    }
    if (res.district && !districtSet.has(res.district.trim())) {
      districtSet.add(res.district.trim());
    }
    if (res.city && !cityCountMap.has(res.city.trim())) {
      cityCountMap.set(res.city.trim(), 1);
    }
  }

  const cityCounts = Array.from(cityCountMap.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count);

  const primaryPlacement = placements.find((p) => p.isPlaced) ?? placements[0];

  const persona = choosePersona({
    totalExams: Math.max(applications.length, listedExams.length),
    activeYears,
    longestStreakYears,
    categoryCounts,
    primaryPlacement,
  });

  return {
    hasData,
    totalExams: applications.length,
    totalListedExams: listedExams.length,
    detailedExamCount: listedExams.filter((e) => e.detailScanned).length || results.length,
    totalApplications: dataset.applications.length,
    totalResults: results.length,
    totalNominalFeeTry,
    totalInflationAdjustedTry,
    yearlyFees,
    activeYears,
    longestStreakYears,
    streakRangeLabel,
    categoryCounts,
    highestScore,
    bestRank,
    sharpestRankJump,
    scoreTimeline,
    subjectSummaries,
    mostConsistentSubject,
    mostVolatileSubject,
    cities: cityCounts.map((c) => c.city),
    districts: Array.from(districtSet),
    buildings: Array.from(buildingSet),
    cityCounts,
    primaryPlacement,
    totalPlacementsCount: placements.length,
    persona,
  };
}
