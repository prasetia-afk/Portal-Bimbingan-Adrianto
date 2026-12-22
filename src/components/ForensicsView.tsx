import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Download, Loader2, ShieldAlert, Sparkles, Upload } from 'lucide-react';
import { COMMODITY_BENCHMARKS, SAMPLE_FORENSIC_CSV } from '../data/knowledgeBase';
import { requestForensicSynthesis } from '../lib/apiClient';
import {
  ANALYSIS_SOFTWARE_OPTIONS,
  type ExtractedDocumentResult,
  type SavedForensicRecord,
  type StudentSurveySubmissionRecord,
} from '../types/agribusiness';
import { analyzeSurveyForensics } from '../utils/forensics';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';

interface ForensicsViewProps {
  reports: SavedForensicRecord[];
  studentSurveySubmissions: StudentSurveySubmissionRecord[];
  onSaveReport: (report: Omit<SavedForensicRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
}

export function ForensicsView({
  reports,
  studentSurveySubmissions,
  onSaveReport,
}: ForensicsViewProps) {
  const [commodity, setCommodity] = useState('padi');
  const [analysisSoftware, setAnalysisSoftware] = useState<string>(ANALYSIS_SOFTWARE_OPTIONS[0]);
  const [selectedSurveyId, setSelectedSurveyId] = useState<string>('');
  const [datasetLabel, setDatasetLabel] = useState('Survei Petani Padi Sleman (Contoh)');
  const [rawCsv, setRawCsv] = useState(SAMPLE_FORENSIC_CSV);
  const [docNoteText, setDocNoteText] = useState('');
  const [docMeta, setDocMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [aiSynthesis, setAiSynthesis] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const report = useMemo(
    () => analyzeSurveyForensics(rawCsv, commodity, datasetLabel),
    [rawCsv, commodity, datasetLabel]
  );

  function handleSelectStudentSurvey(surveyId: string) {
    setSelectedSurveyId(surveyId);
    const chosen = studentSurveySubmissions.find((s) => s.id === surveyId);
    if (!chosen) return;
    setDatasetLabel(`${chosen.datasetLabel} (${chosen.studentName})`);
    setCommodity(chosen.commodity || 'padi');
    setAnalysisSoftware(chosen.analysisSoftware || ANALYSIS_SOFTWARE_OPTIONS[0]);
    setRawCsv(chosen.rawCsv);
    if (chosen.questionnaireText) {
      setDocNoteText(chosen.questionnaireText);
      setDocMeta({
        fileName: chosen.questionnaireFileName || 'Kuesioner Mahasiswa',
        fileSize: chosen.questionnaireFileSize || chosen.questionnaireText.length,
        fileType: chosen.questionnaireFileType || 'Sinkron Mahasiswa',
        charCount: chosen.questionnaireText.length,
      });
    } else {
      setDocNoteText('');
      setDocMeta(null);
    }
    setAiSynthesis(null);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setDatasetLabel(file.name.replace(/\.(csv|tsv|txt)$/i, ''));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawCsv(reader.result);
        setAiSynthesis(null);
      }
    };
    reader.readAsText(file);
  }

