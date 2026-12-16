export type ExamCategory =
  | 'YKS'
  | 'TYT'
  | 'AYT'
  | 'YDT'
  | 'YGS'
  | 'LYS'
  | 'KPSS'
  | 'ALES'
  | 'YDS'
  | 'E-YDS'
  | 'YOKDIL'
  | 'DGS'
  | 'MSU'
  | 'TUS'
  | 'DUS'
  | 'DIGER';

export type DataSourceOrigin = 'ais-dom' | 'demo';

export type AisAuthStatus = 'not-osym' | 'unauthenticated' | 'authenticated';

export interface SubjectNet {
  subject: string;
  correct: number;
  wrong: number;
  net: number;
}

export interface ScoreEntry {
  scoreType: string;
  score: number;
  rank?: number;
  totalCandidates?: number;
}

export interface ListedExamItem {
  id: string;
  examName: string;
  category: ExamCategory;
  year: number;
  announcedDate?: string;
  /** Aynı origin içindeki sonuç detay sayfası bağlantısı (yalnızca kullanıcı tıklamasıyla açılır) */
  detailUrl?: string;
  detailScanned: boolean;
}

export interface ExamApplication {
  id: string;
  examName: string;
  category: ExamCategory;
  year: number;
  date?: string;
  sessionCount?: number;
  feePaid?: number;
  city?: string;
  district?: string;
  building?: string;
  status?: string;
  source: DataSourceOrigin;
}

export interface ExamResult {
  id: string;
  examName: string;
  category: ExamCategory;
  year: number;
  date?: string;
  scores: ScoreEntry[];
  subjects: SubjectNet[];
  city?: string;
  district?: string;
  building?: string;
  source: DataSourceOrigin;
}

export interface PlacementRecord {
  id: string;
  examName: string;
  category: ExamCategory;
  year: number;
  placedProgram?: string;
  institution?: string;
  preferenceRank?: number;
  totalPreferences?: number;
  placementScore?: number;
  isPlaced: boolean;
  source: DataSourceOrigin;
}

export interface ScannedPageSummary {
  id: string;
  pageType: 'sonuc-listele' | 'sonuc-detay' | 'basvurularim' | 'yerlestirmelerim' | 'demo';
  label: string;
  itemCount: number;
  scannedAt: string;
}

export interface WrappedDataset {
  listedExams: ListedExamItem[];
  applications: ExamApplication[];
  results: ExamResult[];
  placements: PlacementRecord[];
  scannedPages: ScannedPageSummary[];
  maskedPiiCount: number;
}

export interface YearlyFeeBreakdown {
  year: number;
  nominalTry: number;
  inflationAdjustedTry: number;
  examCount: number;
}

export interface SubjectTrendPoint {
  year: number;
  examLabel: string;
  net: number;
  correct: number;
  wrong: number;
}

export interface SubjectSummary {
  subject: string;
  averageNet: number;
  bestNet: number;
  worstNet: number;
  consistencyScore: number;
  points: SubjectTrendPoint[];
}

export interface ScoreEvolutionPoint {
  year: number;
  examLabel: string;
  scoreType: string;
  score: number;
  rank?: number;
}

export interface CandidatePersona {
  id:
    | 'kadrolu-aday'
    | 'optik-form-gazisi'
    | 'sinav-koleksiyoneri'
    | 'tek-atista-tam-isabet'
    | 'puan-avcisi';
  title: string;
  subtitle: string;
  badgeEmoji: string;
  description: string;
  accentGradient: string;
}

export interface WrappedAnalytics {
  hasData: boolean;
  totalExams: number;
  totalListedExams: number;
  detailedExamCount: number;
  totalApplications: number;
  totalResults: number;
  totalNominalFeeTry: number;
  totalInflationAdjustedTry: number;
  yearlyFees: YearlyFeeBreakdown[];
  activeYears: number[];
  longestStreakYears: number;
  streakRangeLabel: string;
  categoryCounts: Array<{ category: ExamCategory; count: number }>;
  highestScore?: ScoreEvolutionPoint;
  bestRank?: ScoreEvolutionPoint;
  sharpestRankJump?: {
    fromYear: number;
    toYear: number;
    fromRank: number;
    toRank: number;
    improvement: number;
    scoreType: string;
  };
  scoreTimeline: ScoreEvolutionPoint[];
  subjectSummaries: SubjectSummary[];
  mostConsistentSubject?: SubjectSummary;
  mostVolatileSubject?: SubjectSummary;
  cities: string[];
  districts: string[];
  buildings: string[];
  cityCounts: Array<{ city: string; count: number }>;
  primaryPlacement?: PlacementRecord;
  totalPlacementsCount: number;
  persona: CandidatePersona;
  maskedPiiCount: number;
}
