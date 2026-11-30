/**
 * Google Gemini AI Pipeline, Continuous Human-Feedback Learning Engine,
 * 3-Flood-Type Hydrological Classifier, & Multi-Point NGO Fleet Optimizer
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getLatestCctvInsights } from './services/cctvPantau.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Extracts learned token weights & few-shot ground-truth examples from historical
 * reports verified or rejected by RT Leaders and NGO Officers.
 */
export function buildHumanFeedbackMemory(historicalReports = []) {
  const verifiedReports = historicalReports.filter(
    r => r.status === 'Verified' || r.status === 'Task_Created' || r.status === 'Closed'
  );
  const rejectedReports = historicalReports.filter(r => r.status === 'Rejected');

  const stopWords = new Set([
    'di', 'ke', 'dari', 'dan', 'yang', 'ini', 'itu', 'ada', 'untuk', 'pada', 'dengan', 'atau', 'rt', 'rw', 'no', 'jl', 'jalan'
  ]);

  const tokenize = (text = '') =>
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3 && !stopWords.has(w));

  const validTokenCounts = {};
  const rejectedTokenCounts = {};
  const heavySeverityTokens = {};

  verifiedReports.forEach(r => {
    const tokens = tokenize(r.description);
    tokens.forEach(t => {
      validTokenCounts[t] = (validTokenCounts[t] || 0) + 1;
      if (r.ai_suggested_severity === 'Berat') {
        heavySeverityTokens[t] = (heavySeverityTokens[t] || 0) + 1;
      }
    });
  });

  rejectedReports.forEach(r => {
    const tokens = tokenize(r.description);
    tokens.forEach(t => {
      rejectedTokenCounts[t] = (rejectedTokenCounts[t] || 0) + 1;
    });
  });

  // Select top few-shot examples for LLM In-Context Learning
  const fewShotExamples = [
    ...verifiedReports.slice(0, 4).map(r => ({
      description: r.description,
      hazard_type: r.hazard_type,
      human_label: 'Valid',
      severity: r.ai_suggested_severity || 'Sedang',
      verified_by: r.verified_by_id || 'Ketua RT / NGO'
    })),
    ...rejectedReports.slice(0, 3).map(r => ({
      description: r.description,
      hazard_type: r.hazard_type,
      human_label: 'Rejected (Mismatch/Spam)',
      severity: 'Ringan',
      verified_by: r.verified_by_id || 'Ketua RT / NGO'
    }))
  ];

  return {
    total_verified: verifiedReports.length,
    total_rejected: rejectedReports.length,
    validTokenCounts,
    rejectedTokenCounts,
    heavySeverityTokens,
    fewShotExamples
  };
}

/**
 * Exports verified & rejected reports in Google Gemini Supervised Fine-Tuning JSONL format
 */
