import React, { useState } from 'react';
import { Lock, KeyRound, ArrowRight, Phone, Sparkles, Clock, XCircle } from 'lucide-react';

export default function LoginModal({ isOpen, onClose, onLoginSuccess }) {
  const [selectedRole, setSelectedRole] = useState('RT_LEADER');
  const [identifier, setIdentifier] = useState('0812-9843-1102');
  const [pinCode, setPinCode] = useState('1234');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [accountStatus, setAccountStatus] = useState(null); // null | 'Pending' | 'Rejected'

  if (!isOpen) return null;

  const presetAccounts = [
    { role: 'RT_LEADER', label: 'Pak Bambang (Ketua RT 04 - Pencegahan)', id: '0812-9843-1102' },
    { role: 'RT_LEADER', label: 'Ibu Nuraini (Ketua RT 03 Bidara Cina)', id: '0813-8821-4491' },
    { role: 'NGO', label: 'PMI Jakarta Timur (NGO Pasca-Bencana)', id: '021-8192411' },
    { role: 'NGO', label: 'Tagana DKI Unit SAR (Relawan Evakuasi)', id: '021-3901122' }
  ];

  const handleSelectPreset = (acc) => {
    setSelectedRole(acc.role);
    setIdentifier(acc.id);
    setPinCode('1234');
    setErrorMsg('');
    setAccountStatus(null);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setAccountStatus(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          pin: pinCode.trim()
        })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.account_status) {
          setAccountStatus(data.account_status);
        }
        throw new Error(data.error || 'Gagal masuk. Periksa nomor HP dan PIN.');
      }

      onLoginSuccess(data.user, data.token);
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="bubble relative w-full max-w-md bg-white/95 backdrop-blur-xl border border-blue-200 rounded-[26px] shadow-2xl p-5 sm:p-6 text-slate-900 my-4 max-h-[90dvh] overflow-y-auto space-y-4">
        
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-blue-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2.5 rounded-2xl bg-blue-100 text-blue-700 border border-blue-200 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-blue-950">Login Pengurus RT & Relawan NGO</h3>
              <p className="text-xs text-slate-600">Masuk ke Dasbor Pencegahan RT atau Dasbor Pasca-Bencana NGO</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="bubble-sm min-h-[38px] min-w-[38px] shrink-0 px-2.5 py-1 text-slate-600 hover:text-red-600 rounded-xl bg-slate-100 hover:bg-red-50 border border-slate-300 font-bold text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Quick Fill Preset Pills */}
        <div className="space-y-2 bg-blue-50/60 p-3 rounded-2xl border border-blue-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Pilih Cepat Akun Pengurus Aktif (Klik salah satu):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {presetAccounts.map((acc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectPreset(acc)}
                className={`bubble-sm min-h-[36px] text-xs px-3 py-1.5 rounded-xl border cursor-pointer ${
                  identifier === acc.id
                    ? 'bg-blue-600 border-blue-700 text-white font-bold shadow-2xs'
                    : 'bg-white border-blue-200 text-slate-700 hover:bg-blue-50 font-semibold'
                }`}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-3.5 text-xs md:text-sm pt-1">
          <div>
            <label className="text-slate-800 font-bold block mb-1">
              Nomor HP Terdaftar / ID Akun:
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setErrorMsg('');
                  setAccountStatus(null);
                }}
                placeholder="Contoh: 0812-9843-1102"
                className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-semibold pl-9 focus:outline-none focus:border-blue-600"
              />
              <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="text-slate-800 font-bold block mb-1">Kode PIN Akses:</label>
            <div className="relative">
              <input
                type="password"
                required
                value={pinCode}
                onChange={(e) => {
                  setPinCode(e.target.value);
                  setErrorMsg('');
                  setAccountStatus(null);
                }}
                placeholder="Masukkan PIN"
                className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono tracking-widest pl-9 focus:outline-none focus:border-blue-600"
              />
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
            <span className="text-xs text-slate-600 mt-1 block">
              * PIN standar pengurus untuk uji coba adalah: <strong className="text-blue-700">1234</strong>
            </span>
          </div>

          {errorMsg && accountStatus === 'Pending' && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>STATUS AKUN: MENUNGGU ACC ADMIN</span>
              </div>
              <p className="text-xs leading-relaxed font-medium text-amber-900">
                {errorMsg}
              </p>
            </div>
          )}

          {errorMsg && accountStatus === 'Rejected' && (
            <div className="p-3.5 rounded-2xl bg-red-50 border-2 border-red-300 text-red-950 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-red-900">
                <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>STATUS AKUN: PENDAFTARAN DITOLAK</span>
              </div>
              <p className="text-xs leading-relaxed font-medium text-red-900">
                {errorMsg}
              </p>
            </div>
          )}

          {errorMsg && !accountStatus && (
            <p className="text-xs font-bold text-red-800 bg-red-50 p-3 rounded-2xl border border-red-200">
              {errorMsg}
            </p>
          )}

          {/* Footer Submit */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-blue-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="bubble-sm min-h-[44px] px-4 py-2.5 rounded-2xl text-slate-700 bg-slate-100 hover:bg-slate-200 font-bold text-xs md:text-sm cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="bubble-sm min-h-[44px] flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold text-xs md:text-sm shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <span>Memverifikasi...</span>
              ) : (
                <>
                  <span>Masuk ke Dasbor</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
