import React from "react";
import { User, ShieldAlert, Award, ChevronRight } from "lucide-react";
import { PatientProfile } from "../types";

interface AnamneseTabProps {
  profile: PatientProfile;
  onChangeProfile: (profile: PatientProfile) => void;
  rhythmVerdict: string;
  rhythmExplanation: string;
}

export default function AnamneseTab({
  profile,
  onChangeProfile,
  rhythmVerdict,
  rhythmExplanation,
}: AnamneseTabProps) {
  // Update fields helper
  const updateField = (key: keyof PatientProfile, value: any) => {
    onChangeProfile({
      ...profile,
      [key]: value,
    });
  };

  // BMI Calculation
  const bmi = (profile.weight / Math.pow(profile.height / 100, 2)).toFixed(1);
  const getBmiCategory = (bmiVal: number) => {
    if (bmiVal < 18.5) return { label: "Untergewicht", color: "text-amber-500" };
    if (bmiVal >= 30) return { label: "Adipositas (behandlungsbedürftig)", color: "text-rose-600" };
    if (bmiVal >= 25) return { label: "Übergewicht (Präadipositas)", color: "text-amber-600" };
    return { label: "Normalgewicht (optimal)", color: "text-emerald-600" };
  };
  const bmiCat = getBmiCategory(parseFloat(bmi));

  // GFR Severity Assessment
  const getGfrRiskMessage = () => {
    const val = profile.gfr;
    if (val < 15) {
      return {
        title: "Kritische Niereninsuffizienz (Stadium 5)",
        desc: "Strengste Kontraindikation für NSAR! Orale Antikoagulantien drastisch reduzieren oder dialysespezifisch anpassen.",
        level: "danger",
      };
    }
    if (val < 30) {
      return {
        title: "Schwere Niereninsuffizienz (Stadium 4)",
        desc: "Ibuprofen und andere Kontrastmittel/NSAR kontraindiziert! Enoxaparin Dosis zwingend anpassen (Reduktion oder Monitoring).",
        level: "warning",
      };
    }
    if (val < 60) {
      return {
        title: "Mäßige Niereninsuffizienz (Stadium 3)",
        desc: "Kreatinin-Clearance eingeschränkt. Nephrotoxische Medikamente drosseln, Hydratation beachten.",
        level: "info",
      };
    }
    return {
      title: "Physiologische Nierenfunktion (Normal)",
      desc: "Keine nierenfunktionsbedingten Medikamenten-Einschränkungen dokumentiert.",
      level: "success",
    };
  };
  const gfrRisk = getGfrRiskMessage();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
      {/* Patient Profile Inputs */}
      <div className="lg:col-span-5 space-y-6">
        <div className="liquid-glass rounded-3xl p-6 space-y-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-950 flex items-center gap-2 font-display">
            <User className="w-5 h-5 text-indigo-600" />
            Patienten-Stammdaten &amp; Anamnese
          </h2>
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Name des Patienten
                </label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                  value={profile.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="z. B. Maximilian Mustermann"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Alter (Jahre)
                </label>
                <input
                  type="number"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                  value={profile.age || ""}
                  onChange={(e) => updateField("age", parseInt(e.target.value) || 0)}
                  placeholder="Alter"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Gewicht (kg)
                </label>
                <input
                  type="number"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                  value={profile.weight || ""}
                  onChange={(e) => updateField("weight", parseFloat(e.target.value) || 0)}
                  placeholder="kg"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Größe (cm)
                </label>
                <input
                  type="number"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                  value={profile.height || ""}
                  onChange={(e) => updateField("height", parseFloat(e.target.value) || 0)}
                  placeholder="cm"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  eGFR (ml/min)
                </label>
                <input
                  type="number"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                  value={profile.gfr || ""}
                  onChange={(e) => updateField("gfr", parseFloat(e.target.value) || 0)}
                  placeholder="eGFR"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Biol. Geschlecht
                </label>
                <select
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                  value={profile.gender}
                  onChange={(e) => updateField("gender", e.target.value)}
                >
                  <option value="Männlich">Männlich</option>
                  <option value="Weiblich">Weiblich</option>
                  <option value="Divers">Divers</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Unverträglichkeiten
                </label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:focus:border-rose-400 transition"
                  value={profile.allergies}
                  onChange={(e) => updateField("allergies", e.target.value)}
                  placeholder="Allergien / Unverträgl."
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                Aufzeichnungsdatum
              </label>
              <input
                type="datetime-local"
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition"
                value={profile.recordedAt}
                onChange={(e) => updateField("recordedAt", e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Status Board */}
      <div className="lg:col-span-7 space-y-6">
        <div className="liquid-glass rounded-3xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">Klinischer Echtzeit-Statusbericht</h2>
            <p className="text-xs text-slate-400">Automatische Auswertung der metabolischen, renalen und kardiovaskulären Risikomarker.</p>
          </div>

          {/* Dinamical Active Risk Alert Banner */}
          <div
            className={`p-4.5 rounded-2xl flex items-start gap-3.5 border transition-all duration-300 ${
              gfrRisk.level === "danger"
                ? "bg-rose-50/70 border-rose-200 text-rose-950"
                : gfrRisk.level === "warning"
                ? "bg-amber-50/70 border-amber-200 text-amber-950"
                : gfrRisk.level === "info"
                ? "bg-blue-50/70 border-blue-200 text-blue-950"
                : "bg-emerald-50/70 border-emerald-200 text-emerald-950"
            }`}
          >
            <ShieldAlert
              className={`w-5.5 h-5.5 flex-shrink-0 ${
                gfrRisk.level === "danger"
                  ? "text-rose-600"
                  : gfrRisk.level === "warning"
                  ? "text-amber-500"
                  : gfrRisk.level === "info"
                  ? "text-blue-500"
                  : "text-emerald-500"
              }`}
            />
            <div className="text-xs">
              <p className="font-bold text-slate-900">{gfrRisk.title}</p>
              <p className="text-slate-600 mt-1 leading-relaxed">{gfrRisk.desc}</p>
            </div>
          </div>

          {/* Grid Cards for Calculated Markers */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* BMI Card */}
            <div className="bg-white/80 border border-slate-100 p-5 rounded-2xl space-y-1 hover:shadow-xs transition">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                Body-Mass-Index (BMI)
              </span>
              <p className="text-2xl font-black text-slate-950 tracking-tight font-display">{bmi}</p>
              <p className={`text-[11px] font-bold ${bmiCat.color}`}>{bmiCat.label}</p>
              <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-50 mt-1.5">
                Kalkuliert aus {profile.weight}kg &amp; {profile.height}cm
              </p>
            </div>

            {/* EKG Classification Card */}
            <div className="bg-white/80 border border-slate-100 p-5 rounded-2xl space-y-1 hover:shadow-xs transition">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                EKG-Klassifikation (Live)
              </span>
              <p className="text-2xl font-black text-slate-950 tracking-tight font-display">
                {rhythmVerdict || "Warte auf EKG Daten..."}
              </p>
              <p className="text-[11px] text-slate-500 font-semibold line-clamp-1">{rhythmExplanation || "Der Herzrhythmus wird anhand des Signals im EKG-Zimmer berechnet."}</p>
              <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-50 mt-1.5 flex items-center gap-1">
                Technischer Status: <span className="text-emerald-500 font-bold">&#x25cf; Online</span>
              </p>
            </div>
          </div>

          {/* Educational Note */}
          <div className="bg-indigo-50/40 p-4 border border-indigo-100/50 rounded-2xl text-[11px] text-slate-500 flex items-center justify-between gap-4">
            <span className="leading-relaxed">
              <strong>Entscheidungshilfe:</strong> Sichern Sie den Patienten nach Einpflege der klinischen Symptome zusätzlich in der Differenzial-Engine ab, um eine KI-gestützte, internetgroundete S3-Leitlinienberatung und Suchen in Medizin-Foren online durchzuführen.
            </span>
            <ChevronRight className="w-4 h-4 text-indigo-400 flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