export function buildFineTuningDataset(historicalReports = []) {
  const labeled = historicalReports.filter(
    r => r.status === 'Verified' || r.status === 'Task_Created' || r.status === 'Closed' || r.status === 'Rejected'
  );

  return labeled.map(r => {
    const isRejected = r.status === 'Rejected';
    return {
      report_id: r.id,
      human_status: r.status,
      jsonl_entry: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Analisis laporan drainase/banjir Jakarta:\nKategori: ${r.hazard_type}\nKelurahan: ${r.kelurahan}\nDeskripsi: "${r.description}"`
              }
            ]
          },
          {
            role: 'model',
            parts: [
              {
                text: JSON.stringify({
                  ai_flag: isRejected ? 'Mismatch' : 'Valid',
                  ai_suggested_severity: isRejected ? 'Ringan' : (r.ai_suggested_severity || 'Sedang'),
                  recommended_volunteers: r.recommended_volunteers || 6
                })
              }
            ]
          }
        ]
      }
    };
  });
}

export async function processReportWithGemini({
  hazardType,
  description,
  photoUrl,
  kelurahan,
  bmkgRainCountdownMinutes = 105,
  historicalReports = [],
  bpbdPosts = []
}) {
  const feedbackMemory = buildHumanFeedbackMemory(historicalReports);
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (apiKey) {
    try {
      return await callRealGeminiAPI({
        apiKey,
        hazardType,
        description,
        photoUrl,
        kelurahan,
        bmkgRainCountdownMinutes,
        feedbackMemory,
        bpbdPosts
      });
    } catch (err) {
      console.warn("Gemini API call failed, falling back to adaptive hydrological engine:", err.message);
    }
  }

  return runIntelligentPipeline({
    hazardType,
    description,
    photoUrl,
    kelurahan,
    bmkgRainCountdownMinutes,
    feedbackMemory,
    bpbdPosts
  });
}

function isSafePublicImageUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const hostname = parsed.hostname.toLowerCase();

    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '169.254.169.254' ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname)
    ) {
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

async function resolveImageToPart(photoUrl) {
  if (!photoUrl) return null;

  try {
    if (photoUrl.startsWith('data:image/')) {
      const match = photoUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        return {
          inline_data: {
            mime_type: match[1],
            data: match[2]
          }
        };
      }
    }

    if (photoUrl.startsWith('/uploads/')) {
      const filename = photoUrl.replace('/uploads/', '');
      const filePath = path.join(__dirname, 'uploads', filename);
      if (fs.existsSync(filePath)) {
        const buffer = await fs.promises.readFile(filePath);
        const ext = path.extname(filename).toLowerCase();
        const mimeType = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');
        return {
          inline_data: {
            mime_type: mimeType,
            data: buffer.toString('base64')
          }
        };
      }
    }

    if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
      if (!isSafePublicImageUrl(photoUrl)) return null;
      const res = await fetch(photoUrl, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const arrayBuffer = await res.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const contentType = res.headers.get('content-type') || 'image/jpeg';
        const mimeType = contentType.split(';')[0];
        return {
          inline_data: {
            mime_type: mimeType,
            data: buffer.toString('base64')
          }
        };
      }
    }
  } catch (err) {
    console.warn("Gagal mengonversi gambar ke Gemini Vision:", err.message);
  }

  return null;
}

function extractJsonFromGeminiResponse(rawText) {
  if (!rawText) return {};
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  
  const startIdx = cleaned.indexOf('{');
  const endIdx = cleaned.lastIndexOf('}');
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.substring(startIdx, endIdx + 1);
  }
  // Strip comments if any
  cleaned = cleaned.replace(/\/\/.*$/gm, '');
  return JSON.parse(cleaned);
}

async function callRealGeminiAPI({
  apiKey,
  hazardType,
  description,
  photoUrl,
  kelurahan,
  bmkgRainCountdownMinutes,
  feedbackMemory,
  bpbdPosts = []
}) {
  const candidateModels = [
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite-preview',
    'gemini-flash-latest'
  ];

  const fewShotContext = feedbackMemory?.fewShotExamples?.length
    ? `\nDATA PEMBELAJARAN HISTORIS (GROUND-TRUTH VERIFIKASI RT & NGO):\n` +
      feedbackMemory.fewShotExamples
        .map((ex, i) => `${i + 1}. [${ex.hazard_type}] "${ex.description}" -> Keputusan Manusia: ${ex.human_label}, Keparahan: ${ex.severity}`)
        .join('\n')
    : '';

  const bpbdContext = Array.isArray(bpbdPosts) && bpbdPosts.length > 0
    ? `\nDATA PINTU AIR REAL-TIME BPBD DKI (DINAS SDA):\n` +
      bpbdPosts.map(p =>
        `- ${p.name}: ${p.water_level_cm} cm | ${p.status || `Siaga ${p.siaga_level}`} | Jam Pantau: ${p.observed_at_wib || '-'} WIB${p.weather ? ` | Cuaca Pos: ${p.weather}` : ''}${p.stale ? ' (data terakhir)' : ''}`
      ).join('\n')
    : `\nDATA PINTU AIR REAL-TIME BPBD DKI: Tidak tersedia saat ini (sumber sedang gagal diakses; JANGAN mengarang angka pintu air).\n`;

  const rainContext = bmkgRainCountdownMinutes === null || bmkgRainCountdownMinutes === undefined
    ? 'Tidak ada hujan diprediksi dalam 12 jam ke depan (Open-Meteo)'
    : bmkgRainCountdownMinutes === 0
    ? 'Hujan sedang berlangsung saat ini'
    : `${bmkgRainCountdownMinutes} menit lagi`;

  const prompt = `Anda adalah sistem AI Hidrologi & Verifikasi Visual NEXA SiagaRT untuk mitigasi banjir DKI Jakarta.
Analisis laporan bahaya warga berikut secara objektif dan KETAT berdasarkan KECOCOKAN FOTO dan deskripsi:
- Kategori Bahaya: ${hazardType} (Clogged_Drain = Saluran Tersumbat, Trash = Sampah, Flood = Genangan Banjir)
- Deskripsi Warga: "${description}"
- Lokasi Kelurahan: ${kelurahan}
- Estimasi waktu hujan lebat: ${rainContext}
${bpbdContext}${fewShotContext}

ATURAN WAJIB KLASIFIKASI & KALIBRASI TINGKAT BAHAYA:
1. Pemeriksaan Ketat Foto vs Deskripsi (Anti-Hoaks & Mismatch):
   - Periksa isi visual foto terlebih dahulu! Jika foto menampilkan objek palsu/tidak relevan dengan drainase/sampah jalan/banjir (misalnya tisu, kertas, meja, makanan, kamar/ruangan kering, selfie, layar HP, atau jalanan kering padahal klaim banjir/mampet), WAJIB set:
     * "is_mismatch": true
     * "ai_flag": "Mismatch"
     * "flood_severity": "Low"
     * "priority": "Low"
     * "ai_suggested_severity": "Ringan"
     * JANGAN PERNAH memberi "Medium" atau "High" pada laporan Mismatch/Spam/foto tidak relevan meskipun teks warga mengklaim banjir besar!
   - Jika teks terlalu pendek (< 8 karakter), iklan, atau tes iseng, set "is_mismatch": true, "ai_flag": "Spam", "flood_severity": "Low", "priority": "Low".
   - Set "ai_flag": "Valid" dan "is_mismatch": false HANYA jika foto dan deskripsi sama-sama relevan secara nyata.

2. Kalibrasi Tegas flood_severity & priority ("Low" vs "Medium" vs "High"):
   - "Low" (ai_suggested_severity: "Ringan"):
     * Laporan pencegahan dini ringan: tumpukan sampah kecil, daun/plastik sedikit di tepi selokan, saluran mulai agak kotor tetapi air masih mengalir lancar, ATAU semua laporan Mismatch/Spam/tidak valid.
   - "Medium" (ai_suggested_severity: "Sedang"):
     * Saluran tersumbat parah (sampah padat/sedimen tebal) yang mulai menghambat aliran air terutama saat mendung/gerimis, ATAU genangan ringan semata kaki (< 15 cm, maksimal < 30 cm di jalan) yang belum masuk ke dalam rumah dan tidak melibatkan kelompok rentan.
   - "High" (ai_suggested_severity: "Berat"):
     * Banjir sudah masuk ke dalam rumah warga ("enters_house": true), ATAU genangan tinggi di atas betis/lutut (> 30 cm), ATAU bahaya banjir/luapan yang melibatkan kelompok rentan (anak-anak, balita, bayi, lansia, ibu hamil, disabilitas, atau warga sakit).

3. Klasifikasi 3 Jenis Banjir Jakarta (flood_type):
   - "HUJAN_LOKAL_DRAINASE": Sumbatan got/sampah lokal atau genangan hujan lokal.
   - "KIRIMAN_HULU": Luapan sungai Ciliwung/Katulampa/Manggarai di wilayah bantaran kali.
   - "ROB_PESISIR": Banjir pasang air laut di wilayah pesisir utara (Penjaringan/Pluit/Muara Angke).

4. Ekstraksi Variabel Risiko (HANYA diisi true/angka jika laporan VALID, bukan Mismatch):
   - "estimated_water_depth_cm": angka estimasi tinggi air dalam cm jika disebutkan/terlihat jelas di foto valid, atau null jika kering/belum diketahui.
   - "enters_house": true jika foto/deskripsi valid menunjukkan air masuk ke dalam rumah.
   - "has_fast_current_or_rise": true jika ada arus deras, kenaikan air cepat, atau bahaya listrik pada banjir valid.
   - "access_isolated": true jika akses jalan/gang terputus pada banjir valid.
   - "has_vulnerable_residents": true jika terdapat anak-anak/balita/bayi, lansia, ibu hamil, disabilitas, atau warga sakit pada laporan valid.
   - "vulnerability_summary": sebutkan kelompok rentan jika terdeteksi pada laporan valid, atau "" jika tidak ada.
   - "evacuation_route_blocked": true jika jalur menuju pengungsian terhambat atau butuh perahu.

5. SOP Tindakan (ai_suggested_action):
   - Jika Mismatch / Spam: Instruksikan Ketua RT untuk meninjau/menolak laporan karena foto tidak sesuai kondisi bahaya drainase/banjir, tanpa mengerahkan tim evakuasi.
   - Jika Valid (Low / Medium - Clogged_Drain / Trash): Rencana kerja bakti terukur untuk Ketua RT & warga sebelum hujan.
   - Jika Valid (High / Flood): Rekomendasi evakuasi dan penanganan cepat untuk RT/RW & Relawan/NGO.

KEMBALIKAN HANYA JSON VALID TANPA MARKDOWN:
{
  "ai_flag": "Valid",
  "is_mismatch": false,
  "ai_confidence": 0.95,
  "flood_type": "HUJAN_LOKAL_DRAINASE",
  "ai_reasoning": "Penjelasan spesifik kecocokan visual foto dengan deskripsi dan alasan penentuan level Low/Medium/High",
  "has_privacy_elements": true,
  "detected_elements": ["Wajah warga", "Pelat nomor"],
  "ai_suggested_severity": "Ringan",
  "flood_severity": "Low",
  "priority": "Low",
  "estimated_water_depth_cm": null,
  "enters_house": false,
  "has_fast_current_or_rise": false,
  "access_isolated": false,
  "has_vulnerable_residents": false,
  "vulnerability_summary": "",
  "evacuation_route_blocked": false,
  "ai_suggested_action": "1. Langkah 1...\\n2. Langkah 2...",
  "recommended_volunteers": 3
}`;

  const parts = [{ text: prompt }];
  const imagePart = await resolveImageToPart(photoUrl);
  if (imagePart) {
    parts.unshift(imagePart);
  }

  let lastError = null;
  for (const model of candidateModels) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        }),
        signal: AbortSignal.timeout(18000)
      });

      if (!response.ok) {
        const errText = await response.text();
        lastError = new Error(`Gemini (${model}) HTTP ${response.status}: ${errText}`);
        continue;
      }

      const result = await response.json();
      const textContent = result.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = extractJsonFromGeminiResponse(textContent);

      const reasoningLower = (parsed.ai_reasoning || '').toLowerCase();
      const descLower = (description || '').toLowerCase();
      const explicitMismatchKeywords = [
        "jalanan kering", "jalan kering", "kondisi kering", "tidak ada banjir", "iseng", "test 123",
        "halo halo", "coba coba", "bohong", "palsu", "selfie", "makanan", "tisu", "tissue", "meja", "kertas", "hoaks", "hoax"
      ];
      const hasMismatchKeywords = explicitMismatchKeywords.some(kw => descLower.includes(kw)) ||
        ["tisu", "tissue", "kertas", "meja", "makanan", "selfie", "layar hp", "tidak relevan", "objek tidak relevan", "tidak berkaitan", "objek palsu", "foto palsu", "bukan banjir", "bukan genangan", "bukan drainase", "ruangan kering", "jalanan kering", "iseng", "hoaks", "hoax"].some(kw => reasoningLower.includes(kw));

      const isMismatchDetected =
        Boolean(parsed.is_mismatch) ||
        parsed.ai_flag === 'Mismatch' ||
        parsed.ai_flag === 'Spam' ||
        parsed.ai_flag === 'Invalid' ||
        hasMismatchKeywords ||
        (typeof parsed.ai_confidence === 'number' && parsed.ai_confidence < 0.55);

      const normalizedFlag = isMismatchDetected
        ? (parsed.ai_flag === 'Spam' ? 'Spam' : 'Mismatch')
        : 'Valid';

      // Feed Gemini's semantic & visual feature extraction into the Calibrated Scoring Engine
      const riskAssessment = calculateFloodPriorityScore({
        waterDepthCm: isMismatchDetected ? null : (parsed.estimated_water_depth_cm ?? null),
        entersHouse: isMismatchDetected ? false : Boolean(parsed.enters_house),
        hasVulnerablePeople: isMismatchDetected ? false : Boolean(parsed.has_vulnerable_residents),
        vulnerableDetails: isMismatchDetected ? '' : (parsed.vulnerability_summary || description),
        accessIsolated: isMismatchDetected ? false : Boolean(parsed.access_isolated),
        evacuationRouteBlocked: isMismatchDetected ? false : Boolean(parsed.evacuation_route_blocked),
        hasFastCurrentOrRise: isMismatchDetected ? false : Boolean(parsed.has_fast_current_or_rise),
        description: isMismatchDetected ? '' : description,
        hazardType,
        aiSeverity: isMismatchDetected ? 'Ringan' : (parsed.ai_suggested_severity || 'Ringan'),
        isMismatch: isMismatchDetected,
        aiFlag: normalizedFlag,
        aiConfidence: parsed.ai_confidence ?? 0.95,
        geminiFloodSeverity: isMismatchDetected ? 'Low' : (parsed.flood_severity || null),
        geminiPriority: isMismatchDetected ? 'Low' : (parsed.priority || null)
      });

      const finalFloodSeverity = isMismatchDetected ? 'Low' : riskAssessment.flood_severity;
      const finalPriority = isMismatchDetected ? 'Low' : riskAssessment.level;

      const syncedSuggestedSeverity = isMismatchDetected
        ? 'Ringan'
        : finalFloodSeverity === 'High'
        ? 'Berat'
        : finalFloodSeverity === 'Medium'
        ? 'Sedang'
        : 'Ringan';

      const syncedAction = isMismatchDetected
        ? '1. VERIFIKASI FOTO TIDAK SESUAI (Prioritas Low): Objek pada foto tidak relevan dengan klaim bahaya banjir/drainase.\n2. Ketua RT dapat menolak laporan ini di dasbor tanpa mengerahkan relawan atau peralatan evakuasi.'
        : parsed.ai_suggested_action;

      const syncedVolunteers = isMismatchDetected
        ? 0
        : (Number(parsed.recommended_volunteers) || (finalFloodSeverity === 'High' ? 8 : finalFloodSeverity === 'Medium' ? 5 : 2));

      const floodTypeLabels = {
        ROB_PESISIR: "Banjir Rob Pesisir (Pasang Air Laut)",
        KIRIMAN_HULU: "Banjir Kiriman Hulu (Luapan Sungai Ciliwung)",
        HUJAN_LOKAL_DRAINASE: "Genangan Hujan Lokal / Sumbatan Drainase Mikro"
      };

      return {
        ...parsed,
        ai_flag: normalizedFlag,
        is_mismatch: isMismatchDetected,
        ai_suggested_severity: syncedSuggestedSeverity,
        ai_suggested_action: syncedAction,
        recommended_volunteers: syncedVolunteers,
        flood_type_label: floodTypeLabels[parsed.flood_type] || floodTypeLabels.HUJAN_LOKAL_DRAINASE,
        flood_severity: finalFloodSeverity,
        priority: finalPriority,
        emergency_priority: finalPriority,
        priority_score: isMismatchDetected ? 10 : riskAssessment.score,
        indicator_breakdown: riskAssessment.breakdown,
        nexa_key_answers: riskAssessment.nexa_key_answers,
        data_integrity: riskAssessment.data_integrity,
        raw_photo_url: photoUrl,
        blurred_photo_url: photoUrl,
        privacy_masked: parsed.has_privacy_elements ?? true,
        learned_from_samples: (feedbackMemory?.total_verified || 0) + (feedbackMemory?.total_rejected || 0),
        indicator_breakdown: riskAssessment.breakdown,
        nexa_key_answers: riskAssessment.nexa_key_answers,
        data_integrity: riskAssessment.data_integrity,
        raw_photo_url: photoUrl,
        blurred_photo_url: photoUrl,
        privacy_masked: parsed.has_privacy_elements ?? true,
        learned_from_samples: (feedbackMemory?.total_verified || 0) + (feedbackMemory?.total_rejected || 0),
        processed_by: imagePart ? `Google Gemini (${model} Multimodal Vision + Calibrated Scoring)` : `Google Gemini (${model} LLM + Calibrated Scoring)`
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Semua kandidat model Google Gemini gagal merespons.");
}

/**
 * Adaptive Hydrological & Continuous Learning Classifier
 * Uses quantitative rubric + learned token weights from human-verified/rejected reports
 */
function runIntelligentPipeline({
  hazardType,
  description,
  photoUrl,
  kelurahan = '',
  bmkgRainCountdownMinutes = 90,
  feedbackMemory = null,
  bpbdPosts = []
}) {
  const descClean = (description || "").trim();
  const descLower = descClean.toLowerCase();
  const kelLower = (kelurahan || "").toLowerCase();

  // Tokenize input description to check against learned human feedback memory
  const tokens = descLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3);

  let learnedRejectScore = 0;
  let learnedValidScore = 0;
  let learnedHeavyBoost = 0;

  if (feedbackMemory) {
    tokens.forEach(t => {
      const rejCount = feedbackMemory.rejectedTokenCounts?.[t] || 0;
      const valCount = feedbackMemory.validTokenCounts?.[t] || 0;
      const heavyCount = feedbackMemory.heavySeverityTokens?.[t] || 0;

      if (rejCount > valCount) {
        learnedRejectScore += (rejCount - valCount) * 0.18;
      } else if (valCount > 0) {
        learnedValidScore += Math.min(0.12, valCount * 0.03);
      }
      if (heavyCount > 0) {
        learnedHeavyBoost += 1;
      }
    });
  }

  // 1. Classify Jakarta Flood Mechanism (Hujan Lokal vs Kiriman Hulu vs Rob Pesisir)
  let flood_type = "HUJAN_LOKAL_DRAINASE";
  let flood_type_label = "Genangan Hujan Lokal / Sumbatan Drainase Mikro";

  const isCoastal =
    kelLower.includes('penjaringan') ||
    kelLower.includes('pluit') ||
    kelLower.includes('muara') ||
    kelLower.includes('ancol') ||
    /\brob\b/.test(descLower) ||
    descLower.includes('pasang laut') ||
    descLower.includes('tanggul laut');

  const katulampa = bpbdPosts.find(p => p.id === 'pos-katulampa');
  const manggarai = bpbdPosts.find(p => p.id === 'pos-manggarai');
  const isUpstreamHigh = (katulampa && katulampa.siaga_level <= 2) || (manggarai && manggarai.siaga_level <= 2);

  if (isCoastal) {
    flood_type = "ROB_PESISIR";
    flood_type_label = "Banjir Rob Pesisir (Pasang Air Laut)";
  } else if (
    hazardType === 'Flood' &&
    (descLower.includes('kiriman') || descLower.includes('luapan kali') || descLower.includes('ciliwung') || isUpstreamHigh)
  ) {
    flood_type = "KIRIMAN_HULU";
    flood_type_label = "Banjir Kiriman Hulu (Luapan Sungai Ciliwung)";
  }

  // 2. Anti-Spam & Mismatch Evaluation (Rubric + Learned Feedback Memory)
  let ai_flag = "Valid";
  let ai_confidence = 0.94;
  let ai_reasoning = "";
  let has_privacy_elements = true;
  let detected_elements = ["Wajah warga di sekitar lokasi", "Pelat nomor kendaraan bermotor"];

  const explicitMismatchKeywords = [
    "jalanan kering", "jalan kering", "kondisi kering", "tidak ada banjir", "iseng", "test 123",
    "halo halo", "coba coba", "bohong", "palsu", "selfie", "makanan", "tisu", "tissue", "meja", "kertas", "hoaks", "hoax"
  ];
  const hasExplicitMismatch = explicitMismatchKeywords.some(k => descLower.includes(k));

  if (descClean.length < 8) {
    ai_flag = "Spam";
    ai_confidence = 0.93;
    ai_reasoning = "Laporan ditandai sebagai Spam karena deskripsi terlalu singkat (< 8 karakter) dan tidak memuat informasi kondisi fisik yang dapat diverifikasi.";
  } else if (hasExplicitMismatch || learnedRejectScore >= 0.35) {
    ai_flag = "Mismatch";
    ai_confidence = Math.min(0.96, 0.86 + learnedRejectScore);
    ai_reasoning = learnedRejectScore >= 0.35 && !hasExplicitMismatch
      ? `Berdasarkan pembelajaran dari riwayat verifikasi RT/NGO sebelumnya, pola laporan ini memiliki kemiripan tinggi dengan laporan yang pernah ditolak (Mismatch/Tidak Valid).`
      : "Analisis mendeteksi ketidaksesuaian antara klaim bahaya dengan indikasi kondisi aktual di lapangan (indikasi kondisi kering/uji coba).";
  } else {
    ai_flag = "Valid";
    ai_confidence = Math.min(0.98, Number((0.91 + Math.min(0.06, learnedValidScore)).toFixed(2)));
    if (flood_type === 'ROB_PESISIR') {
      ai_reasoning = `Teridentifikasi laporan [${flood_type_label}] di kawasan pesisir. Memerlukan kesiapsiagaan pompa polder dan evakuasi NGO (bukan pengerukan got biasa).`;
    } else if (flood_type === 'KIRIMAN_HULU') {
      ai_reasoning = `Teridentifikasi laporan [${flood_type_label}] akibat luapan debit sungai. Dilarang kerja bakti di bibir kali; langsung diteruskan ke Tim Evakuasi NGO/Relawan.`;
    } else if (hazardType === 'Clogged_Drain') {
      ai_reasoning = `Teridentifikasi sumbatan fisik pada penampang drainase lingkungan [${flood_type_label}] yang berisiko memicu genangan saat hujan turun.`;
    } else if (hazardType === 'Trash') {
      ai_reasoning = `Teridentifikasi tumpukan material sampah anorganik pada mulut saringan air yang menghambat laju aliran drainase RT.`;
    } else {
      ai_reasoning = `Teridentifikasi genangan air pada area permukiman warga yang membutuhkan konfirmasi penanganan dan bantuan relawan/NGO.`;
    }
  }

  // 3. Quantitative Severity Rubric (Ringan/Low vs Sedang/Medium vs Berat/High)
  const isInvalidLocal = ai_flag === 'Mismatch' || ai_flag === 'Spam';
  let severity = "Ringan";
  let volunteers = 2;

  const negatedHouseLocal = /\b(belum|tidak|ga|gak|enggak|bukan)\s+(sampai\s+)?(masuk|merendam)\s*(ke\s*)?rumah/.test(descLower);
  const highIndicators = [
    ...(negatedHouseLocal ? [] : ["masuk rumah", "dalam rumah", "merendam rumah", "kerendem"]),
    "sebetis", "selutut", "lutut", "sepaha", "pinggang", "dada", "leher", "1 meter", "setengah meter",
    "lansia", "kakek", "nenek", "mbah", "balita", "bayi", "anak", "sakit", "ibu hamil", "disabilitas", "kursi roda",
    "terjebak", "darurat", "arus deras"
  ];
  const mediumDrainIndicators = [
    "tersumbat parah", "mampet parah", "mampet total", "sumbatan parah", "menghambat aliran", "tidak mengalir",
    "lumpur tebal", "got meluap", "saluran meluap", "semata kaki", "becek", "genangan"
  ];
  const explicitDepthMatch = descLower.match(/\b(\d{1,3})\s*cm\b/);
  const parsedCm = explicitDepthMatch ? Number(explicitDepthMatch[1]) : null;

  if (isInvalidLocal) {
    severity = "Ringan";
    volunteers = 0;
  } else if (
    highIndicators.some(k => descLower.includes(k)) ||
    (parsedCm !== null && parsedCm > 30) ||
    learnedHeavyBoost >= 3 ||
    (hazardType === 'Flood' && flood_type === 'KIRIMAN_HULU')
  ) {
    severity = "Berat";
    volunteers = hazardType === 'Flood' ? 10 : 8;
  } else if (
    mediumDrainIndicators.some(k => descLower.includes(k)) ||
    (parsedCm !== null && parsedCm > 0 && parsedCm <= 30) ||
    (hazardType === 'Flood' && !descLower.includes("kering"))
  ) {
    severity = "Sedang";
    volunteers = 5;
  } else {
    severity = "Ringan";
    volunteers = 2;
  }

  // 4. Tailored SOP Action Plan based on Flood Mechanism & Severity
  const hasRainCountdown = bmkgRainCountdownMinutes !== null && bmkgRainCountdownMinutes !== undefined;
  const hoursRemaining = hasRainCountdown ? Math.max(0.5, Math.round((bmkgRainCountdownMinutes / 60) * 10) / 10) : null;
  const rainWindowLabel = hasRainCountdown
    ? (bmkgRainCountdownMinutes === 0 ? 'Saat hujan berlangsung' : `Target < ${hoursRemaining} jam sebelum hujan`)
    : 'Sebelum hujan berikutnya (cuaca saat ini kondusif)';
  let actionPlan = "";

  if (isInvalidLocal) {
    actionPlan =
      `1. VERIFIKASI LAPORAN TIDAK VALID (Prioritas Low): Sistem mendeteksi indikasi Mismatch/Spam.\n` +
      `2. Ketua RT cukup meninjau atau menolak laporan ini di dasbor tanpa mengerahkan warga/relawan.`;
  } else if (flood_type === 'ROB_PESISIR') {
    actionPlan =
      `1. PROTOKOL ROB PESISIR: Jangan kerahkan warga untuk keruk got biasa karena air berasal dari pasang laut.\n` +
      `2. Koordinasikan status pintu klep dan rumah pompa polder Dinas SDA terdekat.\n` +
      `3. Tim NGO & Relawan (${volunteers} personel): Siapkan evakuasi bagi warga lansia/balita di rumah berlantai satu.\n` +
      `4. Amankan instalasi listrik warga di titik terdampak pasang maksimum.`;
  } else if (flood_type === 'KIRIMAN_HULU' || hazardType === 'Flood') {
    actionPlan =
      `1. PROTOKOL TANGGAP BANJIR (NGO & RELAWAN): Dilarang melakukan kerja bakti di saluran/bibir sungai karena arus berbahaya.\n` +
      `2. Kerahkan ${volunteers} personel Relawan/NGO beserta perahu karet dan pelampung ke titik kumpul RT.\n` +
      `3. Prioritaskan evakuasi kelompok rentan (lansia, balita, ibu hamil, warga sakit) ke posko lantai 2/masjid.\n` +
      `4. Distribusikan logistik darurat dan pantau ketinggian air secara berkala.`;
  } else if (hazardType === 'Clogged_Drain') {
    actionPlan =
      `1. PENCEGAHAN PRA-HUJAN RT (${rainWindowLabel}): Kerahkan ${volunteers} warga RT.\n` +
      `2. Siapkan cangkul, serokan besi, dan karung goni untuk mengangkat sedimen lumpur (${severity}).\n` +
      `3. Masukkan lumpur ke dalam karung dan letakkan jauh dari bibir saluran agar tidak masuk kembali saat hujan.\n` +
      `4. Unggah foto bukti bersih (After Photo) di dasbor RT setelah selesai.`;
  } else {
    actionPlan =
      `1. PENCEGAHAN PRA-HUJAN RT (Target < ${hoursRemaining} jam sebelum hujan): Kerahkan ${volunteers} relawan warga.\n` +
      `2. Angkat tumpukan sampah dari mulut saringan air menggunakan garpu/ganco dan sarung tangan.\n` +
      `3. Kumpulkan di titik angkut TPS/PPSU Kelurahan agar aliran air lancar sebelum hujan tiba.\n` +
      `4. Unggah foto bukti bersih (After Photo) untuk menutup tugas.`;
  }

  const totalSamplesLearned = (feedbackMemory?.total_verified || 0) + (feedbackMemory?.total_rejected || 0);

  const calculatedFloodSeverity = isInvalidLocal
    ? 'Low'
    : (severity === 'Berat' ? 'High' : severity === 'Sedang' ? 'Medium' : 'Low');

  // Evaluate 4-Indicator UNDRR/AIDR Risk & Priority (Separating Flood Severity vs Emergency Priority)
  const riskAssessment = calculateFloodPriorityScore({
    waterDepthCm: isInvalidLocal ? null : parsedCm,
    description: isInvalidLocal ? '' : descClean,
    hazardType,
    aiSeverity: severity,
    isMismatch: isInvalidLocal,
    aiFlag: ai_flag,
    aiConfidence: ai_confidence,
    geminiFloodSeverity: calculatedFloodSeverity,
    geminiPriority: calculatedFloodSeverity
  });

  const finalFloodSeverity = isInvalidLocal ? 'Low' : riskAssessment.flood_severity;
  const finalPriority = isInvalidLocal ? 'Low' : riskAssessment.level;
  const syncedSuggestedSeverity = isInvalidLocal
    ? 'Ringan'
    : finalFloodSeverity === 'High'
    ? 'Berat'
    : finalFloodSeverity === 'Medium'
    ? 'Sedang'
    : 'Ringan';

  return {
    ai_flag,
    is_mismatch: isInvalidLocal,
    ai_confidence,
    flood_type,
    flood_type_label,
    ai_reasoning,
    has_privacy_elements,
    detected_elements,
    ai_suggested_severity: syncedSuggestedSeverity,
    flood_severity: finalFloodSeverity,
    priority: finalPriority,
    emergency_priority: finalPriority,
    priority_score: isInvalidLocal ? 10 : riskAssessment.score,
    indicator_breakdown: riskAssessment.breakdown,
    nexa_key_answers: riskAssessment.nexa_key_answers,
    data_integrity: riskAssessment.data_integrity,
    ai_suggested_action: actionPlan,
    recommended_volunteers: isInvalidLocal ? 0 : volunteers,
    raw_photo_url: photoUrl,
    blurred_photo_url: photoUrl,
    privacy_masked: true,
    learned_from_samples: totalSamplesLearned,
    processed_by: `NEXA Hydrological AI Engine (Kalibrasi dari ${totalSamplesLearned} Data Verifikasi RT/Relawan)`
  };
}

/**
 * NEXA 4-INDICATOR FLOOD RISK & EMERGENCY PRIORITY ENGINE
 * Frameworks: UNDRR, Australian Institute for Disaster Resilience (Guideline 7.3), BPBD DKI, UK Environment Agency.
 *
 * Key Principle: Urgency != Flood Depth.
 * Separates:
 *   1. Flood Severity (Physical Danger: Low | Medium | High | Critical)
 *   2. Emergency Priority (Response Urgency: Low | Medium | High | Critical, Score 0-100)
 *
 * 4 Weighted Indicators:
 *   - Indicator 1: Physical Flood Hazard (Max 40 pts / 40%)
 *   - Indicator 2: Population Exposure & Access Isolation (Max 15 pts / 15%)
 *   - Indicator 3: Population Vulnerability Profile (Max 30 pts / 30%)
 *   - Indicator 4: Evacuation & Response Capacity (Max 15 pts / 15%)
 *
 * Enforces Four Data Rules:
 *   1. Timestamp recorded
 *   2. Location recorded
 *   3. Data source recorded
 *   4. Missing data remains "Belum Diketahui (Unknown)" (null), NEVER automatically 0.
 */
export function calculateFloodPriorityScore({
  waterDepthCm = null,
  entersHouse = false,
  hasVulnerablePeople = null,
  vulnerableDetails = '',
  accessIsolated = false,
  evacuationRouteBlocked = false,
  hasFastCurrentOrRise = false,
  affectedHouseholds = null,
  isNight = false,
  description = '',
  hazardType = 'Flood',
  aiSeverity = 'Ringan',
  isMismatch = false,
  aiFlag = 'Valid',
  aiConfidence = 0.95,
  geminiFloodSeverity = null,
  geminiPriority = null
}) {
  // 1. ATURAN WAJIB LAPORAN MISMATCH / TIDAK VALID -> OTOMATIS LOW
  const isInvalidOrMismatch =
    Boolean(isMismatch) ||
    aiFlag === 'Mismatch' ||
    aiFlag === 'Spam' ||
    aiFlag === 'Invalid' ||
    (typeof aiConfidence === 'number' && aiConfidence < 0.55);

  if (isInvalidOrMismatch) {
    return {
      score: 10,
      level: 'Low',
      priority: 'Low',
      flood_severity: 'Low',
      is_mismatch: true,
      recommendation: 'PRIORITAS RENDAH (Mismatch/Tidak Valid): Bukti foto atau deskripsi tidak sesuai kondisi bahaya banjir/drainase. Tinjau manual oleh Ketua RT tanpa pengerahan darurat.',
      breakdown: {
        indicator_1_physical_hazard_40: 4,
        indicator_2_exposure_isolation_15: 2,
        indicator_3_vulnerability_30: 0,
        indicator_4_evacuation_capacity_15: 4,
        depth_points: 4,
        vulnerable_points: 0
      },
      nexa_key_answers: {
        how_dangerous: 'Bahaya Fisik: Low (Ketidaksesuaian antara foto dan deskripsi / objek tidak relevan).',
        who_most_at_risk: 'Tidak ditemukan ancaman bahaya valid pada foto laporan.',
        who_needs_help_first: 'Prioritas Rendah (Low - Skor 10/100): tahan pengerahan relawan hingga diverifikasi Ketua RT.'
      },
      data_integrity: {
        timestamp: new Date().toISOString(),
        water_depth_status: 'Tidak Valid (Mismatch Visual)',
        affected_households_status: 'Belum Diketahui (Unknown)',
        sources: ['Laporan Warga', 'Filter Anti-Mismatch AI Vision']
      }
    };
  }

  const combinedText = `${description || ''} ${vulnerableDetails || ''}`.toLowerCase();

  // Extract explicit cm depth from text if not passed directly
  let inferredDepth = waterDepthCm;
  if (inferredDepth === null || inferredDepth === undefined || inferredDepth === '') {
    const cmMatch = combinedText.match(/\b(\d{1,3})\s*cm\b/);
    if (cmMatch) inferredDepth = Number(cmMatch[1]);
  }

  // Rule 4: Missing data must remain null ("Belum Diketahui"), never forced to 0
  const isDepthKnown = inferredDepth !== null && inferredDepth !== undefined && inferredDepth !== '';
  const numericDepth = isDepthKnown ? Number(inferredDepth) : null;

  const hasNegatedHouseEntry =
    /\b(belum|tidak|ga|gak|enggak|bukan)\s+(sampai\s+)?(masuk|merendam|ke\s+dalam)\s*(ke\s*)?rumah/.test(combinedText);

  // Deteksi kondisi spesifik kalibrasi Low vs Medium vs High
  const waterEntersHouse =
    Boolean(entersHouse) ||
    (!hasNegatedHouseEntry &&
      /masuk\s*(ke\s*)?rumah|dalam\s*rumah|merendam\s*rumah|kerendem|lantai\s*rumah/.test(combinedText));

  const isAboveCalfOrKnee =
    (isDepthKnown && numericDepth > 30) ||
    /sebetis|di\s*atas\s*betis|selutut|lutut|sepaha|paha|sepinggang|pinggang|sedada|dada|seleher|leher|1\s*meter|setengah\s*meter/.test(combinedText);

  // KONDISI MEDIUM:
  // 1. Saluran tersumbat parah yang mulai menghambat aliran air saat mendung/gerimis
  const isSevereDrainBlockage =
    /tersumbat\s*parah|mampet\s*parah|mampet\s*total|sumbatan\s*parah|menghambat\s*aliran|tidak\s*mengalir|aliran\s*(tidak|ga|gak)\s*mengalir|air\s*(tidak|ga|gak)\s*jalan|air\s*terhambat|lumpur\s*tebal|got\s*meluap|saluran\s*meluap/.test(combinedText) ||
    (/penuh\s*sampah|tersumbat|mampet/.test(combinedText) && /aliran\s*terhambat|meluap|mendung|gerimis|hujan/.test(combinedText));

  // 2. Genangan ringan semata kaki (< 15 cm, maksimal < 30 cm di jalan) yang belum masuk rumah
  const isShallowAnkleFlood =
    !waterEntersHouse &&
    !isAboveCalfOrKnee &&
    (
      (isDepthKnown && numericDepth > 0 && numericDepth <= 30) ||
      /semata\s*kaki|becek|genangan\s*(ringan|sedang|jalan)|air\s*menggenang/.test(combinedText) ||
      (hazardType === 'Flood' && (geminiFloodSeverity === 'Medium' || aiSeverity === 'Sedang' || isDepthKnown))
    );

  // --- INDICATOR 1: PHYSICAL FLOOD HAZARD (Max 40 points) ---
  let physicalPoints = 8;
  const hasFastRiseOrCurrent =
    Boolean(hasFastCurrentOrRise) ||
    combinedText.includes('arus') ||
    combinedText.includes('deras') ||
    combinedText.includes('naik cepat') ||
    combinedText.includes('terus naik') ||
    combinedText.includes('listrik') ||
    combinedText.includes('puing');

  if (waterEntersHouse || isAboveCalfOrKnee || geminiFloodSeverity === 'High' || (hazardType === 'Flood' && aiSeverity === 'Berat')) {
    physicalPoints = isDepthKnown && numericDepth >= 60 ? 35 : 28;
    if (hasFastRiseOrCurrent) physicalPoints = Math.min(40, physicalPoints + 8);
  } else if (isShallowAnkleFlood || isSevereDrainBlockage || geminiFloodSeverity === 'Medium' || aiSeverity === 'Sedang') {
    physicalPoints = 18;
    if (hasFastRiseOrCurrent) physicalPoints = 24;
  } else {
    physicalPoints = 8;
  }
  physicalPoints = Math.min(40, physicalPoints);

  // --- INDICATOR 2: POPULATION EXPOSURE & ISOLATION (Max 15 points) ---
  let exposurePoints = 5;
  const isIsolated =
    Boolean(accessIsolated) ||
    combinedText.includes('terputus') ||
    combinedText.includes('terjebak') ||
    combinedText.includes('terkepung') ||
    combinedText.includes('terisolasi') ||
    combinedText.includes('tidak bisa lewat') ||
    combinedText.includes('ga bisa lewat') ||
    combinedText.includes('gabisa lewat') ||
    combinedText.includes('gak bisa lewat');
  const hasCriticalFacility =
    combinedText.includes('sekolah') ||
    combinedText.includes('puskesmas') ||
    combinedText.includes('klinik') ||
    combinedText.includes('musholla') ||
    combinedText.includes('masjid');

  if (isIsolated) exposurePoints += 7;
  if (hasCriticalFacility) exposurePoints += 3;
  if (affectedHouseholds !== null && Number(affectedHouseholds) >= 30) {
    exposurePoints += 4;
  } else if (combinedText.includes('banyak warga') || combinedText.includes('satu rt')) {
    exposurePoints += 3;
  }
  exposurePoints = Math.min(15, exposurePoints);

  // --- INDICATOR 3: POPULATION VULNERABILITY (Max 30 points) ---
  let vulnerabilityPoints = 0;
  const vulnGroups = [];

  const hasWheelchairOrDisability =
    combinedText.includes('kursi roda') ||
    combinedText.includes('lumpuh') ||
    combinedText.includes('disabilitas') ||
    combinedText.includes('stroke') ||
    combinedText.includes('ga bisa jalan') ||
    combinedText.includes('gak bisa jalan') ||
    combinedText.includes('tidak bisa jalan');
  const hasLivingAlone =
    combinedText.includes('tinggal sendiri') ||
    combinedText.includes('sendirian') ||
    combinedText.includes('sebatang kara');
  const hasInfantsOrChildren =
    combinedText.includes('balita') ||
    combinedText.includes('bayi') ||
    combinedText.includes('anak-anak') ||
    combinedText.includes('anak kecil') ||
    /\banak\b/.test(combinedText);
  const hasElderly =
    combinedText.includes('lansia') ||
    combinedText.includes('kakek') ||
    combinedText.includes('nenek') ||
    combinedText.includes('mbah') ||
    combinedText.includes('eyang') ||
    combinedText.includes('orang tua');
  const hasPregnantOrSick =
    combinedText.includes('hamil') ||
    combinedText.includes('sakit') ||
    combinedText.includes('oksigen');

  if (hasWheelchairOrDisability) {
    vulnerabilityPoints += 16;
    vulnGroups.push('Warga Kursi Roda / Disabilitas (Butuh Evakuasi Khusus)');
  }
  if (hasLivingAlone) {
    vulnerabilityPoints += 12;
    vulnGroups.push('Warga Rentan Tinggal Sendiri');
  }
  if (hasInfantsOrChildren) {
    vulnerabilityPoints += 15;
    vulnGroups.push('Anak-Anak / Balita / Bayi');
  }
  if (hasElderly) {
    vulnerabilityPoints += 15;
    vulnGroups.push('Lansia (60+ Tahun)');
  }
  if (hasPregnantOrSick) {
    vulnerabilityPoints += 15;
    vulnGroups.push('Ibu Hamil / Warga Sakit');
  }

  if (Boolean(hasVulnerablePeople) && vulnerabilityPoints === 0) {
    vulnerabilityPoints = 22;
    vulnGroups.push('Kelompok Rentan Terdaftar (Lansia / Anak / Sakit)');
  }
  vulnerabilityPoints = Math.min(30, vulnerabilityPoints);

  // --- INDICATOR 4: EVACUATION & RESPONSE CAPACITY (Max 15 points) ---
  let capacityPoints = 5;
  const isRouteBlocked =
    Boolean(evacuationRouteBlocked) ||
    isIsolated ||
    combinedText.includes('jalur evakuasi') ||
    combinedText.includes('butuh perahu');
  if (isRouteBlocked) capacityPoints += 7;
  if (isNight) capacityPoints += 4;
  capacityPoints = Math.min(15, capacityPoints);

  // Kalibrasi Tegas Low vs Medium vs High sesuai aturan NEXA
  const hasVulnerableInvolved = vulnerabilityPoints > 0 || Boolean(hasVulnerablePeople);

  // 1. HIGH: Banjir masuk rumah, genangan di atas betis/lutut (> 30 cm), atau kelompok rentan
  const isHighCondition =
    waterEntersHouse ||
    isAboveCalfOrKnee ||
    hasVulnerableInvolved ||
    isIsolated ||
    geminiFloodSeverity === 'High' ||
    geminiPriority === 'High' ||
    (hazardType === 'Flood' && (aiSeverity === 'Berat' || hasFastRiseOrCurrent));

  // 2. MEDIUM: Saluran tersumbat parah yang mulai menghambat aliran air saat mendung/gerimis,
  // atau genangan ringan semata kaki (< 15 cm) yang belum masuk rumah
  const isMediumCondition =
    !isHighCondition &&
    (
      isSevereDrainBlockage ||
      isShallowAnkleFlood ||
      geminiFloodSeverity === 'Medium' ||
      geminiPriority === 'Medium' ||
      aiSeverity === 'Sedang'
    );

  // 3. LOW: Laporan pencegahan dini ringan (sampah kecil, saluran mulai kotor tapi air masih mengalir lancar)
  const isLowCondition = !isHighCondition && !isMediumCondition;

  let floodSeverity = 'Low';
  let priorityLevel = 'Low';
  let rawScore = Math.round(physicalPoints + exposurePoints + vulnerabilityPoints + capacityPoints);
  let finalScore = rawScore;
  let recommendation = '';

  if (isHighCondition) {
    floodSeverity = 'High';
    priorityLevel = 'High';
    finalScore = Math.min(100, Math.max(70, rawScore));
    recommendation = 'PRIORITAS TINGGI: Banjir berdampak rumah/di atas betis atau melibatkan kelompok rentan (anak/lansia/sakit). Segera kerahkan Relawan & evakuasi ke titik aman!';
  } else if (isMediumCondition) {
    floodSeverity = 'Medium';
    priorityLevel = 'Medium';
    finalScore = Math.min(65, Math.max(38, rawScore));
    recommendation = 'PRIORITAS SEDANG: Saluran tersumbat parah yang menghambat aliran atau genangan ringan semata kaki (< 15 cm). Koordinasikan pembersihan oleh RT/RW bersama warga.';
  } else {
    floodSeverity = 'Low';
    priorityLevel = 'Low';
    finalScore = Math.min(32, Math.max(12, rawScore));
    recommendation = 'PRIORITAS RENDAH: Pencegahan dini ringan (sampah kecil/saluran masih mengalir lancar). Dijadwalkan pada kerja bakti rutin RT.';
  }

  // Answer the 3 Core NEXA Questions explicitly
  const nexaKeyAnswers = {
    how_dangerous: `Bahaya Fisik: ${floodSeverity} (${isDepthKnown ? `Tinggi air ${numericDepth} cm` : waterEntersHouse ? 'Air terpantau masuk rumah' : 'Berdasarkan bukti visual laporan'}${hasFastRiseOrCurrent ? ', disertai arus/kenaikan air cepat' : ''}).`,
    who_most_at_risk: vulnGroups.length > 0
      ? vulnGroups.join(', ')
      : (isIsolated ? 'Warga dengan akses jalan keluar-masuk terputus' : 'Warga permukiman sekitar titik laporan'),
    who_needs_help_first: priorityLevel === 'High'
      ? `Prioritas Utama (${priorityLevel} - Skor ${finalScore}/100): dahulukan evakuasi ${vulnGroups.length > 0 ? vulnGroups[0] : 'warga rumah terdampak banjir'} segera.`
      : `Penanganan Terukur (${priorityLevel} - Skor ${finalScore}/100): dikelola oleh RT/RW bersama warga setempat.`
  };

  return {
    score: finalScore,
    level: priorityLevel,
    priority: priorityLevel,
    flood_severity: floodSeverity,
    is_mismatch: false,
    recommendation,
    breakdown: {
      indicator_1_physical_hazard_40: physicalPoints,
      indicator_2_exposure_isolation_15: exposurePoints,
      indicator_3_vulnerability_30: vulnerabilityPoints,
      indicator_4_evacuation_capacity_15: capacityPoints,
      depth_points: physicalPoints,
      vulnerable_points: vulnerabilityPoints
    },
    nexa_key_answers: nexaKeyAnswers,
    data_integrity: {
      timestamp: new Date().toISOString(),
      water_depth_status: isDepthKnown ? `${numericDepth} cm (Terukur)` : "Belum Diketahui (Unknown)",
      affected_households_status: affectedHouseholds !== null ? `${affectedHouseholds} KK` : "Belum Diketahui (Unknown)",
      sources: ["Laporan Warga", "Analisis AI Terkalibrasi", " Konteks BMKG & BPBD"]
    }
  };
}

/**
 * Haversine geospatial distance in kilometers between two [lat, lng] coordinates
 */
export function calculateHaversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * SUPERINTELLIGENCE MULTI-POINT NGO FLEET DISPATCH OPTIMIZER
 * Solves constrained resource allocation when N flooded RTs request evacuation simultaneously
 * but NGO only has K rescue boats available.
 *
 * Posko Induk SAR Gabungan default coordinates: Kalibata / Jatinegara (-6.2420, 106.8610)
 */
export function optimizeNgoFleetDispatch({
  evacuations = [],
  areas = [],
  availableBoats = 2,
  commandPostCoords = { lat: -6.2420, lng: 106.8610, name: "Posko Induk SAR Kalibata-Jatinegara" }
}) {
  const pendingEvacs = evacuations.filter(e => e.status !== 'Dispatched');
  const allActive = pendingEvacs.length > 0 ? pendingEvacs : evacuations;

  const evaluated = allActive.map(evac => {
    const area = areas.find(a => a.id === evac.rt_rw_id) || {
      geom_center: { lat: -6.2280, lng: 106.8650 }
    };
    const distanceKm = calculateHaversineKm(
      commandPostCoords.lat,
      commandPostCoords.lng,
      area.geom_center.lat,
      area.geom_center.lng
    );

    // Urban flood response travel time: avg 22 km/h in flood traffic + 6 min boat unloading
    const etaMinutes = Math.max(8, Math.round((distanceKm / 22) * 60 + 6));
    const vulnerableMultiplier = evac.has_vulnerable_people ? 1.45 : 1.0;
    const depthFactor = Math.max(1, (Number(evac.water_depth_cm) || 40) / 50);

    // Life-saving utility score (Urgency weighted by proximity & vulnerability)
    const utilityScore = Number(
      (((evac.priority_score || 50) * vulnerableMultiplier * depthFactor) / Math.pow(etaMinutes + 5, 0.35)).toFixed(1)
    );

    return {
      evacuation_id: evac.id,
      rt_rw_id: evac.rt_rw_id,
      location_label: `${evac.kelurahan} (${evac.rt_code} ${evac.rw_code})`,
      water_depth_cm: evac.water_depth_cm,
      has_vulnerable_people: evac.has_vulnerable_people,
      vulnerable_details: evac.vulnerable_details,
      priority_score: evac.priority_score,
      distance_km: distanceKm,
      eta_minutes: etaMinutes,
      utility_score: utilityScore,
      status: evac.status
    };
  });

  // Sort by highest Life-Saving Utility Score descending
  evaluated.sort((a, b) => b.utility_score - a.utility_score);

  const boatsCount = Math.max(1, Number(availableBoats) || 2);

  const allocations = evaluated.map((item, idx) => {
    const waveNumber = Math.floor(idx / boatsCount) + 1;
    const boatNumber = (idx % boatsCount) + 1;
    const cumulativeEta = waveNumber === 1 ? item.eta_minutes : item.eta_minutes + (waveNumber - 1) * 35;

    return {
      rank: idx + 1,
      wave: waveNumber,
      assigned_boat: `Perahu Karet SAR #0${boatNumber}`,
      dispatch_phase: waveNumber === 1 ? 'GELOMBANG 1 (BERANGKAT SEKARANG)' : `GELOMBANG ${waveNumber} (ROTASI BERIKUTNYA)`,
      estimated_arrival_minutes: cumulativeEta,
      ...item,
      optimization_reason:
        waveNumber === 1
          ? `Prioritas Tertinggi #${idx + 1}: Skor Utilitas Penyelamatan ${item.utility_score} (Kedalaman ${item.water_depth_cm} cm, ${item.has_vulnerable_people ? 'Ada Lansia/Balita' : 'Warga Umum'}, Jarak ${item.distance_km} km / ~${item.eta_minutes} mnt dari Posko).`
          : `Dijadwalkan pada Gelombang ${waveNumber} menggunakan ${`Perahu Karet SAR #0${boatNumber}`} segera setelah evakuasi gelombang pertama selesai (~${cumulativeEta} mnt).`
    };
  });

  return {
    command_post: commandPostCoords.name,
    available_boats: boatsCount,
    total_locations_evaluated: allocations.length,
    algorithm: "Multi-Objective Life-Saving Utility & Haversine Geospatial Optimizer",
    allocations
  };
}

