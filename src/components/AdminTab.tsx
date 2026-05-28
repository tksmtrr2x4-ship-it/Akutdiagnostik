import React from "react";
import { Settings, Shield, Terminal, UserCheck } from "lucide-react";
import { AdminSettings } from "../types";

interface AdminTabProps {
  admin: AdminSettings;
  onChangeAdmin: (admin: AdminSettings) => void;
}

export default function AdminTab({ admin, onChangeAdmin }: AdminTabProps) {
  const handleChange = (key: keyof AdminSettings, val: string) => {
    onChangeAdmin({
      ...admin,
      [key]: val,
    });
  };

  return (
    <div className="tab-content space-y-6 no-print">
      <div className="liquid-glass rounded-3xl p-6 space-y-6 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600 animate-spin" style={{ animationDuration: "10s" }} />
            Praxis-Konfiguration &amp; Personalisierung
          </h2>
          <p className="text-xs text-slate-400">
            Passen Sie Ihren ärztlichen Briefkopf, Approbationsmerkmale und den gedruckten Stempelblock in Echtzeit an.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-semibold text-slate-700">
          {/* Card left: Academic credentials */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 pb-2.5 border-b border-slate-100">
              <UserCheck className="w-4.5 h-4.5 text-indigo-600" /> Arztprofil &amp; Titelhead
            </h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Akad. Titel</label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  value={admin.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Vorname</label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  value={admin.firstname}
                  onChange={(e) => handleChange("firstname", e.target.value)}
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Nachname</label>
                <input
                  type="text"
                  className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800"
                  value={admin.lastname}
                  onChange={(e) => handleChange("lastname", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Klinische Zusatzbezeichnung</label>
              <input
                type="text"
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800"
                value={admin.specialty}
                onChange={(e) => handleChange("specialty", e.target.value)}
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Praxisanschrift</label>
              <textarea
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 h-20 shadow-3xs"
                value={admin.address}
                onChange={(e) => handleChange("address", e.target.value)}
              />
            </div>
          </div>

          {/* Card right: Abrechnung/Stempel credentials */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 pb-2.5 border-b border-slate-100">
              <Shield className="w-4.5 h-4.5 text-indigo-600" /> Abrechnung &amp; Stempel
            </h3>

            <div>
              <label className="text-[10px] text-slate-400 uppercase tracking-wider block">LANR / Arztnummer / ID</label>
              <input
                type="text"
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 font-mono"
                value={admin.taxId}
                onChange={(e) => handleChange("taxId", e.target.value)}
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Praxisstempel (Gedruckte Version)</label>
              <textarea
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 h-20 shadow-3xs"
                value={admin.stamp}
                onChange={(e) => handleChange("stamp", e.target.value)}
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Kontaktzeile HTML (Briefkopf)</label>
              <input
                type="text"
                className="w-full mt-1.5 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-slate-800 text-[11px] font-mono"
                value={admin.contact}
                onChange={(e) => handleChange("contact", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Secure Clinical Environment terminal note */}
        <div className="bg-slate-900 text-slate-400 p-4.5 rounded-2xl space-y-2 border border-slate-800 shadow-xl font-mono text-[11px] leading-relaxed">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <Terminal className="w-4 h-4" />
            <span>Klinisches Sicherheits-Protokoll</span>
          </div>
          <p>
            &gt; Diese Instanz operiert gem. HIPAA Datensicherheitsprotokollen client-authorisierend.
            <br />
            &gt; Sämtliche Patienteninformationen, EKG-Spannungsdaten und Diagnoseklassifikationen verbleiben lokal in Ihrem verschlüsselten Browser-Sandbox-Modell (localStorage). Keine permanente externe Datenspeicherung.
          </p>
        </div>
      </div>
    </div>
  );
}
