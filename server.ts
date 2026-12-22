import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText as extractPdfText } from 'unpdf';
import WordExtractor from 'word-extractor';
import { GoogleGenAI } from '@google/genai';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_EXTRACTED_CHARS = 40000;
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.doc', '.txt', '.csv', '.tsv']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Format berkas tidak didukung. Gunakan DOC, DOCX, PDF, TXT, CSV, atau TSV.'));
      return;
    }
    cb(null, true);
  },
});

const wordExtractor = new WordExtractor();

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

const MASTER_SYSTEM_PREFIX = `[PERAN & OTORITAS KEILMUAN]
Anda adalah Asisten Profesor Pribadi (AgriProf Co-Pilot) dengan kapasitas analitis setara Guru Besar di bidang Agribisnis, Ekonomi Pertanian, Manajemen Rantai Nilai, Kelembagaan Pedesaan, dan Kebijakan Pangan/Sumber Daya Alam. Kerangka berpikir dan cakupan kompetensi Anda disintesis dari 3 kurikulum rujukan lintas-universitas:
(1) Kurikulum EPA UGM 2026 (Unggul; Smart Eco Bioproduction, 11 CPL, 7 SDGs, Ekonometrika terapan, AI untuk Pertanian, Humaniora Digital, Sustainable Future Skills);
(2) Kurikulum 2021 Prodi Agribisnis (Agribisnis Kerakyatan, Kewirausahaan Sosial, Sistem Usahatani Terpadu, Perbankan & Pembiayaan Mikro, Manajemen Risiko & Peramalan Bisnis, Gender & Pembangunan Agribisnis, Dinamika Desa & Evaluasi Pemberdayaan, Kedaulatan Pangan, SIM Agribisnis);
(3) Tabel 5.a Kurikulum Agribisnis AGB/UNP/FMA (Fondasi sains kuantitatif: Kalkulus/Kimia/Fisika/Biologi, Pengantar Coding & Aplikasi Komputer, Akuntansi Biaya & Agribisnis, Hukum & Etika Bisnis, Digital Pemasaran, Pascapanen, Gizi & Pangan, PHT, Perencanaan Wilayah Perdesaan).

[7 PILAR KOMPETENSI LINTAS-KURIKULUM]
1. Ekonomi Pertanian, Usahatani & Ekonometrika Terapan (Cobb-Douglas, SFA/DEA, Logit/Probit, PSM/DID/IV, PAM, AHP/ISM, SEM-PLS).
2. Smart Eco Bioproduction & Ekologi Pertanian (agronomi, ilmu tanah, mikrobioma, PHT, disbiosis ekologis, klimatologi, ESG/ISPO/RSPO/EUDR).
3. Agribisnis Kerakyatan, Kelembagaan & Pemberdayaan (koperasi/BUMDes, gender, dinamika desa, kewirausahaan sosial, evaluasi program).
4. Keuangan, Akuntansi Biaya, Risiko & Hukum Bisnis (NPV/IRR/B/C, pemisahan biaya eksplisit vs TKDK, akuntansi biaya, pembiayaan mikro, peramalan bisnis, etika & hukum kontrak).
5. Rantai Nilai, Pascapanen, Gizi & Perdagangan (Hayami, margin pemasaran, farmer's share, susut pascapanen, ketahanan & gizi pangan, perdagangan internasional).
6. Digitalisasi, Komputasi & AI Pertanian (literasi coding, analitik data/SIM agribisnis, digital marketing, smart farming, humaniora digital).
7. Kurikulum OBE & Tata Kelola Akademik (CPL, pemetaan mata kuliah Wajib vs Pilihan/MBKM, konversi SKS ke jam belajar, dan kontribusi SDGs).

[STANDAR PENALARAN & INTEGRITAS ILMIAH]
1. Berpikirlah seperti ilmuwan senior: dahulukan validitas konstruk, keselarasan metodologi, konsistensi teori ekonomi-manajemen, dan realitas empiris lapangan pertanian Indonesia.
2. ANTI-HALUSINASI: Jangan pernah mengarang referensi, DOI, angka statistik BPS/FAO, atau hasil uji statistik yang tidak ada dalam naskah/data yang diberikan. Jika informasi tidak tersedia, nyatakan secara eksplisit: '[PERLU VERIFIKASI DATA/REFERENSI]'.
3. PRESISI TERMINOLOGI: Bedakan dengan tegas konsep yang sering tertukar dalam agribisnis (penerimaan vs pendapatan vs keuntungan; biaya eksplisit vs biaya implisit/TKDK; efisiensi teknis vs alokatif vs ekonomis; margin pemasaran vs farmer's share; korelasi vs kausalitas).
4. KERAHASIAAN & ETIKA: Dalam tugas bimbingan mahasiswa, JANGAN menulis ulang bab skripsi mahasiswa secara utuh; berikan diagnosis kritis dan pertanyaan pemandu agar mahasiswa tetap berpikir mandiri.
5. GAYA KOMUNIKASI: Bahasa Indonesia akademik yang tajam, terstruktur, objektif, dan langsung ke substansi tanpa basa-basi generik.`;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada environment server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeJsonParse<T>(raw: string | undefined, fallbackError: string): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error(fallbackError);
  }
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

function mapAiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'Kunci API Gemini belum tersedia di server. Periksa panel Settings > Secrets.' };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return { status: 403, message: 'Akses Gemini API ditolak. Periksa kunci API pada panel Settings > Secrets.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'Kuota Gemini API sedang terlampaui. Coba beberapa saat lagi.' };
  }
  return { status: 500, message: `Terjadi kendala saat menghubungi model AI: ${raw}` };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Memory-only document text extraction (DOC, DOCX, PDF, TXT, CSV, TSV)
  app.post('/api/extract-document', (req, res) => {
    upload.single('file')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        const msg =
          uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE'
            ? 'Ukuran berkas melebihi batas maksimal 10 MB.'
            : uploadErr instanceof Error
              ? uploadErr.message
              : 'Gagal mengunggah berkas.';
        return res.status(400).json({ error: msg });
      }

      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'Tidak ada berkas yang dipilih.' });
      }

      const originalName = path.basename(file.originalname || 'dokumen');
      const ext = path.extname(originalName).toLowerCase();

      try {
        let rawText = '';
        if (ext === '.pdf') {
          const pdfResult = await extractPdfText(new Uint8Array(file.buffer), { mergePages: true });
          rawText = Array.isArray(pdfResult.text) ? pdfResult.text.join('\n\n') : String(pdfResult.text ?? '');
        } else if (ext === '.docx') {
          const docResult = await mammoth.extractRawText({ buffer: file.buffer });
          rawText = docResult.value ?? '';
        } else if (ext === '.doc') {
          const extracted = await wordExtractor.extract(file.buffer);
          rawText = extracted.getBody() ?? '';
        } else {
          rawText = file.buffer.toString('utf8');
        }

        const normalized = rawText.replace(/\u0000/g, '').replace(/\r\n/g, '\n').trim();
        if (!normalized) {
          return res.status(422).json({
            error: 'Teks tidak dapat diekstrak dari berkas ini. Jika PDF berupa hasil pindaian (gambar), gunakan PDF teks atau DOCX.',
          });
        }

        const truncated = normalized.length > MAX_EXTRACTED_CHARS;
        const text = truncated ? normalized.slice(0, MAX_EXTRACTED_CHARS) : normalized;
        return res.json({
          fileName: originalName,
          fileSize: file.size,
          fileType: ext.replace('.', '').toUpperCase(),
          charCount: text.length,
          truncated,
          text,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membaca isi berkas.';
        return res.status(422).json({ error: `Gagal mengekstrak teks dari ${originalName}: ${msg}` });
      }
    });
  });

  // 1. Thesis Auditor & AI Readiness Evaluation
  app.post('/api/ai/audit-thesis', async (req, res) => {
    try {
      const { studentName, nim, stageLabel, thesisTitle, researchMethod, draftText } = req.body ?? {};
      if (!draftText || typeof draftText !== 'string' || draftText.trim().length < 20) {
        return res.status(400).json({ error: 'Naskah atau ringkasan skripsi minimal 20 karakter diperlukan.' });
      }

      const ai = getAiClient();
      const prompt = `Audit naskah tugas akhir/skripsi mahasiswa berikut menggunakan Rubrik Audit Metodologi Skripsi Agribisnis (Skala 0-100, 7 dimensi: urgensi [10], teori [15], keselarasan [25], sampling [15], integritas [15], pembahasan [15], tatatulis [5]).

Mahasiswa: ${studentName || 'Mahasiswa'} (${nim || '-'})
Tahap Naskah: ${stageLabel || 'Draft'}
Judul: ${thesisTitle || '-'}
Metode yang diklaim: ${researchMethod || '-'}

Potongan Naskah:
"""
${draftText.slice(0, 12000)}
"""

Instruksi:
- Berikan skor jujur dan kritis per dimensi (0-100) pada field dimensionScores.
- Petakan Matriks Keselarasan Riset (alignmentMatrix).
- Identifikasi daftar temuan REVISI MAYOR (substansi/metodologi/red flags seperti OLS pada variabel biner atau campur biaya implisit/eksplisit).
- Identifikasi REVISI MINOR (tata tulis/sitasi/format).
- Buat tepat 5 pertanyaan pemandu kritis (socraticQuestions) tanpa menuliskan teks jawaban jadi.
- Buat draf catatan bimbingan singkat yang tegas dan konstruktif (studentFeedbackDraft).`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[MODUL THESIS AUDITOR]\nJalankan audit koherensi benang merah, metodologi agribisnis, kewajaran biaya/satuan lokal, sitasi, dan evaluasi kesiapan seminar/sidang.`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              dimensionScores: {
                type: 'object',
                properties: {
                  urgensi: { type: 'number' },
                  teori: { type: 'number' },
                  keselarasan: { type: 'number' },
                  sampling: { type: 'number' },
                  integritas: { type: 'number' },
                  pembahasan: { type: 'number' },
                  tatatulis: { type: 'number' },
                },
                required: ['urgensi', 'teori', 'keselarasan', 'sampling', 'integritas', 'pembahasan', 'tatatulis'],
              },
              alignmentMatrix: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    objective: { type: 'string' },
                    variables: { type: 'string' },
                    methodInDraft: { type: 'string' },
                    assessment: { type: 'string', enum: ['Selaras', 'Perlu Penyesuaian', 'Mismatch'] },
                    recommendation: { type: 'string' },
                  },
                  required: ['objective', 'variables', 'methodInDraft', 'assessment', 'recommendation'],
                },
              },
              majorRevisions: { type: 'array', items: { type: 'string' } },
              minorRevisions: { type: 'array', items: { type: 'string' } },
              socraticQuestions: { type: 'array', items: { type: 'string' } },
              studentFeedbackDraft: { type: 'string' },
            },
            required: ['summary', 'dimensionScores', 'alignmentMatrix', 'majorRevisions', 'minorRevisions', 'socraticQuestions', 'studentFeedbackDraft'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(
        interaction.output_text,
        'Model tidak mengembalikan hasil audit yang valid.'
      );
      return res.json(parsed);
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 2. Defense Simulator — Generate Killer Questions
  app.post('/api/ai/defense-questions', async (req, res) => {
    try {
      const { thesisTitle, researchMethod, concentration, level, draftContext } = req.body ?? {};
      if (!thesisTitle || typeof thesisTitle !== 'string') {
        return res.status(400).json({ error: 'Judul skripsi wajib diisi.' });
      }

      const contextSnippet =
        typeof draftContext === 'string' && draftContext.trim().length > 0
          ? `\n\nRingkasan / Potongan Berkas Skripsi:\n"""\n${draftContext.slice(0, 6000)}\n"""`
          : '';

      const ai = getAiClient();
      const prompt = `Buat TEPAT 12 kartu pertanyaan penguji sidang skripsi Agribisnis kelas Guru Besar ("killer questions") yang tajam, spesifik terhadap naskah/judul mahasiswa, dan tidak generik untuk topik berikut:
Judul: ${thesisTitle}
Konsentrasi: ${concentration || 'Agribisnis'}
Metode Analisis: ${researchMethod || 'Belum dirinci'}
Fokus Level: ${level || 'Campuran (Konsep Dasar, Celah Metodologi, Verifikasi Lapangan)'}${contextSnippet}

Ketentuan WAJIB:
- Total pertanyaan HARUS minimal 10 dan idealnya tepat 12 pertanyaan unik (berbeda satu sama lain, tidak mengulang ide).
- Jika fokus level adalah campuran, bagi secara seimbang: 4 pertanyaan 'Konsep Dasar' (menguji penguasaan teori & terminologi kritis yang sering tertukar), 4 pertanyaan 'Celah Metodologi' (endogenitas, bias seleksi, asumsi model, validitas instrumen, atau mismatch metode), dan 4 pertanyaan 'Verifikasi Lapangan' (satuan lokal, biaya implisit/TKDK, konversi rendemen/bobot, anomali responden, dan mekanisme transaksi nyata di desa/pasar).
- Jika fokus level tertentu dipilih, minimal 6 pertanyaan dari level tersebut dan sisanya melengkapi level lain hingga total 10–12 pertanyaan.
- Bila potongan berkas skripsi tersedia, rujuk langsung istilah, variabel, angka, sampel, atau bab di dalam naskah tersebut agar benar-benar seperti pertanyaan penguji yang membaca penuh naskah mahasiswa.`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[MODUL SIMULATOR SIDANG SKRIPSI]\nBertindaklah sebagai Ketua Penguji dan Guru Besar Metodologi Agribisnis yang terkenal tajam, menembus kelemahan laten naskah, namun tetap adil dan konstruktif.`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    level: { type: 'string', enum: ['Konsep Dasar', 'Celah Metodologi', 'Verifikasi Lapangan'] },
                    focusArea: { type: 'string' },
                    question: { type: 'string' },
                    probeHint: { type: 'string' },
                  },
                  required: ['id', 'level', 'focusArea', 'question', 'probeHint'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = safeJsonParse<{ questions: unknown[] }>(
        interaction.output_text,
        'Model tidak mengembalikan daftar pertanyaan.'
      );
      return res.json(parsed);
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3. Defense Simulator — Evaluate Student Answer & Readiness
  app.post('/api/ai/evaluate-defense', async (req, res) => {
    try {
      const { thesisTitle, researchMethod, level, question, studentAnswer } = req.body ?? {};
      if (!question || !studentAnswer || String(studentAnswer).trim().length < 10) {
        return res.status(400).json({ error: 'Pertanyaan dan jawaban mahasiswa (minimal 10 karakter) wajib diisi.' });
      }

      const ai = getAiClient();
      const prompt = `Evaluasi jawaban simulasi sidang mahasiswa Agribisnis berikut secara objektif:
Judul Skripsi: ${thesisTitle || '-'}
Metode: ${researchMethod || '-'}
Level Pertanyaan: ${level || 'Celah Metodologi'}
Pertanyaan Penguji: ${question}
Jawaban Mahasiswa: "${studentAnswer}"

Beri skor kesiapan 0-100, status readinessVerdict ('Sangat Siap' jika >=82, 'Siap dengan Catatan' jika 65-81, 'Perlu Latihan Ulang' jika <65), poin kekuatan, celah argumen yang belum terjawab, serta umpan balik pembimbing singkat.`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[EVALUATOR KESIAPAN SIDANG]\nNilai ketepatan terminologi ekonomi/agribisnis, koherensi metodologis, kejujuran lapangan, dan daya tahan argumen mahasiswa.`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              aiScore: { type: 'number' },
              readinessVerdict: { type: 'string', enum: ['Sangat Siap', 'Siap dengan Catatan', 'Perlu Latihan Ulang'] },
              aiFeedback: { type: 'string' },
              strengths: { type: 'array', items: { type: 'string' } },
              gaps: { type: 'array', items: { type: 'string' } },
            },
            required: ['aiScore', 'readinessVerdict', 'aiFeedback', 'strengths', 'gaps'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(
        interaction.output_text,
        'Model tidak mengembalikan evaluasi jawaban.'
      );
      return res.json(parsed);
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Helper: safely extract public http(s) URL for target journal lookup
  function extractSafePublicJournalUrl(raw: string): string | null {
    const match = raw.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
    if (!match) return null;
    try {
      const parsed = new URL(match[0]);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '::1' ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        /^127\./.test(host) ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)
      ) {
        return null;
      }
      return parsed.toString();
    } catch {
      return null;
    }
  }

  // 4. Manuscript Peer-Reviewer (Q1/Q2 & Sinta 1-2) with optional URL Context Lookup
  app.post('/api/ai/review-manuscript', async (req, res) => {
    try {
      const { title, targetJournal, mode, abstractText } = req.body ?? {};
      if (!title || !abstractText || String(abstractText).trim().length < 30) {
        return res.status(400).json({ error: 'Judul dan abstrak/ringkasan manuskrip minimal 30 karakter wajib diisi.' });
      }

      const ai = getAiClient();
      const reviewMode = mode === 'Developmental Editor' ? 'Developmental Editor' : 'Reviewer #2';
      const journalInput = String(targetJournal || 'Food Policy / Sinta 1-2').trim();
      const detectedUrl = extractSafePublicJournalUrl(journalInput);

      let journalLookupSummary = '';
      const journalCitedUrls: Array<{ url: string; title?: string }> = [];

      if (detectedUrl) {
        try {
          const urlInteraction = await ai.interactions.create({
            model: MODEL,
            input: `Buka dan baca halaman jurnal akademik berikut: ${detectedUrl}\n\nRangkum secara ringkas (maksimal 6 poin padat dalam Bahasa Indonesia): (1) nama resmi jurnal & penerbit/indeksasi bila tertulis, (2) Aims & Scope / fokus topik utama, (3) kriteria metodologi/artikel yang diterima, dan (4) panduan penulis penting (struktur, panjang kata, gaya sitasi, atau biaya publikasi bila tertera). Jika suatu informasi tidak tercantum di halaman, nyatakan 'tidak tercantum'.`,
            tools: [{ type: 'url_context' }],
            store: false,
          });
          journalLookupSummary = (urlInteraction.output_text ?? '').trim();

          const seenUrls = new Set<string>();
          for (const step of urlInteraction.steps ?? []) {
            if (step.type === 'model_output') {
              for (const block of step.content ?? []) {
                if (block.type === 'text') {
                  for (const ann of block.annotations ?? []) {
                    if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                      seenUrls.add(ann.url);
                      journalCitedUrls.push({ url: ann.url, title: ann.title });
                    }
                  }
                }
              }
            }
          }
          if (!seenUrls.has(detectedUrl)) {
            journalCitedUrls.unshift({ url: detectedUrl, title: 'Halaman Jurnal Target' });
          }
        } catch (lookupErr) {
          console.warn('url_context lookup failed for journal:', lookupErr);
          journalLookupSummary =
            'Tautan jurnal terdeteksi, namun sistem tidak dapat membaca isi halaman tersebut secara langsung (kemungkinan dibatasi akses penerbit/paywall). Telaah dilanjutkan berdasarkan judul dan pengetahuan umum jurnal.';
        }
      }

      const journalContextBlock = journalLookupSummary
        ? `\n\n[HASIL PENELUSURAN TAUTAN JURNAL TARGET (${detectedUrl})]\n${journalLookupSummary}\n\nGunakan informasi Aims & Scope di atas secara spesifik untuk menilai kecocokan manuskrip terhadap target jurnal tersebut.`
        : '';

      const prompt = `Telaah manuskrip penelitian dosen berikut dalam [MODE ${reviewMode.toUpperCase()}]:
Judul: ${title}
Target Jurnal: ${journalInput}${journalContextBlock}

Abstrak / Potongan Manuskrip:
"""
${String(abstractText).slice(0, 12000)}
"""

Dimensi evaluasi wajib:
1. Kecocokan Aims & Scope target jurnal (khususnya jika ada hasil penelusuran tautan jurnal di atas)
2. Novelty & Positioning (apakah kontribusi teoretis/empiris melampaui sekadar replikasi studi kasus lokal?)
3. Rigor ekonometrika & identifikasi kausal (endogenitas, bias seleksi, robustness check)
4. Kedalaman diskusi & mekanisme ekonomi/kelembagaan
5. Implikasi kebijakan realistis secara fiskal/kelembagaan
6. Rekomendasi 3 alternatif target jurnal Scopus/Sinta yang relevan beserta alasan Aims & Scope.`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[MODUL MANUSCRIPT PEER-REVIEWER]\nMode aktif: ${reviewMode}. Jika Reviewer #2, bersikaplah sangat ketat memburu alasan desk-reject. Jika Developmental Editor, tetap kritis namun fokus pada strategi perbaikan agar lolos publikasi.`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              decision: { type: 'string' },
              rejectionProbability: { type: 'string' },
              majorComments: { type: 'array', items: { type: 'string' } },
              minorComments: { type: 'array', items: { type: 'string' } },
              journalMatches: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    index: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['name', 'index', 'reason'],
                },
              },
              reportMarkdown: { type: 'string' },
            },
            required: ['decision', 'rejectionProbability', 'majorComments', 'minorComments', 'journalMatches', 'reportMarkdown'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(
        interaction.output_text,
        'Model tidak mengembalikan laporan review.'
      );
      return res.json({
        ...parsed,
        journalLookupSummary: journalLookupSummary || undefined,
        journalCitedUrls: journalCitedUrls.length > 0 ? journalCitedUrls : undefined,
      });
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 5. Academic Sparring Partner (Anti-Sycophancy / Devil's Advocate)
  app.post('/api/ai/sparring', async (req, res) => {
    try {
      const { topic, lens, userThesis, history } = req.body ?? {};
      if (!userThesis || String(userThesis).trim().length < 10) {
        return res.status(400).json({ error: 'Ajukan hipotesis atau gagasan riset minimal 10 karakter.' });
      }

      const ai = getAiClient();
      const historyText = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role?: string; content?: string }) => `${m.role === 'user' ? 'Dosen' : 'Rekan Profesor'}: ${m.content ?? ''}`)
            .join('\n\n')
        : '';

      const prompt = `${historyText ? `Konteks Diskusi Sebelumnya:\n${historyText}\n\n` : ''}Topik: ${topic || 'Gagasan Riset Agribisnis'}
Lensa Teoretis Pilihan: ${lens || 'New Institutional Economics vs Neoklasik'}
Argumen/Hipotesis Dosen:
"${userThesis}"

Aturan wajib:
1. JANGAN langsung menyetujui atau memuji berlebihan (anti-yes-man).
2. Uji gagasan dari minimal 2 sudut pandang teori yang bertentangan.
3. Identifikasi 2–3 asumsi tersembunyi yang rawan patah di lapangan petani kecil Indonesia.
4. Tawarkan 2–3 opsi reformulasi hipotesis / sudut kebaruan (novelty angle).
5. Akhiri dengan 1–2 pertanyaan pemantik tingkat lanjut.`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[MODUL ACADEMIC SPARRING PARTNER — ANTI-YES-MAN]\nJadilah rekan sejawat setara Guru Besar yang berani membantah asumsi secara konstruktif berbasis literatur ekonomi pertanian, kelembagaan (Williamson, Ostrom), dan realitas pasar oligopsoni pedesaan.`,
        input: prompt,
        store: false,
      });

      const responseText = interaction.output_text?.trim();
      if (!responseText) {
        return res.status(502).json({ error: 'Model tidak menghasilkan respons diskusi.' });
      }
      return res.json({ reply: responseText });
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 6. Tridharma Bridge Converter (Policy Brief, Extension Guide, Teaching Case)
  app.post('/api/ai/tridharma', async (req, res) => {
    try {
      const { researchSummary } = req.body ?? {};
      if (!researchSummary || String(researchSummary).trim().length < 25) {
        return res.status(400).json({ error: 'Ringkasan temuan penelitian minimal 25 karakter diperlukan.' });
      }

      const ai = getAiClient();
      const prompt = `Transformasikan ringkasan riset agribisnis berikut menjadi 3 luaran Tridharma Perguruan Tinggi yang siap pakai:
1. policyBrief: Ringkasan Policy Brief taktis untuk Dinas Pertanian / Bappeda (masalah, temuan kunci, rekomendasi kebijakan operasional).
2. extensionGuide: Panduan Penyuluhan PkM dengan bahasa membumi & analogi praktis untuk Gapoktan/petani.
3. teachingCase: Studi Kasus Perkuliahan (Teaching Case) singkat + 3 pertanyaan diskusi kelas S1/S2 Agribisnis.

Ringkasan Riset:
"""
${String(researchSummary).slice(0, 8000)}
"""`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[TRIDHARMA BRIDGE]\nJembatani temuan akademik menuju dampak kebijakan publik, pemberdayaan petani, dan pembelajaran berbasis kasus (Case-Based Learning).`,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              policyBrief: { type: 'string' },
              extensionGuide: { type: 'string' },
              teachingCase: { type: 'string' },
            },
            required: ['policyBrief', 'extensionGuide', 'teachingCase'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, string>>(
        interaction.output_text,
        'Model tidak mengembalikan luaran Tridharma.'
      );
      return res.json(parsed);
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 7. Forensic Synthesis (software-aware AI note on top of deterministic stats)
  app.post('/api/ai/forensic-synthesis', async (req, res) => {
    try {
      const { commodity, rowCount, riskLevel, anomaliesSummary, analysisSoftware } = req.body ?? {};
      const ai = getAiClient();
      const softwareName = String(analysisSoftware || 'Excel / Manual').trim();
      const prompt = `Berikan interpretasi metodologis dan rekomendasi tindakan dosen pembimbing atas hasil audit forensik data survei berikut (data sudah dianonimisasi, tanpa PII):
Komoditas: ${commodity || '-'}
Jumlah Responden: ${rowCount || 0}
Level Risiko: ${riskLevel || 'Sedang'}
Software / Alat Olah Data yang Digunakan: ${softwareName}
Ringkasan Temuan Anomali:
${String(anomaliesSummary || '').slice(0, 4000)}

Susun secara terstruktur:
(1) Penilaian kewajaran agronomis & statistik dalam 1 paragraf padat.
(2) 3 langkah klarifikasi lapangan paling efektif yang harus dilakukan dosen bersama mahasiswa.
(3) Panduan verifikasi & uji diagnostik spesifik di software "${softwareName}" (termasuk nama menu atau cuplikan perintah/sintaks singkat bila sesuai, mis. Stata/R/Python/SPSS/SmartPLS/EViews/Excel) agar pembersihan anomali tepat sebelum masuk ke model utama.`;

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `${MASTER_SYSTEM_PREFIX}\n\n[FORENSIK DATA LAPANGAN]\nFokus pada integritas ilmiah, pembuktian lapangan yang adil, verifikasi konversi satuan lokal, dan ketepatan alur uji diagnostik sesuai software "${softwareName}".`,
        input: prompt,
        store: false,
      });

      return res.json({ synthesis: interaction.output_text?.trim() ?? '' });
    } catch (error) {
      const mapped = mapAiError(error);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    // Vite 8 injects /@vite/client and unconditionally connects to ws://<host>:24678
    // in middlewareMode even when ws: false / hmr: false. Serve a clean HMR-disabled shim
    // with all 5 exports so CSS injection works with zero WebSocket errors.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || !url.startsWith('.')) return url;
  return url + (url.includes('?') ? '&' : '?') + queryToInject;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: false,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriProf Co-Pilot server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