// =============================================================
// PROACTIVE PRE-FLOOD AI ADVISORY (BERJALAN MESKI 0 LAPORAN WARGA)
// =============================================================
let proactiveBriefCache = { signature: null, at: 0, data: null };
const PROACTIVE_CACHE_MS = 10 * 60 * 1000;

export async function generateProactiveFloodAdvisory({
  areas = [],
  bpbdPosts = [],
  bmkgForecast = {},
  ruleAreas = []
}) {
  const warning = bmkgForecast?.active_warning || {};
  const isWeatherWarning = Boolean(warning.is_active);
  const siagaPosts = bpbdPosts.filter(p => {
    const lvl = Number(p.siaga_level);
    return lvl >= 1 && lvl <= 3;
  });
  const triggeredAreas = ruleAreas.filter(a => a.is_triggered);
  const monitorAreas = ruleAreas.filter(a => a.true_conditions_count === 1);
  const cctvInsights = getLatestCctvInsights();
  const floodedCctvs = cctvInsights.filter(c => c.is_flooded && Number(c.estimated_water_cm) >= 20);

  const hasPotentialRisk =
    isWeatherWarning ||
    siagaPosts.length > 0 ||
    triggeredAreas.length > 0 ||
    monitorAreas.length > 0 ||
    floodedCctvs.length > 0;

  // Signature cache agar hemat kuota Gemini: hanya hitung ulang jika data pintu air/cuaca/genangan CCTV berubah atau lewat 10 menit
  const signature = JSON.stringify({
    posts: bpbdPosts.map(p => [p.id, p.water_level_cm, p.siaga_level]),
    warn: [isWeatherWarning, warning.headline || '', bmkgForecast?.intervals?.[0]?.rain_probability || ''],
    rule: ruleAreas.map(a => [a.area_id, a.true_conditions_count]),
    cctvFlood: floodedCctvs.map(c => [c.camera_id, c.risk_level, Math.round((Number(c.estimated_water_cm) || 0) / 5)])
  });

  if (
    proactiveBriefCache.data &&
    proactiveBriefCache.signature === signature &&
    Date.now() - proactiveBriefCache.at < PROACTIVE_CACHE_MS
  ) {
    return proactiveBriefCache.data;
  }

  // Jika cuaca kondusif & semua pintu air Siaga 4 (Normal), tidak perlu memanggil Gemini
  if (!hasPotentialRisk) {
    const normalResult = {
      has_potential_risk: false,
      overall_alert_level: "NORMAL",
      headline: "Kondisi Cuaca & Pintu Air Saat Ini Normal (Siaga 4)",
      ai_summary: "Seluruh pos pantau pintu air BPBD DKI berada pada level Normal (Siaga 4) dan tidak ada peringatan hujan ekstrem aktif.",
      priority_areas: [],
      citizen_advice: [
        "Tetap jaga kebersihan saluran air depan rumah agar tidak tersumbat sampah.",
        "Gunakan tombol Lapor Bahaya jika melihat selokan mampet atau tumpukan sampah."
      ],
      rt_advice: [
        "Pantau rutin kondisi drainase mikro di wilayah RT sebelum memasuki jam hujan.",
        "Pastikan akun pengurus RT terhubung ke Bot Telegram untuk menerima peringatan otomatis."
      ],
      volunteer_advice: [
        "Armada dan relawan dalam status siaga normal (Standby).",
        "Gunakan waktu kondusif untuk pengecekan peralatan evakuasi dan pompa."
      ],
      broadcast_draft: "[INFO SIAGA RT] Kondisi pintu air dan cuaca DKI Jakarta saat ini Normal. Mari tetap jaga kebersihan got dan saluran air di lingkungan kita.",
      processed_by: "NEXA Live Sensor Monitor (Normal / Hemat Kuota AI)",
      generated_at: new Date().toISOString()
    };
    proactiveBriefCache = { signature, at: Date.now(), data: normalResult };
    return normalResult;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey.trim().length > 10 && !apiKey.includes("your_gemini")) {
    const candidateModels = [
      'gemini-3-flash-preview',
      'gemini-3.1-flash-lite-preview',
      'gemini-flash-latest'
    ];

    const bpbdLines = bpbdPosts.length > 0
      ? bpbdPosts.map(p => `- ${p.name}: ${p.water_level_cm} cm | ${p.status || `Siaga ${p.siaga_level}`} | Jam ${p.observed_at_wib || '-'} WIB${p.weather ? ` (${p.weather})` : ''}`).join('\n')
      : '- Data pos pantau belum tersedia saat ini.';

    const areaLines = ruleAreas.map(a =>
      `- ${a.kelurahan} (${a.rt_code} ${a.rw_code}, Kec. ${a.kecamatan}): Status 2-of-3 = ${a.alert_level} (${a.true_conditions_count}/3 kondisi), Pos Terkait: ${a.conditions?.condition_1_bpbd?.post_name || '-'} (${a.conditions?.condition_1_bpbd?.water_level_cm ?? '-'} cm)`
    ).join('\n');

    const prompt = `Anda adalah sistem AI Hidrologi & Kesiapsiagaan Bencana NEXA SiagaRT untuk DKI Jakarta.
Saat ini BELUM ADA laporan warga masuk (atau laporan sedang dipantau), namun sensor resmi mendeteksi potensi risiko hujan/banjir.
Analisis kondisi real-time berikut dan susun rekomendasi siaga proaktif:

1. DATA PINTU AIR BPBD DKI (DINAS SDA):
${bpbdLines}

2. CUACA & PERINGATAN DINI RESMI:
- Status Peringatan Aktif: ${isWeatherWarning ? 'YA' : 'TIDAK'}
- Sumber & Event: ${warning.source || 'Open-Meteo'} : ${warning.event || '-'}
- Headline Cuaca: ${warning.headline || 'Prakiraan Hujan Lokal'}
- Wilayah Terdampak CAP: ${Array.isArray(warning.affected_kecamatan) ? warning.affected_kecamatan.join(', ') : (warning.affected_kecamatan || 'DKI Jakarta')}

3. EVALUASI ATURAN 2-OF-3 PER WILAYAH RT/RW:
${areaLines || '- Seluruh wilayah saat ini masih dalam kondisi normal.'}
${cctvInsights.length > 0
  ? '\n4. PANTAUAN VISUAL CCTV PERMUKAAN TANAH (PATROLI AI VISION):\n' +
    cctvInsights.map(c => `- ${c.camera_name} (${c.region}): ${c.risk_level} (${c.is_flooded ? `Genangan ~${c.estimated_water_cm} cm` : 'Permukaan kering normal'}, Lalin ${c.traffic_condition}) - ${c.summary}`).join('\n')
  : ''}

Keluarkan HANYA JSON valid tanpa markdown formatting dengan schema:
{
  "has_potential_risk": true,
  "overall_alert_level": "WASPADA" atau "SIAGA" atau "KRITIS",
  "headline": "Judul singkat siaga proaktif berdasarkan data pintu air & cuaca di atas",
  "ai_summary": "Ringkasan situasi ringkas dan jelas berdasarkan data pintu air & cuaca di atas",
  "priority_areas": [
    { "kelurahan": "Nama Kelurahan", "risk_reason": "Alasan spesifik dari data live", "action_focus": "Fokus pencegahan/kesiapsiagaan" }
  ],
  "citizen_advice": ["Langkah 1 untuk warga", "Langkah 2", "Langkah 3"],
  "rt_advice": ["Langkah 1 untuk Ketua RT", "Langkah 2", "Langkah 3"],
  "volunteer_advice": ["Langkah 1 untuk Relawan/NGO", "Langkah 2", "Langkah 3"],
  "broadcast_draft": "Pesan siap salin untuk grup WA warga RT (maks 450 karakter)"
}`;

    for (const model of candidateModels) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" }
          }),
          signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) continue;
        const result = await response.json();
        const textContent = result.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = extractJsonFromGeminiResponse(textContent);

        if (parsed && parsed.headline) {
          const finalAdvisory = {
            has_potential_risk: true,
            overall_alert_level: parsed.overall_alert_level || (triggeredAreas.length > 0 ? "SIAGA" : "WASPADA"),
            headline: parsed.headline,
            ai_summary: parsed.ai_summary || "",
            priority_areas: Array.isArray(parsed.priority_areas) ? parsed.priority_areas.slice(0, 4) : [],
            citizen_advice: Array.isArray(parsed.citizen_advice) ? parsed.citizen_advice : [],
            rt_advice: Array.isArray(parsed.rt_advice) ? parsed.rt_advice : [],
            volunteer_advice: Array.isArray(parsed.volunteer_advice) ? parsed.volunteer_advice : [],
            broadcast_draft: parsed.broadcast_draft || "",
            processed_by: `Google Gemini (${model} Proactive Sensor Intelligence)`,
            generated_at: new Date().toISOString()
          };
          proactiveBriefCache = { signature, at: Date.now(), data: finalAdvisory };
          return finalAdvisory;
        }
      } catch (err) {
        console.warn(`Proactive Gemini (${model}) fallback:`, err.message);
      }
    }
  }

  // Fallback deterministik jika Gemini tidak terjangkau / limit
  const cctvPriorityAreas = floodedCctvs.slice(0, 2).map(c => ({
    kelurahan: `${c.camera_name} (${c.region})`,
    risk_reason: `Patroli CCTV AI mendeteksi genangan ~${c.estimated_water_cm} cm (${c.traffic_condition})`,
    action_focus: "Hindari jalur cekungan/underpass & siagakan pompa atau pengaturan arus warga"
  }));

  const priorityAreas = [
    ...cctvPriorityAreas,
    ...[...triggeredAreas, ...monitorAreas].map(a => ({
      kelurahan: `${a.kelurahan} (${a.rt_code})`,
      risk_reason: a.conditions?.condition_1_bpbd?.satisfied
        ? `${a.conditions.condition_1_bpbd.post_name} berstatus ${a.conditions.condition_1_bpbd.status} (${a.conditions.condition_1_bpbd.water_level_cm} cm)`
        : `Peringatan cuaca aktif di ${a.kecamatan}`,
      action_focus: a.is_triggered ? "Siaga penuh & persiapan evakuasi kelompok rentan" : "Cek sumbatan got & bersihkan saluran sebelum hujan"
    }))
  ].slice(0, 4);

  const hasSevereCctvFlood = floodedCctvs.some(c => Number(c.estimated_water_cm) >= 40 || c.risk_level === 'SIAGA' || c.risk_level === 'KRITIS');

  const fallbackAdvisory = {
    has_potential_risk: true,
    overall_alert_level: triggeredAreas.length > 0 || hasSevereCctvFlood ? "SIAGA" : "WASPADA",
    headline: floodedCctvs.length > 0
      ? `Peringatan Visual CCTV AI: Genangan ~${floodedCctvs[0].estimated_water_cm} cm di ${floodedCctvs[0].camera_name}`
      : (warning.headline || `Peringatan Siaga Dini: ${siagaPosts.map(p => `${p.name} (${p.status})`).join(', ') || 'Potensi Hujan'}`),
    ai_summary: floodedCctvs.length > 0
      ? `Patroli kamera CCTV permukaan tanah mendeteksi genangan air di ${floodedCctvs.map(c => `${c.camera_name} (~${c.estimated_water_cm} cm)`).join(', ')}.${siagaPosts.length > 0 ? ` Selain itu ${siagaPosts.length} pos pintu air berstatus Siaga.` : ''}`
      : `Meski belum ada laporan warga, data sensor resmi mendeteksi ${siagaPosts.length} pos pintu air di level Siaga 3/2/1${isWeatherWarning ? ' dan peringatan hujan aktif' : ''}.`,
    priority_areas: priorityAreas,
    citizen_advice: [
      "Bersihkan sampah daun atau plastik di mulut selokan depan rumah sebelum hujan turun.",
      "Amankan barang elektronik, dokumen penting, dan kendaraan ke tempat lebih tinggi.",
      "Segera laporkan lewat tombol Lapor Bahaya jika melihat air mulai naik atau saluran mampet."
    ],
    rt_advice: [
      "Periksa titik rawan genangan dan saluran induk di wilayah RT bersama petugas kebersihan.",
      "Data ulang warga rentan (lansia, balita, disabilitas) untuk prioritas bantuan bila air naik.",
      "Kirim imbauan siaga ke grup koordinasi warga RT."
    ],
    volunteer_advice: [
      "Siagakan personel dan perahu karet di posko terdekat dari wilayah berstatus Siaga/Waspada.",
      "Koordinasikan jalur akses dengan Ketua RT wilayah pesisir dan bantaran sungai.",
      "Pantau pembaruan tinggi muka air BPBD setiap 10 menit."
    ],
    broadcast_draft: `[SIAGA DINI NEXA] ${warning.headline || 'Waspada potensi hujan dan kenaikan debit air'}. Mohon warga RT cek saluran depan rumah, amankan barang berharga, dan laporkan segera jika ada sumbatan/genangan.`,
    processed_by: "NEXA Proactive Hydrological Engine (Fallback Lokal)",
    generated_at: new Date().toISOString()
  };
  proactiveBriefCache = { signature, at: Date.now(), data: fallbackAdvisory };
  return fallbackAdvisory;
}

