import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import Hls from 'hls.js';
import { ShieldCheck, Filter, Layers, Video, Sparkles, RefreshCw, X, AlertTriangle } from 'lucide-react';

function CctvViewer({ camera }) {
  const videoRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  const isHlsSource = Boolean(camera?.stream_url && camera.stream_url.toLowerCase().includes('.m3u8'));
  const directSnapshotUrl = camera?.snapshot_url || (!isHlsSource ? camera?.stream_url : null);

  const [renderMode, setRenderMode] = useState(isHlsSource ? 'HLS' : 'SNAPSHOT');
  const [useAnonymousCors, setUseAnonymousCors] = useState(true);
  const [snapshotTick, setSnapshotTick] = useState(() => Date.now());
  const [reloadNonce, setReloadNonce] = useState(0);
  const [streamError, setStreamError] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisError, setAnalysisError] = useState(null);

  // Reset state saat kamera berganti
  useEffect(() => {
    const nextIsHls = Boolean(camera?.stream_url && camera.stream_url.toLowerCase().includes('.m3u8'));
    setRenderMode(nextIsHls ? 'HLS' : 'SNAPSHOT');
    setUseAnonymousCors(true);
    setSnapshotTick(Date.now());
    setStreamError(false);
    setAnalysisResult(null);
    setAnalysisError(null);
  }, [camera]);

  // Lifecycle HLS Player (.m3u8) dengan cleanup hls.destroy()
  useEffect(() => {
    if (renderMode !== 'HLS' || !camera?.stream_url) return undefined;

    let hls = null;
    const video = videoRef.current;
    if (!video) return undefined;

    setStreamError(false);

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30
      });
      hls.loadSource(camera.stream_url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setStreamError(false);
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          // Jika gagal karena atribut CORS pada stream pihak ketiga, coba ulang tanpa crossOrigin
          if (useAnonymousCors) {
            setUseAnonymousCors(false);
          } else if (camera?.snapshot_url) {
            setRenderMode('SNAPSHOT');
          } else {
            setStreamError(true);
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = camera.stream_url;
      video.play().catch(() => {});
    } else if (camera?.snapshot_url) {
      setRenderMode('SNAPSHOT');
    } else {
      setStreamError(true);
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [camera, renderMode, useAnonymousCors, reloadNonce]);

  // Auto-refresh tiap 4 detik jika menggunakan sumber live snapshot JPEG
  useEffect(() => {
    if (renderMode !== 'SNAPSHOT' || !directSnapshotUrl) return undefined;

    const timer = setInterval(() => {
      setSnapshotTick(Date.now());
    }, 4000);

    return () => clearInterval(timer);
  }, [renderMode, directSnapshotUrl]);

  const activeSnapshotSrc = directSnapshotUrl
    ? `${directSnapshotUrl}${directSnapshotUrl.includes('?') ? '&' : '?'}t=${snapshotTick}`
    : null;

  const handleManualReload = () => {
    setStreamError(false);
    setSnapshotTick(Date.now());
    setReloadNonce(n => n + 1);
  };

  const handleCaptureAndAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    let imageBase64 = null;
    try {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');

        if (renderMode === 'HLS' && videoRef.current && videoRef.current.videoWidth > 0) {
          ctx.drawImage(videoRef.current, 0, 0, 640, 360);
          const candidate = canvas.toDataURL('image/jpeg', 0.7);
          if (candidate && candidate.length > 1400) {
            imageBase64 = candidate;
          }
        } else if (renderMode === 'SNAPSHOT' && imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
          ctx.drawImage(imgRef.current, 0, 0, 640, 360);
          const candidate = canvas.toDataURL('image/jpeg', 0.7);
          if (candidate && candidate.length > 1400) {
            imageBase64 = candidate;
          }
        }
      }
    } catch (err) {
      // Canvas terkena proteksi CORS browser; server akan mengambil frame asli langsung dari whitelist
      console.warn('Canvas CORS fallback ke server snapshot asli:', err.message);
      imageBase64 = null;
    }

    try {
      const res = await fetch('/api/ai/analyze-cctv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          camera_id: camera.id,
          imageBase64: imageBase64 || undefined,
          fallback_server_snapshot: !imageBase64
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menganalisis snapshot CCTV.');
      }
      setAnalysisResult(data.analysis);
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-3 mt-3">
      {/* Hidden canvas untuk capture frame JPEG 640x360 quality 0.7 */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* Video HLS / Live Snapshot JPEG Player */}
      <div className="relative w-full h-44 sm:h-52 bg-slate-950 rounded-xl overflow-hidden border border-slate-700 flex items-center justify-center">
        {renderMode === 'HLS' ? (
          <video
            key={`${camera.id}-${useAnonymousCors ? 'cors' : 'nocors'}-${reloadNonce}`}
            ref={videoRef}
            playsInline
            autoPlay
            muted
            crossOrigin={useAnonymousCors ? 'anonymous' : undefined}
            onError={() => {
              if (useAnonymousCors) {
                setUseAnonymousCors(false);
              } else if (camera?.snapshot_url) {
                setRenderMode('SNAPSHOT');
              } else {
                setStreamError(true);
              }
            }}
            className="w-full h-full object-cover"
          />
        ) : activeSnapshotSrc ? (
          <img
            ref={imgRef}
            src={activeSnapshotSrc}
            alt={`Live CCTV ${camera.name}`}
            onLoad={() => setStreamError(false)}
            onError={() => setStreamError(true)}
            className="w-full h-full object-cover"
          />
        ) : null}

        {streamError && (
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-xs flex flex-col items-center justify-center p-3 text-center text-xs text-slate-300 space-y-1.5">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-white">Feed Kamera Sedang Tidak Terjangkau</span>
            <span className="text-[11px] text-slate-400">
              Sumber stream ({camera.channel_code}) sedang sibuk atau terputus sementara. Tekan muat ulang atau coba titik kamera terdekat.
            </span>
          </div>
        )}

        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-[10px] font-bold text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>{renderMode === 'HLS' ? 'LIVE HLS STREAM' : 'LIVE SNAPSHOT (4S)'}</span>
        </div>

        <button
          type="button"
          onClick={handleManualReload}
          title="Muat ulang tayangan CCTV"
          className="absolute top-2 right-2 p-1.5 rounded-md bg-black/65 hover:bg-black/80 text-slate-200 border border-white/15 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tombol Analisis AI Snapshot */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          onClick={handleCaptureAndAnalyze}
          disabled={isAnalyzing}
          className="bubble-sm flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
        >
          {isAnalyzing ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <span>Memindai AI Vision...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analisis AI Snapshot (Gemini Vision)</span>
            </>
          )}
        </button>
      </div>

      {/* Error Notifikasi */}
      {analysisError && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          ⚠️ {analysisError}
        </div>
      )}

      {/* Badge Hasil Analisis AI */}
      {analysisResult && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-bold text-slate-900">Hasil Analisis Visual AI:</span>
            <span className={`px-2 py-0.5 rounded-full font-black text-[10px] border ${
              analysisResult.risk_level === 'KRITIS' || analysisResult.risk_level === 'SIAGA'
                ? 'bg-red-600 text-white border-red-700'
                : analysisResult.risk_level === 'WASPADA'
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-emerald-600 text-white border-emerald-700'
            }`}>
              {analysisResult.risk_level}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Status Genangan</span>
              <strong className={analysisResult.is_flooded ? 'text-red-600' : 'text-emerald-700'}>
                {analysisResult.is_flooded ? `Tergenang (~${analysisResult.estimated_water_cm} cm)` : 'Normal (Kering)'}
              </strong>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Lalu Lintas</span>
              <strong className="text-slate-800">
                {analysisResult.traffic_condition}
              </strong>
            </div>
          </div>

          <p className="text-slate-700 text-[11px] leading-relaxed italic bg-white p-2 rounded-lg border border-slate-200">
            &ldquo;{analysisResult.summary}&rdquo;
          </p>

          <div className="text-[10px] text-slate-500 flex items-center justify-between">
            <span>Model: {analysisResult.model_used || 'gemini-3-flash-preview'}</span>
            <span>{new Date(analysisResult.analyzed_at).toLocaleTimeString('id-ID')} WIB</span>
          </div>
        </div>
      )}

      {/* Detail Lokasi & Sumber */}
      <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-100">
        <p><strong>Sumber Feed:</strong> {camera.source}</p>
        <p className="text-slate-500">{camera.description}</p>
      </div>
    </div>
  );
}

