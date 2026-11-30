// ============================================================================
// WHITELIST CCTV PERMUKAAN TANAH & UNDERPASS DKI JAKARTA (LOLOS AUDIT VISUAL)
// ============================================================================
// Seluruh 14 titik kamera di bawah ini telah melalui audit ekstraksi frame JPEG
// & klasifikasi visual Gemini Vision: 100% GROUND_LEVEL (permukaan tanah,
// cekungan bantaran sungai, jalan sejajar arteri warga, & terowongan underpass).
// Seluruh kamera jalan layang (ELEVATED_TOLL) & gardu tol atas telah dihapus.

import http from 'http';
import https from 'https';
import { spawn } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const FFMPEG_BIN = ffmpegInstaller?.path || 'ffmpeg';

export const CCTV_WHITELIST = [
  // -------------------------------------------------------------
  // PRIORITAS UTAMA STARTUP SWEEP (Underpass & Pesisir Rawan Banjir)
  // -------------------------------------------------------------
  {
    id: 'cctv-jktselatan-ampera',
    name: 'Underpass Ampera Raya - Kemang Selatan (DAS Kali Krukut)',
    region: 'Jakarta Selatan',
    terrain_type: 'Terowongan Underpass Bawah Tanah',
    lat: -6.2923,
    lng: 106.8185,
    channel_code: 'JORRS_TUNNEL_AMPERA',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/329355223439296950556355.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Underpass Ampera)',
    description: 'Terowongan cekungan bawah tanah Jl. Ampera Raya di koridor rawan luapan DAS Kali Krukut.'
  },
  {
    id: 'cctv-jkttimur-pasarrebo',
    name: 'Underpass Pasar Rebo - Jl. Raya Bogor',
    region: 'Jakarta Timur',
    terrain_type: 'Terowongan Underpass Bawah Tanah',
    lat: -6.3058,
    lng: 106.8685,
    channel_code: 'JORRS_TUNNEL_PSREBO',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/338106711025024740618299.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Underpass Pasar Rebo)',
    description: 'Terowongan cekungan bawah tanah Pasar Rebo dengan saluran drainase lantai di tepi dinding.'
  },
  {
    id: 'cctv-jktutara-pluit',
    name: 'Jalur Permukaan Bawah Pluit - Kawasan Waduk Pluit',
    region: 'Jakarta Utara',
    terrain_type: 'Permukaan Tanah Pesisir',
    lat: -6.1265,
    lng: 106.7942,
    channel_code: 'CMNP_PLUIT_GROUND',
    stream_type: 'hls',
    stream_url: 'https://cctv.citramarga.com/hls/cam3-interchange-pluit/stream.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Citra Marga (Jalur Bawah Pluit)',
    description: 'Jalur permukaan tanah di bawah jembatan kawasan Pluit dekat pesisir dan Waduk Pluit.'
  },

  // -------------------------------------------------------------
  // UNDERPASS, PESISIR & CEKUNGAN SUNGAI LAINNYA (SIKLUS ROUND-ROBIN)
  // -------------------------------------------------------------
  {
    id: 'cctv-jktselatan-ragunan',
    name: 'Underpass Ragunan - Harsono RM',
    region: 'Jakarta Selatan',
    terrain_type: 'Terowongan Underpass Bawah Tanah',
    lat: -6.3008,
    lng: 106.8302,
    channel_code: 'JORRS_TUNNEL_RAGUNAN',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/531345685980475209810923.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Underpass Ragunan)',
    description: 'Terowongan cekungan bawah tanah Ragunan lengkap dengan grill pembuangan air hujan di tepi jalan.'
  },
  {
    id: 'cctv-jkttimur-tanahmerdeka',
    name: 'Underpass Tanah Merdeka - Kp. Rambutan (Kali Cipinang)',
    region: 'Jakarta Timur',
    terrain_type: 'Terowongan Underpass Bawah Tanah',
    lat: -6.3071,
    lng: 106.8742,
    channel_code: 'JORRS_TUNNEL_TMERDEKA',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/298760837680959605712264.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Underpass Tanah Merdeka)',
    description: 'Titik kritis cekungan terowongan bawah tanah Jl. Tanah Merdeka dekat aliran Kali Cipinang.'
  },
  {
    id: 'cctv-jktselatan-ranco',
    name: 'Underpass Ranco - Tanjung Barat (Hulu Ciliwung)',
    region: 'Jakarta Selatan',
    terrain_type: 'Terowongan Underpass Bawah Tanah',
    lat: -6.3036,
    lng: 106.8428,
    channel_code: 'JORRS_TUNNEL_RANCO',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/977652092975610429297766.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Underpass Ranco)',
    description: 'Terowongan cekungan bawah tanah kawasan Ranco Tanjung Barat dekat alur masuk Kali Ciliwung.'
  },
  {
    id: 'cctv-jktutara-koja',
    name: 'Akses Permukaan Pelabuhan Koja - Pesisir Tanjung Priok',
    region: 'Jakarta Utara',
    terrain_type: 'Jalan Permukaan Pesisir',
    lat: -6.1088,
    lng: 106.8992,
    channel_code: 'ATP_KOJA_GROUND',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/849705788476171969074221.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Akses Permukaan Koja)',
    description: 'Jalan permukaan tanah rendah langsung di sisi lapangan kontainer dan Jl. Raya Pelabuhan Koja.'
  },
  {
    id: 'cctv-jktutara-rorotan',
    name: 'Jalur Permukaan Rorotan - Cilincing (Lintas Cakung Drain)',
    region: 'Jakarta Utara',
    terrain_type: 'Permukaan Tanah & Saluran',
    lat: -6.1394,
    lng: 106.9381,
    channel_code: 'ATP_ROROTAN_GROUND',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/687489889091511277827377.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Ujung Permukaan Rorotan)',
    description: 'Jalur permukaan tanah dengan median tanaman semak tanah dan pohon palem dekat hilir Cakung Drain.'
  },
  {
    id: 'cctv-jktselatan-pondokpinang',
    name: 'Cekungan Permukaan Pondok Pinang - Kali Pesanggrahan',
    region: 'Jakarta Selatan',
    terrain_type: 'Cekungan Bantaran Sungai',
    lat: -6.2914,
    lng: 106.7839,
    channel_code: 'JORRS_PDK_PINANG_GROUND',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/743206696886685995011480.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Cekungan Pondok Pinang)',
    description: 'Titik cekungan permukaan tanah di bawah jembatan layang pada daerah lintasan Kali Pesanggrahan.'
  },
  {
    id: 'cctv-jktselatan-pasarminggu',
    name: 'Jalur Permukaan Pasar Minggu - Jatipadang (Saluran Sarua)',
    region: 'Jakarta Selatan',
    terrain_type: 'Jalan Permukaan Sejajar Arteri',
    lat: -6.2994,
    lng: 106.8331,
    channel_code: 'JORRS_PSMINGGU_GROUND',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/965292045493317236595034.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Permukaan Jatipadang)',
    description: 'Jalur permukaan tanah dengan median rumput hijau sejajar jalan arteri TB Simatupang - Jatipadang.'
  },
  {
    id: 'cctv-jktbarat-meruya',
    name: 'Jalur Permukaan Meruya Selatan - Joglo (Saluran Meruya)',
    region: 'Jakarta Barat',
    terrain_type: 'Jalan Permukaan Tanah',
    lat: -6.2237,
    lng: 106.7485,
    channel_code: 'JORRW1_MERUYA_GROUND',
    stream_type: 'hls',
    stream_url: 'https://cctvjorrw1.com/JLB/KM3+415B.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & JORR W1 (Permukaan Meruya)',
    description: 'Jalur permukaan tanah sejajar pepohonan dan pemukiman warga Meruya Selatan - Joglo.'
  }
];