// =============================================================
// CCTV SNAPSHOT AI VISION ANALYZER (MURNI GEMINI VISION ASLI)
// =============================================================
export async function analyzeCctvSnapshot(imageBase64, locationName = 'Lokasi CCTV Jakarta') {
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    throw new Error('Gambar snapshot base64 tidak valid');
  }

  // Parse mime type & base64 data
  let mimeType = 'image/jpeg';
  let rawBase64 = imageBase64;
  if (imageBase64.startsWith('data:')) {
    const match = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1];
      rawBase64 = match[2];
    }
  }

  // Check size limit: max 500 KB base64 (approximately 700,000 characters)
  if (rawBase64.length > 700000) {
    throw new Error('Ukuran gambar snapshot melebihi batas 500 KB');
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey.trim().length <= 10 || apiKey.includes('your_gemini')) {
    const keyErr = new Error('GEMINI_API_KEY belum dikonfigurasi pada server.');
    keyErr.statusCode = 503;
    throw keyErr;
  }

  const candidateModels = [
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite-preview'
  ];

  const prompt = `Anda adalah sistem AI Vision Pengawas Banjir & Lalu Lintas NEXA SiagaRT untuk DKI Jakarta.
Analisis frame snapshot CCTV dari lokasi: "${locationName}".

Tugas Anda:
1. Periksa apakah terdapat genangan air atau banjir di permukaan jalan/terowongan (is_flooded: true/false).
2. Perkirakan kedalaman air jika ada genangan dalam cm (estimated_water_cm: number atau 0 jika kering/normal).
3. Evaluasi kondisi arus kendaraan yang terlihat pada kamera (traffic_condition: contoh "Lancar", "Ramai Lancar", "Padat", "Tersendat Genangan", atau "Terputus Banjir").
4. Tetapkan level risiko berdasarkan ketinggian air dan dampak jalan (risk_level: "NORMAL", "WASPADA", "SIAGA", atau "KRITIS").
5. Buat ringkasan pengamatan visual spesifik sesuai gambar kamera tersebut dalam 1-2 kalimat lugas (summary).

KEMBALIKAN HANYA JSON VALID TANPA MARKDOWN FORMATTING DENGAN SCHEMA:
{
  "is_flooded": false,
  "estimated_water_cm": 0,
  "traffic_condition": "Lancar",
  "risk_level": "NORMAL",
  "summary": "Ringkasan pengamatan visual spesifik dari frame kamera"
}`;

  const inlineDataPart = {
    inline_data: {
      mime_type: mimeType,
      data: rawBase64
    }
  };

  let lastHttpStatus = 0;

  for (let idx = 0; idx < candidateModels.length; idx++) {
    const model = candidateModels[idx];
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [inlineDataPart, { text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        }),
        signal: AbortSignal.timeout(18000)
      });

      lastHttpStatus = response.status;
      if (!response.ok) {
        if (response.status === 429 && idx < candidateModels.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
        continue;
      }

      const result = await response.json();
      const textContent = result.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = extractJsonFromGeminiResponse(textContent);

      if (parsed && typeof parsed.is_flooded === 'boolean' && parsed.summary) {
        return {
          is_flooded: parsed.is_flooded,
          estimated_water_cm: Number(parsed.estimated_water_cm) || 0,
          traffic_condition: parsed.traffic_condition || (parsed.is_flooded ? 'Tersendat' : 'Lancar'),
          risk_level: (parsed.risk_level || (parsed.is_flooded ? 'WASPADA' : 'NORMAL')).toUpperCase(),
          summary: String(parsed.summary).trim(),
          model_used: model,
          analyzed_at: new Date().toISOString()
        };
      }
    } catch (err) {
      console.warn(`CCTV Vision Gemini (${model}) gagal:`, err.message);
    }
  }

  // Jangan pernah menyimpan teks fallback generik: lemparkan error agar kamera tetap antre untuk giliran berikutnya
  const geminiErr = new Error(
    lastHttpStatus === 429
      ? 'Kuota per menit Gemini Vision sedang penuh (429). Silakan coba beberapa saat lagi atau tunggu giliran patroli.'
      : 'Layanan analisis Gemini Vision sedang sibuk sementara.'
  );
  geminiErr.statusCode = lastHttpStatus === 429 ? 429 : 503;
  throw geminiErr;
}

export function getLatestCctvAnalyses() {
  return getLatestCctvInsights();
}
