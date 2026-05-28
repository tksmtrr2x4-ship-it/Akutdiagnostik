import React from "react";
import { Activity, Save, Upload, ShieldCheck } from "lucide-react";
import { PatientProfile, EkgSession, AdminSettings } from "../types";

interface HeaderProps {
  admin: AdminSettings;
  profile: PatientProfile;
  onImport: (importedData: any) => void;
  onExport: () => void;
}

export default function Header({ admin, profile, onImport, onExport }: HeaderProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        onImport(parsed);
      } catch (err) {
        alert("Laden des Projekts fehlgeschlagen. Bitte überprüfen Sie die JSON-Datei.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <header className="liquid-glass rounded-3xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 no-print shadow-xs border border-white/60">
      <div className="flex items-center gap-4">
        {/* Rod of Asclepius Clinical Badge in Apple Glass Design */}
        <div className="p-3 bg-indigo-50/80 rounded-2xl border border-indigo-100 flex items-center justify-center shadow-inner relative group">
          <svg className="w-10 h-10 text-indigo-600 drop-shadow-sm" viewBox="0 0 100 100" fill="none" stroke="currentColor">
            <line x1="50" y1="8" x2="50" y2="92" strokeWidth="6" strokeLinecap="round" />
            <circle cx="50" cy="8" r="6" fill="#b89c5a" />
            <path
              d="M 36,80 C 44,80 62,74 62,64 C 62,54 38,48 38,38 C 38,28 62,22 62,12 C 62,6 48,6 46,11 C 44,16 54,19 54,24 C 54,34 38,40 38,50 C 38,60 62,66 62,76"
              stroke="#10b981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
          </span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold font-display">
              Live Diagnostik- &amp; Therapieplattform
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 font-display">
            {admin.title} {admin.firstname} {admin.lastname} | Cardio-Acute Suite
          </h1>
        </div>
      </div>
      <div className="flex items-center gap-3 w-full md:w-auto">
        <button
          onClick={onExport}
          className="flex-1 md:flex-none px-4 py-2.5 text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 rounded-2xl transition shadow-xs border border-slate-200 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          Fall sichern
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 md:flex-none px-4 py-2.5 text-xs font-bold bg-indigo-950 hover:bg-slate-900 text-white rounded-2xl transition shadow-sm flex items-center justify-center gap-2"
        >
          <Upload className="w-4 h-4" />
          Fall laden
        </button>
        <input
          type="file"
          ref={fileInputRef}
          accept=".json"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
    </header>
  );
}
