import { COMMODITY_BENCHMARKS } from '../data/knowledgeBase';
import type {
  BenfordPoint,
  ForensicAnomaly,
  ForensicReportResult,
  RiskLevel,
} from '../types/agribusiness';

const BENFORD_EXPECTED = [
  30.1, 17.6, 12.5, 9.7, 7.9, 6.7, 5.8, 5.1, 4.6,
];

const PII_PATTERN = /^(nama|name|nik|ktp|no_?hp|hp|telepon|phone|alamat|address|email)(_|$)/i;

/**
 * Simple CSV/TSV parser supporting comma or semicolon delimiters.
 */
export function parseTabularData(rawText: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const firstLine = lines[0];
  const delimiter =
    firstLine.includes('\t')
      ? '\t'
      : (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0)
        ? ';'
        : ',';

  const headers = firstLine.split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? '';
    });
    rows.push(row);
  }

  return { headers, rows };
}

function toNumber(val: string | undefined): number | null {
  if (!val) return null;
  const normalized = val.replace(/\s/g, '').replace(/,/g, '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

/**
 * Computes Benford's Law first-digit distribution across numeric values.
 */
export function computeBenford(values: number[]): { points: BenfordPoint[]; mad: number } {
  const counts = Array(9).fill(0) as number[];
  let total = 0;

  for (const val of values) {
    const abs = Math.abs(val);
    if (!Number.isFinite(abs) || abs === 0) continue;
    const str = abs.toExponential().replace('-', '');
    const firstDigit = Number(str[0]);
    if (firstDigit >= 1 && firstDigit <= 9) {
      counts[firstDigit - 1] += 1;
      total += 1;
    }
  }

  let madSum = 0;
  const points: BenfordPoint[] = counts.map((count, idx) => {
    const observedPct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
    const expectedPct = BENFORD_EXPECTED[idx];
    madSum += Math.abs(observedPct - expectedPct);
    return {
      digit: String(idx + 1),
      observedPct,
      expectedPct,
      count,
    };
  });

  const mad = Math.round((madSum / 9) * 10) / 10;
  return { points, mad };
}

/**
 * Builds an anonymized CSV string stripping/masking detected PII columns.
 */
export function anonymizeDataset(
  headers: string[],
  rows: Record<string, string>[],
  piiColumns: string[]
): string {
  const safeHeaders = headers.filter((h) => !piiColumns.includes(h) || /^nama/i.test(h));
  const outHeaders = safeHeaders.map((h) => (/^nama/i.test(h) ? 'kode_responden' : h));
  const lines = [outHeaders.join(',')];

  rows.forEach((row, index) => {
    const line = safeHeaders.map((h) => {
      if (/^nama/i.test(h)) return `R${String(index + 1).padStart(3, '0')}`;
      return row[h] ?? '';
    });
    lines.push(line.join(','));
  });

  return lines.join('\n');
}

/**
 * Full deterministic field survey forensic analyzer grounded in Prompt E & Checklist 4.1.
 */
export function analyzeSurveyForensics(
  rawText: string,
  commodityKey: string,
  datasetLabel: string
): ForensicReportResult {
  const { headers, rows } = parseTabularData(rawText);
  const benchmark = COMMODITY_BENCHMARKS[commodityKey] ?? COMMODITY_BENCHMARKS.padi;
  const anomalies: ForensicAnomaly[] = [];

  if (headers.length === 0 || rows.length === 0) {
    return {
      datasetLabel: datasetLabel || 'Dataset Kosong',
      commodity: benchmark.label,
      rowCount: 0,
      headers: [],
      piiColumns: [],
      anomalies: [],
      benfordDistribution: BENFORD_EXPECTED.map((e, i) => ({
        digit: String(i + 1),
        observedPct: 0,
        expectedPct: e,
        count: 0,
      })),
      benfordMad: 0,
      straightLiningCount: 0,
      duplicateRowCount: 0,
      cvMetrics: [],
      riskLevel: 'Rendah',
      verificationQuestions: [],
      summary: 'Tidak ada baris data valid yang dapat diperiksa. Pastikan format CSV/TSV memiliki header dan minimal 1 baris data.',
      anonymizedCsv: '',
    };
  }

  // 1. PII Detection
  const piiColumns = headers.filter((h) => PII_PATTERN.test(h.trim()));
  if (piiColumns.length > 0) {
    anomalies.push({
      respondentId: 'SELURUH DATA',
      variable: piiColumns.join(', '),
      recordedValue: `${piiColumns.length} kolom sensitif`,
      category: 'Etika / PII',
      severity: 'Sedang',
      reason: 'File masih memuat identitas pribadi petani (nama/NIK/HP/alamat). Gunakan tombol Anonimisasi sebelum dikirim ke cloud eksternal.',
    });
  }

  const idCol = headers.find((h) => /^(id|no|resp|responden|kode)/i.test(h)) ?? headers[0];
  const areaCol = headers.find((h) => /luas|area|ha/i.test(h));
  const prodCol = headers.find((h) => /prod|hasil|panen|yield/i.test(h));
  const fertCol = headers.find((h) => /pupuk|fert/i.test(h));
  const priceCol = headers.find((h) => /harga|price/i.test(h));
  const costCol = headers.find((h) => /biaya|cost/i.test(h));
  const likertCols = headers.filter((h) => /likert|q\d|item_|skor_/i.test(h));

  // 2. Duplicate rows check (ignoring ID & PII)
  const nonIdHeaders = headers.filter((h) => h !== idCol && !piiColumns.includes(h));
  const seenSignatures = new Map<string, string>();
  let duplicateRowCount = 0;

  rows.forEach((row, idx) => {
    const rid = row[idCol] || `R${idx + 1}`;
    const sig = nonIdHeaders.map((h) => row[h] ?? '').join('|');
    if (seenSignatures.has(sig) && nonIdHeaders.length >= 3) {
      duplicateRowCount += 1;
      anomalies.push({
        respondentId: rid,
        variable: 'Duplikasi Baris',
        recordedValue: `Identik dengan ${seenSignatures.get(sig)}`,
        category: 'Statistik',
        severity: 'Tinggi',
        reason: 'Seluruh angka input, produksi, harga, dan jawaban skala identik 100% dengan responden lain (indikasi copy-paste baris).',
      });
    } else {
      seenSignatures.set(sig, rid);
    }
  });

  // 3. Straight-lining check on Likert items
  let straightLiningCount = 0;
  if (likertCols.length >= 3) {
    rows.forEach((row, idx) => {
      const rid = row[idCol] || `R${idx + 1}`;
      const vals = likertCols.map((c) => toNumber(row[c])).filter((v): v is number => v !== null);
      if (vals.length >= 3 && vals.every((v) => v === vals[0])) {
        straightLiningCount += 1;
        anomalies.push({
          respondentId: rid,
          variable: 'Skala Likert',
          recordedValue: `Semua skor = ${vals[0]}`,
          category: 'Statistik',
          severity: 'Sedang',
          reason: 'Responden menjawab angka identik di seluruh item pernyataan (straight-lining). Perlu cek ulang konsistensi item reverse-coded.',
        });
      }
    });
  }

  // 4. Agronomic & Economic Plausibility
  const benfordPool: number[] = [];
  const priceValues: number[] = [];

  rows.forEach((row, idx) => {
    const rid = row[idCol] || `R${idx + 1}`;
    const area = areaCol ? toNumber(row[areaCol]) : null;
    const prod = prodCol ? toNumber(row[prodCol]) : null;
    const fert = fertCol ? toNumber(row[fertCol]) : null;
    const price = priceCol ? toNumber(row[priceCol]) : null;
    const cost = costCol ? toNumber(row[costCol]) : null;

    if (prod !== null) benfordPool.push(prod);
    if (cost !== null && cost > 0) benfordPool.push(cost);
    if (price !== null) priceValues.push(price);

    if (area !== null && area > 0 && prod !== null) {
      // Convert kg/ha to ton/ha if column header suggests kg or value > 200
      const isKg = /kg/i.test(prodCol ?? '') || prod / area > 200;
      const yieldTonHa = isKg ? prod / area / 1000 : prod / area;
      if (yieldTonHa > benchmark.maxYield) {
        anomalies.push({
          respondentId: rid,
          variable: 'Produktivitas / ha',
          recordedValue: `${yieldTonHa.toFixed(2)} ${benchmark.unit}`,
          category: 'Agronomi',
          severity: 'Tinggi',
          reason: `Melampaui batas biologis wajar ${benchmark.label} (${benchmark.maxYield} ${benchmark.unit}). Periksa kesalahan konversi satuan lokal atau potensi fabrikasi.`,
        });
      }
    }

    if (fert !== null && area !== null && area > 0) {
      const fertPerHa = fert / area;
      if (fert === 0 || fertPerHa > 1500) {
        anomalies.push({
          respondentId: rid,
          variable: 'Dosis Pupuk / ha',
          recordedValue: `${Math.round(fertPerHa)} kg/ha`,
          category: 'Agronomi',
          severity: fert === 0 ? 'Sedang' : 'Tinggi',
          reason:
            fert === 0
              ? 'Dosis pupuk tercatat nol tanpa keterangan pertanian organik atau alasan lapangan.'
              : 'Dosis pupuk melampaui 1.500 kg/ha (sangat ekstrem tanpa justifikasi dosis anjuran).',
        });
      }
    }

    if (cost !== null && prod !== null && price !== null) {
      if (cost <= 0) {
        anomalies.push({
          respondentId: rid,
          variable: 'Biaya Total',
          recordedValue: `Rp ${cost.toLocaleString('id-ID')}`,
          category: 'Ekonomi',
          severity: 'Tinggi',
          reason: 'Biaya produksi tercatat Rp 0 padahal terdapat output panen. R/C Ratio menjadi tak terhingga / tidak valid.',
        });
      } else {
        const rc = (prod * price) / cost;
        if (rc > benchmark.maxRc) {
          anomalies.push({
            respondentId: rid,
            variable: 'R/C Ratio',
            recordedValue: rc.toFixed(2),
            category: 'Ekonomi',
            severity: 'Tinggi',
            reason: `R/C Ratio melebihi ambang kewajaran ${benchmark.maxRc.toFixed(1)} untuk ${benchmark.label}. Curiga biaya tenaga kerja/panen belum tercatat.`,
          });
        }
      }
    }
  });

  // 5. Coefficient of Variation (CV) check for numeric columns
  const candidateCols = [prodCol, priceCol, costCol].filter((c): c is string => Boolean(c));
  const cvMetrics = candidateCols.map((col) => {
    const vals = rows.map((r) => toNumber(r[col])).filter((v): v is number => v !== null && v > 0);
    if (vals.length === 0) {
      return { column: col, mean: 0, stdDev: 0, cv: 0, flag: 'Kosong' };
    }
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / vals.length;
    const stdDev = Math.sqrt(variance);
    const cv = mean > 0 ? Math.round((stdDev / mean) * 1000) / 10 : 0;
    const flag = cv < 1.5 && vals.length >= 5 ? 'Varian terlalu sempit' : 'Wajar';
    return {
      column: col,
      mean: Math.round(mean),
      stdDev: Math.round(stdDev),
      cv,
      flag,
    };
  });

  // Identical price check
  if (priceValues.length >= 5) {
    const uniquePrices = new Set(priceValues);
    if (uniquePrices.size <= 2 && priceValues.length >= 8) {
      const mostCommonPct = Math.round(
        (Math.max(...Array.from(uniquePrices).map((p) => priceValues.filter((v) => v === p).length)) /
          priceValues.length) *
          100
      );
      if (mostCommonPct >= 80) {
        anomalies.push({
          respondentId: 'KELOMPOK',
          variable: 'Harga Jual Petani',
          recordedValue: `${mostCommonPct}% seragam`,
          category: 'Ekonomi',
          severity: 'Sedang',
          reason: 'Harga jual hampir seragam di seluruh responden meski waktu panen/mutu berbeda. Tanyakan mekanisme pasar nyata (tengkulak tunggal/kontrak).',
        });
      }
    }
  }

  // 6. Benford's Law calculation
  const { points: benfordDistribution, mad: benfordMad } = computeBenford(benfordPool);

  // 7. Determine risk level
  const highCount = anomalies.filter((a) => a.severity === 'Tinggi').length;
  const medCount = anomalies.filter((a) => a.severity === 'Sedang').length;
  const riskLevel: RiskLevel =
    highCount >= 2 || duplicateRowCount > 0
      ? 'Tinggi'
      : highCount === 1 || medCount >= 2 || straightLiningCount > rows.length * 0.15
        ? 'Sedang'
        : 'Rendah';

  // 8. Targeted Verification Questions
  const flaggedRespondents = Array.from(
    new Set(
      anomalies
        .filter((a) => a.respondentId !== 'SELURUH DATA' && a.respondentId !== 'KELOMPOK')
        .map((a) => a.respondentId)
    )
  ).slice(0, 4);

  const verificationQuestions = [
    flaggedRespondents.length > 0
      ? `Tunjukkan foto kuesioner fisik atau bukti timestamp wawancara untuk responden ${flaggedRespondents.join(', ')} yang terdeteksi memiliki anomali nilai.`
      : 'Jelaskan teknik penentuan responden dan lampirkan minimal 3 bukti dokumentasi wawancara lapangan.',
    'Bagaimana Anda mengonversi satuan luas lahan lokal (mis. rante/bahu/tumbak/ru) dan satuan panen karung/basah menjadi kg/ha di tabulasi Excel?',
    'Apakah harga jual yang hampir seragam tersebut disebabkan oleh sistem kontrak/tengkulak tunggal atau hasil pembulatan saat pengumpulan data?',
    'Apakah biaya tenaga kerja dalam keluarga (TKDK), penyusutan alat semprot, dan biaya angkut sudah dihitung terpisah dari biaya tunai?',
    'Mengapa beberapa responden memilih skor Likert identik pada seluruh pertanyaan termasuk indikator yang seharusnya bersifat reverse-coded?',
  ];

  const summary =
    riskLevel === 'Tinggi'
      ? `Risiko Integritas TINGGI: ditemukan ${anomalies.length} temuan (${highCount} kritis), termasuk potensi anomali agronomis/duplikasi data. Wajib verifikasi fisik sebelum tahap olah data.`
      : riskLevel === 'Sedang'
        ? `Risiko Integritas SEDANG: ditemukan ${anomalies.length} catatan (straight-lining/harga seragam/PII). Lakukan klarifikasi singkat dan anonimisasi sebelum sidang.`
        : 'Risiko Integritas RENDAH: distribusi data relatif wajar terhadap rentang biologis dan ekonomi komoditas.';

  return {
    datasetLabel: datasetLabel || 'Data Survei Lapangan',
    commodity: benchmark.label,
    rowCount: rows.length,
    headers,
    piiColumns,
    anomalies,
    benfordDistribution,
    benfordMad,
    straightLiningCount,
    duplicateRowCount,
    cvMetrics,
    riskLevel,
    verificationQuestions,
    summary,
    anonymizedCsv: anonymizeDataset(headers, rows, piiColumns),
  };
}