// ============================================================================
// CACHE HASIL PATROLI AI BERGILIR & PEMINDAIAN MANUAL PER KAMERA
// ============================================================================
const cctvInsightsCache = new Map(); // camera_id -> insight object

export function saveCctvInsight(cameraId, analysis, scanMode = 'auto_patrol') {
  const cam = CCTV_WHITELIST.find(c => c.id === cameraId);
  if (!cam || !analysis) return null;

  // Guard ketat: tolak penyimpanan jika bukan berasal dari model Gemini asli
  const modelName = String(analysis.model_used || '').trim();
  if (!modelName.startsWith('gemini-')) {
    return null;
  }

  const existing = cctvInsightsCache.get(cameraId);
  const nowIso = analysis.analyzed_at || new Date().toISOString();
  const lastAutoScannedAt =
    scanMode === 'auto_patrol'
      ? nowIso
      : existing?.last_auto_scanned_at || null;

  const entry = {
    camera_id: cam.id,
    camera_name: cam.name,
    region: cam.region,
    terrain_type: cam.terrain_type,
    is_flooded: Boolean(analysis.is_flooded),
    estimated_water_cm: Number(analysis.estimated_water_cm) || 0,
    traffic_condition: analysis.traffic_condition || 'Lancar',
    risk_level: (analysis.risk_level || 'NORMAL').toUpperCase(),
    summary: analysis.summary || '',
    model_used: modelName,
    analyzed_at: nowIso,
    last_auto_scanned_at: lastAutoScannedAt,
    scan_mode: scanMode
  };

  cctvInsightsCache.set(cameraId, entry);
  return entry;
}

