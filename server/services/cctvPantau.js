// ============================================================================
// WHITELIST CCTV PEMANTAU JAKARTA (AKTIF & TERVERIFIKASI HTTP 200)
// ============================================================================
// Seluruh titik kamera di bawah ini telah diverifikasi merespons HTTP 200
// secara real-time (manifest HLS .m3u8 & segmen video .ts aktif dengan CORS).
// Terkunci di whitelist server untuk keamanan ketat (anti-SSRF & anti-injection).

import http from 'http';
import https from 'https';
import { spawn } from 'child_process';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

const FFMPEG_BIN = ffmpegInstaller?.path || 'ffmpeg';

export const CCTV_WHITELIST = [
  // -------------------------------------------------------------
  // 1. JAKARTA UTARA (Pluit, Tanjung Priok, Koja & Kelapa Gading)
  // -------------------------------------------------------------
  {
    id: 'cctv-jktutara-pluit',
    name: 'Simpang Susun Pluit KM 24+800 (Kawasan Waduk Pluit)',
    region: 'Jakarta Utara',
    lat: -6.1265,
    lng: 106.7942,
    channel_code: 'CMNP_PLUIT_03',
    stream_type: 'hls',
    stream_url: 'https://cctv.citramarga.com/hls/cam3-interchange-pluit/stream.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Citra Marga (Ruas Cawang - Pluit)',
    description: 'Pemantauan genangan koridor hilir Pluit, Penjaringan, dan akses sekitar Waduk Pluit.'
  },
  {
    id: 'cctv-jktutara-priok',
    name: 'Simpang Susun Tanjung Priok KM 13+200 (Sungai Bambu)',
    region: 'Jakarta Utara',
    lat: -6.1219,
    lng: 106.8926,
    channel_code: 'CMNP_PRIOK_02',
    stream_type: 'hls',
    stream_url: 'https://cctv.citramarga.com/hls/cam2-interchange-priok/stream.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Citra Marga (Ruas Tanjung Priok)',
    description: 'Pemantauan kondisi drainase dan arus lalu lintas koridor Yos Sudarso dan Sungai Bambu.'
  },
  {
    id: 'cctv-jktutara-koja',
    name: 'Akses Tanjung Priok KM 63+000 (Koja - Kali Lagoa)',
    region: 'Jakarta Utara',
    lat: -6.1087,
    lng: 106.9058,
    channel_code: 'ATP_KOJA_761',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/131194518355658410125310.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Akses Tanjung Priok)',
    description: 'Pemantauan visual cuaca pesisir utara Koja dan potensi rob jalur logistik Pelabuhan Priok.'
  },
  {
    id: 'cctv-jktutara-plumpang',
    name: 'Koridor Plumpang - Rawa Badak KM 67+200',
    region: 'Jakarta Utara',
    lat: -6.1428,
    lng: 106.8908,
    channel_code: 'ATP_PLUMPANG_771',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/356285838211375724458124.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Koridor Plumpang)',
    description: 'Pemantauan genangan jalan arteri Plumpang Semper dan aliran Kali Sunter hilir.'
  },
  {
    id: 'cctv-jktutara-kelapagading',
    name: 'Kelapa Gading Boulevard KM 22+670 (Kali Sunter)',
    region: 'Jakarta Utara',
    lat: -6.1561,
    lng: 106.8979,
    channel_code: 'JTD_KLP_GADING_78',
    stream_type: 'hls',
    stream_url: 'https://camera.jtd.co.id/camera/share/tios/2/78/index.m3u8',
    snapshot_url: null,
    source: 'Jakarta Tollroad Development (Kelapa Gading)',
    description: 'Titik pantau utama kawasan rawan genangan Boulevard Kelapa Gading dan Sunter Jaya.'
  },

  // -------------------------------------------------------------
  // 2. JAKARTA PUSAT & KORIDOR DALAM KOTA (Casablanca - Kuningan)
  // -------------------------------------------------------------
  {
    id: 'cctv-jktpusat-casablanca',
    name: 'Akses Ramp Casablanca - Kuningan (Koridor Dalam Kota)',
    region: 'Jakarta Pusat & Selatan',
    lat: -6.2241,
    lng: 106.8436,
    channel_code: 'KKDM_CASABLANCA_35',
    stream_type: 'hls',
    stream_url: 'https://cctv.kkdm.co.id/api/cctv/1/35/index.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & KKDM (Koridor Casablanca - Tebet)',
    description: 'Pemantauan arus lalu lintas dan genangan jalur penghubung pusat kota menuju Tebet dan Kampung Melayu.'
  },

  // -------------------------------------------------------------
  // 3. JAKARTA TIMUR (Cawang, Cipinang, Kalimalang & Cakung)
  // -------------------------------------------------------------
  {
    id: 'cctv-jkttimur-cawang',
    name: 'Simpang Susun Cawang KM 00+400 (Hilir Ciliwung Timur)',
    region: 'Jakarta Timur',
    lat: -6.2458,
    lng: 106.8732,
    channel_code: 'CMNP_CAWANG_01',
    stream_type: 'hls',
    stream_url: 'https://cctv.citramarga.com/hls/cam1-interchange-cawang/stream.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Citra Marga (Simpang Cawang)',
    description: 'Pemantauan titik temu arus timur Jakarta dekat aliran Kali Ciliwung Cawang dan MT Haryono.'
  },
  {
    id: 'cctv-jkttimur-pasargembrong',
    name: 'Loop Pasar Gembrong - Cipinang Besar (Kali Cipinang)',
    region: 'Jakarta Timur',
    lat: -6.2248,
    lng: 106.8772,
    channel_code: 'KKDM_GEMBRONG_37',
    stream_type: 'hls',
    stream_url: 'https://cctv.kkdm.co.id/api/cctv/1/37/index.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & KKDM (Becakayu Seksi Cipinang)',
    description: 'Pemantauan langsung sekitar Jatinegara, Pasar Gembrong, dan lintasan Kali Cipinang.'
  },
  {
    id: 'cctv-jkttimur-cipinangmelayu',
    name: 'Koridor Kalimalang - Cipinang Melayu KM 02+000',
    region: 'Jakarta Timur',
    lat: -6.2370,
    lng: 106.8774,
    channel_code: 'KKDM_CIPINANG_03',
    stream_type: 'hls',
    stream_url: 'https://cctv.kkdm.co.id/api/cctv/1/3/index.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & KKDM (Koridor Kalimalang)',
    description: 'Monitoring kondisi cuaca, lalu lintas, dan potensi luapan kawasan padat RT/RW Cipinang Melayu.'
  },
  {
    id: 'cctv-jkttimur-durensawit',
    name: 'Koridor Kalimalang - Duren Sawit KM 03+000',
    region: 'Jakarta Timur',
    lat: -6.2401,
    lng: 106.8841,
    channel_code: 'KKDM_KALIMALANG_04',
    stream_type: 'hls',
    stream_url: 'https://cctv.kkdm.co.id/api/cctv/1/4/index.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & KKDM (Saluran Tarum Barat)',
    description: 'Pemantauan visual sepanjang Saluran Kalimalang dan akses jalan arteri Duren Sawit.'
  },
  {
    id: 'cctv-jkttimur-pulogebang',
    name: 'Pulo Gebang - Cakung KM 28+600 (Banjir Kanal Timur)',
    region: 'Jakarta Timur',
    lat: -6.1882,
    lng: 106.9408,
    channel_code: 'JTD_PULOGEBANG_35',
    stream_type: 'hls',
    stream_url: 'https://camera.jtd.co.id/camera/share/tios/4/35/index.m3u8',
    snapshot_url: null,
    source: 'Jakarta Tollroad Development (Cakung - Pulo Gebang)',
    description: 'Pemantauan cuaca dan genangan wilayah timur Cakung dekat alur Banjir Kanal Timur (BKT).'
  },

  // -------------------------------------------------------------
  // 4. JAKARTA SELATAN (Pondok Pinang, Fatmawati, Ampera & Ragunan)
  // -------------------------------------------------------------
  {
    id: 'cctv-jktselatan-pondokpinang',
    name: 'Pondok Pinang KM 21+300 (DAS Kali Pesanggrahan)',
    region: 'Jakarta Selatan',
    lat: -6.2914,
    lng: 106.7839,
    channel_code: 'JORRS_PDK_PINANG_784',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/743206696886685995011480.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (JORR Selatan)',
    description: 'Pemantauan kawasan cekungan Pondok Pinang dan limpasan hulu Kali Pesanggrahan.'
  },
  {
    id: 'cctv-jktselatan-fatmawati',
    name: 'Simpang Fatmawati - Cilandak KM 23+000',
    region: 'Jakarta Selatan',
    lat: -6.2922,
    lng: 106.7984,
    channel_code: 'JORRS_FATMAWATI_787',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/121810470572829194057319.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (JORR Selatan)',
    description: 'Monitoring intensitas hujan dan genangan koridor TB Simatupang - Cilandak Barat.'
  },
  {
    id: 'cctv-jktselatan-ampera',
    name: 'Gerbang Ampera - Kemang Selatan (DAS Kali Krukut)',
    region: 'Jakarta Selatan',
    lat: -6.2921,
    lng: 106.8134,
    channel_code: 'JORRS_AMPERA_773',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/645733666909706688403926.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (JORR Selatan)',
    description: 'Pemantauan jalur selatan Kemang - Ampera di sekitar daerah aliran Kali Krukut.'
  },
  {
    id: 'cctv-jktselatan-ragunan',
    name: 'Underpass Tunnel Ragunan - Pasar Minggu',
    region: 'Jakarta Selatan',
    lat: -6.2994,
    lng: 106.8331,
    channel_code: 'JORRS_RAGUNAN_816',
    stream_type: 'hls',
    stream_url: 'https://pub2.hk-opt.com/LiveApp/streams/531345685980475209810923.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & Hutama Karya (Tunnel Ragunan)',
    description: 'Titik kritis pemantauan genangan cekungan underpass Ragunan dan Tanjung Barat.'
  },

  // -------------------------------------------------------------
  // 5. JAKARTA BARAT (Cengkareng, Kembangan, Meruya & Joglo)
  // -------------------------------------------------------------
  {
    id: 'cctv-jktbarat-rawabuaya',
    name: 'Rawa Buaya - Cengkareng KM 7+950 (Cengkareng Drain)',
    region: 'Jakarta Barat',
    lat: -6.1872,
    lng: 106.7306,
    channel_code: 'JORRW1_RAWABUAYA_1256',
    stream_type: 'hls',
    stream_url: 'https://cctvjorrw1.com/KM/7+950B.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & JORR W1 (Cengkareng - Rawa Buaya)',
    description: 'Pemantauan titik rawan genangan Rawa Buaya dekat saluran pembuangan Cengkareng Drain.'
  },
  {
    id: 'cctv-jktbarat-kembangan',
    name: 'Kembangan - Puri Indah KM 4+900 (DAS Kali Angke)',
    region: 'Jakarta Barat',
    lat: -6.2121,
    lng: 106.7418,
    channel_code: 'JORRW1_KEMBANGAN_1521',
    stream_type: 'hls',
    stream_url: 'https://cctvjorrw1.com/JLB/KM4+900B.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & JORR W1 (Kembangan)',
    description: 'Monitoring visual koridor Kembangan Selatan dan limpasan sekitar Kali Angke.'
  },
  {
    id: 'cctv-jktbarat-meruya',
    name: 'Meruya Selatan - Joglo KM 3+415',
    region: 'Jakarta Barat',
    lat: -6.2237,
    lng: 106.7485,
    channel_code: 'JORRW1_MERUYA_1258',
    stream_type: 'hls',
    stream_url: 'https://cctvjorrw1.com/JLB/KM3+415B.m3u8',
    snapshot_url: null,
    source: 'Bina Marga & JORR W1 (Meruya - Joglo)',
    description: 'Pemantauan kelancaran akses evakuasi dan kondisi genangan kawasan Meruya dan Joglo.'
  }
];

export function getAllCameras() {
  return CCTV_WHITELIST;
}

export function getCameraById(id) {
  if (!id) return null;
  return CCTV_WHITELIST.find(cam => cam.id === id) || null;
}

export function isValidCameraId(id) {
  return Boolean(getCameraById(id));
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
