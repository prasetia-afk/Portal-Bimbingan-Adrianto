import { useState } from 'react';
import {
  ANALYSIS_CLUSTERS,
  CURRICULUM_DATA,
  SYSTEM_PROMPTS_LIBRARY,
} from '../data/knowledgeBase';

export function CurriculumView() {
  const [tab, setTab] = useState<'synthesis' | 'epa' | 'k2021' | 'book1' | 'matrix' | 'prompts' | 'grants'>('synthesis');
  const [matrixQuery, setMatrixQuery] = useState('');
  const { crossUniversitySynthesis, epaUgm2026, curriculum2021, book1Breakdown, grants } = CURRICULUM_DATA;

  return (
    <div className="space-y-7">
      <div className="border-b border-[#DDE2DA] pb-6">
        <p className="text-xs font-medium text-[#6C7A72]">
          Basis Pengetahuan · Sintesis 3 Kurikulum (2 PDF + 1 CSV) & Radar Hibah
        </p>
        <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
          Kurikulum, Rubrik & Radar Hibah
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
          Kerangka berpikir AgriProf Co-Pilot yang disintesis dari 3 kurikulum universitas: EPA UGM 2026, Prodi Agribisnis Kurikulum 2021, dan Tabel 5.a CSV (AGB/UNP/FMA), beserta matriks red flags, arsitektur prompt, dan radar hibah.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#EFF2ED] rounded-md overflow-x-auto w-fit max-w-full">
        {(
          [
            { id: 'synthesis', label: 'Sintesis 3 Kampus' },
            { id: 'epa', label: 'EPA UGM 2026' },
            { id: 'k2021', label: 'Kurikulum 2021' },
            { id: 'book1', label: 'Wajib vs Pilihan (CSV)' },
            { id: 'matrix', label: 'Matriks Red Flags' },
            { id: 'prompts', label: 'Arsitektur Prompt' },
            { id: 'grants', label: 'Radar Hibah' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
              tab === item.id ? 'bg-white text-[#17211C] shadow-xs' : 'text-[#4D5B53] hover:text-[#17211C]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'synthesis' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="border-b border-[#DDE2DA] px-5 py-4">
              <h2 className="font-display text-xl font-semibold text-[#17211C]">
                Perbandingan 3 Kurikulum Rujukan
              </h2>
              <p className="mt-1 text-xs text-[#6C7A72]">
                {crossUniversitySynthesis.overview}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DDE2DA] bg-[#FAFBFA] text-[#526058]">
                    <th className="py-3 px-4 font-semibold">Acuan Kurikulum</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Total SKS</th>
                    <th className="py-3 px-3 font-semibold">Struktur Wajib vs Pilihan</th>
                    <th className="py-3 px-3 font-semibold">Kekuatan Utama</th>
                    <th className="py-3 px-4 font-semibold">Mata Kuliah Penciri</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EC] align-top">
                  {crossUniversitySynthesis.comparison.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#17211C]">{row.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#6C7A72]">{row.source}</div>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold text-[#143628] whitespace-nowrap">
                        {row.totalSks}
                      </td>
                      <td className="py-3.5 px-3 text-[#4D5B53] max-w-[230px]">{row.wajibVsPilihan}</td>
                      <td className="py-3.5 px-3 text-[#17211C] max-w-[260px]">{row.strength}</td>
                      <td className="py-3.5 px-4 text-[#4D5B53] max-w-[230px]">{row.uniqueCourses}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#17211C]">
                7 Pilar Kemampuan AgriProf Hasil Sintesis
              </h2>
              <p className="text-xs text-[#6C7A72]">
                Seluruh pilar ini telah ditanamkan ke dalam instruksi penalaran sistem AI untuk audit skripsi, review manuskrip, simulasi sidang, dan diskusi ilmiah.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {crossUniversitySynthesis.pillars.map((pillar) => (
                <div key={pillar.num} className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#143628]">Pilar {pillar.num}</span>
                    <span className="text-[11px] text-[#6C7A72]">{pillar.sources}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#17211C]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#4D5B53]">{pillar.scope}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'k2021' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-6 space-y-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-[#EEF1EC] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#17211C]">
                  {curriculum2021.title}
                </h2>
                <p className="mt-1 text-xs text-[#6C7A72]">{curriculum2021.note}</p>
              </div>
              <div className="text-xs md:text-right">
                <div className="font-mono text-lg font-semibold text-[#143628] tabular-nums">
                  {curriculum2021.totalWajibSks} SKS Wajib
                </div>
                <div className="text-[#4D5B53]">Semester 1–8 + MK Pilihan</div>
              </div>
            </div>
            <ul className="list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-[#4D5B53]">
              {curriculum2021.distinctiveStrengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="border-b border-[#DDE2DA] px-5 py-3.5">
              <h3 className="font-display text-base font-semibold text-[#17211C]">
                Distribusi Semester & Mata Kuliah Penciri
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EEF1EC] bg-[#FAFBFA] text-[#526058]">
                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Semester</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Wajib</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pilihan</th>
                    <th className="py-2.5 px-4 font-semibold">Sorotan Mata Kuliah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EC]">
                  {curriculum2021.semesterSummary.map((row) => (
                    <tr key={row.semester}>
                      <td className="py-3 px-4 font-mono font-semibold text-[#143628] whitespace-nowrap">{row.semester}</td>
                      <td className="py-3 px-3 text-[#17211C] whitespace-nowrap">{row.wajib}</td>
                      <td className="py-3 px-3 text-[#4D5B53] whitespace-nowrap">{row.pilihan}</td>
                      <td className="py-3 px-4 text-[#4D5B53]">{row.highlight}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'epa' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-6 space-y-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-[#EEF1EC] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#17211C]">
                  {epaUgm2026.programName}
                </h2>
                <p className="text-xs text-[#6C7A72]">{epaUgm2026.faculty}</p>
              </div>
              <div className="text-xs text-right">
                <div className="font-semibold text-[#15803D]">{epaUgm2026.accreditation}</div>
                <div className="text-[#4D5B53]">{epaUgm2026.sksRange}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-semibold text-[#17211C]">Keunggulan Program Studi</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-[#4D5B53]">
                  {epaUgm2026.distinctiveness.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#17211C]">5 Profil Lulusan</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[#4D5B53]">
                  {epaUgm2026.graduateProfiles.map((p) => (
                    <li key={p.code}>
                      <span className="font-mono font-semibold text-[#143628]">{p.code}:</span> {p.title}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="border-t border-[#EEF1EC] pt-4">
              <h3 className="text-xs font-semibold text-[#17211C]">Kontribusi SDGs</h3>
              <p className="mt-1.5 text-xs text-[#4D5B53]">{epaUgm2026.sdgs.join(' · ')}</p>
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
              <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                <h3 className="font-display text-base font-semibold text-[#17211C]">
                  11 Capaian Pembelajaran Lulusan (CPL)
                </h3>
              </div>
              <div className="divide-y divide-[#EEF1EC] text-xs">
                {epaUgm2026.cpl.map((item) => (
                  <div key={item.code} className="px-5 py-2.5 flex gap-3">
                    <span className="font-mono font-semibold text-[#143628] w-24 shrink-0">{item.code}</span>
                    <span className="text-[#4D5B53]">{item.desc}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="space-y-6">
              <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
                <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                  <h3 className="font-display text-base font-semibold text-[#17211C]">
                    Mata Kuliah Penunjang Riset & Skripsi
                  </h3>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#EEF1EC] bg-[#FAFBFA] text-[#526058]">
                      <th className="py-2 px-4 font-semibold">Kode</th>
                      <th className="py-2 px-3 font-semibold">Mata Kuliah</th>
                      <th className="py-2 px-4 text-right font-semibold">SKS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1EC]">
                    {epaUgm2026.thesisCourses.map((c) => (
                      <tr key={c.code}>
                        <td className="py-2 px-4 font-mono text-[#143628]">{c.code}</td>
                        <td className="py-2 px-3 text-[#17211C]">{c.name}</td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-[#4D5B53]">{c.sks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="rounded-lg border border-[#DDE2DA] bg-white p-5">
                <h3 className="font-display text-base font-semibold text-[#17211C]">
                  Mitra Magang Berdampak 2026
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4D5B53]">
                  {epaUgm2026.partners.join(' · ')}
                </p>
              </section>
            </div>
          </div>
        </div>
      )}

      {tab === 'book1' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-6 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#17211C]">
                {book1Breakdown.title}
              </h2>
              <p className="mt-1 text-xs text-[#6C7A72]">
                Menjawab catatan pada baris bawah file Book1_b2392ed4.csv: &ldquo;Buatkan berapa yang wajib dan berapa yang pilihan&rdquo;.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#DDE2DA] divide-y md:divide-y-0 md:divide-x divide-[#DDE2DA] rounded-lg overflow-hidden">
              <div className="p-5">
                <p className="text-xs text-[#6C7A72]">Total SKS Wajib ({book1Breakdown.wajibCount} MK)</p>
                <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#143628]">
                  {book1Breakdown.wajibTotal}
                  <span className="ml-1.5 font-sans text-sm font-normal text-[#6C7A72]">SKS</span>
                </p>
                <p className="mt-1 text-xs text-[#4D5B53]">86,1% · {book1Breakdown.wajibHours.toLocaleString('id-ID')} jam belajar</p>
              </div>
              <div className="p-5">
                <p className="text-xs text-[#6C7A72]">Total SKS Pilihan / MBKM</p>
                <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#B45309]">
                  {book1Breakdown.pilihanTotal}
                  <span className="ml-1.5 font-sans text-sm font-normal text-[#6C7A72]">SKS</span>
                </p>
                <p className="mt-1 text-xs text-[#4D5B53]">13,9% dari {book1Breakdown.pilihanOfferedSks} SKS ditawarkan ({book1Breakdown.pilihanOfferedCount} MK)</p>
              </div>
              <div className="p-5">
                <p className="text-xs text-[#6C7A72]">Total SKS Tamat</p>
                <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#17211C]">
                  {book1Breakdown.totalGraduateSks}
                  <span className="ml-1.5 font-sans text-sm font-normal text-[#6C7A72]">SKS</span>
                </p>
                <p className="mt-1 text-xs text-[#4D5B53]">Sesuai Tabel 5.a Kurikulum</p>
              </div>
            </div>

            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DDE2DA] text-xs text-[#526058]">
                  <th className="py-2.5 pr-4 font-semibold">Komponen Beban Studi</th>
                  <th className="py-2.5 px-3 font-semibold">Sifat</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Jumlah SKS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EC] text-xs">
                {book1Breakdown.wajibBreakdown.map((item) => (
                  <tr key={item.category}>
                    <td className="py-3 pr-4 text-[#17211C]">{item.category}</td>
                    <td className="py-3 px-3 font-semibold text-[#143628]">Wajib</td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-[#17211C]">
                      {item.sks}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="py-3 pr-4 text-[#17211C]">
                    Mata Kuliah Pilihan Prodi / Konversi MBKM
                    <div className="mt-0.5 text-[11px] text-[#6C7A72]">{book1Breakdown.pilihanNote}</div>
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#B45309]">Pilihan</td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-[#17211C]">
                    {book1Breakdown.pilihanTotal}
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="rounded-md bg-[#F9FAF8] border border-[#E5EAE3] px-4 py-3 text-xs leading-relaxed text-[#4D5B53]">
              <strong className="text-[#17211C]">Catatan Rekonsiliasi:</strong> {book1Breakdown.pilihanOfferedNote}
            </p>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-4 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
              <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                <h3 className="font-display text-base font-semibold text-[#17211C]">
                  Wajib per Unit Penyelenggara
                </h3>
              </div>
              <div className="divide-y divide-[#EEF1EC] text-xs">
                {book1Breakdown.wajibByUnit.map((item) => (
                  <div key={item.unit} className="flex items-center justify-between px-5 py-3">
                    <span className="text-[#4D5B53]">{item.unit}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#17211C]">{item.sks} SKS</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="xl:col-span-8 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
              <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                <h3 className="font-display text-base font-semibold text-[#17211C]">
                  Sebaran 42 Mata Kuliah Wajib per Semester
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#EEF1EC] bg-[#FAFBFA] text-[#526058]">
                      <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Semester</th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Jml MK</th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">SKS</th>
                      <th className="py-2.5 px-4 font-semibold">Sorotan Mata Kuliah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1EC]">
                    {book1Breakdown.wajibBySemester.map((row) => (
                      <tr key={row.semester}>
                        <td className="py-2.5 px-4 font-mono font-semibold text-[#143628] whitespace-nowrap">{row.semester}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#4D5B53]">{row.courses}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#17211C]">{row.sks}</td>
                        <td className="py-2.5 px-4 text-[#4D5B53]">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'matrix' && (() => {
        const filteredClusters = ANALYSIS_CLUSTERS.filter((c) => {
          const q = matrixQuery.trim().toLowerCase();
          if (!q) return true;
          return (
            c.cluster.toLowerCase().includes(q) ||
            c.standardTools.toLowerCase().includes(q) ||
            c.redFlags.some((f) => f.toLowerCase().includes(q)) ||
            c.verificationStandard.toLowerCase().includes(q)
          );
        });
        return (
          <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-[#DDE2DA] px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#17211C]">
                  Matriks Keselarasan Alat Analisis Agribisnis (Red Flags)
                </h2>
                <p className="mt-0.5 text-xs text-[#6C7A72]">
                  {ANALYSIS_CLUSTERS.length} klaster topik selektif bidang pertanian hasil sintesis 3 kurikulum (EPA UGM 2026, Kurikulum 2021, CSV Tabel 5.a).
                </p>
              </div>
              <input
                type="search"
                value={matrixQuery}
                onChange={(e) => setMatrixQuery(e.target.value)}
                placeholder="Cari klaster, alat analisis, atau red flag..."
                aria-label="Cari matriks red flags"
                className="w-full md:w-72 rounded-md border border-[#DDE2DA] bg-[#FCFCFB] px-3 py-1.5 text-xs text-[#17211C] focus:border-[#143628] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DDE2DA] bg-[#FAFBFA] text-[#526058]">
                    <th className="py-3 px-4 font-semibold">Klaster Topik ({filteredClusters.length}/{ANALYSIS_CLUSTERS.length})</th>
                    <th className="py-3 px-3 font-semibold">Alat Baku</th>
                    <th className="py-3 px-3 font-semibold">Kesalahan Klasik (Red Flags)</th>
                    <th className="py-3 px-4 font-semibold">Standar Verifikasi Profesor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EC] align-top">
                  {filteredClusters.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 px-4 text-center text-xs text-[#6C7A72]">
                        Tidak ada klaster yang cocok dengan kata kunci &ldquo;{matrixQuery}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredClusters.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3.5 px-4 font-semibold text-[#17211C] min-w-[200px]">{c.cluster}</td>
                        <td className="py-3.5 px-3 text-[#4D5B53] min-w-[180px]">{c.standardTools}</td>
                        <td className="py-3.5 px-3 text-[#B91C1C] min-w-[240px]">
                          <ul className="list-disc pl-4 space-y-1">
                            {c.redFlags.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="py-3.5 px-4 text-[#143628] min-w-[220px]">{c.verificationStandard}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        );
      })()}

      {tab === 'prompts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {SYSTEM_PROMPTS_LIBRARY.map((p) => (
            <section key={p.code} className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-2">
              <div className="text-xs font-mono font-semibold text-[#143628]">
                {p.code} · {p.role}
              </div>
              <h2 className="font-display text-lg font-semibold text-[#17211C]">{p.title}</h2>
              <p className="text-xs leading-relaxed text-[#4D5B53]">{p.summary}</p>
            </section>
          ))}
        </div>
      )}

      {tab === 'grants' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {grants.map((g) => (
            <section key={g.name} className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#143628]">{g.tkt}</span>
              </div>
              <h2 className="font-display text-xl font-semibold text-[#17211C]">{g.name}</h2>
              <p className="text-xs font-medium text-[#17211C]">{g.focus}</p>
              <p className="text-xs leading-relaxed text-[#4D5B53]">{g.fit}</p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