export function getCctvInsightById(cameraId) {
  if (!cameraId) return null;
  return cctvInsightsCache.get(cameraId) || null;
}

export function getLatestCctvInsights() {
  return Array.from(cctvInsightsCache.values()).sort(
    (a, b) => new Date(b.analyzed_at).getTime() - new Date(a.analyzed_at).getTime()
  );
}

export function getAllCameras() {
  return CCTV_WHITELIST.map(cam => ({
    ...cam,
    latest_insight: cctvInsightsCache.get(cam.id) || null
  }));
}

export function getCameraById(id) {
  if (!id) return null;
  const cam = CCTV_WHITELIST.find(c => c.id === id);
  if (!cam) return null;
  return {
    ...cam,
    latest_insight: cctvInsightsCache.get(cam.id) || null
  };
}

export function isValidCameraId(id) {
  return CCTV_WHITELIST.some(c => c.id === id);
}

const ALLOWED_CCTV_HOSTS = new Set(
  CCTV_WHITELIST.flatMap(cam => {
    const hosts = [];
    try {
      if (cam.stream_url) hosts.push(new URL(cam.stream_url).hostname);
    } catch {}
    try {
      if (cam.snapshot_url) hosts.push(new URL(cam.snapshot_url).hostname);
    } catch {}
    return hosts;
  })
);

function fetchWhitelistedBuffer(targetUrl, { timeoutMs = 9000, maxBytes = 3 * 1024 * 1024, redirectsLeft = 2 } = {}) {
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return reject(new Error('URL kamera tidak valid'));
    }

    if (!['http:', 'https:'].includes(parsed.protocol) || !ALLOWED_CCTV_HOSTS.has(parsed.hostname)) {
      return reject(new Error(`Domain ${parsed.hostname} di luar whitelist resmi`));
    }

    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.get(
      parsed,
      {
        family: 4,
        rejectUnauthorized: false,
        headers: {
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/124.0.0.0 Safari/537.36',
          'Accept': '*/*'
        },
        timeout: timeoutMs
      },
      (res) => {
        const statusCode = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(statusCode) && res.headers.location && redirectsLeft > 0) {
          res.resume();
          const nextUrl = new URL(res.headers.location, parsed).toString();
          return resolve(fetchWhitelistedBuffer(nextUrl, { timeoutMs, maxBytes, redirectsLeft: redirectsLeft - 1 }));
        }

        if (statusCode !== 200) {
          res.resume();
          return reject(new Error(`Stream merespons HTTP ${statusCode}`));
        }

        const chunks = [];
        let total = 0;
        res.on('data', (chunk) => {
          total += chunk.length;
          if (total > maxBytes) {
            req.destroy(new Error('Ukuran segmen melebihi batas aman'));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          resolve({
            buffer: Buffer.concat(chunks),
            contentType: (res.headers['content-type'] || '').toString()
          });
        });
        res.on('error', reject);
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Koneksi ke server CCTV timeout'));
    });
    req.on('error', reject);
  });
}

