import React, { useState } from 'react';
import { UserPlus, Shield, HeartHandshake, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export default function RegisterModal({ isOpen, onClose, areas = [], onRegistered }) {
  const [activeTab, setActiveTab] = useState('VOLUNTEER');
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // RT Form
  const [rtName, setRtName] = useState('');
  const [rtPhone, setRtPhone] = useState('');
  const [rtPin, setRtPin] = useState('1234');
  const [kelurahan, setKelurahan] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kota, setKota] = useState('Jakarta Timur');
  const [rwCode, setRwCode] = useState('');
  const [rtCode, setRtCode] = useState('');

  // Volunteer Form
  const [volName, setVolName] = useState('');
  const [volPhone, setVolPhone] = useState('');
  const [volPin, setVolPin] = useState('1234');
  const [volRole, setVolRole] = useState('Resident'); // 'Resident' (Relawan Warga) | 'NGO' (Relawan Organisasi)
  const [volOrg, setVolOrg] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState(areas[0]?.id || 'area-km-04-02');

  if (!isOpen) return null;

  const handleCloseModal = () => {
    setSuccessData(null);
    setErrorMsg('');
    onClose();
  };

  const handleRegisterRT = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register-rt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: rtName,
          phone_number: rtPhone,
          pin: rtPin,
          kelurahan,
          kecamatan,
          kota,
          rw_code: rwCode,
          rt_code: rtCode
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessData({
          type: 'RT',
          user: data.user,
          authToken: data.token || null,
          submittedPin: rtPin,
          title: `Pengajuan Ketua ${data.area.rt_code} ${data.area.rw_code} ${data.area.kelurahan} Terkirim!`,
          message:
            'Data pendaftaran pengurus RT Anda telah disimpan dengan status MENUNGGU PERSETUJUAN (ACC) ADMIN. Akun baru dapat digunakan untuk Login ke Pusat Komando RT/RW setelah disetujui oleh Admin.'
        });
      } else {
        setErrorMsg(data.error || 'Gagal mendaftarkan pengurus RT.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterVolunteer = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register-volunteer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: volName,
          phone_number: volPhone,
          pin: volPin,
          role: volRole,
          organization_name: volOrg,
          rt_rw_id: selectedAreaId
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessData({
          type: 'VOLUNTEER',
          user: data.user,
          authToken: data.token || null,
          submittedPin: volPin,
          title: `Pengajuan Relawan Atas Nama ${data.user.full_name} Terkirim!`,
          message:
            'Pendaftaran akun Relawan Anda telah tersimpan di sistem dengan status MENUNGGU PERSETUJUAN (ACC) ADMIN. Setelah di-ACC oleh Admin, Anda dapat langsung Login menggunakan Nomor HP dan PIN di bawah ini.'
        });
      } else {
        setErrorMsg(data.error || 'Gagal mengirim pendaftaran relawan.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishRegistration = () => {
    if (successData && onRegistered) {
      onRegistered(successData.user, successData.authToken);
    }
    setSuccessData(null);
    setErrorMsg('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bubble relative w-full max-w-lg bg-white/95 backdrop-blur-xl border border-blue-200 rounded-[26px] shadow-2xl p-5 sm:p-6 text-slate-900 my-4 max-h-[90dvh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-blue-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2.5 rounded-2xl bg-emerald-100 text-emerald-700 border border-emerald-200 shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-blue-950">Pendaftaran Relawan & Pengurus RT</h3>
              <p className="text-xs text-slate-600">Pengajuan akun pengurus diverifikasi (ACC) oleh Admin demi keamanan</p>
            </div>
          </div>
          <button
            onClick={handleCloseModal}
            className="bubble-sm min-h-[38px] min-w-[38px] shrink-0 px-2.5 py-1 text-slate-600 hover:text-red-600 rounded-xl bg-slate-100 hover:bg-red-50 border border-slate-300 font-bold text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {successData ? (
          <div className="py-5 space-y-4 text-center">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 border-2 border-amber-300 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>STATUS AKUN: MENUNGGU PERSETUJUAN (ACC) ADMIN</span>
            </div>

            <h4 className="text-base sm:text-lg font-extrabold text-blue-950 leading-snug">
              {successData.title}
            </h4>
            <p className="text-xs md:text-sm text-slate-700 max-w-md mx-auto leading-relaxed">
              {successData.message}
            </p>

            <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 text-xs text-left space-y-1.5">
              <span className="text-blue-950 font-extrabold block">Simpan Data Login Anda (Aktif Setelah Di-ACC Admin):</span>
              <div>Nama Terdaftar: <strong className="text-slate-900">{successData.user?.full_name}</strong></div>
              <div>Wilayah / Unit: <strong className="text-slate-900">{successData.user?.area_label}</strong></div>
              <div>Nomor HP Login: <strong className="text-slate-900 font-mono">{successData.user?.phone_number}</strong></div>
              <div>PIN Akses: <strong className="text-blue-700 font-mono">{successData.submittedPin || '1234'}</strong></div>
            </div>

            <button
              type="button"
              onClick={handleFinishRegistration}
              className="bubble-sm mt-2 w-full min-h-[46px] py-3 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Mengerti & Tutup</span>
            </button>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            {/* Tab Selection */}
            <div className="grid grid-cols-2 gap-2 bg-blue-50/70 p-1.5 rounded-2xl border border-blue-100">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('VOLUNTEER');
                  setErrorMsg('');
                }}
                className={`bubble-sm min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'VOLUNTEER'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/80'
                }`}
              >
                <HeartHandshake className="w-4 h-4 shrink-0" />
                <span>Daftar Jadi Relawan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('RT');
                  setErrorMsg('');
                }}
                className={`bubble-sm min-h-[42px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'RT'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/80'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Daftar Ketua RT Baru</span>
              </button>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-bold">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* TAB 1: DAFTAR RELAWAN / NGO */}
            {activeTab === 'VOLUNTEER' && (
              <form onSubmit={handleRegisterVolunteer} className="space-y-3.5 text-xs md:text-sm">
                <div className="bg-amber-50/90 p-3 rounded-2xl border border-amber-200 text-xs text-amber-950 font-medium leading-relaxed">
                  <strong>Catatan Verifikasi:</strong> Pendaftaran Relawan baru akan masuk ke antrean <strong>Menunggu ACC Admin</strong> terlebih dahulu sebelum akun dapat digunakan untuk Login ke Portal Relawan.
                </div>

                <div>
                  <label className="text-slate-800 font-bold block mb-1.5">Peran Relawan:</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVolRole('Resident')}
                      className={`bubble-sm min-h-[44px] p-2.5 rounded-2xl border-2 text-xs font-bold cursor-pointer ${
                        volRole === 'Resident'
                          ? 'bg-blue-50 border-blue-600 text-blue-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-blue-50/40'
                      }`}
                    >
                      Relawan Warga Lingkungan
                    </button>
                    <button
                      type="button"
                      onClick={() => setVolRole('NGO')}
                      className={`bubble-sm min-h-[44px] p-2.5 rounded-2xl border-2 text-xs font-bold cursor-pointer ${
                        volRole === 'NGO'
                          ? 'bg-rose-50 border-rose-600 text-rose-950'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50/40'
                      }`}
                    >
                      Relawan Komunitas / NGO
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Nama Lengkap:</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Andi Saputra"
                      value={volName}
                      onChange={(e) => setVolName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-rose-600"
                    />
                  </div>
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Nomor WhatsApp / HP (Untuk Login):</label>
                    <input
                      type="text"
                      required
                      placeholder="0857-xxxx-xxxx"
                      value={volPhone}
                      onChange={(e) => setVolPhone(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-rose-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {volRole === 'NGO' ? (
                    <div>
                      <label className="text-slate-800 font-bold block mb-1">Nama Komunitas / NGO:</label>
                      <input
                        type="text"
                        placeholder="Contoh: Karang Taruna / Tagana"
                        value={volOrg}
                        onChange={(e) => setVolOrg(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-rose-600"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-slate-800 font-bold block mb-1">Pilih Wilayah RT Terdekat:</label>
                      <select
                        value={selectedAreaId}
                        onChange={(e) => setSelectedAreaId(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-rose-600"
                      >
                        {areas.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.kelurahan} ({a.rt_code} {a.rw_code})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Buat PIN Login (4 Digit):</label>
                    <input
                      type="text"
                      required
                      value={volPin}
                      onChange={(e) => setVolPin(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono font-bold focus:outline-none focus:border-rose-600"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-blue-100">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="bubble-sm min-h-[44px] px-4 py-2 rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="bubble-sm min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Mengirim Pengajuan...' : 'Ajukan Pendaftaran Relawan'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: DAFTAR RT BARU */}
            {activeTab === 'RT' && (
              <form onSubmit={handleRegisterRT} className="space-y-3.5 text-xs md:text-sm">
                <div className="bg-emerald-50/90 p-3 rounded-2xl border border-emerald-200 text-xs text-emerald-950 font-medium leading-relaxed">
                  Pendaftaran untuk <strong>Ketua RT yang wilayahnya belum terdaftar</strong>. Pengajuan akan berstatus <strong>Menunggu ACC Admin</strong> sebelum akun dapat digunakan untuk Login ke Pusat Komando RT/RW.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Nama Lengkap Ketua RT:</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Pak H. Suryono"
                      value={rtName}
                      onChange={(e) => setRtName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Nomor WhatsApp / HP (Untuk Login):</label>
                    <input
                      type="text"
                      required
                      placeholder="0812-xxxx-xxxx"
                      value={rtPhone}
                      onChange={(e) => setRtPhone(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Nomor RT:</label>
                    <input
                      type="text"
                      required
                      placeholder="RT 06"
                      value={rtCode}
                      onChange={(e) => setRtCode(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Nomor RW:</label>
                    <input
                      type="text"
                      required
                      placeholder="RW 04"
                      value={rwCode}
                      onChange={(e) => setRwCode(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-bold focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">PIN Login:</label>
                    <input
                      type="text"
                      required
                      value={rtPin}
                      onChange={(e) => setRtPin(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono font-bold focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Kelurahan:</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Cipinang"
                      value={kelurahan}
                      onChange={(e) => setKelurahan(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Kecamatan:</label>
                    <input
                      type="text"
                      placeholder="Contoh: Pulogadung"
                      value={kecamatan}
                      onChange={(e) => setKecamatan(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="text-slate-800 font-bold block mb-1">Kota:</label>
                    <select
                      value={kota}
                      onChange={(e) => setKota(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-emerald-600"
                    >
                      <option value="Jakarta Timur">Jakarta Timur</option>
                      <option value="Jakarta Selatan">Jakarta Selatan</option>
                      <option value="Jakarta Pusat">Jakarta Pusat</option>
                      <option value="Jakarta Barat">Jakarta Barat</option>
                      <option value="Jakarta Utara">Jakarta Utara</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-blue-100">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="bubble-sm min-h-[44px] px-4 py-2 rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="bubble-sm min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Mengirim Pengajuan...' : 'Ajukan Pendaftaran RT'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
