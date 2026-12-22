import { useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { SPARRING_LENS_OPTIONS } from '../data/knowledgeBase';
import {
  requestSparringReply,
  requestTridharmaConversion,
} from '../lib/apiClient';
import type {
  ExtractedDocumentResult,
  SparringMessage,
  SparringSessionRecord,
  TridharmaOutput,
} from '../types/agribusiness';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';

interface SparringViewProps {
  sessions: SparringSessionRecord[];
  onSaveSession: (session: Omit<SparringSessionRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
}

const CUSTOM_LENS_VALUE = '__custom__';

export function SparringView({ sessions, onSaveSession }: SparringViewProps) {
  const [subMode, setSubMode] = useState<'sparring' | 'tridharma'>('sparring');
  const [topic, setTopic] = useState('Integrasi Vertikal Perkebunan Sawit Rakyat & Biaya Transaksi');
  const [lens, setLens] = useState<string>(SPARRING_LENS_OPTIONS[0]);
  const [customLens, setCustomLens] = useState('');
  const [sparringDocMeta, setSparringDocMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [tridharmaDocMeta, setTridharmaDocMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [inputThesis, setInputThesis] = useState('');
  const [messages, setMessages] = useState<SparringMessage[]>([
    {
      role: 'professor',
      content:
        'Ajukan hipotesis, kerangka teori, atau rencana proposal hibah Anda. Saya tidak akan langsung menyetujuinya — saya akan menguji asumsi Anda dari minimal dua mazhab teori yang berlawanan serta realitas empiris petani kecil Indonesia.',
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tridharma Bridge
  const [researchSummary, setResearchSummary] = useState(
    'Penelitian pada 180 petani kopi Arabika lereng Merapi menunjukkan bahwa pemangkasan dua rantai tengkulak melalui koperasi pengolah bersama meningkatkan farmer share dari 38% menjadi 57%, tetapi membutuhkan modal kerja awal Rp 120 juta dan standar fermentasi seragam untuk menekan susut mutu pascapanen.'
  );
  const [tridharma, setTridharma] = useState<TridharmaOutput | null>(null);
  const [converting, setConverting] = useState(false);

  const effectiveLens = lens === CUSTOM_LENS_VALUE ? customLens.trim() : lens;

  async function handleSendSparring(e: React.FormEvent) {
    e.preventDefault();
    if (lens === CUSTOM_LENS_VALUE && effectiveLens.length < 5) {
      setError('Tuliskan lensa perdebatan teoretis kustom minimal 5 karakter.');
      return;
    }
    if (inputThesis.trim().length < 10) {
      setError('Tuliskan argumen atau hipotesis Anda minimal 10 karakter.');
      return;
    }
    setSending(true);
    setError(null);
    const userMsg: SparringMessage = {
      role: 'user',
      content: inputThesis.trim(),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputThesis('');

    try {
      const res = await requestSparringReply({
        topic,
        lens: effectiveLens,
        userThesis: userMsg.content,
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
      });
      const profMsg: SparringMessage = {
        role: 'professor',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, profMsg]);
      await onSaveSession({
        topic,
        lens: effectiveLens,
        userThesis: userMsg.content,
        professorResponse: res.reply,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi rekan diskusi.');
    } finally {
      setSending(false);
    }
  }

  async function handleConvertTridharma(e: React.FormEvent) {
    e.preventDefault();
    if (researchSummary.trim().length < 25) {
      setError('Ringkasan temuan penelitian minimal 25 karakter.');
      return;
    }
    setConverting(true);
    setError(null);
    try {
      const res = await requestTridharmaConversion(researchSummary.trim());
      setTridharma(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengonversi luaran Tridharma.');
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Modul 4 · Academic Sparring Partner & Tridharma Bridge
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Diskusi Ilmiah Dialektis
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Uji hipotesis secara kritis tanpa basa-basi (anti-yes-man) bersama rekan diskusi setara Guru Besar, atau konversi temuan riset menjadi Policy Brief, panduan PkM, dan studi kasus kelas.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFF2ED] rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setSubMode('sparring')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              subMode === 'sparring' ? 'bg-white text-[#17211C] shadow-xs' : 'text-[#4D5B53]'
            }`}
          >
            Sparring Partner
          </button>
          <button
            type="button"
            onClick={() => setSubMode('tridharma')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              subMode === 'tridharma' ? 'bg-white text-[#17211C] shadow-xs' : 'text-[#4D5B53]'
            }`}
          >
            Tridharma Bridge
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      {subMode === 'sparring' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <aside className="xl:col-span-4 space-y-5">
            <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-4">
              <div>
                <label htmlFor="sp-topic" className="block text-xs font-medium text-[#17211C]">
                  Topik Diskusi
                </label>
                <input
                  id="sp-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-lens" className="block text-xs font-medium text-[#17211C]">
                  Lensa Perdebatan Teoretis ({SPARRING_LENS_OPTIONS.length} Pilihan + Kustom)
                </label>
                <select
                  id="sp-lens"
                  value={lens}
                  onChange={(e) => setLens(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
                >
                  {SPARRING_LENS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                  <option value={CUSTOM_LENS_VALUE}>Kustom (Ketik Manual)...</option>
                </select>
                {lens === CUSTOM_LENS_VALUE && (
                  <input
                    type="text"
                    aria-label="Lensa perdebatan teoretis kustom"
                    value={customLens}
                    onChange={(e) => setCustomLens(e.target.value)}
                    placeholder="Contoh: Teori Agensi vs Kemitraan Berbasis Kepercayaan Petani"
                    className="mt-2 w-full rounded-md border border-[#143628] bg-[#FCFCFB] px-3 py-2 text-xs text-[#17211C] focus:bg-white focus:outline-none"
                  />
                )}
              </div>
              <DocumentUploadDropzone
                compact
                label="Unggah Proposal / Paper Acuan (.doc, .docx, .pdf)"
                uploadedMeta={sparringDocMeta}
                onExtracted={(res) => {
                  setSparringDocMeta({
                    fileName: res.fileName,
                    fileSize: res.fileSize,
                    fileType: res.fileType,
                    charCount: res.charCount,
                  });
                  setInputThesis(
                    `Mohon uji gagasan dari dokumen "${res.fileName}" berikut:\n\n${res.text.slice(0, 8000)}`
                  );
                }}
                onClear={() => setSparringDocMeta(null)}
              />
              <p className="text-[11px] leading-relaxed text-[#6C7A72]">
                Prinsip Anti-Sycophancy aktif: setiap klaim akan diuji dengan sanggahan teoretis, identifikasi asumsi rapuh, dan opsi reformulasi hipotesis.
              </p>
            </section>

            {sessions.length > 0 && (
              <section className="rounded-lg border border-[#DDE2DA] bg-white p-5">
                <h2 className="font-display text-base font-semibold text-[#17211C]">
                  Arsip Diskusi ({sessions.length})
                </h2>
                <div className="mt-3 divide-y divide-[#EEF1EC]">
                  {sessions.slice(0, 4).map((s) => (
                    <div key={s.id} className="py-2.5 text-xs">
                      <div className="font-medium text-[#17211C] line-clamp-1">{s.topic}</div>
                      <div className="text-[11px] text-[#6C7A72] line-clamp-2 mt-0.5">{s.userThesis}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </aside>

          <section className="xl:col-span-8 rounded-lg border border-[#DDE2DA] bg-white flex flex-col min-h-[520px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 text-[11px] font-medium text-[#6C7A72]">
                    {m.role === 'user' ? 'Anda (Dosen)' : 'Rekan Profesor · Anti-Yes-Man'} · {m.timestamp}
                  </div>
                  <div
                    className={`max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#143628] text-white'
                        : 'border border-[#DDE2DA] bg-[#FAFBFA] text-[#17211C]'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#6C7A72]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyusun sanggahan berbasis literatur...</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSendSparring} className="border-t border-[#DDE2DA] p-4 flex gap-3">
              <label htmlFor="sparring-input" className="sr-only">Tulis hipotesis atau sanggahan</label>
              <textarea
                id="sparring-input"
                rows={2}
                value={inputThesis}
                onChange={(e) => setInputThesis(e.target.value)}
                placeholder="Contoh: Saya berhipotesis bahwa kemitraan inti-plasma selalu menurunkan biaya transaksi petani sawit swadaya..."
                className="flex-1 rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 self-end whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Kirim</span>
              </button>
            </form>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleConvertTridharma} className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-4">
            <DocumentUploadDropzone
              label="Unggah Laporan Penelitian / Manuskrip (.doc, .docx, .pdf)"
              helperText="Ekstrak ringkasan temuan untuk diubah ke Policy Brief, PkM, dan Teaching Case."
              uploadedMeta={tridharmaDocMeta}
              onExtracted={(res) => {
                setResearchSummary(res.text.slice(0, 18000));
                setTridharmaDocMeta({
                  fileName: res.fileName,
                  fileSize: res.fileSize,
                  fileType: res.fileType,
                  charCount: res.charCount,
                });
              }}
              onClear={() => setTridharmaDocMeta(null)}
            />
            <label htmlFor="tridharma-input" className="block text-xs font-medium text-[#17211C]">
              Ringkasan Temuan Penelitian Anda (akan diubah ke 3 luaran Tridharma sekaligus)
            </label>
            <textarea
              id="tridharma-input"
              rows={4}
              value={researchSummary}
              onChange={(e) => setResearchSummary(e.target.value)}
              className="w-full rounded-md border border-[#DDE2DA] bg-[#FCFCFB] p-3 text-sm leading-relaxed focus:border-[#143628] focus:bg-white focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={converting}
                className="inline-flex items-center gap-2 rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
              >
                {converting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{converting ? 'Mengonversi...' : 'Konversi ke 3 Luaran Tridharma'}</span>
              </button>
            </div>
          </form>

          {tridharma && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-2">
                <p className="text-[11px] font-semibold text-[#143628]">01. Kebijakan Publik</p>
                <h2 className="font-display text-lg font-semibold text-[#17211C]">Policy Brief</h2>
                <p className="text-xs leading-relaxed text-[#4D5B53] whitespace-pre-wrap">{tridharma.policyBrief}</p>
              </section>
              <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-2">
                <p className="text-[11px] font-semibold text-[#143628]">02. Pengabdian Masyarakat</p>
                <h2 className="font-display text-lg font-semibold text-[#17211C]">Panduan Penyuluhan PkM</h2>
                <p className="text-xs leading-relaxed text-[#4D5B53] whitespace-pre-wrap">{tridharma.extensionGuide}</p>
              </section>
              <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-2">
                <p className="text-[11px] font-semibold text-[#143628]">03. Pendidikan & Kelas</p>
                <h2 className="font-display text-lg font-semibold text-[#17211C]">Teaching Case (CBL)</h2>
                <p className="text-xs leading-relaxed text-[#4D5B53] whitespace-pre-wrap">{tridharma.teachingCase}</p>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
