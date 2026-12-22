import { useMemo, useState } from 'react';
import { Check, ClipboardCopy, ExternalLink, Globe, Loader2, Sparkles } from 'lucide-react';
import { requestManuscriptReview } from '../lib/apiClient';
import type {
  ExtractedDocumentResult,
  ManuscriptReviewRecord,
  ReviewMode,
} from '../types/agribusiness';
import { extractJournalUrl } from '../utils/studentMatch';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';

interface ManuscriptReviewViewProps {
  reviews: ManuscriptReviewRecord[];
  onSaveReview: (review: Omit<ManuscriptReviewRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
}

const SAMPLE_ABSTRACT = `Title: Transaction Costs, Contract Farming, and Smallholder Technical Efficiency in Indonesian Oil Palm Value Chains

Abstract: Using a cross-sectional survey of 210 smallholder oil palm farmers in Riau Province, this study examines whether participation in ISPO-certified nucleus-plasma partnerships improves technical efficiency and farm income. We estimate a Stochastic Frontier Analysis (SFA) model followed by ordinary least squares regression comparing certified and non-certified farmers. Results show certified farmers achieve higher FFB yields (p < 0.05) and lower marketing margins. We recommend that the government expand extension programs to promote certification.`;

export function ManuscriptReviewView({ reviews, onSaveReview }: ManuscriptReviewViewProps) {
  const [title, setTitle] = useState('Transaction Costs, Contract Farming, and Smallholder Technical Efficiency in Indonesian Oil Palm Value Chains');
  const [targetJournal, setTargetJournal] = useState('Food Policy (Scopus Q1)');
  const [mode, setMode] = useState<ReviewMode>('Reviewer #2');
  const [abstractText, setAbstractText] = useState(SAMPLE_ABSTRACT);
  const [uploadedMeta, setUploadedMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReview, setActiveReview] = useState<ManuscriptReviewRecord | null>(reviews[0] ?? null);

  const detectedJournalUrl = useMemo(() => extractJournalUrl(targetJournal), [targetJournal]);

  async function handleRunReview(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 5 || abstractText.trim().length < 30) {
      setError('Judul dan abstrak/ringkasan manuskrip minimal 30 karakter wajib diisi.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await requestManuscriptReview({
        title: title.trim(),
        targetJournal: targetJournal.trim(),
        mode,
        abstractText: abstractText.trim(),
      });
      const payload = {
        title: title.trim(),
        targetJournal: targetJournal.trim(),
        mode,
        decision: res.decision,
        rejectionProbability: res.rejectionProbability,
        majorComments: res.majorComments ?? [],
        minorComments: res.minorComments ?? [],
        journalMatches: res.journalMatches ?? [],
        journalLookupSummary: res.journalLookupSummary ?? '',
        journalCitedUrls: res.journalCitedUrls ?? [],
        reportMarkdown: res.reportMarkdown ?? '',
      };
      await onSaveReview(payload);
      setActiveReview({
        ...payload,
        id: 'active',
        ownerId: 'demo',
        createdAtIso: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan review manuskrip.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!activeReview) return;
    await navigator.clipboard.writeText(activeReview.reportMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-7">
      <div className="border-b border-[#DDE2DA] pb-6">
        <p className="text-xs font-medium text-[#6C7A72]">
          Modul 2 · Manuscript Peer-Reviewer (Scopus Q1/Q2 & Sinta 1–2)
        </p>
        <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
          Review Manuskrip Penelitian
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
          Uji ketahanan novelty, identifikasi kausal, dan kedalaman diskusi manuskrip Anda sebelum submit ke jurnal bereputasi dengan mode kritis Reviewer #2 atau Developmental Editor.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleRunReview} className="xl:col-span-5 rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-4">
          <div>
            <label htmlFor="ms-title" className="block text-xs font-medium text-[#17211C]">
              Judul Manuskrip
            </label>
            <input
              id="ms-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ms-journal" className="block text-xs font-medium text-[#17211C]">
              Target Jurnal atau URL Jurnal
            </label>
            <input
              id="ms-journal"
              type="text"
              value={targetJournal}
              onChange={(e) => setTargetJournal(e.target.value)}
              placeholder="mis. Food Policy atau https://www.sciencedirect.com/journal/food-policy"
              className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
            />
            {detectedJournalUrl ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#143628]">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span>Tautan jurnal terdeteksi — Aims &amp; Scope akan dibaca otomatis.</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#6C7A72]">
                Tip: tempelkan tautan halaman resmi jurnal (https://...) agar penelaahan menyesuaikan Aims &amp; Scope asli jurnal tersebut.
              </p>
            )}
          </div>

          <div>
            <span className="block text-xs font-medium text-[#17211C]">Mode Telaah</span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 p-1 bg-[#EFF2ED] rounded-md">
              {(['Reviewer #2', 'Developmental Editor'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    mode === m ? 'bg-white text-[#17211C] shadow-xs' : 'text-[#4D5B53]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-[#6C7A72]">
              {mode === 'Reviewer #2'
                ? 'Sangat ketat: fokus mencari kelemahan endogenitas, bias seleksi, dan pemicu desk-reject.'
                : 'Konstruktif: memetakan penguatan argumen teoretis dan strategi framing agar lolos publikasi.'}
            </p>
          </div>

          <DocumentUploadDropzone
            label="Unggah Manuskrip Lengkap (.doc, .docx, .pdf)"
            helperText="Ekstrak isi manuskrip ke area telaah di bawah (maks. 10 MB)."
            uploadedMeta={uploadedMeta}
            onExtracted={(res) => {
              setAbstractText(res.text);
              setUploadedMeta({
                fileName: res.fileName,
                fileSize: res.fileSize,
                fileType: res.fileType,
                charCount: res.charCount,
              });
              if (title.startsWith('Transaction Costs, Contract Farming')) {
                setTitle(res.fileName.replace(/\.(docx?|pdf|txt)$/i, ''));
              }
            }}
            onClear={() => setUploadedMeta(null)}
          />

          <div>
            <label htmlFor="ms-abstract" className="block text-xs font-medium text-[#17211C]">
              Abstrak / Isi Manuskrip untuk Ditelaah
            </label>
            <textarea
              id="ms-abstract"
              rows={9}
              value={abstractText}
              onChange={(e) => setAbstractText(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#DDE2DA] bg-[#FCFCFB] p-3 text-xs leading-relaxed focus:border-[#143628] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#143628] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? 'Menelaah Manuskrip...' : 'Jalankan Blind Review AI'}</span>
          </button>
        </form>

        <div className="xl:col-span-7 space-y-6">
          {activeReview ? (
            <section className="rounded-lg border border-[#DDE2DA] bg-white p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-[#EEF1EC] pb-4">
                <div>
                  <p className="text-xs text-[#6C7A72]">
                    {activeReview.mode} · {activeReview.targetJournal}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-[#17211C]">
                    {activeReview.decision}
                  </h2>
                  {activeReview.rejectionProbability && (
                    <p className="mt-1 text-xs font-mono text-[#B91C1C]">
                      Risiko penolakan: {activeReview.rejectionProbability}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-3 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Disalin' : 'Salin Laporan'}</span>
                </button>
              </div>

              {activeReview.majorComments.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#B91C1C]">Major Comments</h3>
                  <ol className="mt-2 list-decimal pl-5 space-y-2 text-xs leading-relaxed text-[#17211C]">
                    {activeReview.majorComments.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ol>
                </div>
              )}

              {activeReview.minorComments.length > 0 && (
                <div className="border-t border-[#EEF1EC] pt-4">
                  <h3 className="text-xs font-semibold text-[#B45309]">Minor Comments</h3>
                  <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-xs leading-relaxed text-[#4D5B53]">
                    {activeReview.minorComments.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ol>
                </div>
              )}

              {activeReview.journalMatches.length > 0 && (
                <div className="border-t border-[#EEF1EC] pt-4">
                  <h3 className="text-xs font-semibold text-[#143628]">Rekomendasi Target Jurnal</h3>
                  <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-3">
                    {activeReview.journalMatches.map((j, i) => (
                      <div key={i} className="rounded-md bg-[#F6F7F4] p-3 text-xs">
                        <div className="font-semibold text-[#17211C]">{j.name}</div>
                        <div className="mt-0.5 text-[11px] text-[#143628]">{j.index}</div>
                        <p className="mt-1.5 text-[11px] leading-snug text-[#4D5B53]">{j.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeReview.journalLookupSummary && (
                <div className="rounded-md border border-[#C3D5C9] bg-[#F4F8F5] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#143628]">
                    <Globe className="h-4 w-4 shrink-0" />
                    <span>Ringkasan Aims &amp; Scope dari Tautan Jurnal</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#17211C] whitespace-pre-wrap">
                    {activeReview.journalLookupSummary}
                  </p>
                  {activeReview.journalCitedUrls && activeReview.journalCitedUrls.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      {activeReview.journalCitedUrls.map((cite, idx) => (
                        <a
                          key={idx}
                          href={cite.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#143628]/25 bg-white px-2.5 py-1 text-[11px] font-medium text-[#143628] hover:bg-[#E8F0EB] max-w-full"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span className="truncate max-w-[240px]">{cite.title || cite.url}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeReview.reportMarkdown && (
                <div className="border-t border-[#EEF1EC] pt-4">
                  <h3 className="text-xs font-semibold text-[#17211C]">Laporan Lengkap</h3>
                  <pre className="mt-2 whitespace-pre-wrap rounded-md bg-[#FAFBFA] border border-[#EEF1EC] p-4 text-xs leading-relaxed text-[#17211C] font-sans">
                    {activeReview.reportMarkdown}
                  </pre>
                </div>
              )}
            </section>
          ) : (
            <section className="rounded-lg border border-[#DDE2DA] bg-white p-10 text-center space-y-2">
              <p className="font-display text-lg font-semibold text-[#17211C]">
                Siap Menelaah Manuskrip Anda
              </p>
              <p className="text-xs text-[#6C7A72] max-w-md mx-auto">
                Isi judul, target jurnal, dan abstrak di sisi kiri, lalu klik &ldquo;Jalankan Blind Review AI&rdquo; untuk menerima keputusan simulasi editor dan daftar komentar Reviewer #2.
              </p>
            </section>
          )}

          {reviews.length > 0 && (
            <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
              <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                <h3 className="font-display text-base font-semibold text-[#17211C]">Riwayat Review</h3>
              </div>
              <div className="divide-y divide-[#EEF1EC]">
                {reviews.slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveReview(r)}
                    className="w-full text-left px-5 py-3 hover:bg-[#F9FAF8] flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#17211C] truncate">{r.title}</div>
                      <div className="text-[11px] text-[#6C7A72]">{r.mode} · {r.targetJournal}</div>
                    </div>
                    <span className="font-semibold text-[#143628] whitespace-nowrap">{r.decision}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
