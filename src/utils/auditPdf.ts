import { jsPDF } from 'jspdf';
import { RUBRIC_DIMENSIONS } from '../data/knowledgeBase';
import type { PublishedAuditRecord } from '../types/agribusiness';

/**
 * Generates and downloads a formatted PDF evaluation report directly in the browser.
 */
export function downloadAuditPdf(audit: PublishedAuditRecord): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 8) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const writeWrapped = (
    text: string,
    opts?: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gap?: number }
  ) => {
    const size = opts?.size ?? 9.5;
    const indent = opts?.indent ?? 0;
    const lineHeight = size * 0.45 + 1.1;
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const [r, g, b] = opts?.color ?? [23, 33, 28];
    doc.setTextColor(r, g, b);
    const lines = doc.splitTextToSize(text || '-', maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
    if (opts?.gap) y += opts.gap;
  };

  const writeSectionHeading = (title: string) => {
    ensureSpace(12);
    y += 3;
    doc.setDrawColor(20, 54, 40);
    doc.setLineWidth(0.4);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
    writeWrapped(title.toUpperCase(), { size: 9.5, bold: true, color: [20, 54, 40], gap: 1.5 });
  };

  // Header Banner
  doc.setFillColor(20, 54, 40);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('LEMBAR HASIL PEMERIKSAAN SKRIPSI', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(194, 209, 200);
  doc.text('Program Studi Ekonomi Pertanian dan Agribisnis', margin, 20);
  doc.text(
    `Tanggal: ${new Date(audit.createdAtIso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })}`,
    margin,
    25.5
  );

  // Score badge on header right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(`${audit.totalScore}/100`, pageWidth - margin, 16, { align: 'right' });
  doc.setFontSize(8.5);
  doc.setTextColor(194, 209, 200);
  doc.text(audit.verdict, pageWidth - margin, 22.5, { align: 'right' });

  y = 38;

  // Student Metadata
  doc.setFillColor(246, 247, 244);
  doc.roundedRect(margin, y - 4, maxWidth, 24, 2, 2, 'F');
  doc.setDrawColor(221, 226, 218);
  doc.roundedRect(margin, y - 4, maxWidth, 24, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(23, 33, 28);
  doc.text(`Nama: ${audit.studentName || '-'}`, margin + 4, y + 2);
  doc.text(`NIM: ${audit.nim || '-'}`, margin + 4, y + 8);
  doc.text(`Tahap Naskah: ${audit.stageLabel || '-'}`, margin + 4, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(77, 91, 83);
  doc.text(`Pengirim: ${audit.sentByEmail || '-'}`, pageWidth - margin - 4, y + 2, {
    align: 'right',
  });
  doc.text(`Status: ${audit.verdict}`, pageWidth - margin - 4, y + 8, { align: 'right' });
  doc.text(`Skor Total: ${audit.totalScore} / 100`, pageWidth - margin - 4, y + 14, {
    align: 'right',
  });

  y += 26;

  // Ringkasan Pemeriksaan
  writeSectionHeading('Ringkasan Pemeriksaan');
  writeWrapped(audit.summary || 'Tidak ada ringkasan tambahan.', { size: 9.5, gap: 2 });

  // Rincian Skor per Dimensi
  writeSectionHeading('Rincian Skor per Dimensi');
  for (const dim of RUBRIC_DIMENSIONS) {
    ensureSpace(7);
    const score = audit.dimensionScores[dim.id] ?? 0;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(23, 33, 28);
    doc.text(`${dim.label} (Bobot ${dim.weight})`, margin + 2, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(20, 54, 40);
    doc.text(`${score}`, pageWidth - margin - 2, y, { align: 'right' });
    y += 5.5;
  }

  // Matriks Keselarasan Riset
  if (audit.alignmentMatrix.length > 0) {
    writeSectionHeading('Matriks Keselarasan Riset');
    audit.alignmentMatrix.forEach((row, idx) => {
      writeWrapped(`${idx + 1}. [${row.assessment}] ${row.objective}`, {
        size: 9,
        bold: true,
        gap: 0.5,
      });
      writeWrapped(`Variabel: ${row.variables}`, { size: 8.5, indent: 4, color: [77, 91, 83] });
      writeWrapped(`Metode: ${row.methodInDraft}`, { size: 8.5, indent: 4, color: [77, 91, 83] });
      writeWrapped(`Saran: ${row.recommendation}`, {
        size: 8.5,
        indent: 4,
        color: [77, 91, 83],
        gap: 2,
      });
    });
  }

  // Revisi Mayor
  writeSectionHeading('Revisi Mayor');
  if (audit.majorRevisions.length === 0) {
    writeWrapped('Tidak ada revisi mayor.', { size: 9, color: [77, 91, 83], gap: 1.5 });
  } else {
    audit.majorRevisions.forEach((item, idx) => {
      writeWrapped(`${idx + 1}. ${item}`, { size: 9, color: [153, 27, 27], gap: 1 });
    });
  }

  // Revisi Minor
  writeSectionHeading('Revisi Minor');
  if (audit.minorRevisions.length === 0) {
    writeWrapped('Tidak ada revisi minor.', { size: 9, color: [77, 91, 83], gap: 1.5 });
  } else {
    audit.minorRevisions.forEach((item, idx) => {
      writeWrapped(`${idx + 1}. ${item}`, { size: 9, color: [77, 91, 83], gap: 1 });
    });
  }

  // Pertanyaan Persiapan Bimbingan
  if (audit.socraticQuestions.length > 0) {
    writeSectionHeading('Pertanyaan Persiapan Bimbingan Tatap Muka');
    audit.socraticQuestions.forEach((q, idx) => {
      writeWrapped(`${String(idx + 1).padStart(2, '0')}. ${q}`, { size: 9, gap: 1.2 });
    });
  }

  // Lembar Evaluasi Lengkap
  if (audit.feedbackSheetText.trim()) {
    writeSectionHeading('Catatan Lengkap Dosen Pembimbing');
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(23, 33, 28);
    const lines = doc.splitTextToSize(audit.feedbackSheetText.trim(), maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(4.2);
      doc.text(line, margin, y);
      y += 3.8;
    }
  }

  // Footer page numbering
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 130, 124);
    doc.text(
      `Dokumen Evaluasi Bimbingan · Halaman ${i} dari ${totalPages}`,
      pageWidth / 2,
      pageHeight - 7,
      { align: 'center' }
    );
  }

  const safeNim = (audit.nim || 'mahasiswa').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeStage = (audit.stageLabel || 'evaluasi').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`hasil-pemeriksaan-${safeNim}-${safeStage}.pdf`);
}

/**
 * Validates external evidence URLs so only http/https links are ever rendered as anchors.
 */
export function sanitizeExternalUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
