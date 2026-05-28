import React, { useState } from "react";
import { Search, Loader2, Award, Heart, CheckCircle, HelpCircle, GraduationCap } from "lucide-react";
import { PatientProfile, DiagnosisMatch } from "../types";

interface SymptomScreenerTabProps {
  profile: PatientProfile;
  symptomPrimary: string;
  onSymptomPrimaryChange: (text: string) => void;
  symptomDuration: string;
  onSymptomDurationChange: (duration: string) => void;
  selectedDiagnosisId: string | null;
  onSelectDiagnosis: (id: string) => void;
  activeSpecialty: string;
  onActiveSpecialtyChange: (specialty: string) => void;
  checkedFindings: Record<string, boolean>;
  onToggleFinding: (key: string) => void;
  vasScore: number;
  onVasScoreChange: (score: number) => void;
  onRunDiagnosisCheck: () => void;
  diagnosisResponse: {
    diagnoses: DiagnosisMatch[];
    summary: string;
    groundingSources: { title: string; uri: string }[];
    isSimulated?: boolean;
  } | null;
  isDiagnosing: boolean;
  interdisciplinaryConsults: Record<string, boolean>;
  onToggleConsult: (key: string) => void;
}

export default function SymptomScreenerTab({
  profile,
  symptomPrimary,
  onSymptomPrimaryChange,
  symptomDuration,
  onSymptomDurationChange,
  selectedDiagnosisId,
  onSelectDiagnosis,
  activeSpecialty,
  onActiveSpecialtyChange,
  checkedFindings,
  onToggleFinding,
  vasScore,
  onVasScoreChange,
  onRunDiagnosisCheck,
  diagnosisResponse,
  isDiagnosing,
  interdisciplinaryConsults,
  onToggleConsult,
}: SymptomScreenerTabProps) {
  const [selectedGlossary, setSelectedGlossary] = useState<{ title: string; text: string } | null>(null);

  const specialties = [
    { value: "Unfallchirurgie", label: "Unfallchirurgie & Orthopädie" },
    { value: "Kardiologie", label: "Kardiologie & Elektrophysiologie" },
    { value: "InnereMedizin", label: "Innere Medizin & Pneumologie" },
    { value: "Viszeralchirurgie", label: "Viszeralchirurgie & Gastroenterologie" },
    { value: "Neurologie", label: "Neurologie & Stroke Unit" },
    { value: "Gynäkologie", label: "Gynäkologie & Geburtshilfe" },
    { value: "Urologie", label: "Urologie & Nephrologie" },
    { value: "Dermatologie", label: "Dermatologie & Venerologie" },
  ];

  const findingLabels: Record<string, string> = {
    findingWrist: "Sturz auf die ausgestreckte Hand / Handgelenk-Schmerz",
    findingShoulder: "Kollision / Sturz direkt auf die Schulter",
    findingLeg: "Einseitige Beinschwellung / Wadendruckschmerz (+Payr)",
    findingPalpitations: "Subjektive Palpitationen (Herzstolpern / Flattern)",
    findingChestPain: "Retrosternaler Vernichtungsdruck / Engegefühl im Thorax",
    findingDyspnea: "Akute Dyspnoe (Atemnot / Tachypnoe in Ruhe)",
    findingAbdomenCyclic: "Unterbauchschmerz / Zyklusabhängig (Dysmenorrhoe)",
    findingAcuteAbdomen: "Abwehrspannung (akutes Abdomen) / Loslassschmerz",
    findingUrinary: "Kolikartiger Flankenschmerz / Hämaturie im Urin",
    findingSkin: "Dermatologische Effloreszenz (Zoster-Bläschen / Erythem)",
  };

  const glossaryData: Record<string, { title: string; text: string }> = {
    gfr: {
      title: "Glomeruläre Filtrationsrate (eGFR)",
      text: "Wichtigster klinischer Parameter der Nierenleistung. Bei GFR < 30 ml/min besteht eine strikte Kontraindikation für NSAR (wie Ibuprofen, Diclofenac). Niedermolekulares Heparin (Enoxaparin) muss streng gewichtsadjustiert und um 50% dosisreduziert werden.",
    },
    vas: {
      title: "Visuelle Analogskala (VAS)",
      text: "Subjektive Einstufung der Schmerzstärke von 1 (Schmerzfreiheit) bis 10 (extremster unerträglicher Schmerz). Werte über 7 gelten als schweres Trauma und erfordern eine kombinierte Co-Analgesie, z. B. mit Metamizol.",
    },
    afib: {
      title: "Vorhofflimmern (VHF / AFib)",
      text: "Häufigste anhaltende Herzrhythmusstörung. Charakterisiert durch absolute Arrhythmie (fehlen von P-Wellen im EKG). Birgt ein hohes thromboembolisches Insultrisiko. CHADS-VASc Score bestimmt Notwendigkeit einer Antikoagulation.",
    },
    colles: {
      title: "Distale Radiusfraktur (Colles-Fracture)",
      text: "Typischer Bruch der Speiche am Handgelenk durch Sturz auf die dorsalextendierte Hand. Erfordert zeitnahes Röntgen in zwei Ebenen zur Achsenbestimmung. Ggf. konservative Reposition oder operative Plattenosteosynthese.",
    },
  };

  // Generate interactive query overview for user to see
  const generateStructuredBooleanQuery = () => {
    let terms = [];
    if (symptomPrimary) terms.push(`"${symptomPrimary}"`);
    Object.keys(checkedFindings).forEach((key) => {
      if (checkedFindings[key]) {
        terms.push(key.replace("finding", "").toUpperCase());
      }
    });
    return `(Specialty: ${activeSpecialty}) AND (${terms.length > 0 ? terms.join(" OR ") : "No Findings"}) AND (eGFR: ${
      profile.gfr
    } ml/min) AND (PainScale >= ${vasScore})`;
  };

  return (
    <div className="tab-content space-y-6 no-print">
      <div className="liquid-glass rounded-3xl p-6 space-y-6 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-950 font-display">Klinischer Symptom-Screener &amp; S3-Leitlinienabgleich</h2>
          <p className="text-xs text-slate-400">
            Das System führt zur differentiellen Abklärung eine Echtzeit-Suche in **PubMed (National Institutes of Health)** und S3-Leitlinien durch.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Column 1: Filter parameters */}
          <div className="md:col-span-4 space-y-4 border-r border-slate-100/80 pr-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Klinische Fachdisziplin</h3>
            <div>
              <label className="text-xs text-slate-500 font-bold">Primäre Fachrichtung:</label>
              <select
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100"
                value={activeSpecialty}
                onChange={(e) => onActiveSpecialtyChange(e.target.value)}
              >
                {specialties.map((spec) => (
                  <option key={spec.value} value={spec.value}>
                    {spec.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Interdisciplinary consult checklists */}
            <div className="space-y-2 pt-2">
              <label className="text-xs text-slate-500 font-bold block">Interdisziplinäres Konsiliar (Anforderung):</label>
              <div className="space-y-2 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-2.5 cursor-pointer bg-white/50 p-2.5 rounded-xl border border-slate-150 shadow-3xs hover:bg-white transition">
                  <input
                    type="checkbox"
                    className="accent-indigo-600 rounded"
                    checked={interdisciplinaryConsults.trauma}
                    onChange={() => onToggleConsult("trauma")}
                  />
                  <span>Unfallchirurgie (OP-Kriterien)</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer bg-white/50 p-2.5 rounded-xl border border-slate-150 shadow-3xs hover:bg-white transition">
                  <input
                    type="checkbox"
                    className="accent-indigo-600 rounded"
                    checked={interdisciplinaryConsults.cardio}
                    onChange={() => onToggleConsult("cardio")}
                  />
                  <span>Interventionelle Kardiologie</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer bg-white/50 p-2.5 rounded-xl border border-slate-150 shadow-3xs hover:bg-white transition">
                  <input
                    type="checkbox"
                    className="accent-indigo-600 rounded"
                    checked={interdisciplinaryConsults.internal}
                    onChange={() => onToggleConsult("internal")}
                  />
                  <span>Gynäkologie / Innere Medizin</span>
                </label>
              </div>
            </div>

            {/* Structured boolean view */}
            <div className="bg-indigo-50/50 p-4 border border-indigo-100/50 rounded-2xl space-y-2">
              <h4 className="text-[10px] font-black text-indigo-700 uppercase tracking-wider font-display">
                Generierter S3-Zentral-Query
              </h4>
              <div className="font-mono text-[10px] text-indigo-900 bg-white/80 p-2.5 rounded-lg border border-indigo-100 break-all leading-relaxed">
                {generateStructuredBooleanQuery()}
              </div>
            </div>
          </div>

          {/* Column 2: Free text description & checklist findings */}
          <div className="md:col-span-8 space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Leitsymptomatik &amp; Befunde</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-500 font-bold block">Anamnesetext / Freitexteingabe:</label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  value={symptomPrimary}
                  onChange={(e) => onSymptomPrimaryChange(e.target.value)}
                  placeholder="z. B. Patient klagt über akuten Ringfingersturz, Angina Pectoris..."
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 font-bold block">Verlauf / Zeitliche Einteilung:</label>
                <select
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none"
                  value={symptomDuration}
                  onChange={(e) => onSymptomDurationChange(e.target.value)}
                >
                  <option value="akut">Akut symptomatisch (seit wenigen Stunden)</option>
                  <option value="subakut">Subakut / Intermittierend (Tage bis Wochen)</option>
                  <option value="chronisch">Chronisch rezidivierend (Monate)</option>
                </select>
              </div>
            </div>

            {/* Checklist items */}
            <div className="bg-white/50 p-4 border border-slate-200/80 rounded-2xl space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Klinische Differential-Befunde (Zutreffendes markieren)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-medium text-slate-700">
                {Object.keys(findingLabels).map((fKey) => (
                  <label key={fKey} className="flex items-start gap-2.5 cursor-pointer hover:text-indigo-600 transition">
                    <input
                      type="checkbox"
                      className="accent-indigo-600 rounded mt-0.5"
                      checked={checkedFindings[fKey] || false}
                      onChange={() => onToggleFinding(fKey)}
                    />
                    <span className="leading-snug">{findingLabels[fKey]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* VAS score selection */}
            <div className="bg-white/50 p-4 border border-slate-200/80 rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-bold">Schmerz-Intensität (VAS 1-10):</span>
                <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                  {vasScore} - {vasScore >= 8 ? "Extrem stark" : vasScore >= 5 ? "Mäßig stark" : "Mild / tolerierbar"}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                className="w-full accent-indigo-600 cursor-ew-resize mt-1"
                value={vasScore}
                onChange={(e) => onVasScoreChange(parseInt(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Diagnosis check match action */}
        <div className="border-t border-slate-100 pt-6 space-y-4">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display">Evidenzbasierte Befundermittlung (Top-Matches)</h3>
              <p className="text-xs text-slate-400">
                Klicken Sie auf eine Diagnose, um diese für das Rezept und den A4-Arztbrief zu übernehmen.
              </p>
            </div>
            <button
              onClick={onRunDiagnosisCheck}
              disabled={isDiagnosing}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isDiagnosing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Abgleich ausführen
            </button>
          </div>

          {/* Matches Output List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diagnosisResponse?.diagnoses.map((diag) => {
              const isSelected = selectedDiagnosisId === diag.id;
              const isHighMatch = diag.matchPercentage >= 75;

              return (
                <div
                  key={diag.id}
                  onClick={() => onSelectDiagnosis(diag.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-100 shadow-sm"
                      : "bg-white hover:bg-slate-50 border-slate-200/80"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-950 text-xs flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${isSelected ? "bg-indigo-600 animate-pulse" : "bg-slate-300"}`} />
                        {diag.name}
                      </h4>
                      <p className="text-[10px] uppercase font-bold text-indigo-600 mt-1">{diag.specialty}</p>
                    </div>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-lg ${
                        isHighMatch ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-slate-50 text-slate-600"
                      }`}
                    >
                      {diag.matchPercentage}% Match
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">{diag.rationale}</p>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
                    <span className="font-mono truncate max-w-[70%]" title={diag.evidence}>
                      {diag.evidence}
                    </span>
                    <span className="text-indigo-600 font-bold flex items-center gap-1">Therapie laden &rarr;</span>
                  </div>
                </div>
              );
            })}

            {!diagnosisResponse && (
              <div className="col-span-2 text-center p-8 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-xs text-slate-400">
                Bitte passen Sie die Befundliste oben an und klicken Sie auf **"Abgleich ausführen"**, um reale S3-Leitlinientexte und internetbasierte Forenrecherchen via Gemini Grounding zu berechnen.
              </div>
            )}
          </div>
        </div>

        {/* PubMed Grounded references view */}
        {diagnosisResponse && diagnosisResponse.groundingSources && diagnosisResponse.groundingSources.length > 0 && (
          <div className="border-t border-slate-100 pt-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-950 font-display flex items-center gap-1.5">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              Reale PubMed- und Leitlinien-Referenzen (NIH / AWMF Grounding)
            </h3>
            <p className="text-xs text-slate-400">
              Dieser Befund wurde aus den folgenden echten Verzeichnissen und internetbasierten Plattformen ermittelt:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {diagnosisResponse.groundingSources.map((source, index) => (
                <a
                  key={index}
                  href={source.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl hover:border-indigo-400 hover:bg-indigo-50/10 transition flex flex-col justify-between"
                >
                  <p className="text-xs font-bold text-slate-800 line-clamp-1 leading-normal">{source.title}</p>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 pt-2.5 mt-2 border-t border-slate-100">
                    <span className="truncate max-w-[80%] font-mono text-slate-500">{source.uri}</span>
                    <span className="text-indigo-600 font-bold font-mono">Öffnen &rarr;</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Medical Dictionary Section */}
        <div className="border-t border-slate-150 pt-6 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Cardio-Lexikon &amp; Hilfe</h3>
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.keys(glossaryData).map((gKey) => (
              <button
                key={gKey}
                onClick={() => setSelectedGlossary(glossaryData[gKey])}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 font-semibold transition"
              >
                {glossaryData[gKey].title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Glossary Modal component overlay (Internal) */}
      {selectedGlossary && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 relative">
            <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-1.5">
              <Heart className="w-5 h-5 text-indigo-600" />
              {selectedGlossary.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">{selectedGlossary.text}</p>
            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <span className="text-[10px] text-slate-400 font-mono">Quellen: S3, ESC, DGU Guidelines</span>
              <button
                onClick={() => setSelectedGlossary(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-black rounded-xl hover:bg-slate-800"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
