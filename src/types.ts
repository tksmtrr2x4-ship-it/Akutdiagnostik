export interface PatientProfile {
  name: string;
  age: number;
  weight: number;
  height: number;
  gfr: number;
  gender: "Männlich" | "Weiblich" | "Divers";
  allergies: string;
  recordedAt: string;
}

export interface EkgSession {
  id: string;
  name: string;
  date: string;
  rhythm: "SR" | "AFib" | "Brady" | "Tachy" | "Noise";
  hr: number;
  noise: number; // 0-100%
  notes: string;
  patientMeta?: PatientProfile;
  analysis?: EkgAnalysis | null;
}

export interface EkgAnalysis {
  verdict: string;
  explanation: string;
  hr: number;
  hrv: string;
  quality: string;
  qualityDesc: string;
  snr: string;
  qrs: string;
  qt: string;
  pWave: string;
}

export interface RecommendedMedication {
  name: string;
  dose: string;
  frequency: string;
  warning?: string;
}

export interface DiagnosisMatch {
  id: string;
  name: string;
  matchPercentage: number;
  rationale: string;
  evidence: string;
  specialty: string;
  recommendedMedications: RecommendedMedication[];
}

export interface DiagnosticResponse {
  diagnoses: DiagnosisMatch[];
  summary: string;
  groundingSources: {
    title: string;
    uri: string;
  }[];
  isSimulated?: boolean;
}

export interface AdminSettings {
  title: string;
  firstname: string;
  lastname: string;
  specialty: string;
  address: string;
  contact: string;
  taxId: string;
  stamp: string;
}