export default function PublicMap({ areas = [], reports = [], currentRole = 'PUBLIC', onSelectArea, onSelectReport }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const polygonsLayerRef = useRef(null);
  const cctvLayerRef = useRef(null);

  const [filterType, setFilterType] = useState('ALL');
  const [selectedItem, setSelectedItem] = useState(null);
  const [cctvCameras, setCctvCameras] = useState([]);

  // Fetch Daftar CCTV Whitelist Resmi
  useEffect(() => {
    fetch('/api/cctv/cameras')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.cameras)) {
          setCctvCameras(data.cameras);
        }
      })
      .catch(err => console.warn('Gagal memuat kamera CCTV:', err.message));
  }, []);

  // Initialize Map Once
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Centered around Jakarta Timur / Selatan (Ciliwung basin: Kampung Melayu, Bidara Cina, Tebet)
    const map = L.map(mapContainerRef.current, {
      center: [-6.2200, 106.8450],
      zoom: 12,
      zoomControl: true,
    });

    // OpenStreetMap standard tile layer (100% Free, No API key required)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    polygonsLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    cctvLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Layers when areas, reports, cctv, or filter changes
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current || !polygonsLayerRef.current || !cctvLayerRef.current) return;

    markersLayerRef.current.clearLayers();
    polygonsLayerRef.current.clearLayers();
    cctvLayerRef.current.clearLayers();

    const isPublic = currentRole === 'PUBLIC' || currentRole === 'NGO';

    // 1. Render RT/RW Areas Boundaries
    areas.forEach(area => {
      const areaHasReports = reports.some(r => r.rt_rw_id === area.id);
      if (areaHasReports && area.geom_polygon && area.geom_polygon.length > 0) {
        const polygon = L.polygon(area.geom_polygon, {
          color: '#0284c7',
          weight: 2,
          opacity: 0.8,
          fillColor: '#38bdf8',
          fillOpacity: 0.12,
          dashArray: '4, 4'
        }).addTo(polygonsLayerRef.current);

        polygon.bindTooltip(
          `<strong>${area.kelurahan}</strong><br/>${area.rt_code} ${area.rw_code}<br/><span style="font-size:11px;color:#0284c7;">Pusat Wilayah RT Agregat</span>`,
          { sticky: true }
        );
      }
    });

    // 2. Render Markers Laporan Warga
    if (filterType !== 'CCTV') {
      if (isPublic) {
        // Sesuai UU PDP: Render ONLY RT Aggregated Center points
        areas.forEach(area => {
          const areaReports = reports.filter(r => r.rt_rw_id === area.id);
          const filtered = filterType === 'ALL' 
            ? areaReports 
            : areaReports.filter(r => r.hazard_type === filterType);

          if (filtered.length === 0) return;

          const count = filtered.length;
          const hasFlood = filtered.some(r => r.hazard_type === 'Flood');
          const hasClogged = filtered.some(r => r.hazard_type === 'Clogged_Drain');

          let bgColor = '#0284c7';
          if (hasFlood) bgColor = '#ef4444';
          else if (hasClogged) bgColor = '#f59e0b';

          const icon = L.divIcon({
            className: 'custom-rt-marker',
            html: `
              <div style="
                background: ${bgColor};
                color: white;
                width: 36px;
                height: 36px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 800;
                font-size: 13px;
                border: 3px solid rgba(255,255,255,0.9);
                box-shadow: 0 4px 14px rgba(0,0,0,0.4);
                cursor: pointer;
              ">
                ${count > 0 ? count : 'RT'}
              </div>
            `,
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          });

          const marker = L.marker([area.geom_center.lat, area.geom_center.lng], { icon })
            .addTo(markersLayerRef.current);

          marker.on('click', () => {
            setSelectedItem({
              type: 'AREA_AGGREGATE',
              area,
              reports: filtered
            });
            if (onSelectArea) onSelectArea(area);
          });
        });
      } else {
        // VERIFIED RT LEADER VIEW: Exact GPS locations visible
        reports.forEach(report => {
          if (filterType !== 'ALL' && report.hazard_type !== filterType) return;

          const loc = report.exact_location || { lat: -6.2285, lng: 106.8650 };
          let iconColor = '#0284c7';
          let symbol = '💧';

          if (report.hazard_type === 'Clogged_Drain') {
            iconColor = '#f59e0b';
            symbol = '🚧';
          } else if (report.hazard_type === 'Trash') {
            iconColor = '#8b5cf6';
            symbol = '🗑️';
          } else if (report.hazard_type === 'Flood') {
            iconColor = '#ef4444';
            symbol = '🌊';
          }

          const icon = L.divIcon({
            className: 'verified-exact-marker',
            html: `
              <div style="
                background: ${iconColor};
                color: white;
                padding: 4px 8px;
                border-radius: 9999px;
                font-weight: 700;
                font-size: 11px;
                display: flex;
                align-items: center;
                gap: 4px;
                border: 2px solid white;
                box-shadow: 0 4px 12px rgba(0,0,0,0.35);
                white-space: nowrap;
              ">
                <span>${symbol}</span>
                <span>${report.hazard_type_label || report.hazard_type}</span>
              </div>
            `,
            iconSize: [120, 30],
            iconAnchor: [60, 15]
          });

          const marker = L.marker([loc.lat, loc.lng], { icon })
            .addTo(markersLayerRef.current);

          marker.on('click', () => {
            setSelectedItem({
              type: 'REPORT_EXACT',
              report
            });
            if (onSelectReport) onSelectReport(report);
          });
        });
      }
    }

    // 3. Render Layer CCTV Pantau Banjir (Terisolasi, tidak mengganggu marker laporan)
    if (filterType === 'ALL' || filterType === 'CCTV') {
      cctvCameras.forEach(camera => {
        const cctvIcon = L.divIcon({
          className: 'custom-cctv-marker',
          html: `
            <div style="
              background: #0f172a;
              color: #38bdf8;
              width: 32px;
              height: 32px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              border: 2px solid #38bdf8;
              box-shadow: 0 4px 12px rgba(15,23,42,0.5);
              cursor: pointer;
            ">
              📹
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const marker = L.marker([camera.lat, camera.lng], { icon: cctvIcon })
          .addTo(cctvLayerRef.current);

        marker.bindTooltip(
          `<strong>${camera.name}</strong><br/><span style="font-size:11px;color:#0284c7;">CCTV Pantau Banjir (${camera.region})</span>`,
          { sticky: true }
        );

        marker.on('click', () => {
          setSelectedItem({
            type: 'CCTV_CAMERA',
            camera
          });
        });
      });
    }
  }, [areas, reports, cctvCameras, currentRole, filterType]);

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-blue-200/90 shadow-md bg-white/90">
      {/* Bar Atas: Badge Privasi UU PDP & Filter Kategori */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 p-3 bg-white/95 border-b border-blue-100">
        {currentRole === 'PUBLIC' || currentRole === 'NGO' ? (
          <div className="flex items-center gap-2 text-xs text-slate-800 min-w-0">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="leading-snug">
              <span className="font-bold text-blue-950">Peta Wilayah RT (Aman UU PDP):</span>{' '}
              <span className="text-slate-600">Titik rumah warga disamarkan demi privasi.</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-slate-800 min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="leading-snug">
              <span className="font-bold text-emerald-900">Mode Pengurus RT:</span>{' '}
              <span className="text-slate-700">Menampilkan titik lokasi presisi untuk gotong royong.</span>
            </div>
          </div>
        )}

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs shrink-0">
          <button
            onClick={() => setFilterType('ALL')}
            className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-full font-bold cursor-pointer ${
              filterType === 'ALL' ? 'bg-blue-600 text-white shadow-xs' : 'bg-blue-50/70 text-slate-700 hover:bg-blue-100/70 border border-blue-100'
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => setFilterType('Clogged_Drain')}
            className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 cursor-pointer ${
              filterType === 'Clogged_Drain' ? 'bg-amber-500 text-white shadow-xs' : 'bg-blue-50/70 text-slate-700 hover:bg-amber-50 border border-blue-100'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white shrink-0"></span>
            Saluran
          </button>
          <button
            onClick={() => setFilterType('Trash')}
            className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 cursor-pointer ${
              filterType === 'Trash' ? 'bg-purple-600 text-white shadow-xs' : 'bg-blue-50/70 text-slate-700 hover:bg-purple-50 border border-blue-100'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-purple-600 border border-white shrink-0"></span>
            Sampah
          </button>
          <button
            onClick={() => setFilterType('Flood')}
            className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 cursor-pointer ${
              filterType === 'Flood' ? 'bg-red-600 text-white shadow-xs' : 'bg-blue-50/70 text-slate-700 hover:bg-red-50 border border-blue-100'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 border border-white shrink-0"></span>
            Banjir
          </button>
          <button
            onClick={() => setFilterType(filterType === 'CCTV' ? 'ALL' : 'CCTV')}
            className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-full font-bold flex items-center gap-1.5 cursor-pointer ${
              filterType === 'CCTV' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-blue-50/70 text-indigo-900 hover:bg-indigo-50 border border-indigo-200'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-indigo-600" />
            <span>CCTV Pantau ({cctvCameras.length})</span>
          </button>
        </div>
      </div>

      {/* Area Kanvas Peta */}
      <div className="relative w-full h-[360px] sm:h-[440px] lg:h-[480px]">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Info jika belum ada laporan sama sekali */}
        {reports.length === 0 && !selectedItem && filterType !== 'CCTV' && (
          <div className="absolute bottom-3 left-3 right-3 z-10 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-blue-200 shadow-md max-w-lg text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <strong className="text-blue-950 block">Peta Siaga Real-Time</strong>
              <span>Titik CCTV aktif dan laporan warga terpantau langsung di seluruh wilayah DKI Jakarta.</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold shrink-0">
              Siaga Real-Time
            </span>
          </div>
        )}

        {/* Bottom Floating Legend / Selected Item Card */}
        {selectedItem && (
          <div className="absolute bottom-3 left-3 right-3 z-10 bg-white/95 backdrop-blur-md p-4 rounded-2xl border-2 border-blue-500 shadow-2xl animate-fade-in max-w-lg text-slate-900 max-h-[75%] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                    selectedItem.type === 'CCTV_CAMERA'
                      ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      : 'bg-blue-50 text-blue-800 border-blue-200'
                  }`}>
                    {selectedItem.type === 'CCTV_CAMERA'
                      ? `CCTV Pantau Banjir (${selectedItem.camera.region})`
                      : selectedItem.type === 'AREA_AGGREGATE'
                      ? 'Data Wilayah RT'
                      : 'Detail Laporan Warga'}
                  </span>
                  {selectedItem.type !== 'CCTV_CAMERA' && (
                    <span className="text-xs font-semibold text-slate-600">
                      {selectedItem.type === 'AREA_AGGREGATE' ? selectedItem.area.kota : selectedItem.report.kelurahan}
                    </span>
                  )}
                </div>

                <h4 className="text-base font-extrabold text-slate-900 mt-1">
                  {selectedItem.type === 'CCTV_CAMERA'
                    ? selectedItem.camera.name
                    : selectedItem.type === 'AREA_AGGREGATE'
                    ? `${selectedItem.area.kelurahan} (${selectedItem.area.rt_code} ${selectedItem.area.rw_code})`
                    : selectedItem.report.hazard_type_label}
                </h4>
              </div>

              <button
                onClick={() => setSelectedItem(null)}
                className="text-slate-700 hover:text-red-600 font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 cursor-pointer"
              >
                ✕ Tutup
              </button>
            </div>

            {selectedItem.type === 'CCTV_CAMERA' ? (
              <CctvViewer camera={selectedItem.camera} />
            ) : selectedItem.type === 'AREA_AGGREGATE' ? (
              <div className="mt-3 text-xs text-slate-700 space-y-1.5">
                <div className="flex items-center justify-between bg-slate-100 p-2.5 rounded-lg border border-slate-200">
                  <span className="font-semibold">Total Laporan di Wilayah Ini:</span>
                  <strong className="text-blue-700 text-sm">{selectedItem.reports.length} laporan</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Pos Pantau Terkait:</span>
                  <span className="font-bold text-slate-900">{selectedItem.area.monitoring_post}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Daya Resapan Air:</span>
                  <span className="font-bold text-amber-800">{selectedItem.area.water_retention_capacity}</span>
                </div>
              </div>
            ) : (
              <div className="mt-3 text-xs text-slate-700 space-y-1.5">
                <p className="text-slate-900 font-medium">{selectedItem.report.description}</p>
                <div className="flex items-center justify-between bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                  <span className="text-slate-700 font-semibold">Alamat Presisi:</span>
                  <span className="font-bold text-emerald-900">{selectedItem.report.exact_location?.address}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Pelapor:</span>
                  <span className="font-bold text-slate-900">{selectedItem.report.reporter_name} ({selectedItem.report.reporter_phone})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Tingkat Keparahan AI:</span>
                  <span className="text-amber-800 font-bold">{selectedItem.report.ai_suggested_severity}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
