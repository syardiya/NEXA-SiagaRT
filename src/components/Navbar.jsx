import React, { useState } from 'react';
import { 
  Shield, CloudRain, Users, Eye, AlertTriangle, Send, 
  UserPlus, LogOut, Lock, SlidersHorizontal, Menu, X, 
  Bell, MapPin, HelpCircle, Info, Camera, CheckCircle2
} from 'lucide-react';

export default function Navbar({ 
  currentRole, 
  onRoleChange, 
  bpbdAlert, 
  bmkgForecast, 
  onOpenTelegram, 
  onOpenRegister, 
  onOpenLogin,
  onOpenHistory,
  onOpenHowToReport,
  onOpenAbout,
  onOpenReportModal,
  historyCount = 0,
  loggedInUser,
  onLogout,
  isDemoMode,
  onToggleDemoMode
}) {
  const [countdownText, setCountdownText] = useState('Memuat...');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  React.useEffect(() => {
    const update = () => {
      const targetTimeStr = bmkgForecast?.active_warning?.expected_heavy_rain;
      if (!targetTimeStr) {
        setCountdownText(bmkgForecast?.active_warning?.is_active ? 'Siaga Cuaca' : 'Kondusif');
        return;
      }
      const targetMs = new Date(targetTimeStr).getTime();
      const diffSec = Math.floor((targetMs - Date.now()) / 1000);

      if (diffSec <= 0) {
        setCountdownText('Hujan Berlangsung');
        return;
      }

      const h = Math.floor(diffSec / 3600);
      const m = Math.floor((diffSec % 3600) / 60);
      if (h > 0) {
        setCountdownText(`${h} jam ${m} mnt`);
      } else {
        setCountdownText(`${m} menit`);
      }
    };

    update();
    const timer = setInterval(update, 10000);
    return () => clearInterval(timer);
  }, [bmkgForecast]);

  const activeWarning = bmkgForecast?.active_warning;
  const headline = activeWarning?.headline || "Waspada Potensi Hujan Sedang-Lebat di Wilayah DKI Jakarta";

  const handleMenuAction = (fn) => {
    setIsDrawerOpen(false);
    if (fn) fn();
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-blue-100 shadow-sm safe-top">
        {/* Pita Info Cuaca BMKG - Warna Terang & Kontras Tinggi untuk Orang Tua */}
        <div className="bg-amber-50/90 border-b border-amber-200/80 safe-px py-2 text-xs md:text-sm text-slate-800">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-600 shrink-0"></span>
              <span className="font-bold text-amber-900 shrink-0">Info Cuaca BMKG:</span>
              <span className="text-slate-800 truncate font-medium">
                {headline}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-white/95 px-3 py-1 rounded-xl border border-amber-300 shadow-xs text-slate-900">
                <CloudRain className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold">Estimasi Hujan: <strong className="text-amber-800 font-bold">{countdownText}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Bar Navigasi Utama - Bersih, Hanya Logo, Lonceng Riwayat, & Garis 3 */}
        <div className="max-w-7xl mx-auto safe-px py-3 flex items-center justify-between gap-2.5">
          {/* Brand Logo (Klik untuk kembali ke Peta & Laporan Utama) */}
          <button
            onClick={() => onRoleChange('PUBLIC')}
            className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left focus:outline-none group"
          >
            <div className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md text-white font-black text-xl group-hover:from-blue-600 group-hover:to-blue-800 transition-all">
              N
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-tight text-blue-950 truncate">
                  NEXA <span className="text-blue-600">SiagaRT</span>
                </h1>
                <span className="hidden md:inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                  Siaga Banjir Warga
                </span>
              </div>
              <p className="hidden sm:block text-xs text-slate-600 font-medium truncate">
                Sistem Laporan Warga, Pencegahan RT & Evakuasi Relawan
              </p>
            </div>
          </button>

          {/* Indikator Peran Aktif (Jika bukan di halaman Publik) */}
          {currentRole !== 'PUBLIC' && (
            <div className="hidden lg:flex items-center gap-2.5 bg-blue-50/90 px-3.5 py-2 rounded-2xl border border-blue-200 shrink-0">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              <span className="text-xs font-bold text-blue-900">
                Mode Tampilan: {currentRole === 'RT_LEADER' ? 'Pusat Komando RT/RW' : 'Portal Relawan (Volunteers)'}
              </span>
              {loggedInUser && onOpenTelegram && (
                <button
                  onClick={onOpenTelegram}
                  className="bubble-sm ml-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>NEXA Bot</span>
                </button>
              )}
              <button
                onClick={() => onRoleChange('PUBLIC')}
                className="ml-1 text-xs font-bold text-blue-700 underline hover:text-blue-900 cursor-pointer"
              >
                Kembali ke Peta Utama
              </button>
            </div>
          )}

          {/* Kanan: Tombol Lonceng (Riwayat Bencana) & Tombol Garis 3 (Menu) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Fitur Lonceng: Riwayat Bencana */}
            <button
              onClick={onOpenHistory}
              className="bubble-sm relative min-h-[44px] min-w-[44px] flex items-center justify-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-2xl bg-blue-50/80 hover:bg-blue-100/80 text-blue-950 border border-blue-200/90 font-bold text-xs md:text-sm cursor-pointer"
              title="Lihat Riwayat Bencana & Aktivitas"
            >
              <Bell className={`w-5 h-5 text-blue-600 shrink-0 ${historyCount > 0 ? 'bell-ring' : ''}`} />
              <span className="hidden sm:inline">Riwayat Bencana</span>
              {historyCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-extrabold rounded-full bg-rose-600 text-white leading-none">
                  {historyCount}
                </span>
              )}
            </button>

            {/* Tombol Garis 3 (Hamburger Menu) */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="bubble-sm min-h-[44px] flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white font-bold text-xs md:text-sm shadow-sm cursor-pointer"
              aria-label="Buka Menu Navigasi"
            >
              <Menu className="w-5 h-5 shrink-0" />
              <span>Menu</span>
            </button>
          </div>
        </div>

        {/* Bar Pintas Mode Demo Juri (Hanya tampil jika Mode Demo diaktifkan dari dalam Menu Garis 3) */}
        {isDemoMode && (
          <div className="bg-blue-50/80 border-t border-blue-100 safe-px py-2.5">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Pintas Peran (Mode Demo Presentasi):</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onRoleChange('PUBLIC')}
                  className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                    currentRole === 'PUBLIC'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  1. Peta & Laporan Warga
                </button>
                <button
                  onClick={() => onRoleChange('RT_LEADER')}
                  className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                    currentRole === 'RT_LEADER'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-blue-200 hover:bg-emerald-50'
                  }`}
                >
                  2. Pusat Komando RT/RW
                </button>
                <button
                  onClick={() => onRoleChange('NGO')}
                  className={`bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                    currentRole === 'NGO'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-blue-200 hover:bg-rose-50'
                  }`}
                >
                  3. Portal Relawan (Volunteers)
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* PANEL MENU GARIS 3 (SLIDE-OVER DRAWER BISA MUNCUL & DI-CLOSE) */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-sm bg-white/95 backdrop-blur-xl h-full shadow-2xl border-l border-blue-100 flex flex-col justify-between overflow-y-auto safe-top safe-bottom">
            
            {/* Header Menu Garis 3 */}
            <div>
              <div className="p-5 border-b border-blue-100 flex items-center justify-between bg-blue-50/60">
                <div>
                  <h2 className="text-base font-extrabold text-blue-950">Menu Utama NEXA SiagaRT</h2>
                  <p className="text-xs text-slate-600">Pilih halaman atau panduan di bawah ini</p>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="bubble-sm min-h-[40px] flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-300 font-bold text-xs cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Tutup</span>
                </button>
              </div>

              {/* Bagian 1: Menu Informasi & Panduan Warga */}
              <div className="p-5 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Navigasi Warga & Informasi
                </p>

                <button
                  onClick={() => handleMenuAction(() => onRoleChange('PUBLIC'))}
                  className={`bubble-sm w-full flex items-center gap-3.5 p-3.5 rounded-2xl border text-left ${
                    currentRole === 'PUBLIC'
                      ? 'bg-blue-50 border-blue-300 text-blue-950 font-bold'
                      : 'bg-white border-slate-200 hover:bg-blue-50/50 text-slate-800 font-semibold'
                  }`}
                >
                  <div className="p-2.5 rounded-xl bg-blue-600 text-white shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Peta Bencana & Laporan</div>
                    <div className="text-xs text-slate-600">Lihat peta titik rawan & daftar laporan warga</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMenuAction(onOpenReportModal)}
                  className="bubble-sm w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-blue-300 bg-gradient-to-br from-blue-500 to-blue-700 text-white text-left shadow-sm"
                >
                  <div className="p-2.5 rounded-xl bg-white/20 text-white shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Kirim Laporan Bahaya / Banjir</div>
                    <div className="text-xs text-blue-100">Foto saluran mampet, sampah, atau banjir</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMenuAction(onOpenHowToReport)}
                  className="bubble-sm w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-blue-50/50 text-left"
                >
                  <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Cara Mengirim Laporan</div>
                    <div className="text-xs text-slate-600">Panduan mudah 3 langkah untuk warga</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMenuAction(onOpenHistory)}
                  className="bubble-sm w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-blue-50/50 text-left"
                >
                  <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 flex items-center justify-between gap-2">
                      <span className="truncate">Riwayat Bencana & Aktivitas</span>
                      {historyCount > 0 && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-900 font-extrabold shrink-0">
                          {historyCount}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600">Catatan laporan, peringatan BMKG & evakuasi</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMenuAction(onOpenAbout)}
                  className="bubble-sm w-full flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-blue-50/50 text-left"
                >
                  <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0">
                    <Info className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Tentang Komunitas NEXA SiagaRT</div>
                    <div className="text-xs text-slate-600">Peran Warga, Ketua RT &amp; Relawan/NGO</div>
                  </div>
                </button>
              </div>

              {/* Bagian 2: Akses Pengurus (RT & Relawan NGO) */}
              <div className="p-5 border-t border-blue-100 space-y-3 bg-blue-50/40">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Akses Pengurus RT & Relawan NGO
                </p>

                {loggedInUser ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="text-xs min-w-0">
                        <span className="text-slate-600 block">Sedang Login Sebagai:</span>
                        <strong className="text-slate-900 text-sm block truncate">{loggedInUser.full_name}</strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleMenuAction(() => {
                          if (loggedInUser.role === 'RT_Leader') onRoleChange('RT_LEADER');
                          else if (loggedInUser.role === 'NGO' || loggedInUser.role === 'Resident') onRoleChange('NGO');
                          else onRoleChange('ADMIN');
                        })}
                        className="bubble-sm flex-1 min-h-[44px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs text-center cursor-pointer"
                      >
                        Buka Portal Saya
                      </button>
                      <button
                        onClick={() => handleMenuAction(onLogout)}
                        className="bubble-sm min-h-[44px] py-2 px-3.5 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Keluar</span>
                      </button>
                    </div>
                    {currentRole !== 'PUBLIC' && onOpenTelegram && (
                      <button
                        onClick={() => handleMenuAction(onOpenTelegram)}
                        className="bubble-sm w-full min-h-[44px] flex items-center justify-center gap-2 p-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs shadow-xs cursor-pointer"
                      >
                        <Send className="w-4 h-4 shrink-0" />
                        <span>Buka NEXA Bot & Simulator</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      onClick={() => handleMenuAction(onOpenLogin)}
                      className="bubble-sm w-full min-h-[48px] flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 to-blue-950 hover:from-slate-800 hover:to-blue-900 text-white font-bold text-sm shadow-sm cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>Login Pengurus (RT/RW & Relawan)</span>
                    </button>

                    <button
                      onClick={() => handleMenuAction(onOpenRegister)}
                      className="bubble-sm w-full min-h-[46px] flex items-center justify-center gap-2 p-3 rounded-2xl bg-white hover:bg-blue-50 text-slate-800 border border-blue-200 font-bold text-xs cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Daftar Pengurus RT / Relawan Baru</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Drawer: Sakelar Mode Demo Juri */}
            <div className="p-4 border-t border-blue-100 bg-blue-50/70 flex items-center justify-between gap-2">
              <div className="text-xs">
                <strong className="text-slate-800 block">Mode Presentasi / Demo</strong>
                <span className="text-slate-600">Tampilkan tab pintas semua peran</span>
              </div>
              <button
                onClick={onToggleDemoMode}
                className={`bubble-sm min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold border ${
                  isDemoMode
                    ? 'bg-blue-600 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {isDemoMode ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