function decodeMediaBufferToJpeg(inputBuffer, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const args = [
      '-loglevel', 'error',
      '-i', 'pipe:0',
      '-frames:v', '1',
      '-vf', 'scale=640:360',
      '-q:v', '5',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      'pipe:1'
    ];

    const proc = spawn(FFMPEG_BIN, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    const outChunks = [];
    const errChunks = [];

    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error('Timeout saat mengekstrak frame JPEG dari stream'));
    }, timeoutMs);

    proc.stdin.on('error', () => {
      // Abaikan EPIPE saat ffmpeg selesai membaca 1 frame lebih awal
    });

    proc.stdout.on('data', (chunk) => outChunks.push(chunk));
    proc.stderr.on('data', (chunk) => errChunks.push(chunk));

    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`Gagal menjalankan ekstraktor frame: ${err.message}`));
    });

    proc.on('close', (code) => {
      clearTimeout(timer);
      const jpg = Buffer.concat(outChunks);
      if (jpg.length > 1000 && jpg[0] === 0xff && jpg[1] === 0xd8) {
        return resolve(jpg);
      }
      const errMsg = Buffer.concat(errChunks).toString('utf8').trim();
      reject(new Error(errMsg || `Ekstraksi frame gagal (kode ${code})`));
    });

    proc.stdin.end(inputBuffer);
  });
}

/**
 * Mengambil snapshot JPEG asli secara langsung dari kamera whitelist (snapshot_url atau stream_url .m3u8).
 * Melempar error jika gagal agar caller dapat mengembalikan HTTP 502 tanpa gambar dummy.
 */
export async function captureServerCctvSnapshotBase64(camera) {
  if (!camera || !isValidCameraId(camera.id)) {
    throw new Error('Kamera tidak terdaftar di whitelist server');
  }

  // 1. Jika kamera menyediakan snapshot_url langsung (JPEG / PNG)
  if (camera.snapshot_url) {
    const { buffer } = await fetchWhitelistedBuffer(camera.snapshot_url, {
      timeoutMs: 8000,
      maxBytes: 2 * 1024 * 1024
    });

    const isJpeg = buffer.length > 1000 && buffer[0] === 0xff && buffer[1] === 0xd8;
    const isPng = buffer.length > 1000 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;

    if (!isJpeg && !isPng) {
      throw new Error('Respons snapshot bukan gambar JPEG/PNG asli yang valid');
    }

    let jpegBuffer = buffer;
    if (!isJpeg || jpegBuffer.length > 480 * 1024) {
      jpegBuffer = await decodeMediaBufferToJpeg(buffer);
    }

    return `data:image/jpeg;base64,${jpegBuffer.toString('base64')}`;
  }

  // 2. Jika kamera menggunakan HLS stream_url (.m3u8)
  if (camera.stream_url) {
    let currentPlaylistUrl = camera.stream_url;
    let { buffer: manifestBuf } = await fetchWhitelistedBuffer(currentPlaylistUrl, {
      timeoutMs: 8000,
      maxBytes: 256 * 1024
    });

    let manifestText = manifestBuf.toString('utf8');
    if (!manifestText.includes('#EXTM3U')) {
      throw new Error('Playlist HLS tidak valid');
    }

    let entries = manifestText
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#'));

    if (entries.length === 0) {
      throw new Error('Playlist HLS tidak memiliki segmen aktif');
    }

    // Jika master playlist merujuk ke sub-playlist .m3u8
    const firstEntryUrl = new URL(entries[0], currentPlaylistUrl).toString();
    if (firstEntryUrl.includes('.m3u8')) {
      currentPlaylistUrl = firstEntryUrl;
      const subResp = await fetchWhitelistedBuffer(currentPlaylistUrl, {
        timeoutMs: 8000,
        maxBytes: 256 * 1024
      });
      manifestText = subResp.buffer.toString('utf8');
      entries = manifestText
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(l => l && !l.startsWith('#'));

      if (entries.length === 0) {
        throw new Error('Sub-playlist HLS kosong');
      }
    }

    // Ambil segmen video terbaru (.ts / .m4s)
    const latestSegmentUrl = new URL(entries[entries.length - 1], currentPlaylistUrl).toString();
    const { buffer: segmentBuf } = await fetchWhitelistedBuffer(latestSegmentUrl, {
      timeoutMs: 10000,
      maxBytes: 3 * 1024 * 1024
    });

    if (segmentBuf.length < 1024) {
      throw new Error('Segmen video CCTV kosong atau rusak');
    }

    const jpegBuffer = await decodeMediaBufferToJpeg(segmentBuf);
    if (jpegBuffer.length > 500 * 1024) {
      throw new Error('Frame JPEG hasil ekstraksi melebihi batas 500 KB');
    }

    return `data:image/jpeg;base64,${jpegBuffer.toString('base64')}`;
  }

  throw new Error('Kamera tidak memiliki URL sumber aktif');
}
