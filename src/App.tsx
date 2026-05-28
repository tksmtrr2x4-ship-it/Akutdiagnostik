import React, { useState, useEffect } from "react";
import { Activity, Clipboard, Settings, ShieldCheck, Heart, FileText, ChevronRight, User } from "lucide-react";
import Header from "./components/Header";
import AnamneseTab from "./components/AnamneseTab";
import EkgZimmerTab from "./components/EkgZimmerTab";
import SymptomScreenerTab from "./components/SymptomScreenerTab";
import TherapieDoctorBriefTab from "./components/TherapieDoctorBriefTab";
import AdminTab from "./components/AdminTab";
import { PatientProfile, EkgSession, AdminSettings, DiagnosticResponse, DiagnosisMatch } from "./types";

export default function App() {
  // 1. Initial Default Patient State
  const defaultProfile: PatientProfile = {
    name: "Maximilian Mustermann",
    age: 48,
    weight: 82,
    height: 180,
    gfr: 95,
    gender: "Männlich",
    allergies: "Keine bekannt",
    recordedAt: "2026-05-28T21:54",
  };

  // 2. Initial Default Ekg Sessions List
  const defaultSessions: EkgSession[] = [
    {
      id: "session_01",
      name: "Akute Vorstellung Notaufnahme",
      date: "2026-05-28 21:54",
      rhythm: "SR",
      hr: 76,
      noise: 5,
      notes: "Patient stellt sich zur Abklärung vor. Keine Akutauffälligkeiten im EKG.",
    },
    {
      id: "session_02",
      name: "Intermittierende Palpitationen (Archiv)",
      date: "2026-05-27 15:30",
      rhythm: "AFib",
      hr: 125,
      noise: 10,
      notes: "Phasenweises Herzrasen. Verdacht auf paroxysmales Vorhofflimmern (VHF).",
    },
  ];

  // 3. Initial Default Admin credentials
  const defaultAdmin: AdminSettings = {
    title: "Dr. med.",
    firstname: "Jill M.",
    lastname: "Hils",
    specialty: "Notfallmedizin & Unfallchirurgische Akutbereiche",
    address: "Zollstraße 14, 80331 München",
    contact: "Tel: 089 / 555-1234 &bull; Mail: diagnostics@hils-med.de",
    taxId: "DE999888777",
    stamp: "Klinik für Interdisziplinäre Akutmedizin &bull; Approbation Dr. J. Hils &bull; DE999888777",
  };

  // State
  const [activeTab, setActiveTab] = useState<string>("anamnese");
  const [profile, setProfile] = useState<PatientProfile>(() => {
    const saved = localStorage.getItem("acute_clinical_patient");
    return saved ? JSON.parse(saved) : defaultProfile;
  });
  const [sessions, setSessions] = useState<EkgSession[]>(() => {
    const saved = localStorage.getItem("acute_clinical_sessions");
    return saved ? JSON.parse(saved) : defaultSessions;
  });
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    return localStorage.getItem("acute_clinical_current_session_id") || "session_01";
  });
  const [admin, setAdmin] = useState<AdminSettings>(() => {
    const saved = localStorage.getItem("acute_clinical_admin_settings");
    return saved ? JSON.parse(saved) : defaultAdmin;
  });

  const [zoomFactor, setZoomFactor] = useState<number>(1.0);
  const [visualTheme, setVisualTheme] = useState<"modern" | "classic" | "dark">("modern");
  const [isCaliperActive, setIsCaliperActive] = useState<boolean>(false);
  const [rawSignalDatabase, setRawSignalDatabase] = useState<number[]>([]);

  // Screener states
  const [symptomPrimary, setSymptomPrimary] = useState<string>("");
  const [symptomDuration, setSymptomDuration] = useState<string>("akut");
  const [checkedFindings, setCheckedFindings] = useState<Record<string, boolean>>({
    findingWrist: false,
    findingShoulder: false,
    findingLeg: false,
    findingPalpitations: false,
    findingChestPain: false,
    findingDyspnea: false,
    findingAbdomenCyclic: false,
    findingAcuteAbdomen: false,
    findingUrinary: false,
    findingSkin: false,
  });
  const [vasScore, setVasScore] = useState<number>(5);
  const [interdisciplinaryConsults, setInterdisciplinaryConsults] = useState<Record<string, boolean>>({
    trauma: false,
    cardio: false,
    internal: false,
  });

  const [diagnosisResponse, setDiagnosisResponse] = useState<DiagnosticResponse | null>(null);
  const [isDiagnosing, setIsDiagnosing] = useState<boolean>(false);
  const [selectedDiagnosisId, setSelectedDiagnosisId] = useState<string | null>(null);

  const [selectedMedicationIndex, setSelectedMedicationIndex] = useState<number>(0);
  const [selectedMedicationInstruction, setSelectedMedicationInstruction] = useState<string>("");

  const activeSpecialties: Record<string, string> = {
    Unfallchirurgie: "Unfallchirurgie",
    Kardiologie: "Kardiologie",
    InnereMedizin: "InnereMedizin",
    Viszeralchirurgie: "Viszeralchirurgie",
    Neurologie: "Neurologie",
    Gynäkologie: "Gynäkologie",
    Urologie: "Urologie",
    Dermatologie: "Dermatologie",
  };
  const [activeSpecialty, setActiveSpecialty] = useState<string>("Unfallchirurgie");

  // Save states to local storage on change
  useEffect(() => {
    localStorage.setItem("acute_clinical_patient", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem("acute_clinical_sessions", JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem("acute_clinical_current_session_id", currentSessionId);
  }, [currentSessionId]);

  useEffect(() => {
    localStorage.setItem("acute_clinical_admin_settings", JSON.stringify(admin));
  }, [admin]);

  // Sync state between Anamnese active EKG measurements (Computed Live)
  const currentSession = sessions.find((s) => s.id === currentSessionId) || sessions[0];
  const rhythmVerdict =
    currentSession.rhythm === "SR"
      ? "Sinusrhythmus (Normalbefund)"
      : currentSession.rhythm === "AFib"
      ? "Anzeichen von Vorhofflimmern"
      : currentSession.rhythm === "Brady"
      ? "Bradykardie (Niedrige Frequenz)"
      : currentSession.rhythm === "Tachy"
      ? "Tachykardie (Erhöhte Frequenz)"
      : "Fehlermessung / Rauschen";

  const rhythmExplanation =
    currentSession.rhythm === "SR"
      ? "Physiologische Reizleitung ohne Faserrauschen oder Arrhythmieerweiterung."
      : currentSession.rhythm === "AFib"
      ? "Fehlende P-Welle mit unregelmäßiger R-Zackenspannung. Antikoagulationsbedarf prüfen."
      : currentSession.rhythm === "Brady"
      ? "Pulsfrequenz unter 50 bpm. Auf metabolische Ursachen oder Medikamenteneinflüsse untersuchen."
      : currentSession.rhythm === "Tachy"
      ? "Ruhepuls erhöht über 100 Schläge pro Minute. Überlastung oder Myokarditis abwägen."
      : "Übermäßiges Muskelzittern oder Elektrodenlockerung detektiert. Messung wiederholen.";

  // Event handlers
  const handleUpdateSessionParams = (
    hr: number,
    noise: number,
    rhythm: "SR" | "AFib" | "Brady" | "Tachy" | "Noise"
  ) => {
    const updated = sessions.map((s) => {
      if (s.id === currentSessionId) {
        return { ...s, hr, noise, rhythm };
      }
      return s;
    });
    setSessions(updated);
  };

  const handleProcessedRealFile = (
    name: string,
    hr: number,
    hrv: number,
    peaksCount: number,
    rhythm: "SR" | "AFib",
    notes: string,
    rawData: number[]
  ) => {
    const newId = `session_${Date.now()}`;
    const newSession: EkgSession = {
      id: newId,
      name,
      date: new Date().toISOString().replace("T", " ").substring(0, 16),
      rhythm,
      hr,
      noise: rawData.length > 0 ? 10 : 5,
      notes,
    };
    setSessions([newSession, ...sessions]);
    setCurrentSessionId(newId);
    setRawSignalDatabase(rawData);
  };

  // Perform differential diagnosis grounding
  const handleRunDiagnosisCheck = async () => {
    setIsDiagnosing(true);
    const activeFindingsList = Object.keys(checkedFindings).filter((key) => checkedFindings[key]);
    const consultsList = Object.keys(interdisciplinaryConsults).filter((key) => interdisciplinaryConsults[key]);

    try {
      const resp = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: profile.name,
          age: profile.age,
          weight: profile.weight,
          height: profile.height,
          gfr: profile.gfr,
          gender: profile.gender,
          allergies: profile.allergies,
          symptomPrimary,
          symptomDuration,
          findings: activeFindingsList,
          vasScore,
          specialty: activeSpecialty,
          consults: consultsList,
        }),
      });

      if (!resp.ok) throw new Error("API-Fehler bei Berechnung.");
      const data: DiagnosticResponse = await resp.json();
      setDiagnosisResponse(data);

      if (data.diagnoses && data.diagnoses.length > 0) {
        setSelectedDiagnosisId(data.diagnoses[0].id);
        setSelectedMedicationIndex(0);
        setSelectedMedicationInstruction("");
      }
    } catch (err) {
      console.error(err);
      alert("Es kam zu einer Zeitüberschreitung. Die Differential-Engine greift auf lokale S3-Richtlinien zurück.");
    } finally {
      setIsDiagnosing(false);
    }
  };

  // Import Case File
  const handleImportCase = (imported: any) => {
    if (imported.profileState) setProfile(imported.profileState);
    if (imported.appState) {
      if (imported.appState.sessions) setSessions(imported.appState.sessions);
      if (imported.appState.currentSessionId) setCurrentSessionId(imported.appState.currentSessionId);
      if (imported.appState.activeSpecialty) setActiveSpecialty(imported.appState.activeSpecialty);
    }
    if (imported.adminState) setAdmin(imported.adminState);
  };

  // Export Case File
  const handleExportCase = () => {
    const payload = {
      profileState: profile,
      appState: {
        sessions,
        currentSessionId,
        activeSpecialty,
      },
      adminState: admin,
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(payload, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Akutfall_${profile.name.replace(/\s+/g, "_")}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const selectedDiagnosis =
    diagnosisResponse?.diagnoses.find((d) => d.id === selectedDiagnosisId) || null;

  return (
    <div className="min-h-screen text-slate-950 pb-16 relative">
      {/* Decorative Blur Backdrops of Apple Aesthetics */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-slate-200/20 rounded-full blur-[120px] pointer-events-none no-print"></div>
      <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-indigo-50/20 rounded-full blur-[140px] pointer-events-none no-print"></div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6 space-y-6">
        {/* Dynamic Header Component */}
        <Header admin={admin} profile={profile} onImport={handleImportCase} onExport={handleExportCase} />

        {/* Tab Navigation Menu designed precisely like Apple Watch & watchOS Tabbed Bars */}
        <nav className="flex bg-slate-100 hover:bg-slate-200/60 p-1 rounded-2xl w-full max-w-4xl no-print border border-slate-200 shadow-3xs transition">
          <button
            onClick={() => setActiveTab("anamnese")}
            className={`flex-1 py-2.5 text-xs md:text-sm font-black rounded-xl transition ${
              activeTab === "anamnese" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            1. Anamnese
          </button>
          <button
            onClick={() => setActiveTab("ekg")}
            className={`flex-1 py-2.5 text-xs md:text-sm font-black rounded-xl transition ${
              activeTab === "ekg" ? "bg-white text-slate-900 shadow-sm relative" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            2. EKG-Zimmer
            {currentSession.rhythm === "AFib" && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("screener")}
            className={`flex-1 py-2.5 text-xs md:text-sm font-black rounded-xl transition ${
              activeTab === "screener" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            3. Diagnostik (Live)
          </button>
          <button
            onClick={() => {
              setActiveTab("therapie");
              // Fire fallback diagnosis load if user navigates direct
              if (!diagnosisResponse) {
                handleRunDiagnosisCheck();
              }
            }}
            className={`flex-1 py-2.5 text-xs md:text-sm font-black rounded-xl transition ${
              activeTab === "therapie" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            4. Therapie &amp; Brief (A4)
          </button>
          <button
            onClick={() => setActiveTab("admin")}
            className={`flex-1 py-2.5 text-xs md:text-sm font-black rounded-xl transition ${
              activeTab === "admin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            5. Admin-Bereich
          </button>
        </nav>

        {/* Tab Content Display Switch */}
        {activeTab === "anamnese" && (
          <AnamneseTab
            profile={profile}
            onChangeProfile={setProfile}
            rhythmVerdict={rhythmVerdict}
            rhythmExplanation={rhythmExplanation}
          />
        )}

        {activeTab === "ekg" && (
          <EkgZimmerTab
            sessions={sessions}
            currentSessionId={currentSessionId}
            onSelectSession={setCurrentSessionId}
            onUpdateSessionParams={handleUpdateSessionParams}
            onProcessedRealFile={handleProcessedRealFile}
            zoomFactor={zoomFactor}
            onZoomChange={setZoomFactor}
            visualTheme={visualTheme}
            onThemeChange={setVisualTheme}
            isCaliperActive={isCaliperActive}
            onToggleCaliper={() => setIsCaliperActive(!isCaliperActive)}
            rawSignalDatabase={rawSignalDatabase}
          />
        )}

        {activeTab === "screener" && (
          <SymptomScreenerTab
            profile={profile}
            symptomPrimary={symptomPrimary}
            onSymptomPrimaryChange={setSymptomPrimary}
            symptomDuration={symptomDuration}
            onSymptomDurationChange={setSymptomDuration}
            selectedDiagnosisId={selectedDiagnosisId}
            onSelectDiagnosis={setSelectedDiagnosisId}
            activeSpecialty={activeSpecialty}
            onActiveSpecialtyChange={setActiveSpecialty}
            checkedFindings={checkedFindings}
            onToggleFinding={(key) => setCheckedFindings({ ...checkedFindings, [key]: !checkedFindings[key] })}
            vasScore={vasScore}
            onVasScoreChange={setVasScore}
            onRunDiagnosisCheck={handleRunDiagnosisCheck}
            diagnosisResponse={diagnosisResponse}
            isDiagnosing={isDiagnosing}
            interdisciplinaryConsults={interdisciplinaryConsults}
            onToggleConsult={(key) =>
              setInterdisciplinaryConsults({ ...interdisciplinaryConsults, [key]: !interdisciplinaryConsults[key] })
            }
          />
        )}

        {activeTab === "therapie" && (
          <TherapieDoctorBriefTab
            profile={profile}
            admin={admin}
            selectedDiagnosis={selectedDiagnosis}
            selectedMedicationIndex={selectedMedicationIndex}
            onSelectMedication={setSelectedMedicationIndex}
            selectedMedicationInstruction={selectedMedicationInstruction}
            onMedicationInstructionChange={setSelectedMedicationInstruction}
            interdisciplinaryConsults={interdisciplinaryConsults}
            activeSpecialty={activeSpecialty}
          />
        )}

        {activeTab === "admin" && <AdminTab admin={admin} onChangeAdmin={setAdmin} />}
      </div>
    </div>
  );
}
