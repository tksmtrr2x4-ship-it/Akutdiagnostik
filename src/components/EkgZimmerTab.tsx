import React, { useRef, useEffect, useState } from "react";
import { Upload, Activity, Sliders, Layers, ZoomIn, ZoomOut, Compass } from "lucide-react";
import { PatientProfile, EkgSession } from "../types";

interface EkgZimmerTabProps {
  sessions: EkgSession[];
  currentSessionId: string;
  onSelectSession: (id: string) => void;
  onUpdateSessionParams: (hr: number, noise: number, rhythm: "SR" | "AFib" | "Brady" | "Tachy" | "Noise") => void;
  onProcessedRealFile: (name: string, hr: number, hrv: number, peaksCount: number, rhythm: "SR" | "AFib", notes: string, rawData: number[]) => void;
  zoomFactor: number;
  onZoomChange: (zoom: number) => void;
  visualTheme: "modern" | "classic" | "dark";
  onThemeChange: (theme: "modern" | "classic" | "dark") => void;
  isCaliperActive: boolean;
  onToggleCaliper: () => void;
  rawSignalDatabase: number[];
}

export default function EkgZimmerTab({
  sessions,
  currentSessionId,
  onSelectSession,
  onUpdateSessionParams,
  onProcessedRealFile,
  zoomFactor,
  onZoomChange,
  visualTheme,
  onThemeChange,
  isCaliperActive,
  onToggleCaliper,
  rawSignalDatabase,
}: EkgZimmerTabProps) {
  const filePickerRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [parserStatus, setParserStatus] = useState<string>("Inaktiv");
  const [parserLog, setParserLog] = useState<string>("Warte auf Upload einer EKG-Datei...");
  const [parserAlertColor, setParserAlertColor] = useState<string>("bg-slate-50 border-slate-200 text-slate-500");

  const [caliperLines, setCaliperLines] = useState<{ x: number; label: string }[]>([
    { x: 250, label: "T1" },
    { x: 650, label: "T2" },
  ]);
  const [draggingCaliperIdx, setDraggingCaliperIdx] = useState<number>(-1);

  const activeSession = sessions.find((s) => s.id === currentSessionId) || sessions[0];

  useEffect(() => {
    drawTrace();
  }, [activeSession, zoomFactor, visualTheme, isCaliperActive, caliperLines, rawSignalDatabase]);

  // Handle DSP Peaks computation
  const performPeakDetection = (samples: number[]) => {
    let derivatives: number[] = [];
    for (let i = 1; i < samples.length; i++) {
      derivatives.push(samples[i] - samples[i - 1]);
    }

    let squared = derivatives.map((v) => v * v);
    let maxVal = Math.max(...squared);
    let threshold = maxVal * 0.15;

    let peaks: number[] = [];
    let lastPeakIdx = -15;

    for (let i = 0; i < squared.length; i++) {
      if (squared[i] > threshold && i - lastPeakIdx > 40) {
        peaks.push(i);
        lastPeakIdx = i;
      }
    }

    let averageRR = 250;
    let rmssd = 35;
    let sampleRate = 250;

    if (peaks.length > 2) {
      let intervals: number[] = [];
      for (let i = 1; i < peaks.length; i++) {
        intervals.push(peaks[i] - peaks[i - 1]);
      }

      let sumIntervals = intervals.reduce((a, b) => a + b, 0);
      averageRR = sumIntervals / intervals.length;

      let diffSquaredSum = 0;
      for (let i = 1; i < intervals.length; i++) {
        let diff = (intervals[i] - intervals[i - 1]) * (1000 / sampleRate);
        diffSquaredSum += diff * diff;
      }
      rmssd = Math.round(Math.sqrt(diffSquaredSum / (intervals.length - 1)));
    }

    const computedHR = Math.round(60 / (averageRR / sampleRate));

    let zeroCrossings = 0;
    for (let i = 1; i < samples.length; i++) {
      if (samples[i] >= 0 && samples[i - 1] < 0) zeroCrossings++;
    }
    const isNoisy = zeroCrossings > samples.length * 0.15;

    return {
      peaks,
      avgHR: isNaN(computedHR) ? 75 : computedHR,
      hrv: isNaN(rmssd) ? 35 : rmssd,
      isNoisy,
    };
  };

  // Raw file parser
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setParserStatus("Verarbeite...");
    setParserAlertColor("bg-amber-50 border-amber-200 text-amber-800 animate-pulse");

    if (file.name.endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const rawText = e.target?.result as string;
          const lines = rawText.split("\n");
          let parsedSignals: number[] = [];

          lines.forEach((line) => {
            const trimmed = line.trim();
            if (trimmed) {
              const num = parseFloat(trimmed);
              if (!isNaN(num)) {
                parsedSignals.push(num);
              } else {
                const splitVals = trimmed.split(",");
                if (splitVals.length >= 2) {
                  const v = parseFloat(splitVals[1]);
                  if (!isNaN(v)) parsedSignals.push(v);
                }
              }
            }
          });

          if (parsedSignals.length > 500) {
            const dspResults = performPeakDetection(parsedSignals);
            const rhtm = dspResults.hrv > 80 ? "AFib" : "SR";
            const reportNotes = `Automatisches DSP-Signal-Processing:\n- Mittlere Frequenz: ${dspResults.avgHR} BPM\n- RMSSD (HRV): ${dspResults.hrv} ms\n- Erkannte Kammerkomplexe (QRS): ${dspResults.peaks.length}`;

            onProcessedRealFile(
              `Reales watchOS EKG (${file.name})`,
              dspResults.avgHR,
              dspResults.hrv,
              dspResults.peaks.length,
              rhtm,
              reportNotes,
              parsedSignals
            );

            setParserStatus("Erfolgreich");
            setParserAlertColor("bg-emerald-50 border-emerald-200 text-emerald-800");
            setParserLog(
              `Reale Puls-Spur erfolgreich analysiert.\nQRS-Peaks: ${dspResults.peaks.length}\nEmpfohlene HF: ${dspResults.avgHR} BPM\nKombinierte Varianz (RMSSD): ${dspResults.hrv} ms.`
            );
          } else {
            throw new Error("Zu kleine Datei.");
          }
        } catch (err) {
          setParserStatus("Fehler");
          setParserAlertColor("bg-rose-50 border-rose-200 text-rose-800");
          setParserLog("Formatierungsfehler. CSV muss mind. 500 rohe numerische Spannungssignale enthalten.");
        }
      };
      reader.readAsText(file);
    } else if (file.type === "application/pdf") {
      // PDF processing template using PDF.js
      setParserLog("PDF-Parsing gestartet. Analysiere Text-Metadaten via Canvas TextContent...");
      try {
        const arrayBuffer = await file.arrayBuffer();
        if ((window as any).pdfjsLib) {
          const pdf = await (window as any).pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          const page = await pdf.getPage(1);
          const textContent = await page.getTextContent();
          const textItems = textContent.items.map((item: any) => item.str);
          const fullText = textItems.join(" ");

          let decodedHR = 76;
          let decodedRhythm: "SR" | "AFib" = "SR";

          const hrMatch = fullText.match(/(?:Herzfrequenz:|Average Heart Rate:|Heart Rate:)\s*(\d+)/i) || fullText.match(/(\d+)\s*(?:BPM|S\/min)/i);
          if (hrMatch) decodedHR = parseInt(hrMatch[1]);

          if (fullText.toLowerCase().includes("atrial fibrillation") || fullText.toLowerCase().includes("vorhofflimmern")) {
            decodedRhythm = "AFib";
          }

          onProcessedRealFile(
            `Klinischer PDF-Import (${file.name})`,
            decodedHR,
            decodedRhythm === "AFib" ? 135 : 35,
            12,
            decodedRhythm,
            `Extrahiert aus PDF:\n- Dokumenten-Herzfrequenz: ${decodedHR} BPM\n- Diagnose: ${decodedRhythm === "AFib" ? "Vorhofflimmern" : "Sinusrhythmus"}`,
            []
          );

          setParserStatus("Erfolgreich");
          setParserAlertColor("bg-emerald-50 border-emerald-200 text-emerald-800");
          setParserLog(`PDF erfolgreich geladen! Herzergebnisse: ${decodedHR} BPM | Rhythmus: ${decodedRhythm}`);
        } else {
          throw new Error("PDF.js wurde im browser-context nicht vollständig geladen.");
        }
      } catch (err: any) {
        setParserStatus("Fehler");
        setParserAlertColor("bg-rose-50 border-rose-200 text-rose-800");
        setParserLog(`PDF Import fehlgeschlagen: ${err.message || err}`);
      }
    } else {
      setParserStatus("Inkompatibel");
      setParserAlertColor("bg-rose-50 border-rose-200 text-rose-800");
      setParserLog("Dateityp wird nicht unterstützt. Bitte laden Sie eine .csv oder .pdf Datei.");
    }
  };

  const drawGrid = (ctx: CanvasRenderingContext2D, w: number, h: number, majorColor: string, minorColor: string, majorSize: number, minorSize: number) => {
    ctx.save();
    ctx.lineWidth = 0.5;

    ctx.strokeStyle = minorColor;
    for (let x = 0; x < w; x += minorSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += minorSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.strokeStyle = majorColor;
    ctx.lineWidth = 0.8;
    for (let x = 0; x < w; x += majorSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += majorSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawTrace = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerY = height / 2;

    ctx.clearRect(0, 0, width, height);

    // Apply Themes
    if (visualTheme === "dark") {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, width, height);
      drawGrid(ctx, width, height, "rgba(239, 68, 68, 0.08)", "rgba(239, 68, 68, 0.02)", 25, 5);
    } else if (visualTheme === "classic") {
      ctx.fillStyle = "#fffafb";
      ctx.fillRect(0, 0, width, height);
      drawGrid(ctx, width, height, "rgba(239, 68, 68, 0.15)", "rgba(239, 68, 68, 0.05)", 25, 5);
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      drawGrid(ctx, width, height, "rgba(99, 102, 241, 0.06)", "rgba(99, 102, 241, 0.015)", 50, 10);
    }

    let tracePoints: { x: number; y: number }[] = [];
    const simulatedHR = activeSession.hr;
    const simulatedNoise = activeSession.noise;
    const simulatedRhythm = activeSession.rhythm;
    const durationCount = 30; // Seconds of data simulated
    const pointInterval = (60 / simulatedHR) * (width / durationCount);

    let nextRIdx = 80;
    let lastRIdx = 0;

    const hasRawSignals = rawSignalDatabase && rawSignalDatabase.length > 500 && activeSession.id.startsWith("csv_");

    for (let x = 0; x < width; x++) {
      let y = centerY;

      if (hasRawSignals) {
        const dataIndex = Math.floor((x / width) * rawSignalDatabase.length);
        y = centerY - rawSignalDatabase[dataIndex] * 120;
      } else {
        let offset = x - nextRIdx;
        if (offset === 0) {
          lastRIdx = nextRIdx;
          let nextInterval = pointInterval;
          if (simulatedRhythm === "AFib") {
            nextInterval = pointInterval * (0.6 + Math.random() * 0.8);
          }
          nextRIdx = lastRIdx + nextInterval;
        }

        let pulseOffset = x - lastRIdx;
        let nextPulseOffset = x - nextRIdx;
        let activeOffset = Math.abs(pulseOffset) < Math.abs(nextPulseOffset) ? pulseOffset : nextPulseOffset;

        const amplitudeScalingRatio = 24;

        if (activeOffset > -8 && activeOffset < 15) {
          if (activeOffset === -7) y += 0.1 * amplitudeScalingRatio;
          else if (activeOffset === -4) y += 0.25 * amplitudeScalingRatio;
          else if (activeOffset === 0) {
            y -= 1.8 * amplitudeScalingRatio; // QRS Peak R
          } else if (activeOffset === 3) y += 0.45 * amplitudeScalingRatio;
          else if (activeOffset === 10) y -= 0.15 * amplitudeScalingRatio;
        } else {
          // Normal P-Wave and T-Wave
          if (simulatedRhythm !== "AFib" && simulatedNoise < 60) {
            let pStart = -pointInterval * 0.18;
            if (activeOffset > pStart - 10 && activeOffset < pStart + 10) {
              let pOffset = activeOffset - pStart;
              y -= Math.sin(((pOffset + 10) * Math.PI) / 20) * 0.22 * amplitudeScalingRatio;
            }
          } else if (simulatedRhythm === "AFib") {
            // F-Waves fibrillation
            y += Math.sin(x * 0.4) * 0.05 * amplitudeScalingRatio;
          }

          let tStart = pointInterval * 0.35;
          if (activeOffset > tStart - 20 && activeOffset < tStart + 20) {
            let tOffset = activeOffset - tStart;
            y -= Math.sin(((tOffset + 20) * Math.PI) / 40) * 0.38 * amplitudeScalingRatio;
          }
        }

        if (simulatedNoise > 0) {
          y += (Math.random() - 0.5) * (simulatedNoise / 100) * 22;
          y += Math.sin(x * 0.008) * (simulatedNoise / 100) * 45; // baseline wander
        }
      }

      tracePoints.push({ x, y });
    }

    // Semi-Transparent Pulse glow area
    if (visualTheme !== "classic") {
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      tracePoints.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(width, centerY);
      ctx.closePath();

      let areaGrad = ctx.createLinearGradient(0, centerY - 60, 0, centerY + 60);
      if (visualTheme === "dark") {
        areaGrad.addColorStop(0, "rgba(52, 199, 89, 0.1)");
        areaGrad.addColorStop(1, "rgba(52, 199, 89, 0.0)");
      } else {
        areaGrad.addColorStop(0, "rgba(79, 70, 229, 0.06)");
        areaGrad.addColorStop(1, "rgba(99, 102, 241, 0.0)");
      }
      ctx.fillStyle = areaGrad;
      ctx.fill();
    }

    // Actual path drawing
    ctx.beginPath();
    ctx.moveTo(tracePoints[0].x, tracePoints[0].y);
    tracePoints.forEach((p) => ctx.lineTo(p.x, p.y));

    if (visualTheme === "dark") {
      ctx.strokeStyle = "#22c55e"; // neon green watchOS style
      ctx.lineWidth = 2.4;
      ctx.shadowColor = "rgba(34, 197, 94, 0.5)";
      ctx.shadowBlur = 8;
    } else if (visualTheme === "classic") {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.8;
      ctx.shadowBlur = 0;
    } else {
      let gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, "#4f46e5");
      gradient.addColorStop(0.5, "#6366f1");
      gradient.addColorStop(1, "#3b82f6");
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = "rgba(99, 102, 241, 0.3)";
      ctx.shadowBlur = 6;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw calipers if activated
    if (isCaliperActive) {
      const caliperColor = visualTheme === "dark" ? "#f97316" : "#4f46e5";
      caliperLines.forEach((line) => {
        ctx.beginPath();
        ctx.strokeStyle = caliperColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.moveTo(line.x, 0);
        ctx.lineTo(line.x, height);
        ctx.stroke();

        ctx.fillStyle = caliperColor;
        ctx.beginPath();
        ctx.arc(line.x, 30, 8, 0, Math.PI * 2);
        ctx.arc(line.x, height - 30, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(line.label, line.x, 33);
      });
      ctx.setLineDash([]);

      const diffX = Math.abs(caliperLines[0].x - caliperLines[1].x);
      const midpoint = (caliperLines[0].x + caliperLines[1].x) / 2;
      const ms = Math.round((diffX / zoomFactor) * 12.5);

      ctx.beginPath();
      ctx.strokeStyle = caliperColor;
      ctx.lineWidth = 2;
      ctx.moveTo(caliperLines[0].x, 60);
      ctx.lineTo(caliperLines[1].x, 60);
      ctx.stroke();

      ctx.fillStyle = visualTheme === "dark" ? "rgba(249, 115, 22, 0.95)" : "rgba(79, 70, 229, 0.95)";
      ctx.beginPath();
      ctx.roundRect(midpoint - 65, 75, 130, 36, 6);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Intervall: ${ms} ms`, midpoint, 90);
      ctx.fillText(`Frequenz: ${Math.round(60000 / ms)} BPM`, midpoint, 104);
    }
  };

  const handleCaliperMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isCaliperActive || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) * (canvas.width / rect.width);

    let matchedIdx = -1;
    caliperLines.forEach((line, index) => {
      if (Math.abs(line.x - clickX) < 40) {
        matchedIdx = index;
      }
    });

    if (matchedIdx !== -1) {
      setDraggingCaliperIdx(matchedIdx);
    }
  };

  const handleCaliperMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isCaliperActive || draggingCaliperIdx === -1 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) * (canvas.width / rect.width);

    const updated = [...caliperLines];
    updated[draggingCaliperIdx].x = Math.max(0, Math.min(canvas.width, clickX));
    setCaliperLines(updated);
  };

  return (
    <div className="tab-content space-y-6 no-print">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column sidebar parameters */}
        <div className="lg:col-span-4 space-y-5">
          {/* Signal Picker */}
          <div className="liquid-glass rounded-3xl p-6 space-y-4 shadow-3xs border border-white/40">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 font-display">
              <Upload className="w-5 h-5 text-indigo-600" />
              Realer Dateiupload
            </h3>
            <div
              className="border-2 border-dashed border-indigo-100 rounded-2xl p-5 text-center bg-white/40 hover:bg-white hover:border-indigo-400 transition cursor-pointer"
              onClick={() => filePickerRef.current?.click()}
            >
              <Activity className="w-8 h-8 mx-auto text-indigo-500 mb-2 animate-pulse" />
              <p className="text-xs font-bold text-slate-700">watchOS PDF / Roh-CSV laden</p>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                Echtes Signal-Processing mittels Peak-Detection oder PDF-Metadaten-Auslese
              </p>
            </div>
            <input
              type="file"
              ref={filePickerRef}
              accept="application/pdf, text/csv"
              className="hidden"
              onChange={handleFileUpload}
            />

            <div className={`p-3 rounded-xl border text-[11px] font-mono leading-relaxed ${parserAlertColor}`}>
              <div className="flex justify-between font-bold border-b pb-1 mb-1">
                <span>Status:</span>
                <span>{parserStatus}</span>
              </div>
              <p className="whitespace-pre-wrap">{parserLog}</p>
            </div>
          </div>

          {/* Active Sessions Queue */}
          <div className="liquid-glass rounded-3xl p-6 space-y-3 shadow-3xs">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Verlauf Signal-Aufzeichnungen</h3>
            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
              {sessions.map((s) => {
                const isActive = s.id === currentSessionId;
                const rhythmColor = s.rhythm === "AFib" ? "bg-rose-500 animate-pulse" : s.rhythm === "Noise" ? "bg-amber-400" : "bg-emerald-500";
                return (
                  <div
                    key={s.id}
                    onClick={() => onSelectSession(s.id)}
                    className={`p-3 rounded-xl flex justify-between items-center cursor-pointer transition ${
                      isActive ? "bg-white shadow-xs border border-slate-200" : "hover:bg-white/40 text-slate-600"
                    }`}
                  >
                    <div className="truncate max-w-[70%]">
                      <p className="text-xs font-bold text-slate-800 truncate">{s.name}</p>
                      <p className="text-[9px] text-slate-400">{s.date}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${rhythmColor}`}></span>
                      <span className="text-[10px] font-mono font-bold uppercase">{s.rhythm}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Simulated variables */}
          <div className="liquid-glass rounded-3xl p-6 space-y-4 shadow-3xs">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Sliders className="w-4 h-4 text-indigo-500" />
              EKG-Parameter-Simulator
            </h3>
            <div className="space-y-4 text-xs font-semibold">
              <div className="space-y-2">
                <div className="flex justify-between text-slate-500">
                  <span>Herzfrequenz (BPM):</span>
                  <span className="font-mono font-black text-rose-500">{activeSession.hr} bpm</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="160"
                  className="w-full accent-indigo-600 cursor-ew-resize"
                  value={activeSession.hr}
                  onChange={(e) => onUpdateSessionParams(parseInt(e.target.value), activeSession.noise, activeSession.rhythm)}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-slate-500">
                  <span>Störungen / Myoraustauschen:</span>
                  <span className="font-mono font-black text-amber-500">{activeSession.noise}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  className="w-full accent-indigo-600 cursor-ew-resize"
                  value={activeSession.noise}
                  onChange={(e) => onUpdateSessionParams(activeSession.hr, parseInt(e.target.value), activeSession.rhythm)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-slate-500 block">Klinisches Rhythmusmuster:</label>
                <select
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 shadow-3xs focus:outline-none"
                  value={activeSession.rhythm}
                  onChange={(e) => onUpdateSessionParams(activeSession.hr, activeSession.noise, e.target.value as any)}
                >
                  <option value="SR">Sinusrhythmus (Normal)</option>
                  <option value="AFib">Vorhofflimmern (Arrhythmie)</option>
                  <option value="Brady">Bradykardie (&lt;50 bpm)</option>
                  <option value="Tachy">Sinustachykardie (&gt;100 bpm)</option>
                  <option value="Noise">Starkes Signalstören / Fehlerhaft</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Interactive Oscilloscope canvas */}
        <div className="lg:col-span-8 space-y-4">
          <div className="liquid-glass rounded-3xl p-6 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 font-display">Ableitung I (Lead I)</h2>
                <p className="text-xs text-slate-400 font-medium font-mono">{activeSession.name} ({activeSession.date})</p>
              </div>

              <div className="flex flex-wrap gap-2 items-center text-xs">
                {/* Visual themes selections */}
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 font-bold">
                  <button
                    onClick={() => onThemeChange("modern")}
                    className={`px-3 py-1 rounded-lg transition ${
                      visualTheme === "modern" ? "bg-white text-indigo-600 shadow-3xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Apple Grid
                  </button>
                  <button
                    onClick={() => onThemeChange("classic")}
                    className={`px-3 py-1 rounded-lg transition ${
                      visualTheme === "classic" ? "bg-white text-rose-600 shadow-3xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Millimeter
                  </button>
                  <button
                    onClick={() => onThemeChange("dark")}
                    className={`px-3 py-1 rounded-lg transition ${
                      visualTheme === "dark" ? "bg-white text-emerald-600 shadow-3xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    watchOS Dark
                  </button>
                </div>

                {/* Horizonal Zoom Factor slider */}
                <div className="flex items-center gap-2 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
                  <span className="font-bold text-slate-500">Zoom:</span>
                  <input
                    type="range"
                    min="1"
                    max="4"
                    step="0.5"
                    className="w-16 accent-indigo-600"
                    value={zoomFactor}
                    onChange={(e) => onZoomChange(parseFloat(e.target.value))}
                  />
                  <span className="font-mono font-bold text-slate-700 w-8">{zoomFactor.toFixed(1)}x</span>
                </div>

                {/* Calipers calibration engine */}
                <button
                  onClick={onToggleCaliper}
                  className={`px-3 py-1.5 border rounded-xl font-bold flex items-center gap-1.5 transition ${
                    isCaliperActive
                      ? "bg-indigo-600 border-indigo-700 text-white shadow-xs"
                      : "bg-indigo-50/50 border-indigo-100 text-indigo-700 hover:bg-indigo-100"
                  }`}
                >
                  <Compass className={`w-4 h-4 ${isCaliperActive ? "animate-spin" : ""}`} />
                  Caliper Messschieber
                </button>
              </div>
            </div>

            {/* Scrolling Viewport */}
            <div
              ref={containerRef}
              className={`relative w-full overflow-x-auto border rounded-2xl shadow-inner transition-colors duration-300 ${
                visualTheme === "dark" ? "bg-black border-zinc-900" : "bg-white border-slate-200/95"
              }`}
            >
              <div
                className="h-[320px] relative transition-all duration-300"
                style={{ width: `${2400 * zoomFactor}px` }}
              >
                <canvas
                  ref={canvasRef}
                  width={2400 * zoomFactor}
                  height={320}
                  className="absolute top-0 left-0 h-full cursor-crosshair touch-none"
                  onMouseDown={handleCaliperMouseDown}
                  onMouseMove={handleCaliperMouseMove}
                  onMouseUp={() => setDraggingCaliperIdx(-1)}
                />
              </div>
            </div>

            <div className="flex justify-between items-center text-[11px] text-slate-400 font-semibold font-mono">
              <span>Papier-Kalibrierung: 10 mm/mV (Standard)</span>
              <span>Registriervorschub: 25 mm/s (bei 1.0x Zoom)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
