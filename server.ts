import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Shared variables
  let aiClient: GoogleGenAI | null = null;

  // Lazy Initialization of Gemini SDK to prevent crashes on startup if key is missing
  function getGeminiClient(): GoogleGenAI | null {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
        try {
          aiClient = new GoogleGenAI({
            apiKey: apiKey,
            httpOptions: {
              headers: {
                "User-Agent": "aistudio-build",
              },
            },
          });
        } catch (err) {
          console.error("Failed to initialize GoogleGenAI:", err);
        }
      }
    }
    return aiClient;
  }

  // API endpoint for Diagnosis and Forum/Medical Guideline Search Grounding
  app.post("/api/diagnose", async (req: Request, res: Response) => {
    const {
      patientName,
      age,
      weight,
      height,
      gfr,
      gender,
      allergies,
      symptomPrimary,
      symptomDuration,
      findings, // array of strings (the checked checkboxes)
      vasScore,
      specialty,
      consults, // array of strings
    } = req.body;

    const findingsText = findings && findings.length > 0 ? findings.join(", ") : "Keine spezifischen klinischen Befunde ausgewählt";
    const consultsText = consults && consults.length > 0 ? consults.join(", ") : "Keine";

    // Fallback: Clinical Local High-Fidelity Database for safe deployment if API key is missing
    const getLocalHighFidelityReponse = () => {
      // Basic rule-based matches
      const diagnosesMatchList = [];

      if (specialty === "Unfallchirurgie" || findings?.includes("findingWrist")) {
        diagnosesMatchList.push({
          id: "uc_radius_local",
          name: "Distale Radiusfraktur",
          matchPercentage: findings?.includes("findingWrist") ? 95 : 65,
          rationale: "Klassisches unfallchirurgisches Trauma durch einen Sturz auf die ausgestreckte Hand. Typischer weise mit druckschmerzhaftem Handgelenk (Colles- oder Smith-Bruch-Verdacht).",
          evidence: "DGU S2e-Leitlinie 'Distale Radiusfraktur'. Empfiehlt Röntgen in 2 Ebenen.",
          specialty: "Unfallchirurgie",
          recommendedMedications: [
            { name: "Ibuprofen", dose: weight > 60 ? "600mg" : "400mg", frequency: "1-0-1-0 p.o.", warning: gfr < 30 ? "⚠️ Kontraindiziert bei schwerer Niereninsuffizienz (eGFR < 30 ml/min)!" : undefined },
            { name: "Metamizol-Natrium", dose: "500mg", frequency: "1-1-1-1 p.o.", warning: "Zur Ergänzung / krampflindernd" }
          ]
        });
      }

      if (specialty === "Unfallchirurgie" || findings?.includes("findingShoulder")) {
        diagnosesMatchList.push({
          id: "uc_clavicula_local",
          name: "Klavikulafraktur (Mitteldrittel)",
          matchPercentage: findings?.includes("findingShoulder") ? 90 : 50,
          rationale: "Verdacht auf Schlüsselbeinbruch durch direkte Krafteinwirkung auf das laterale Schultergelenk mit schmerzhaft eingeschränkter Elevation.",
          evidence: "AO Foundation Schlüsselbein-Traumabehandlung. Konservative vs. operative Abwägung.",
          specialty: "Unfallchirurgie",
          recommendedMedications: [
            { name: "Ibuprofen", dose: "400mg", frequency: "1-0-1-0 p.o.", warning: gfr < 60 ? "⚠️ relative Nieren-Vorsicht geboten" : undefined },
            { name: "Metamizol-Natrium", dose: "5000mg", frequency: "1-1-1-1 p.o." }
          ]
        });
      }

      if (specialty === "Kardiologie" || findings?.includes("findingPalpitations")) {
        diagnosesMatchList.push({
          id: "card_afib_local",
          name: "Vorhofflimmern (VHF / AFib)",
          matchPercentage: findings?.includes("findingPalpitations") ? 92 : 60,
          rationale: "Unregelmäßige Herzschlagfolge und subjektive Herzstolperer (Palpitationen) deuten stark auf Vorhofflimmern mit absoluter Arrhythmie hin.",
          evidence: "2020 ESC guidelines for Atrial Fibrillation. Absolute Indikation zur oralen Antikoagulation nach CHADS2-VASc risk score.",
          specialty: "Kardiologie",
          recommendedMedications: [
            { name: "Enoxaparin (LMWH)", dose: gfr < 30 ? "40mg (um 50% reduziert)" : "80mg", frequency: "1-0-1-0 s.c.", warning: gfr < 30 ? "⚠️ GFR < 30: Niedermolekulares Heparin muss halbiert oder monitoriert werden." : undefined },
            { name: "Metoprololsuccinat", dose: "47.5mg", frequency: "1-0-0-0 p.o.", warning: "Zur Frequenzkontrolle indiziert" }
          ]
        });
      }

      if (specialty === "Kardiologie" || findings?.includes("findingChestPain")) {
        diagnosesMatchList.push({
          id: "card_acs_local",
          name: "Akutes Koronarsyndrom (ACS)",
          matchPercentage: findings?.includes("findingChestPain") ? 95 : 55,
          rationale: "Retrosternaler Druckschmerz, thorakale Enge oder atemabhängige Angina pectoris verlangen sofortigen kardiologischen bzw. notärztlichen Ausschluss (Herzenzyme, STEMI/NSTEMI EKG-Rhythmen).",
          evidence: "2023 ESC Guidelines for the management of Acute Coronary Syndromes. Notfall-Monomedikation empfohlen.",
          specialty: "Kardiologie",
          recommendedMedications: [
            { name: "Aspirin (ASS) Akut", dose: "500mg (einmalig zerkauen)", frequency: "Einmalig p.o.", warning: "Sofortige thrombozytenaggregationshemmende Beladungsdosis." },
            { name: "Enoxaparin (LMWH)", dose: "60mg", frequency: "Einmalig s.c." }
          ]
        });
      }

      if (findings?.includes("findingLeg") || specialty === "InnereMedizin") {
        diagnosesMatchList.push({
          id: "im_tvt_local",
          name: "Tiefe Beinvenenthrombose (TVT)",
          matchPercentage: findings?.includes("findingLeg") ? 88 : 40,
          rationale: "Einseitige schmerzhafte Beinschwellung mit verstärktem Wadendruckschmerz und Überwärmung. Erfordert dringende Sonographie und D-Dimer Testung.",
          evidence: "Leitlinie Diagnostik und Therapie der Venenthrombose. Wells-Score und Kompressionssonographie anwenden.",
          specialty: "Innere Medizin",
          recommendedMedications: [
            { name: "Enoxaparin (LMWH)", dose: gfr < 30 ? "40mg" : "80mg", frequency: "1-0-1-0 s.c.", warning: gfr < 30 ? "⚠️ Dosis halbiert bei eGFR < 30." : undefined }
          ]
        });
      }

      if (findings?.includes("findingDyspnea") || findings?.includes("findingChestPain")) {
        diagnosesMatchList.push({
          id: "im_lae_local",
          name: "Lungenarterienembolie (LAE)",
          matchPercentage: findings?.includes("findingDyspnea") ? 85 : 45,
          rationale: "Akute Dyspnoe und Tachypnoe, oft in Kombination mit rechtsseitiger Herzbelastung oder vorangegangener Beinschwellung.",
          evidence: "2019 ESC/ERS guidelines for Acute Pulmonary Embolism. Wells-Score und CT-Pulmonalisangiographie durchführen.",
          specialty: "Innere Medizin",
          recommendedMedications: [
            { name: "Enoxaparin-Natrium (LMWH)", dose: gfr < 30 ? "40mg" : "80mg", frequency: "1-0-1-0 s.c." }
          ]
        });
      }

      if (findings?.includes("findingAcuteAbdomen") || specialty === "Viszeralchirurgie") {
        diagnosesMatchList.push({
          id: "vc_appendix_local",
          name: "Akute Appendizitis",
          matchPercentage: findings?.includes("findingAcuteAbdomen") ? 90 : 45,
          rationale: "Unterbauchschmerz rechts, ausgeprägte Abwehrspannung im rechten Unterbauch (akutes Abdomen) und Loslassschmerz. Alarmierend für Blinddarmentzündung.",
          evidence: "S3-Leitlinie Appendizitis. Operative Vorstellung zur Appendektomie empfohlen.",
          specialty: "Viszeralchirurgie",
          recommendedMedications: [
            { name: "Metamizol-Natrium", dose: "500mg", frequency: "1-1-1-1 p.o.", warning: "Krampfstillende Analgesie." }
          ]
        });
      }

      if (findings?.includes("findingAbdomenCyclic") || specialty === "Gynäkologie") {
        diagnosesMatchList.push({
          id: "gyn_endo_local",
          name: "Endometriose (S2k-Klassifiziert)",
          matchPercentage: findings?.includes("findingAbdomenCyclic") ? 92 : 50,
          rationale: "Zyklusabhängiger heftiger Unterbauchschmerz (Dysmenorrhoe). Chronische Belastung im Vaginaltrakt.",
          evidence: "S2k-Leitlinie Diagnostik und Therapie der Endometriose. Kontinuierliche Hormontherapie und NSAR bei Schmerzspitzen.",
          specialty: "Gynäkologie",
          recommendedMedications: [
            { name: "Dienogest", dose: "2mg", frequency: "1-0-0-0 p.o.", warning: "Kontinuierliche Gestagentherapie" },
            { name: "Ibuprofen", dose: "400mg", frequency: "1-0-1-0 p.o.", warning: "Bedarfsanalgesie nach dem Essen" }
          ]
        });
      }

      if (findings?.includes("findingUrinary") || specialty === "Urologie") {
        diagnosesMatchList.push({
          id: "uro_stone_local",
          name: "Nephrolithiasis (Harnleiterkolik)",
          matchPercentage: findings?.includes("findingUrinary") ? 94 : 50,
          rationale: "Kolikartige Flankenschmerzen, ausstrahlend in die Leistengegend, oft begleitet von schmerzhafter Hämaturie.",
          evidence: "S2k-Leitlinie zur Urolithiasis. Ultraschall und CT-Urogramm zur Lokalisation.",
          specialty: "Urologie",
          recommendedMedications: [
            { name: "Metamizol-Natrium", dose: "500mg", frequency: "1-1-1-1 p.o.", warning: "Klassisches spasmolytisches Analgetikum." }
          ]
        });
      }

      if (findings?.includes("findingSkin") || specialty === "Dermatologie") {
        diagnosesMatchList.push({
          id: "derm_zoster_local",
          name: "Herpes Zoster (Gürtelrose)",
          matchPercentage: findings?.includes("findingSkin") ? 91 : 40,
          rationale: "Segmentaler, stechender Hautauswurf mit entzündlichen Bläschen entlang eines Dermatoms (Gürtelrose). Schmerztherapie und frühe Virustatikumgabe.",
          evidence: "S2k-Leitlinie Herpes Zoster. Virustatikum-Therapie idealerweise innerhalb von 72 Stunden starten.",
          specialty: "Dermatologie",
          recommendedMedications: [
            { name: "Aciclovir", dose: "800mg", frequency: "1-1-1-1-1 p.o. (alle 4h)", warning: "5x täglich p.o. für 7 Tage" },
            { name: "Ibuprofen", dose: "400mg", frequency: "1-0-1-0 p.o." }
          ]
        });
      }

      // Add general placeholder if we have none
      if (diagnosesMatchList.length === 0) {
        diagnosesMatchList.push({
          id: "general_check_local",
          name: `Unspezifische ${specialty}-Beschwerden`,
          matchPercentage: 70,
          rationale: `Klinischer Verdacht auf Beschwerden im Bereich ${specialty} ohne eindeutige Akutzeichen im EKG. Symptomatische Überwachung indiziert.`,
          evidence: "Klinische Sorgfaltspflicht zur Abklärung. Verlaufsbeobachtung oder fachärztliches Konsil.",
          specialty: specialty || "Innere Medizin",
          recommendedMedications: [
            { name: "Metamizol-Natrium", dose: "500mg", frequency: "1-1-1-1 p.o. bei Bedarf" }
          ]
        });
      }

      // Sort by match percentage
      diagnosesMatchList.sort((a, b) => b.matchPercentage - a.matchPercentage);

      return {
        diagnoses: diagnosesMatchList,
        summary: `Evidenzbasierte lokale Erstanalyse für Patient ${patientName} (${gender}, ${age} Jahre). Aufgrund der angegebenen Symptome: "${symptomPrimary || 'keine'}" und Befunde: "${findingsText}" wird hier ein klinisches Ranking ausgegeben.`,
        groundingSources: [
          { title: "DocCheck Flexikon - Leitlinien-Archiv", uri: "https://flexikon.doccheck.com" },
          { title: "Deutsche Gesellschaft für Unfallchirurgie (DGU)", uri: "https://www.dgu-online.de" },
          { title: "Deutsche Gesellschaft für Kardiologie (DGK) Leitlinien", uri: "https://dgk.org" },
          { title: "AWMF Leitlinienregister online", uri: "https://www.awmf.org" }
        ],
        isSimulated: true,
      };
    };

    const client = getGeminiClient();
    if (!client) {
      // Return beautiful simulated diagnostic ranking if no API key is available
      return res.json(getLocalHighFidelityReponse());
    }

    try {
      // Build an advanced prompt matching medical terms, doctor forums, and publications with search grounding
      const searchPrompt = `
Du bist ein erfahrener medizinischer Diagnostiker und Experte für Akutdiagnostik. Deine Aufgabe ist es, für Frau/Herrn Dr. Jill M. Hils ein professionelles Differentialdiagnosen-Ranking (Top 3) einschließlich evidenzbasierter Therapieteile und BMP (Bundesmedikationsplan) Empfehlungen zu erstellen.

Analysiere die folgenden Patientendaten und Symptome:
- Patientenname: ${patientName}
- Alter: ${age} Jahre
- Biologisches Geschlecht: ${gender}
- Körpergewicht: ${weight} kg
- Körpergröße: ${height} cm
- Nierenfunktion (eGFR): ${gfr} ml/min
- Allergien & Unverträglichkeiten: ${allergies}
- Primäres Symptom / Freitext-Anamnese: "${symptomPrimary || 'Kein Freitext eingegeben'}"
- Dauer des Symptoms: ${symptomDuration}
- Strukturierte Untersuchungsbefunde: ${findingsText}
- Schmerzintensität (VAS 1-10): ${vasScore} von 10
- Primäre klinische Fachdisziplin: ${specialty}
- Mit angeforderte Konsile: ${consultsText}

Nutze dein medizinisches Wissen, S3-Leitlinien der Fachgesellschaften (wie DGU, DGK, DGIM, AWMF) und Foren-Diskussionen (DocCheck, Mediziner-Foren, PubMed), um ein Ranking der Top 3 am besten passenden Differenzialdiagnosen zu erstellen.
Stelle sicher, dass du die Medikamentendosis für die eGFR (${gfr} ml/min) anpasst.
Beachte:
- Wenn eGFR < 30 ml/min ist, sind NSAR (wie Ibuprofen) kontraindiziert und Enoxaparin (Heparin) muss halbiert werden!
- Wenn der Patient >= 75 Jahre alt ist und NSAR erhält, ist eine Magenprotektion (wie Pantoprazol 20mg) zwingend indiziert.

Gib die Antwort im validen JSON-Format zurück, das EXAKT dem folgendem Schema entspricht:
{
  "diagnoses": [
    {
      "id": "eindeutige_id_1",
      "name": "Name der Diagnose",
      "matchPercentage": 95, // Integer zwischen 0 und 100
      "rationale": "Präzise klinische Begründung, warum diese Diagnose anhand der Symptome des Patienten vermutet wird.",
      "evidence": "Evidenzbasis (z.B. S3-Leitlinie 'Name' oder wissenschaftlicher Fachartikel).",
      "specialty": "Zugehörige Fachdisziplin",
      "recommendedMedications": [
        {
          "name": "Wirkstoffname (z.B. Ibuprofen)",
          "dose": "Genaue Einzeldosis (z.B. 400mg), gewichts- und GFR-adjustiert!",
          "frequency": "Einnahmefrequenz (z.B. 1-0-1-0 oder 1-1-1-1)",
          "warning": "Optionaler wichtiger Warnhinweis bezüglich Alter, GFR oder Nebenwirkungen."
        }
      ]
    }
  ],
  "summary": "Zusammenfassende ärztliche Bewertung der Situation der Symptomatik und Handlungsempfehlung in 2-3 prägnanten Sätzen.",
  "groundingSources": [
    {
      "title": "Titel der Literaturquelle oder Richtlinie",
      "uri": "URL zur Quelle, z.B. zu PubMed, AWMF oder DocCheck"
    }
  ]
}

Antworte ausnahmslos in deutscher Sprache. Führe echte Suchen in medizinischen Leitlinien, PubMed und klinischer Literatur durch, um die genauesten Diagnosen zu sichern.
      `;

      // Call Gemini 3.5-flash with Google Search Grounding to extract web information
      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: searchPrompt,
        config: {
          systemInstruction: "Du bist eine erstklassige medizinische KI zur Unterstützung von Ärzten in der Notaufnahme und Primärversorgung. Du lieferst präzise Differentialdiagnosen, basierend auf realen echten Leitlinien (S3, ESC, DGU) und Fachdaten aus dem Internet. Antwortet im strukturierten JSON.",
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnoses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    matchPercentage: { type: Type.INTEGER },
                    rationale: { type: Type.STRING },
                    evidence: { type: Type.STRING },
                    specialty: { type: Type.STRING },
                    recommendedMedications: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          dose: { type: Type.STRING },
                          frequency: { type: Type.STRING },
                          warning: { type: Type.STRING },
                        },
                        required: ["name", "dose", "frequency"],
                      },
                    },
                  },
                  required: ["id", "name", "matchPercentage", "rationale", "evidence", "specialty", "recommendedMedications"],
                },
              },
              summary: { type: Type.STRING },
              groundingSources: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    uri: { type: Type.STRING },
                  },
                  required: ["title", "uri"],
                },
              },
            },
            required: ["diagnoses", "summary"],
          },
        },
      });

      const textOutput = response.text;
      if (!textOutput) {
        throw new Error("Empty text answer from Gemini");
      }

      const parsedJSON = JSON.parse(textOutput.trim());

      // Extract real web-grounding chunks to enrich grounding sources
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const enrichedSources: { title: string; uri: string }[] = parsedJSON.groundingSources || [];

      if (groundingChunks && Array.isArray(groundingChunks)) {
        groundingChunks.forEach((chunk: any) => {
          if (chunk.web && chunk.web.uri) {
            // Avoid duplicates
            if (!enrichedSources.some((src) => src.uri === chunk.web.uri)) {
              enrichedSources.push({
                title: chunk.web.title || "Informationen der Websuche",
                uri: chunk.web.uri,
              });
            }
          }
        });
      }

      parsedJSON.groundingSources = enrichedSources.slice(0, 6);

      res.json(parsedJSON);
    } catch (err) {
      console.error("Gemini API Error during Diagnosis generation:", err);
      // Fallback on local logic
      res.json(getLocalHighFidelityReponse());
    }
  });

  // Serve static UI assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[clinical server] server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("[critical server error] failed to boot up clinical server:", err);
});