  function handleDownloadAnonymized() {
    if (!report.anonymizedCsv) return;
    const blob = new Blob([report.anonymizedCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${datasetLabel.replace(/\s+/g, '_')}_anonim.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleRunAiSynthesis() {
    setLoadingAi(true);
    setError(null);
    try {
      const summaryLines = report.anomalies
        .slice(0, 12)
        .map((a) => `- [${a.category}/${a.severity}] ${a.respondentId} (${a.variable}: ${a.recordedValue}) -> ${a.reason}`)
        .join('\n');
      const baseSummary = summaryLines || 'Tidak ada anomali terdeteksi.';
      const noteContext = docNoteText.trim()
        ? `\n\nKonteks Dokumen Kuesioner / Catatan Lapangan (${docMeta?.fileName ?? 'lampiran'}):\n${docNoteText.trim().slice(0, 3000)}`
        : '';
      const res = await requestForensicSynthesis({
        commodity: report.commodity,
        rowCount: report.rowCount,
        riskLevel: report.riskLevel,
        analysisSoftware,
        anomaliesSummary: `${baseSummary}${noteContext}`,
      });
      setAiSynthesis(res.synthesis);
      await onSaveReport({
        datasetLabel: report.datasetLabel,
        commodity: report.commodity,
        rowCount: report.rowCount,
        riskLevel: report.riskLevel,
        anomalyCount: report.anomalies.length,
        summary: report.summary,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan sintesis forensik AI.');
    } finally {
      setLoadingAi(false);
    }
  }

  const riskColor =
    report.riskLevel === 'Tinggi'
      ? 'text-[#B91C1C]'
      : report.riskLevel === 'Sedang'
        ? 'text-[#B45309]'
        : 'text-[#15803D]';

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Forensik Data Lapangan · Uji Benford, Agronomi & Anonimisasi PII
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Detektor Anomali Kuesioner
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Periksa tabulasi mentah survei petani secara deterministik di peramban sebelum olah data: deteksi duplikasi baris, straight-lining Likert, kewajaran produktivitas biologis, R/C ratio ekstrem, dan kolom identitas pribadi (PII).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadAnonymized}
            disabled={!report.anonymizedCsv}
            className="inline-flex items-center gap-2 rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Unduh CSV Anonim</span>
          </button>
          <button
            type="button"
            onClick={handleRunAiSynthesis}
            disabled={loadingAi || report.rowCount === 0}
            className="inline-flex items-center gap-2 rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap"
          >
            {loadingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loadingAi ? 'Menganalisis...' : 'Sintesis Dosen AI'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Controls */}
      <section className="rounded-lg border border-[#DDE2DA] bg-white p-4 sm:p-5 space-y-4">
        {studentSurveySubmissions.length > 0 && (
          <div className="rounded-md border border-[#C3D5C9] bg-[#F4F8F5] p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#143628]">
              <Database className="h-4 w-4 shrink-0" />
              <span>Sinkron Data &amp; Kuesioner dari Portal Mahasiswa ({studentSurveySubmissions.length})</span>
            </div>
            <select
              aria-label="Pilih dataset kiriman mahasiswa"
              value={selectedSurveyId}
              onChange={(e) => handleSelectStudentSurvey(e.target.value)}
              className="w-full rounded-md border border-[#C3D5C9] bg-white px-3 py-2 text-xs text-[#17211C] focus:border-[#143628] focus:outline-none"
            >
              <option value="">-- Pilih kiriman data survei mahasiswa --</option>
              {studentSurveySubmissions.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.studentName} ({srv.nim}) — {srv.datasetLabel} · {srv.analysisSoftware} · {srv.rowCount} baris · Risiko {srv.riskLevel}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div>
            <label htmlFor="for-label" className="block text-xs font-medium text-[#17211C]">
              Nama Dataset
            </label>
            <input
              id="for-label"
              type="text"
              value={datasetLabel}
              onChange={(e) => setDatasetLabel(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="for-comm" className="block text-xs font-medium text-[#17211C]">
              Komoditas Acuan
            </label>
            <select
              id="for-comm"
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
            >
              {Object.entries(COMMODITY_BENCHMARKS).map(([key, item]) => (
                <option key={key} value={key}>{item.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="for-software" className="block text-xs font-medium text-[#17211C]">
              Software Olah Data
            </label>
            <select
              id="for-software"
              value={analysisSoftware}
              onChange={(e) => setAnalysisSoftware(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
            >
              {ANALYSIS_SOFTWARE_OPTIONS.map((sw) => (
                <option key={sw} value={sw}>{sw}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#AEB8AA] bg-[#F6F7F4] px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] whitespace-nowrap">
              <Upload className="h-4 w-4 shrink-0" />
              <span>Unggah CSV / TSV</span>
              <input type="file" accept=".csv,.tsv,.txt" onChange={handleFileUpload} className="sr-only" />
            </label>
          </div>
        </div>
        <DocumentUploadDropzone
          compact
          label="Lampiran Kuesioner / Catatan Lapangan (.doc, .docx, .pdf)"
          uploadedMeta={docMeta}
          onExtracted={(res) => {
            setDocNoteText(res.text);
            setDocMeta({
              fileName: res.fileName,
              fileSize: res.fileSize,
              fileType: res.fileType,
              charCount: res.charCount,
            });
          }}
          onClear={() => {
            setDocNoteText('');
            setDocMeta(null);
          }}
        />
        <div>
          <label htmlFor="for-csv" className="block text-xs font-medium text-[#17211C]">
            Data Tabulasi Mentah (CSV/TSV — diproses lokal di peramban untuk privasi responden)
          </label>
          <textarea
            id="for-csv"
            rows={5}
            value={rawCsv}
            onChange={(e) => setRawCsv(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[#DDE2DA] bg-[#FCFCFB] p-3 font-mono text-[11px] leading-relaxed focus:border-[#143628] focus:bg-white focus:outline-none"
          />
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#DDE2DA] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DDE2DA] rounded-lg overflow-hidden">
        <div className="p-5">
          <p className="text-xs text-[#6C7A72]">Risiko Integritas</p>
          <p className={`mt-1.5 font-display text-2xl font-semibold ${riskColor}`}>
            {report.riskLevel}
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">{report.anomalies.length} temuan aktif</p>
        </div>
        <div className="p-5 border-l border-[#DDE2DA] lg:border-l-0">
          <p className="text-xs text-[#6C7A72]">Responden Diperiksa</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#17211C]">
            {report.rowCount}
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Duplikat: {report.duplicateRowCount} baris</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#6C7A72]">Straight-lining Likert</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#B45309]">
            {report.straightLiningCount}
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Jawaban skala identik</p>
        </div>
        <div className="p-5 border-l border-[#DDE2DA] lg:border-l-0">
          <p className="text-xs text-[#6C7A72]">Deviasi Benford (MAD)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#17211C]">
            {report.benfordMad}%
          </p>
          <p className="mt-1 text-xs text-[#4D5B53]">Kolom PII: {report.piiColumns.length}</p>
        </div>
      </section>

      {report.piiColumns.length > 0 && (
        <div className="flex items-start gap-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>Peringatan Privasi Data Responden:</strong> terdeteksi kolom identitas sensitif ({report.piiColumns.join(', ')}). Klik <strong>Unduh CSV Anonim</strong> sebelum membagikan atau mengunggah dataset ini ke layanan cloud.
          </div>
        </div>
      )}

      {/* Benford Chart + Anomaly Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 min-w-0 rounded-lg border border-[#DDE2DA] bg-white p-4 sm:p-5 overflow-hidden">
          <h2 className="font-display text-lg font-semibold text-[#17211C]">
            Distribusi Digit Pertama (Hukum Benford)
          </h2>
          <p className="mt-1 text-xs text-[#6C7A72]">
            Membandingkan sebaran empiris angka produksi &amp; biaya terhadap kurva teoritis Benford.
          </p>
          <div className="mt-4 h-60 sm:h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.benfordDistribution}
                margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
                barGap={2}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE6" vertical={false} />
                <XAxis
                  dataKey="digit"
                  tick={{ fontSize: 11, fill: '#4D5B53' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#6C7A72' }}
                  tickFormatter={(v) => `${v}%`}
                  width={42}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`]}
                  contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#DDE2DA' }}
                />
                <Legend
                  verticalAlign="bottom"
                  iconSize={10}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                />
                <Bar dataKey="observedPct" name="Observasi (%)" fill="#143628" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expectedPct" name="Benford (%)" fill="#A3B8AB" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {report.cvMetrics.length > 0 && (
            <div className="mt-4 border-t border-[#EEF1EC] pt-3">
              <h3 className="text-xs font-semibold text-[#17211C]">Koefisien Variasi (CV)</h3>
              <div className="mt-2 space-y-1.5 text-xs">
                {report.cvMetrics.map((m) => (
                  <div key={m.column} className="flex items-center justify-between">
                    <span className="font-mono text-[#4D5B53]">{m.column}</span>
                    <span className="font-mono tabular-nums text-[#17211C]">
                      CV {m.cv}% ·{' '}
                      <span className={m.flag === 'Wajar' ? 'text-[#15803D]' : 'text-[#B45309]'}>
                        {m.flag}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="xl:col-span-7 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
          <div className="border-b border-[#DDE2DA] px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-[#17211C]">
              Daftar Temuan Anomali Spesifik
            </h2>
            <p className="text-xs text-[#6C7A72]">{report.summary}</p>
          </div>
          {report.anomalies.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#15803D]">
              Tidak ditemukan anomali statistik, agronomis, atau ekonomi pada dataset ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DDE2DA] bg-[#FAFBFA] text-[#526058]">
                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">ID</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Kategori</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Variabel & Nilai</th>
                    <th className="py-2.5 px-4 font-semibold">Alasan Anomali</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EC]">
                  {report.anomalies.map((a, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-3 px-4 font-mono font-semibold text-[#17211C] whitespace-nowrap">
                        {a.respondentId}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            a.severity === 'Tinggi' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                          }`}
                        >
                          {a.severity}
                        </span>
                        <div className="text-[11px] text-[#6C7A72]">{a.category}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-medium text-[#17211C]">{a.variable}</div>
                        <div className="font-mono text-[11px] text-[#4D5B53]">{a.recordedValue}</div>
                      </td>
                      <td className="py-3 px-4 text-[#4D5B53] leading-relaxed">{a.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Verification Questions & AI Synthesis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-[#DDE2DA] bg-white p-5">
          <h2 className="font-display text-base font-semibold text-[#17211C]">
            5 Pertanyaan Verifikasi Lapangan untuk Mahasiswa
          </h2>
          <ol className="mt-3 list-decimal pl-5 space-y-2 text-xs leading-relaxed text-[#4D5B53]">
            {report.verificationQuestions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </section>

        <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#17211C]">
            Sintesis Metodologis AI
          </h2>
          {aiSynthesis ? (
            <p className="text-xs leading-relaxed text-[#17211C] whitespace-pre-wrap">{aiSynthesis}</p>
          ) : (
            <p className="text-xs text-[#6C7A72]">
              Klik tombol &ldquo;Sintesis Dosen AI&rdquo; untuk memperoleh rekomendasi klarifikasi lapangan berdasarkan anomali yang telah dianonimisasi.
            </p>
          )}
          {reports.length > 0 && (
            <div className="border-t border-[#EEF1EC] pt-3">
              <p className="text-[11px] font-semibold text-[#526058]">Audit Tersimpan</p>
              <div className="mt-1.5 space-y-1">
                {reports.slice(0, 3).map((r) => (
                  <div key={r.id} className="flex justify-between text-[11px] text-[#4D5B53]">
                    <span className="truncate">{r.datasetLabel}</span>
                    <span className="font-mono">{r.riskLevel} ({r.anomalyCount})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
