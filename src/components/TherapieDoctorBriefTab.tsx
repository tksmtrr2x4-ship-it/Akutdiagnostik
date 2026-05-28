import React, { useState, useEffect } from "react";
import { Printer, Edit, FileText, Check, Plus, Trash2, Award } from "lucide-react";
import { PatientProfile, DiagnosisMatch, AdminSettings, RecommendedMedication } from "../types";

interface TherapieDoctorBriefTabProps {
  profile: PatientProfile;
  admin: AdminSettings;
  selectedDiagnosis: DiagnosisMatch | null;
  selectedMedicationIndex: number;
  onSelectMedication: (index: number) => void;
  selectedMedicationInstruction: string;
  onMedicationInstructionChange: (text: string) => void;
  interdisciplinaryConsults: Record<string, boolean>;
  activeSpecialty: string;
}

interface CustomMedPlanRow {
  name: string;
  dose: string;
  frequency: string;
  instruction: string;
}

export default function TherapieDoctorBriefTab({
  profile,
  admin,
  selectedDiagnosis,
  selectedMedicationIndex,
  onSelectMedication,
  selectedMedicationInstruction,
  onMedicationInstructionChange,
  interdisciplinaryConsults,
  activeSpecialty,
}: TherapieDoctorBriefTabProps) {
  const [epicrisisText, setEpicrisisText] = useState<string>("");
  const [customMedicationList, setCustomMedicationList] = useState<CustomMedPlanRow[]>([]);
  const [newRowName, setNewRowName] = useState("");
  const [newRowDose, setNewRowDose] = useState("");
  const [newRowFreq, setNewRowFreq] = useState("1-0-1-0");
  const [newRowInstruction, setNewRowInstruction] = useState("");

  // Re-generate default description when patient or diagnosis changes
  useEffect(() => {
    let text = "";
    if (selectedDiagnosis) {
      const activeMedStr = selectedDiagnosis.recommendedMedications[selectedMedicationIndex]
        ? `${selectedDiagnosis.recommendedMedications[selectedMedicationIndex].name} (${selectedDiagnosis.recommendedMedications[selectedMedicationIndex].dose})`
        : "";

      text = `Frau/Herr ${profile.name}, im Alter von ${profile.age} Jahren, stellte sich zur unfallchirurgisch-interdisziplinären Akutabklärung vor.\n\nDiagnose: ${selectedDiagnosis.name}\nEvidenzgrundlage: ${selectedDiagnosis.evidence}\n\nKlinische Epikrise & Verlauf:\nDer Patient beklagte Symptome entsprechend der Hauptdiagnose. Die körperliche Untersuchung und der Rhythmus-Check zeigten entsprechende Auffälligkeiten. Wir empfehlen eine leitliniengerechte Pharmakotherapie mit ${activeMedStr} entsprechend dem unten aufgeführten BMP (Bundesmedikationsplan).`;
    } else {
      text = `Frau/Herr ${profile.name}, im Alter von ${profile.age} Jahren, stellte sich zur Akutabklärung vor.\n\nEs wurde aktuell keine spezifische Differenzialdiagnose selektiert. Bitte legen Sie im Symptom-Screener eine Diagnose fest oder bearbeiten Sie diesen Arztbrief vollständig manuell (alle Felder sind klick- und editierbar).`;
    }
    setEpicrisisText(text);

    // Bootstrap initial medication plan based on choice
    if (selectedDiagnosis && selectedDiagnosis.recommendedMedications) {
      const activeMed = selectedDiagnosis.recommendedMedications[selectedMedicationIndex];
      if (activeMed) {
        let initialMedicationList: CustomMedPlanRow[] = [
          {
            name: activeMed.name,
            dose: activeMed.dose,
            frequency: activeMed.frequency,
            instruction: selectedMedicationInstruction || activeMed.warning || "1x täglich",
          },
        ];

        // Geriatric Gastroprotektion check co-medication addition
        if (profile.age >= 75 && activeMed.name.toLowerCase().includes("ibuprofen")) {
          initialMedicationList.push({
            name: "Pantoprazol (Magenprotektor)",
            dose: "20mg",
            frequency: "1-0-0-0",
            instruction: "20 Min. vor Erstmahlzeit",
          });
        }
        setCustomMedicationList(initialMedicationList);
      }
    } else {
      setCustomMedicationList([]);
    }
  }, [selectedDiagnosis, selectedMedicationIndex, profile.name, profile.age, selectedMedicationInstruction]);

  const handleAddFieldRow = () => {
    if (!newRowName) return;
    setCustomMedicationList([
      ...customMedicationList,
      {
        name: newRowName,
        dose: newRowDose,
        frequency: newRowFreq,
        instruction: newRowInstruction || "p.o. Einnahme",
      },
    ]);
    setNewRowName("");
    setNewRowDose("");
    setNewRowFreq("1-0-1-0");
    setNewRowInstruction("");
  };

  const handleRemoveFieldRow = (idx: number) => {
    setCustomMedicationList(customMedicationList.filter((_, i) => i !== idx));
  };

  const bmi = (profile.weight / Math.pow(profile.height / 100, 2)).toFixed(1);

  const getDoseAdvisoryWarning = (drugName: string) => {
    let warningMsg = "";
    if (profile.gfr < 30) {
      if (drugName.toLowerCase().includes("ibuprofen")) {
        warningMsg = "⚠️ Akute Kontraindikation wegen eGFR < 30! Nierenversagen droht.";
      } else if (drugName.toLowerCase().includes("enoxaparin")) {
        warningMsg = "⚠️ GFR < 30: Antikoagulation Dosis um 50% reduzieren oder Monitorieren!";
      }
    }
    if (profile.age >= 75 && drugName.toLowerCase().includes("ibuprofen")) {
      warningMsg = "⚠️ Alter >= 75: Magenschutz (PPI) zwingend indiziert!";
    }
    return warningMsg;
  };

  return (
    <div className="tab-content space-y-6">
      {/* 1. Medikation Planner Sidebar controls */}
      <div className="liquid-glass rounded-3xl p-6 space-y-4 no-print border border-slate-200 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 font-display">
          <FileText className="w-5 h-5 text-indigo-600" />
          Gewichts- &amp; eGFR-adjustierter Medikationsrechner
        </h2>
        <p className="text-xs text-slate-400">
          Dieses Modul berechnet auf Basis des Gewichts ({profile.weight}kg) und GFR ({profile.gfr} ml/min) des Patienten die ideale Pharmakotherapie.
        </p>

        {selectedDiagnosis ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Selections list */}
              <div>
                <label className="text-xs text-slate-500 font-bold block">Empfohlene Wirkstoffe:</label>
                <select
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none"
                  value={selectedMedicationIndex}
                  onChange={(e) => onSelectMedication(parseInt(e.target.value))}
                >
                  {selectedDiagnosis.recommendedMedications.map((med, idx) => (
                    <option key={idx} value={idx}>
                      {med.name} ({med.dose})
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom instruction field */}
              <div>
                <label className="text-xs text-slate-500 font-bold block">Einnahmehinweise / Frequenz:</label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none"
                  value={selectedMedicationInstruction}
                  onChange={(e) => onMedicationInstructionChange(e.target.value)}
                  placeholder="z.B. p.o. nach dem Essen"
                />
              </div>

              {/* Calculated warning block */}
              {selectedDiagnosis.recommendedMedications[selectedMedicationIndex] && (
                <div className="p-3 bg-red-50/70 border border-red-100 rounded-xl text-xs text-rose-800 self-center">
                  <span className="font-bold block">Patientenspezifische Prüfung:</span>
                  <span className="leading-relaxed font-semibold">
                    {getDoseAdvisoryWarning(selectedDiagnosis.recommendedMedications[selectedMedicationIndex].name) ||
                      "Keine renalen oder geriatrischen Warnungen."}
                  </span>
                </div>
              )}
            </div>

            {/* Fast input add item to med list */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase block tracking-wider">
                Rezept-Befüllung / Neuen Wirkstoff hinzufügen
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  placeholder="Wirkstoffname"
                  className="bg-white border text-xs px-2.5 py-2 rounded-xl"
                  value={newRowName}
                  onChange={(e) => setNewRowName(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Stärke (z.B. 400mg)"
                  className="bg-white border text-xs px-2.5 py-2 rounded-xl"
                  value={newRowDose}
                  onChange={(e) => setNewRowDose(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Frequenz (M-M-A-N)"
                  className="bg-white border text-xs px-2.5 py-2 rounded-xl"
                  value={newRowFreq}
                  onChange={(e) => setNewRowFreq(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Einheit / Hinweis"
                  className="bg-white border text-xs px-2.5 py-2 rounded-xl"
                  value={newRowInstruction}
                  onChange={(e) => setNewRowInstruction(e.target.value)}
                />
                <button
                  onClick={handleAddFieldRow}
                  className="bg-slate-900 text-white rounded-xl text-xs font-bold py-2 flex items-center justify-center gap-1 hover:bg-slate-800"
                >
                  <Plus className="w-4 h-4" /> Hinzufügen
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-50 border rounded-xl text-center text-xs text-slate-400">
            Bitte wählen Sie im Tab "Symptom-Screener" eine primäre Differenzialdiagnose aus, um den Medikations-Entscheidungsrechner zu befüllen.
          </div>
        )}
      </div>

      {/* 2. REAL PRINT DIN-A4 ARZTBRIEF PREVIEW (contentEditable) */}
      <div
        id="printable-report-a4"
        className="a4-page print-card relative text-slate-900 border border-slate-200 bg-white"
      >
        {/* Transparent watermark seal */}
        <div className="absolute right-12 top-12 w-28 h-28 text-indigo-100 block pointer-events-none no-print">
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
            <line x1="50" y1="8" x2="50" y2="92" stroke-width="7" stroke-linecap="round" />
            <circle cx="50" cy="8" r="6" fill="currentColor" />
            <path
              d="M 36,80 C 44,80 62,74 62,64 C 62,54 38,48 38,38 C 38,28 62,22 62,12 C 62,6 48,6 46,11 C 44,16 54,19 54,24 C 54,34 38,40 38,50 C 38,60 62,66 62,76"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </div>

        {/* Letter Head */}
        <div className="grid grid-cols-2 gap-4 border-b-2 border-slate-300 pb-5 text-xs text-slate-800">
          <div>
            <p className="font-bold text-slate-950 text-sm" contentEditable="true" suppressContentEditableWarning={true}>
              Praxis {admin.title} {admin.firstname} {admin.lastname}
            </p>
            <p className="mt-1" contentEditable="true" suppressContentEditableWarning={true}>
              {admin.specialty}
              <br />
              {admin.address}
            </p>
            <p
              className="mt-1.5 text-slate-400"
              contentEditable="true"
              suppressContentEditableWarning={true}
              dangerouslySetInnerHTML={{ __html: admin.contact }}
            />
          </div>
          <div className="text-right">
            <h3 className="text-lg font-black tracking-tight text-slate-950 uppercase font-display">
              Ärztlicher Entlassungsbericht
            </h3>
            <p className="text-slate-400 pt-2 font-mono">Befundnummer: acute-suite-REP-2026</p>
            <p className="text-slate-500 pt-0.5" contentEditable="true" suppressContentEditableWarning={true}>
              Datum: {profile.recordedAt.replace("T", " ")}
            </p>
          </div>
        </div>

        {/* Info advice - disappears inside print view */}
        <div className="bg-amber-50/60 p-3 rounded-xl border border-amber-100 flex items-center justify-between text-[11px] text-amber-800 no-print my-4">
          <span>
            💡 <strong>DIN-A4 Edit-Modus:</strong> Sie können absolut jeden Text oder jeden Tabellenwert auf dieser Seite direkt anklicken und eintippen, um ihn anzupassen (contentEditable).
          </span>
          <span className="font-bold uppercase bg-amber-200/50 px-2 py-0.5 rounded text-[9px]">Aktiv</span>
        </div>

        {/* Patient and Diagnostic meta table */}
        <div className="grid grid-cols-2 gap-6 pt-6 text-xs border-b border-slate-100 pb-5">
          <div>
            <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9px] mb-1">Stammdaten Patient</h4>
            <p
              className="text-sm font-black text-slate-950 font-display"
              contentEditable="true"
              suppressContentEditableWarning={true}
            >
              {profile.name}
            </p>
            <p className="text-slate-600">
              Alter / Geschlecht:{" "}
              <span
                className="font-semibold text-slate-800"
                contentEditable="true"
                suppressContentEditableWarning={true}
              >
                {profile.age} Jahre / {profile.gender}
              </span>
            </p>
            <p className="text-slate-600">
              Körpergewicht: <span className="font-semibold text-slate-800">{profile.weight} kg</span> | BMI:{" "}
              <span className="font-semibold text-slate-800">{bmi}</span>
            </p>
            <p className="text-slate-600">
              UAV / Allergierisiko:{" "}
              <span
                className="font-semibold text-rose-600"
                contentEditable="true"
                suppressContentEditableWarning={true}
              >
                {profile.allergies}
              </span>
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9px] mb-1">Klinische Einstufung</h4>
            <p
              className="text-sm font-black text-slate-950 font-display"
              contentEditable="true"
              suppressContentEditableWarning={true}
            >
              {selectedDiagnosis ? selectedDiagnosis.name : "Keine spezifische Diagnose"}
            </p>
            <p className="text-slate-500">
              Hauptbereich:{" "}
              <span className="font-semibold text-slate-800" contentEditable="true" suppressContentEditableWarning={true}>
                {activeSpecialty}
              </span>
            </p>
            <p className="text-slate-500">
              Konsiliarbriefe:{" "}
              <span className="font-semibold text-slate-800" contentEditable="true" suppressContentEditableWarning={true}>
                {[
                  interdisciplinaryConsults.trauma && "Unfallchirurgie",
                  interdisciplinaryConsults.cardio && "Kardiometabolik",
                  interdisciplinaryConsults.internal && "Gynäkologie / Innere",
                ]
                  .filter(Boolean)
                  .join(", ") || "Keine Konsile angefordert"}
              </span>
            </p>
          </div>
        </div>

        {/* Epicrisis clinical description */}
        <div className="pt-6 space-y-2 text-xs leading-relaxed">
          <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9px]">Klinische Epikrise &amp; Therapieentscheid</h4>
          <div
            className="p-4 bg-slate-50/50 border border-slate-200/80 rounded-xl text-slate-700 min-h-[120px] whitespace-pre-wrap outline-hidden"
            contentEditable="true"
            suppressContentEditableWarning={true}
            onBlur={(e) => setEpicrisisText(e.currentTarget.textContent || "")}
            dangerouslySetInnerHTML={{ __html: epicrisisText }}
          />
        </div>

        {/* BMP Medication plan list */}
        <div className="pt-6 space-y-2.5">
          <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9px]">BMP Bundesmedikationsplan</h4>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 text-slate-500 font-bold">
                <th className="py-2">Wirkstoff / Handelspräparat</th>
                <th className="py-2">Stärke</th>
                <th className="py-2 text-center">Dosierung (M-M-A-N)</th>
                <th className="py-2">Einnahmehinweise &amp; Sicherheit</th>
                <th className="py-2 text-center no-print">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {customMedicationList.map((row, idx) => (
                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50/35">
                  <td
                    className="py-3 font-semibold text-slate-800 outline-hidden"
                    contentEditable="true"
                    suppressContentEditableWarning={true}
                  >
                    {row.name}
                  </td>
                  <td
                    className="py-3 outline-hidden"
                    contentEditable="true"
                    suppressContentEditableWarning={true}
                  >
                    {row.dose}
                  </td>
                  <td
                    className="py-3 text-center font-mono outline-hidden"
                    contentEditable="true"
                    suppressContentEditableWarning={true}
                  >
                    {row.frequency}
                  </td>
                  <td
                    className="py-3 text-slate-500 outline-hidden"
                    contentEditable="true"
                    suppressContentEditableWarning={true}
                  >
                    {row.instruction}
                  </td>
                  <td className="py-3 text-center no-print">
                    <button
                      onClick={() => handleRemoveFieldRow(idx)}
                      className="text-stone-400 hover:text-red-500 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 mx-auto" />
                    </button>
                  </td>
                </tr>
              ))}
              {customMedicationList.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-slate-400">
                    Der Medikationsplan ist aktuell leer. Sie können oben Stoffe eintragen.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Stamp / Physician Signature Section */}
        <div className="pt-16 grid grid-cols-2 gap-8 text-xs">
          <div>
            <p className="text-slate-400 uppercase font-bold tracking-widest text-[9px]">Stempel &amp; Praxis-Zulassung</p>
            <div
              className="border border-dashed border-slate-200 p-3 rounded-xl bg-slate-50/50 mt-1.5 min-h-[80px]"
              contentEditable="true"
              suppressContentEditableWarning={true}
            >
              Gemeinschaftspraxis {admin.title} {admin.firstname} {admin.lastname}
              <br />
              {admin.stamp || "Registriernummer: acute-suite-MUENCHEN &bull; Lanr: 99912388"}
            </div>
          </div>
          <div className="flex flex-col justify-end text-right">
            <div className="border-t border-slate-300 pt-2 w-48 ml-auto">
              <p
                className="font-bold text-slate-800"
                contentEditable="true"
                suppressContentEditableWarning={true}
              >
                {admin.title} {admin.firstname} {admin.lastname}
              </p>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest" contentEditable="true" suppressContentEditableWarning={true}>
                Klinischer Spezialist
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Trigger Print Button */}
      <div className="flex justify-end gap-3 no-print mt-6">
        <button
          onClick={() => window.print()}
          className="px-5 py-2.5 bg-slate-950 text-white hover:bg-slate-900 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Arztbrief drucken (PDF)
        </button>
      </div>
    </div>
  );
}
