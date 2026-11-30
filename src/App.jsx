import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import PublicMap from './components/PublicMap';
import ReportModal from './components/ReportModal';
import RtLeaderDashboard from './components/RtLeaderDashboard';
import NgoDashboard from './components/NgoDashboard';
import AdminDashboard from './components/AdminDashboard';
import WaveBackground from './components/WaveBackground';
import TelegramSimulatorModal from './components/TelegramSimulatorModal';
import RegisterModal from './components/RegisterModal';
import LoginModal from './components/LoginModal';
import ImpactStatsBar from './components/ImpactStatsBar';
import { 
  Camera, ShieldCheck, Flame, CheckCircle, Sparkles, MapPin,
  Bell, HelpCircle, Info, X, Clock, Droplets, CheckCircle2, AlertTriangle,
  Users, BarChart3, Layers, Activity
} from 'lucide-react';

export default function App() {
  const [currentRole, setCurrentRole] = useState('PUBLIC'); // 'PUBLIC' | 'RT_LEADER' | 'NGO' | 'ADMIN'
  const [isAdminRoute, setIsAdminRoute] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname.startsWith('/admin') || window.location.hash === '#admin';
  });
  const [areas, setAreas] = useState([]);
  const [reports, setReports] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [evacuations, setEvacuations] = useState([]);
  const [bpbdPosts, setBpbdPosts] = useState([]);
  const [bmkgForecast, setBmkgForecast] = useState({});
  const [ruleStatus, setRuleStatus] = useState(null);
  const [telegramMessages, setTelegramMessages] = useState([]);
  const [stats, setStats] = useState({});
  const [botUsername, setBotUsername] = useState('NexaSiagaBot');
  const [users, setUsers] = useState([]);

  // Modals & Navigation Panels
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isTelegramModalOpen, setIsTelegramModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isHowToModalOpen, setIsHowToModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState('peran'); // 'peran' | 'bobot' | 'alur'
  const [proactiveAdvisory, setProactiveAdvisory] = useState(null);

  const [loggedInUser, setLoggedInUser] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeTelegramToken, setActiveTelegramToken] = useState('TOKEN_RT04_KM89');
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleLoginSuccess = (user, token) => {
    setLoggedInUser(user);
    if (token) {
      localStorage.setItem('nexa_auth_token', token);
      localStorage.setItem('nexa_user', JSON.stringify(user));
    }
    if (user.role === 'RT_Leader') {
      setCurrentRole('RT_LEADER');
      if (user.telegram_subscribe_token) {
        setActiveTelegramToken(user.telegram_subscribe_token);
      }
      showToast(`Selamat datang di Pusat Komando RT/RW, ${user.full_name}!`);
    } else if (user.role === 'NGO' || user.role === 'Resident') {
      setCurrentRole('NGO');
      if (user.telegram_subscribe_token) {
        setActiveTelegramToken(user.telegram_subscribe_token);
      }
      showToast(`Selamat datang di Halaman Portal Relawan, ${user.full_name}!`);
    } else if (user.role === 'Admin') {
      setCurrentRole('ADMIN');
      setIsAdminRoute(true);
      if (window.location.pathname !== '/admin') {
        window.history.pushState({}, '', '/admin');
      }
      showToast(`Selamat datang di Dashboard Admin (Pemilik Web)!`);
    }
    fetchData(token, user.role);
  };

  const handleLogout = () => {
    localStorage.removeItem('nexa_auth_token');
    localStorage.removeItem('nexa_user');
    setLoggedInUser(null);
    setIsTelegramModalOpen(false);
    setCurrentRole('PUBLIC');
    if (isAdminRoute) {
      setIsAdminRoute(false);
      window.history.pushState({}, '', '/');
    }
    showToast("Anda telah keluar ke Halaman Utama Warga.");
    fetchData(null, 'PUBLIC');
  };

  // Pantau perubahan URL (/admin atau #admin)
  useEffect(() => {
    const checkRoute = () => {
      const isAdm = window.location.pathname.startsWith('/admin') || window.location.hash === '#admin';
      setIsAdminRoute(isAdm);
    };
    window.addEventListener('popstate', checkRoute);
    window.addEventListener('hashchange', checkRoute);
    return () => {
      window.removeEventListener('popstate', checkRoute);
      window.removeEventListener('hashchange', checkRoute);
    };
  }, []);

  // Restore authenticated session on initial mount
  useEffect(() => {
    const token = localStorage.getItem('nexa_auth_token');
    const savedUserStr = localStorage.getItem('nexa_user');
    if (token && savedUserStr) {
      try {
        const savedUser = JSON.parse(savedUserStr);
        setLoggedInUser(savedUser);
      } catch (e) {
        localStorage.removeItem('nexa_auth_token');
        localStorage.removeItem('nexa_user');
      }
    }
  }, []);

  // Fetch all core system data
  const fetchData = async (overrideToken, overrideRole) => {
    try {
      const token = overrideToken !== undefined ? overrideToken : localStorage.getItem('nexa_auth_token');
      const role = overrideRole !== undefined ? overrideRole : currentRole;
      const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};

      const shouldFetchVerified = Boolean(
        token && (
          role === 'RT_LEADER' ||
          role === 'NGO' ||
          role === 'ADMIN' ||
          role === 'Admin' ||
          isAdminRoute
        )
      );

      const [
        areasRes, 
        reportsRes, 
        tasksRes, 
        evacsRes, 
        ruleRes, 
        bpbdRes, 
        bmkgRes, 
        tgRes, 
        statsRes,
        botInfoRes,
        usersRes,
        proactiveRes
      ] = await Promise.all([
        fetch('/api/areas').then(r => r.json()),
        fetch(shouldFetchVerified ? '/api/reports/verified' : '/api/reports/public', { headers: authHeaders }).then(r => r.json()),
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/evacuations').then(r => r.json()),
        fetch('/api/rule-engine/status').then(r => r.json()),
        fetch('/api/bpbd/posts').then(r => r.json()),
        fetch('/api/bmkg/weather').then(r => r.json()),
        fetch('/api/telegram/messages', { headers: authHeaders }).then(r => r.json()).catch(() => ({ messages: [] })),
        fetch('/api/stats').then(r => r.json()),
        fetch('/api/telegram/info').then(r => r.json()).catch(() => ({ bot_username: 'NexaSiagaBot' })),
        fetch('/api/auth/users', { headers: authHeaders }).then(r => r.json()).catch(() => ({ users: [] })),
        fetch('/api/ai/proactive-brief').then(r => r.json()).catch(() => ({ success: false }))
      ]);

      if (areasRes.success) setAreas(areasRes.areas);
      if (reportsRes.success) setReports(reportsRes.reports);
      if (tasksRes.success) setTasks(tasksRes.tasks);
      if (evacsRes.success) setEvacuations(evacsRes.evacuations);
      if (ruleRes.success) setRuleStatus(ruleRes);
      if (bpbdRes.success) setBpbdPosts(bpbdRes.posts);
      if (bmkgRes.success) setBmkgForecast(bmkgRes.forecast);
      if (tgRes.success) setTelegramMessages(tgRes.messages);
      if (statsRes.success) setStats(statsRes.metrics);
      if (botInfoRes?.bot_username) setBotUsername(botInfoRes.bot_username);
      if (usersRes?.users) setUsers(usersRes.users);
      if (proactiveRes?.success) setProactiveAdvisory(proactiveRes.advisory);
    } catch (err) {
      console.error("Error fetching NEXA data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [currentRole]);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('nexa_auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  const ensureLoggedIn = () => {
    const token = localStorage.getItem('nexa_auth_token');
    if (!token) {
      showToast("Silakan klik Masuk (Login) sebagai Pengurus RT / NGO terlebih dahulu.");
      setIsLoginModalOpen(true);
      return false;
    }
    return true;
  };

  const handleVerifyReport = async (reportId, status) => {
    if (!ensureLoggedIn()) return;
    try {
      const res = await fetch(`/api/reports/${reportId}/verify`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memverifikasi laporan");
      showToast(status === 'Verified' ? "✓ Laporan berhasil dikonfirmasi!" : "Laporan ditolak.");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateTask = async (taskPayload) => {
    if (!ensureLoggedIn()) return;
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(taskPayload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat tugas gotong royong");
      showToast("✓ Jadwal Gotong Royong diterbitkan & dikirim ke Telegram!");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCompleteTask = async ({ taskId, after_photo_url }) => {
    if (!ensureLoggedIn()) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}/complete`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ after_photo_url })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyelesaikan tugas");
      showToast("✓ Saluran berhasil dibersihkan sebelum hujan!");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleHandleEvacuation = async ({ id, handled_by_ngo_id, dispatch_notes }) => {
    if (!ensureLoggedIn()) return;
    try {
      const res = await fetch(`/api/evacuations/${id}/handle`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ handled_by_ngo_id, dispatch_notes })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengerahkan armada SAR");
      showToast("✓ Bantuan Relawan & Armada SAR berhasil dikerahkan!");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateEvacuation = async (payload) => {
    try {
      const res = await fetch('/api/evacuations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showToast("✓ Permintaan evakuasi banjir berhasil dicatat!");
        fetchData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSimulateRuleEngine = async (params) => {
    try {
      const res = await fetch('/api/rule-engine/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (data.success) {
        showToast("✓ Simulasi berhasil dievaluasi oleh Rule-Engine!");
        fetchData();
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSimulateTelegramWebhook = async (payload) => {
    try {
      const token = localStorage.getItem('nexa_auth_token');
      const res = await fetch('/api/telegram/simulate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-simulator-request': 'true',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showToast("✓ Bot Telegram berhasil disinkronkan!");
        fetchData();
      } else {
        alert(data.message || data.error);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const activeTasksList = tasks.filter(t => t.status === 'In_Progress');
  const totalHistoryItems = reports.length + evacuations.length;

  // HALAMAN KHUSUS PEMILIK WEB (/admin) - TERPISAH DARI WEB PUBLIK WARGA
  if (isAdminRoute || currentRole === 'ADMIN') {
    return (
      <>
        <AdminDashboard
          areas={areas}
          reports={reports}
          tasks={tasks}
          evacuations={evacuations}
          bpbdPosts={bpbdPosts}
          bmkgForecast={bmkgForecast}
          ruleStatus={ruleStatus}
          users={users}
          stats={stats}
          loggedInUser={loggedInUser}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onRefresh={() => fetchData()}
          onOpenTelegram={loggedInUser ? () => setIsTelegramModalOpen(true) : undefined}
          onBackToPublic={() => {
            setIsTelegramModalOpen(false);
            setIsAdminRoute(false);
            setCurrentRole('PUBLIC');
            window.history.pushState({}, '', '/');
            fetchData(null, 'PUBLIC');
          }}
        />
        {loggedInUser && loggedInUser.role === 'Admin' && (
          <TelegramSimulatorModal
            isOpen={isTelegramModalOpen}
            onClose={() => setIsTelegramModalOpen(false)}
            messages={telegramMessages}
            onSimulateWebhook={handleSimulateTelegramWebhook}
            token={activeTelegramToken}
            botUsername={botUsername}
          />
        )}
      </>
    );
  }

  return (
    <div className="relative min-h-screen text-slate-900 flex flex-col font-sans overflow-x-clip">
      <WaveBackground />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-emerald-600 text-white px-5 py-3.5 rounded-2xl font-bold text-xs md:text-sm shadow-xl flex items-center gap-2 max-w-md ml-auto">
          <CheckCircle className="w-5 h-5 text-white shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Bar (Putih Bersih dengan Lonceng Riwayat & Menu Garis 3) */}
      <Navbar
        currentRole={currentRole}
        onRoleChange={(nextRole) => {
          if (nextRole === 'PUBLIC') setIsTelegramModalOpen(false);
          setCurrentRole(nextRole);
        }}
        bpbdAlert="Siaga 3"
        bmkgForecast={bmkgForecast}
        onOpenTelegram={loggedInUser && currentRole !== 'PUBLIC' ? () => setIsTelegramModalOpen(true) : undefined}
        onOpenRegister={() => setIsRegisterModalOpen(true)}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onOpenHistory={() => setIsHistoryModalOpen(true)}
        onOpenHowToReport={() => setIsHowToModalOpen(true)}
        onOpenAbout={() => setIsAboutModalOpen(true)}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        historyCount={totalHistoryItems}
        loggedInUser={loggedInUser}
        onLogout={handleLogout}
        isDemoMode={isDemoMode}
        onToggleDemoMode={() => setIsDemoMode(!isDemoMode)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto safe-px py-5 sm:py-6 space-y-6">
        
        {/* VIEW 1: TAMPILAN UTAMA WARGA (PETA BENCANA & LAPORAN) */}
        {currentRole === 'PUBLIC' && (
          <div className="space-y-6 fade-up">
            
            {/* Kartu Utama: Final NEXA Identity & Ajakan Melapor */}
            <div className="bubble p-5 sm:p-7 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="max-w-2xl space-y-2.5">
                  <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-blue-50/90 border border-blue-200 text-blue-800 text-[11px] sm:text-xs font-extrabold">
                    <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>PREVENT (Sebelum Banjir) • RESPOND (Saat Banjir) • RECOVER (Pasca Banjir)</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-blue-950 leading-snug">
                    Penilaian Risiko Banjir & Prioritas Bantuan Tingkat RT Berbantuan AI
                  </h2>
                  <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
                    Menggabungkan kondisi lingkungan <em>real-time</em>, kerentanan populasi (lansia, balita, disabilitas), dan aksesibilitas evakuasi untuk mengubah laporan warga menjadi tindakan nyata bersama <strong>RT/RW & Relawan (Volunteers)</strong>.
                  </p>
                </div>

                {/* Tombol Utama Proporsional & Nyaman Disentuh (iPhone/Android/Laptop) */}
                <div className="grid grid-cols-1 sm:grid-cols-5 lg:flex lg:flex-row items-stretch gap-3 shrink-0">
                  <button
                    onClick={() => setIsReportModalOpen(true)}
                    className="bubble-sm cta-glow sm:col-span-3 min-h-[54px] flex items-center justify-center gap-3 px-5 py-3.5 rounded-[26px] bg-gradient-to-br from-blue-500 to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-extrabold text-sm md:text-base cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" />
                    </span>
                    <span className="text-left leading-tight">
                      Kirim Laporan Bahaya / Banjir
                      <span className="block text-[11px] font-medium text-blue-100">Foto &amp; kirim, tanpa daftar</span>
                    </span>
                  </button>

                  <button
                    onClick={() => setIsHowToModalOpen(true)}
                    className="bubble-sm sm:col-span-2 min-h-[54px] flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-[26px] bg-slate-400/20 hover:bg-slate-400/30 backdrop-blur-xl border border-white/80 text-slate-800 font-bold text-xs md:text-sm shadow-inner cursor-pointer"
                  >
                    <HelpCircle className="w-5 h-5 text-blue-600 shrink-0" />
                    <span className="text-left leading-tight">
                      Cara Melapor
                      <span className="block text-[11px] font-medium text-slate-600">Panduan singkat</span>
                    </span>
                  </button>
                </div>
              </div>

              {/* 3 Pertanyaan Utama Identitas NEXA */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-blue-100 text-xs">
                <div className="lift bg-white/80 p-3.5 rounded-2xl border border-blue-100">
                  <strong className="text-blue-950 block font-extrabold mb-0.5">1. Seberapa Bahaya Banjirnya?</strong>
                  <span className="text-slate-600 leading-relaxed">Menilai <em>Flood Severity</em> (tinggi air, kecepatan naik air, dan bahaya arus/sumbatan).</span>
                </div>
                <div className="lift bg-white/80 p-3.5 rounded-2xl border border-rose-100">
                  <strong className="text-rose-900 block font-extrabold mb-0.5">2. Siapa yang Paling Berisiko?</strong>
                  <span className="text-slate-600 leading-relaxed">Mengidentifikasi lansia, balita, warga berkursi roda, dan akses jalan yang terputus.</span>
                </div>
                <div className="lift bg-white/80 p-3.5 rounded-2xl border border-emerald-100">
                  <strong className="text-emerald-900 block font-extrabold mb-0.5">3. Siapa yang Ditolong Pertama?</strong>
                  <span className="text-slate-600 leading-relaxed">Menentukan <em>Emergency Priority</em> agar RT/RW dan Relawan bergerak ke titik paling kritis.</span>
                </div>
              </div>
            </div>

            {/* ANALISIS & REKOMENDASI PROAKTIF AI (BERJALAN OTOMATIS DARI DATA BPBD & BMKG MESKI 0 LAPORAN) */}
            {proactiveAdvisory?.has_potential_risk && (
              <div className={`bubble p-5 space-y-4 border ${
                proactiveAdvisory.overall_alert_level === 'KRITIS' || proactiveAdvisory.overall_alert_level === 'SIAGA'
                  ? 'border-red-200/90 bg-red-50/70'
                  : 'border-amber-200/90 bg-amber-50/70'
              }`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        proactiveAdvisory.overall_alert_level === 'KRITIS' || proactiveAdvisory.overall_alert_level === 'SIAGA'
                          ? 'bg-red-600 text-white border-red-700'
                          : 'bg-amber-500 text-white border-amber-600'
                      }`}>
                        SIAGA DINI AI: {proactiveAdvisory.overall_alert_level}
                      </span>
                      <span className="text-[11px] font-bold text-slate-600 bg-white/90 px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-xs">
                        {proactiveAdvisory.processed_by}
                      </span>
                    </div>
                    <h3 className="text-base md:text-lg font-extrabold text-slate-900 leading-snug">
                      {proactiveAdvisory.headline}
                    </h3>
                    <p className="text-xs md:text-sm text-slate-700 leading-relaxed">
                      {proactiveAdvisory.ai_summary}
                    </p>
                  </div>
                </div>

                {proactiveAdvisory.priority_areas?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    {proactiveAdvisory.priority_areas.map((pa, idx) => (
                      <div key={idx} className="bg-white/90 backdrop-blur-sm p-3.5 rounded-2xl border border-amber-100/90 shadow-xs space-y-1">
                        <strong className="text-slate-900 block font-extrabold">📍 {pa.kelurahan}</strong>
                        <span className="text-slate-600 block">{pa.risk_reason}</span>
                        <span className="text-blue-900 font-bold block pt-0.5">Aksi: {pa.action_focus}</span>
                      </div>
                    ))}
                  </div>
                )}

                {proactiveAdvisory.citizen_advice?.length > 0 && (
                  <div className="bg-white/85 backdrop-blur-sm p-4 rounded-2xl border border-slate-200/80 text-xs space-y-1.5 shadow-xs">
                    <strong className="text-slate-900 block font-extrabold">
                      Saran Kesiapsiagaan Warga (Sebelum Hujan / Banjir):
                    </strong>
                    <ul className="space-y-1 text-slate-700">
                      {proactiveAdvisory.citizen_advice.map((tip, i) => (
                        <li key={i}>• {tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* BAGIAN UTAMA 1: PETA BENCANA & TITIK LAPORAN */}
            <div className="bubble p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-blue-950 text-base md:text-lg flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-blue-600 shrink-0" />
                    <span>Peta Bencana & Titik Laporan Lingkungan RT/RW</span>
                  </h3>
                  <p className="text-xs md:text-sm text-slate-600">
                    Klik lingkaran angka di peta untuk melihat jumlah laporan di wilayah RT tersebut.
                  </p>
                </div>
              </div>

              <PublicMap
                areas={areas}
                reports={reports}
                currentRole={currentRole}
              />
            </div>

            {/* BAGIAN UTAMA 2: DAFTAR LAPORAN WARGA TERBARU & STATUS PENANGANAN */}
            <div className="bubble p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-blue-950 text-base md:text-lg flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
                    <span>Daftar Laporan Warga Terbaru & Rekomendasi AI ({reports.length})</span>
                  </h3>
                  <p className="text-xs text-slate-600">
                    Laporan saluran/sampah diverifikasi oleh RT (Pencegahan), sedangkan laporan banjir langsung ditangani NGO/Relawan (Pasca-Bencana).
                  </p>
                </div>

                <button
                  onClick={() => setIsHistoryModalOpen(true)}
                  className="bubble-sm min-h-[38px] px-3.5 py-1.5 rounded-full bg-blue-50/90 hover:bg-blue-100 text-xs font-bold text-blue-800 border border-blue-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>Lihat Semua Riwayat Bencana</span>
                </button>
              </div>

              {reports.length === 0 ? (
                <div className="p-7 sm:p-8 text-center bg-white/75 rounded-2xl border border-blue-100 space-y-2">
                  <p className="text-sm md:text-base font-extrabold text-blue-950">
                    Belum Ada Laporan Masuk (0 Laporan)
                  </p>
                  <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
                    Sistem dimulai dalam keadaan bersih. Silakan klik tombol <strong>&quot;Kirim Laporan Bahaya / Banjir&quot;</strong> di atas untuk menguji alur laporan warga menuju Ketua RT dan Relawan.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {reports.slice(0, 6).map(r => {
                    const isFlood = r.hazard_type === 'Flood';
                    const isMismatch = Boolean(r.is_mismatch || r.ai_flag === 'Mismatch' || r.ai_flag === 'Spam');
                    const floodSev = isMismatch
                      ? 'Invalid / Low'
                      : (r.flood_severity || (r.ai_suggested_severity === 'Berat' ? 'High' : r.ai_suggested_severity === 'Ringan' ? 'Low' : 'Medium'));
                    const emergPrio = isMismatch
                      ? 'Low'
                      : (r.emergency_priority || (r.ai_suggested_severity === 'Berat' ? 'High' : r.ai_suggested_severity === 'Ringan' ? 'Low' : 'Medium'));
                    const prioBadgeClass =
                      emergPrio === 'High' || emergPrio === 'Critical'
                        ? 'text-red-900 bg-red-100 border-red-300'
                        : emergPrio === 'Medium'
                        ? 'text-amber-900 bg-amber-100 border-amber-300'
                        : isMismatch
                        ? 'text-slate-700 bg-slate-100 border-slate-300'
                        : 'text-emerald-900 bg-emerald-100 border-emerald-300';
                    return (
                      <div key={r.id} className="lift bg-white/85 border border-blue-100 rounded-2xl p-4 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              isFlood
                                ? 'bg-red-100 text-red-900 border-red-300'
                                : 'bg-blue-100 text-blue-900 border-blue-200'
                            }`}>
                              {r.hazard_type_label || r.hazard_type}
                            </span>
                            <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${prioBadgeClass}`}>
                              Priority: {isMismatch ? 'Invalid / Low' : emergPrio} (Severity: {floodSev})
                            </span>
                          </div>

                          <h4 className="font-bold text-slate-900 text-sm line-clamp-2">
                            {r.description}
                          </h4>

                          <p className="text-xs text-slate-600 font-semibold">
                            📍 {r.kelurahan} ({r.rt_code} {r.rw_code})
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-blue-100/80 flex flex-wrap items-center justify-between gap-1 text-xs">
                          <span className="font-bold text-slate-700">
                            {isFlood ? '➔ Koordinasi RT & Relawan' : '➔ Verifikasi Pencegahan RT'}
                          </span>
                          <span className={`font-extrabold ${
                            r.status === 'Verified' || r.status === 'Task_Created' || r.status === 'Closed'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}>
                            {r.status === 'Pending' ? 'Menunggu Tindakan' : 'Sudah Ditindaklanjuti'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* BAGIAN UTAMA 3: JADWAL GOTONG ROYONG AKTIF */}
            {activeTasksList.length > 0 && (
              <div className="bubble border-2 border-emerald-300/80 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-emerald-600 shrink-0" />
                    <h3 className="font-extrabold text-slate-900 text-base md:text-lg">
                      Kegiatan Gotong Royong Pencegahan Sebelum Hujan
                    </h3>
                  </div>
                  <span className="text-xs bg-amber-100 text-amber-900 px-3 py-1 rounded-full border border-amber-300 font-extrabold">
                    ⏱ Target Sebelum Hujan BMKG
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeTasksList.map(task => (
                    <div key={task.id} className="lift bg-white/85 p-4 rounded-2xl border border-blue-100 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <strong className="text-slate-900 block text-sm md:text-base font-extrabold">{task.title}</strong>
                          <span className="text-xs font-semibold text-slate-600">{task.kelurahan}</span>
                        </div>
                        <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold shrink-0">
                          {task.rain_forecast_note}
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 bg-white p-3 rounded-xl border border-slate-200 font-sans whitespace-pre-line leading-relaxed">
                        {task.sop_action_plan}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 pt-1">
                        <span>Pengurus: <strong>{task.verified_by_name}</strong></span>
                        <span className="text-emerald-800 font-extrabold">{task.volunteers_count} Warga Terlibat</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ringkasan Dampak */}
            <ImpactStatsBar metrics={stats} />
          </div>
        )}

        {/* VIEW 2: DASBOR KETUA RT (FOKUS VERIFIKASI PENCEGAHAN PRA-HUJAN) */}
        {currentRole === 'RT_LEADER' && (
          <div className="animate-fade-in">
            <RtLeaderDashboard
              reports={reports}
              tasks={tasks}
              areas={areas}
              users={users}
              proactiveAdvisory={proactiveAdvisory}
              loggedInUser={loggedInUser}
              onVerifyReport={handleVerifyReport}
              onCreateTask={handleCreateTask}
              onCompleteTask={handleCompleteTask}
              onOpenTelegram={(token) => {
                if (!loggedInUser) return;
                if (token) setActiveTelegramToken(token);
                setIsTelegramModalOpen(true);
              }}
              onSwitchToNgo={() => setCurrentRole('NGO')}
            />
          </div>
        )}

        {/* VIEW 3: PORTAL RELAWAN (VOLUNTEERS) & DUKUNGAN NGO */}
        {currentRole === 'NGO' && (
          <div className="animate-fade-in">
            <NgoDashboard
              reports={reports}
              tasks={tasks}
              evacuations={evacuations}
              areas={areas}
              users={users}
              stats={stats}
              proactiveAdvisory={proactiveAdvisory}
              loggedInUser={loggedInUser}
              onOpenTelegram={loggedInUser ? () => setIsTelegramModalOpen(true) : undefined}
              onVerifyReport={handleVerifyReport}
              onCompleteTask={handleCompleteTask}
              onHandleEvacuation={handleHandleEvacuation}
              onCreateEvacuation={handleCreateEvacuation}
            />
          </div>
        )}

      </main>

      {/* MODAL 1: FORMULIR LAPORAN WARGA */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        areas={areas}
        onReportSubmitted={(newReport) => {
          if (newReport?.hazard_type === 'Flood') {
            showToast("Laporan Banjir diterima & langsung diteruskan ke Tim NGO/Relawan!");
          } else {
            showToast("Laporan diterima & diteruskan ke Ketua RT serta Relawan!");
          }
          fetchData();
        }}
      />

      {/* MODAL 2: LONCENG RIWAYAT BENCANA & AKTIVITAS */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 backdrop-blur-sm overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-3xl bg-white/95 backdrop-blur-xl border border-blue-200 rounded-[26px] shadow-2xl p-5 sm:p-6 text-slate-900 my-4 max-h-[88dvh] flex flex-col">
            <div className="flex items-start sm:items-center justify-between gap-3 pb-4 border-b border-blue-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-800 border border-amber-300 shrink-0">
                  <Bell className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-blue-950">
                    Riwayat Bencana & Catatan Aktivitas Lingkungan
                  </h3>
                  <p className="text-xs md:text-sm text-slate-600">
                    Rekam jejak peringatan cuaca BMKG, laporan banjir warga, gotong royong RT, dan evakuasi NGO
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="bubble-sm min-h-[40px] shrink-0 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-300 font-bold text-xs cursor-pointer"
              >
                ✕ Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1">
              {/* Info Status Pintu Air & Cuaca Saat Ini */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900 uppercase">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>Peringatan Cuaca & Pintu Air Terkini</span>
                </div>
                <p className="text-xs md:text-sm font-bold text-slate-900">
                  {bmkgForecast?.active_warning?.headline || "Waspada Potensi Hujan Sedang-Lebat di DKI Jakarta"}
                </p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-700 font-semibold">
                  {bpbdPosts.slice(0, 3).map(p => (
                    <span key={p.id} className="bg-white px-2.5 py-1 rounded-lg border border-amber-200">
                      {p.name}: <strong>{p.status} ({p.water_level_cm} cm)</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Riwayat Evakuasi Banjir (NGO & Relawan) */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-rose-600" />
                  <span>Riwayat Bencana Banjir & Evakuasi Relawan/NGO ({evacuations.length})</span>
                </h4>
                <div className="space-y-2.5">
                  {evacuations.map(ev => (
                    <div key={ev.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 text-sm">{ev.kelurahan} ({ev.rt_code} {ev.rw_code})</strong>
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 font-bold border border-red-200">
                            Tinggi Air: {ev.water_depth_cm !== null && ev.water_depth_cm !== undefined && ev.water_depth_cm !== '' ? `${ev.water_depth_cm} cm` : 'Belum Diketahui'}
                          </span>
                        </div>
                        <p className="text-slate-700">{ev.vulnerable_details}</p>
                        {ev.dispatch_notes && (
                          <p className="text-emerald-800 font-semibold">Tindakan NGO: {ev.dispatch_notes}</p>
                        )}
                      </div>
                      <span className={`px-3 py-1 rounded-lg font-extrabold border ${
                        ev.status === 'Dispatched'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}>
                        {ev.status === 'Dispatched' ? `Ditangani (${ev.handled_by_name})` : 'Menunggu Evakuasi NGO'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Riwayat Semua Laporan Warga */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span>Riwayat Laporan Lingkungan Warga ({reports.length})</span>
                </h4>
                <div className="space-y-2.5">
                  {reports.map(r => (
                    <div key={r.id} className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-1 max-w-xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-slate-900">{r.hazard_type_label || r.hazard_type}</span>
                          <span className="text-slate-600 font-semibold">• {r.kelurahan} ({r.rt_code} {r.rw_code})</span>
                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                            AI: {r.ai_suggested_severity || 'Sedang'}
                          </span>
                        </div>
                        <p className="text-slate-700">{r.description}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2.5 py-1 rounded-lg font-bold border ${
                          r.status === 'Pending'
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                        }`}>
                          {r.status === 'Pending' ? 'Menunggu Tindakan' : 'Sudah Diverifikasi'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-blue-100 flex justify-end">
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="bubble-sm min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs md:text-sm cursor-pointer"
              >
                Tutup Riwayat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: PANDUAN CARA MENGIRIM LAPORAN (RAMAH ORANG TUA) */}
      {isHowToModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 backdrop-blur-sm overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-xl bg-white/95 backdrop-blur-xl border border-blue-200 rounded-[26px] shadow-2xl p-5 sm:p-6 text-slate-900 my-4 max-h-[88dvh] overflow-y-auto space-y-5">
            <div className="flex items-start sm:items-center justify-between gap-3 pb-3 border-b border-blue-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2.5 rounded-2xl bg-blue-100 text-blue-700 border border-blue-200 shrink-0">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-blue-950">Cara Mengirim Laporan Warga</h3>
                  <p className="text-xs md:text-sm text-slate-600">Panduan singkat 3 langkah mudah tanpa perlu login</p>
                </div>
              </div>
              <button
                onClick={() => setIsHowToModalOpen(false)}
                className="bubble-sm min-h-[40px] shrink-0 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 font-bold text-xs border border-slate-300 cursor-pointer"
              >
                ✕ Tutup
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-800">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-extrabold flex items-center justify-center shrink-0">
                  1
                </div>
                <div>
                  <strong className="text-slate-900 block text-base">Tekan Tombol "Kirim Laporan Bahaya / Banjir"</strong>
                  <p className="text-xs md:text-sm text-slate-600 mt-0.5 leading-relaxed">
                    Pilih jenis masalah: apakah <strong>Saluran Mampet / Sampah</strong> (untuk pencegahan sebelum hujan) atau <strong>Banjir / Darurat</strong> (untuk bantuan evakuasi).
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-extrabold flex items-center justify-center shrink-0">
                  2
                </div>
                <div>
                  <strong className="text-slate-900 block text-base">Ambil Foto & Pilih Wilayah RT Anda</strong>
                  <p className="text-xs md:text-sm text-slate-600 mt-0.5 leading-relaxed">
                    Gunakan tombol <strong>Buka Kamera HP</strong> untuk memotret kondisi got atau genangan air, lalu tulis keterangan singkat lokasi patokannya.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-extrabold flex items-center justify-center shrink-0">
                  3
                </div>
                <div>
                  <strong className="text-slate-900 block text-base">AI Menganalisis & Meneruskan ke RT dan Relawan/NGO</strong>
                  <p className="text-xs md:text-sm text-slate-600 mt-0.5 leading-relaxed">
                    • Laporan <strong>Pencegahan (Saluran/Sampah)</strong> diverifikasi oleh <strong>Ketua RT</strong> untuk jadwal gotong royong warga.<br />
                    • Laporan <strong>Banjir & Pasca-Bencana</strong> langsung muncul di <strong>Dasbor NGO & Relawan</strong> lengkap dengan rekomendasi AI untuk segera ditangani!
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-blue-100 flex flex-col-reverse sm:flex-row justify-end gap-2.5">
              <button
                onClick={() => setIsHowToModalOpen(false)}
                className="bubble-sm min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs md:text-sm cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  setIsHowToModalOpen(false);
                  setIsReportModalOpen(true);
                }}
                className="bubble-sm min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs md:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Coba Kirim Laporan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: TENTANG COMMUNITY NEXA SIAGART */}
      {isAboutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 backdrop-blur-sm overflow-y-auto animate-fade-in">
          <div className="bubble relative w-full max-w-2xl bg-white/95 backdrop-blur-xl border border-blue-200/80 rounded-[26px] shadow-2xl p-5 sm:p-6 text-slate-900 my-4 max-h-[90dvh] flex flex-col gap-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-blue-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2.5 rounded-2xl bg-blue-100 text-blue-700 border border-blue-200 shrink-0">
                  <Info className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-blue-950">Tentang NEXA SiagaRT</h3>
                  <p className="text-xs md:text-sm text-slate-600">Sistem Peringatan Dini dan Mitigasi Banjir Berbasis Komunitas</p>
                </div>
              </div>
              <button
                onClick={() => setIsAboutModalOpen(false)}
                className="bubble-sm min-h-[40px] shrink-0 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 font-bold text-xs border border-slate-300 cursor-pointer"
              >
                ✕ Tutup
              </button>
            </div>

            {/* Modern Pill Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setAboutTab('peran')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  aboutTab === 'peran'
                    ? 'bg-white text-blue-950 shadow-sm border border-blue-200/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Users className="w-4 h-4 shrink-0 text-blue-600" />
                <span>Peran Komunitas</span>
              </button>

              <button
                type="button"
                onClick={() => setAboutTab('bobot')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  aboutTab === 'bobot'
                    ? 'bg-white text-blue-950 shadow-sm border border-blue-200/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0 text-indigo-600" />
                <span>Bobot AI</span>
              </button>

              <button
                type="button"
                onClick={() => setAboutTab('alur')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  aboutTab === 'alur'
                    ? 'bg-white text-blue-950 shadow-sm border border-blue-200/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>Alur &amp; Data</span>
              </button>
            </div>

            {/* Isi Tab */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 text-xs md:text-sm text-slate-800 leading-relaxed">
              {/* TAB 1: PERAN KOMUNITAS */}
              {aboutTab === 'peran' && (
                <div className="space-y-3">
                  <p className="text-slate-600 text-xs">
                    NEXA SiagaRT menghubungkan seluruh elemen warga dalam satu alur terkoordinasi untuk pencegahan dini dan tanggap darurat banjir.
                  </p>

                  <div className="space-y-2.5">
                    {/* Warga */}
                    <div className="bg-white/90 backdrop-blur-md border border-blue-100 rounded-2xl p-3.5 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-extrabold text-blue-950">
                          <div className="p-1.5 rounded-lg bg-blue-100 text-blue-600">
                            <Camera className="w-4 h-4" />
                          </div>
                          <span>Warga Lingkungan</span>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          Pelapor Cepat
                        </span>
                      </div>
                      <ul className="text-slate-700 space-y-1 pl-1">
                        <li>• Melaporkan sumbatan saluran, genangan air, atau tumpukan sampah dengan foto dan catatan singkat.</li>
                        <li>• Pelaporan instan tanpa harus membuat akun terlebih dahulu.</li>
                        <li>• Identitas dan privasi wajah otomatis disamarkan sesuai prinsip UU Perlindungan Data Pribadi (UU PDP).</li>
                      </ul>
                    </div>

                    {/* Ketua RT/RW */}
                    <div className="bg-white/90 backdrop-blur-md border border-emerald-100 rounded-2xl p-3.5 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-extrabold text-emerald-950">
                          <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <span>Ketua RT / RW</span>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Verifikator &amp; Komando
                        </span>
                      </div>
                      <ul className="text-slate-700 space-y-1 pl-1">
                        <li>• Memvalidasi laporan masuk dari warga di lingkungan setempat.</li>
                        <li>• Menerbitkan tugas gotong royong warga sebelum musim hujan tiba.</li>
                        <li>• Menyiarkan pengumuman siaga dan arahan evakuasi ke seluruh warga.</li>
                        <li>• Akun aktif dan dapat digunakan setelah disetujui Admin.</li>
                      </ul>
                    </div>

                    {/* Relawan / NGO */}
                    <div className="bg-white/90 backdrop-blur-md border border-rose-100 rounded-2xl p-3.5 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-extrabold text-rose-950">
                          <div className="p-1.5 rounded-lg bg-rose-100 text-rose-600">
                            <Flame className="w-4 h-4" />
                          </div>
                          <span>Relawan / NGO</span>
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                          Eksekutor Lapangan
                        </span>
                      </div>
                      <ul className="text-slate-700 space-y-1 pl-1">
                        <li>• Mengeksekusi tugas pencegahan fisik seperti pembersihan drainase dan gorong-gorong.</li>
                        <li>• Mendahulukan evakuasi warga kelompok paling rentan saat banjir darurat terjadi.</li>
                        <li>• Mendukung penyaluran bantuan logistik. Akun aktif setelah disetujui Admin.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: BOBOT AI */}
              {aboutTab === 'bobot' && (
                <div className="space-y-3">
                  <div className="bg-white/90 backdrop-blur-md border border-indigo-100 rounded-2xl p-3.5 shadow-sm space-y-1">
                    <div className="flex items-center gap-2 font-extrabold text-indigo-950">
                      <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>Empat Indikator Penilaian Risiko AI (Urgency != Flood Depth)</span>
                    </div>
                    <p className="text-slate-600 text-xs">
                      Berlandaskan kerangka kerja kebencanaan UNDRR, Australian Institute for Disaster Resilience (Guideline 7.3), BPBD DKI Jakarta, dan UK Environment Agency. AI memprioritaskan keselamatan jiwa kelompok rentan di atas sekadar ukuran fisik genangan air.
                    </p>
                  </div>

                  {/* 4 Cards with Badges & Modern Progress Bars */}
                  <div className="space-y-2.5">
                    {/* Faktor 1: Physical Flood Hazard (40%) */}
                    <div className="bg-white/90 backdrop-blur-md border border-blue-100 rounded-2xl p-3.5 shadow-sm space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-blue-950">Physical Flood Hazard</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-700 border border-blue-200">
                          40% Bobot
                        </span>
                      </div>
                      <div className="w-full bg-blue-50 rounded-full h-2 overflow-hidden border border-blue-100">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-full rounded-full w-[40%]" />
                      </div>
                      <p className="text-slate-700 text-xs">
                        Tinggi air, kecepatan naik air, dan potensi bahaya arus deras atau puing hanyut.
                      </p>
                    </div>

                    {/* Faktor 2: Population Vulnerability (30%) */}
                    <div className="bg-white/90 backdrop-blur-md border border-rose-100 rounded-2xl p-3.5 shadow-sm space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-rose-950">Population Vulnerability</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-700 border border-rose-200">
                          30% Bobot
                        </span>
                      </div>
                      <div className="w-full bg-rose-50 rounded-full h-2 overflow-hidden border border-rose-100">
                        <div className="bg-gradient-to-r from-rose-500 to-rose-600 h-full rounded-full w-[30%]" />
                      </div>
                      <p className="text-slate-700 text-xs">
                        Balita, lansia 60+, pengguna kursi roda atau disabilitas, ibu hamil, dan warga rentan yang tinggal sendiri.
                      </p>
                    </div>

                    {/* Faktor 3: Population Exposure (15%) */}
                    <div className="bg-white/90 backdrop-blur-md border border-amber-100 rounded-2xl p-3.5 shadow-sm space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-amber-950">Population Exposure</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-200">
                          15% Bobot
                        </span>
                      </div>
                      <div className="w-full bg-amber-50 rounded-full h-2 overflow-hidden border border-amber-100">
                        <div className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full w-[15%]" />
                      </div>
                      <p className="text-slate-700 text-xs">
                        Jumlah warga terdampak, fasilitas kritis (gardu listrik, posko), dan akses jalan pemukiman yang terputus.
                      </p>
                    </div>

                    {/* Faktor 4: Evacuation & Response Capacity (15%) */}
                    <div className="bg-white/90 backdrop-blur-md border border-emerald-100 rounded-2xl p-3.5 shadow-sm space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-emerald-950">Evacuation &amp; Response Capacity</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                          15% Bobot
                        </span>
                      </div>
                      <div className="w-full bg-emerald-50 rounded-full h-2 overflow-hidden border border-emerald-100">
                        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-full rounded-full w-[15%]" />
                      </div>
                      <p className="text-slate-700 text-xs">
                        Keterjangkauan jalur evakuasi, jarak pos pengungsian, dan ketersediaan relawan tanggap bencana di lokasi.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ALUR & DATA */}
              {aboutTab === 'alur' && (
                <div className="space-y-3">
                  {/* 3 Langkah Fase */}
                  <div className="space-y-2">
                    <span className="font-extrabold text-blue-950 text-xs uppercase tracking-wide block">
                      3 Langkah Fase Penanganan
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="bg-white/90 backdrop-blur-md border border-emerald-100 rounded-2xl p-3 shadow-sm space-y-1">
                        <span className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                          Fase 1: PREVENT
                        </span>
                        <p className="font-bold text-slate-900 text-xs">Pencegahan Dini</p>
                        <p className="text-slate-600 text-xs">
                          RT dan relawan memverifikasi laporan sumbatan saluran serta membersihkan drainase sebelum hujan deras turun.
                        </p>
                      </div>

                      <div className="bg-white/90 backdrop-blur-md border border-rose-100 rounded-2xl p-3 shadow-sm space-y-1">
                        <span className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
                          Fase 2: RESPOND
                        </span>
                        <p className="font-bold text-slate-900 text-xs">Tanggap Darurat</p>
                        <p className="text-slate-600 text-xs">
                          AI memisahkan keparahan genangan dari prioritas evakuasi agar warga paling rentan segera diselamatkan lebih dulu.
                        </p>
                      </div>

                      <div className="bg-white/90 backdrop-blur-md border border-blue-100 rounded-2xl p-3 shadow-sm space-y-1">
                        <span className="inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                          Fase 3: RECOVER
                        </span>
                        <p className="font-bold text-slate-900 text-xs">Pemulihan Lingkungan</p>
                        <p className="text-slate-600 text-xs">
                          Dokumentasi dampak kerusakan, distribusi logistik darurat, dan evaluasi kesiapsiagaan lingkungan warga.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Sumber Data & Validasi */}
                  <div className="space-y-2 pt-1">
                    <span className="font-extrabold text-blue-950 text-xs uppercase tracking-wide block">
                      Sumber Data &amp; Kendali Manusia
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-3 shadow-sm space-y-1">
                        <p className="font-bold text-slate-900 text-xs">Pintu Air: BPBD DKI Jakarta</p>
                        <p className="text-slate-600 text-xs">
                          Pemantauan Tinggi Muka Air (TMA) dan status siaga pos pintu air utama secara real-time.
                        </p>
                      </div>

                      <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-3 shadow-sm space-y-1">
                        <p className="font-bold text-slate-900 text-xs">Peringatan Dini: BMKG</p>
                        <p className="text-slate-600 text-xs">
                          Integrasi data peringatan dini cuaca ekstrem berbasis Common Alerting Protocol (CAP).
                        </p>
                      </div>

                      <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-3 shadow-sm space-y-1">
                        <p className="font-bold text-slate-900 text-xs">Cuaca: Open-Meteo API</p>
                        <p className="text-slate-600 text-xs">
                          Prakiraan curah hujan per jam, intensitas presipitasi, dan kecepatan angin tingkat lokal.
                        </p>
                      </div>

                      <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-3 shadow-sm space-y-1">
                        <p className="font-bold text-slate-900 text-xs">Kendali: Human-in-the-Loop</p>
                        <p className="text-slate-600 text-xs">
                          AI berfungsi sebagai pendukung keputusan. Keputusan tindakan akhir selalu di tangan Ketua RT dan Relawan.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-blue-100 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                NEXA SiagaRT • Menjaga Lingkungan Bersama
              </span>
              <button
                onClick={() => setIsAboutModalOpen(false)}
                className="bubble-sm w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs md:text-sm cursor-pointer ml-auto"
              >
                Mengerti &amp; Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Telegram Bot Simulator Modal - Hanya dirender setelah login & di luar halaman publik */}
      {loggedInUser && currentRole !== 'PUBLIC' && (
        <TelegramSimulatorModal
          isOpen={isTelegramModalOpen}
          onClose={() => setIsTelegramModalOpen(false)}
          messages={telegramMessages}
          onSimulateWebhook={handleSimulateTelegramWebhook}
          token={activeTelegramToken}
          botUsername={botUsername}
        />
      )}

      {/* Registration Modal */}
      <RegisterModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        areas={areas}
        onRegistered={(newUser, token) => {
          if (newUser && token) {
            handleLoginSuccess(newUser, token);
          } else {
            showToast("Pengajuan akun tersimpan! Menunggu persetujuan (ACC) Admin sebelum dapat Login.");
            fetchData();
          }
        }}
      />

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Footer Bersih di Atas Ombak Air */}
      <footer className="relative z-10 mt-auto border-t border-blue-100/90 bg-white/80 backdrop-blur-md pt-5 safe-bottom text-xs text-slate-600">
        <div className="max-w-7xl mx-auto safe-px flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-blue-950">NEXA SiagaRT</span>
            <span>• Sistem Pencegahan RT & Tanggap Bencana Relawan/NGO</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-slate-600 font-semibold">
            <span>Integrasi Cuaca BMKG & BPBD</span>
            <span>•</span>
            <span>Sesuai UU PDP</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
