import React from 'react';

export default function ImpactStatsBar({ metrics = {} }) {
  return (
    <div className="bubble p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-blue-100">
        <div>
          <h3 className="text-base font-extrabold text-blue-950 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-600 shrink-0"></span>
            <span>Ringkasan Data & Dampak Lingkungan</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Rekap penanganan sumbatan saluran oleh RT dan bantuan pasca-bencana oleh Relawan/NGO.
          </p>
        </div>

        <span className="text-xs bg-blue-50/90 px-3 py-1.5 rounded-full text-blue-800 border border-blue-200 font-bold">
          Wilayah Terpantau: {metrics.active_monitoring_areas || 6} Titik RT/RW
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="lift bg-white/85 backdrop-blur-sm p-4 rounded-2xl border border-blue-100 shadow-xs">
          <span className="text-xs font-semibold text-blue-900/75 block mb-1">Saluran Dibersihkan:</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-emerald-700">
              {metrics.completed_mitigations ?? 0}
            </span>
            <span className="text-xs text-slate-700 font-bold">Titik</span>
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-1 block">Pencegahan sebelum hujan</span>
        </div>

        <div className="lift bg-white/85 backdrop-blur-sm p-4 rounded-2xl border border-blue-100 shadow-xs">
          <span className="text-xs font-semibold text-blue-900/75 block mb-1">Warga Terbantu:</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-blue-700">
              {(metrics.estimated_residents_protected ?? 0).toLocaleString('id-ID')}
            </span>
            <span className="text-xs text-slate-700 font-bold">Warga</span>
          </div>
          <span className="text-[11px] text-blue-700 font-medium mt-1 block">Perlindungan lingkungan</span>
        </div>

        <div className="lift bg-white/85 backdrop-blur-sm p-4 rounded-2xl border border-blue-100 shadow-xs">
          <span className="text-xs font-semibold text-blue-900/75 block mb-1">Total Laporan Masuk:</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-amber-700">
              {metrics.total_reports ?? 0}
            </span>
            <span className="text-xs text-slate-700 font-bold">Laporan</span>
          </div>
          <span className="text-[11px] text-amber-800 font-medium mt-1 block">Terhubung ke RT & NGO</span>
        </div>

        <div className="lift bg-white/85 backdrop-blur-sm p-4 rounded-2xl border border-blue-100 shadow-xs">
          <span className="text-xs font-semibold text-blue-900/75 block mb-1">Relawan & Warga Aktif:</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-indigo-700">
              {metrics.total_volunteers_mobilized ?? 0}
            </span>
            <span className="text-xs text-slate-700 font-bold">Orang</span>
          </div>
          <span className="text-[11px] text-indigo-700 font-medium mt-1 block">Gotong royong & evakuasi</span>
        </div>
      </div>
    </div>
  );
}
