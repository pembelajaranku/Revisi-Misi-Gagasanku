import { jsPDF } from "jspdf";
import { APPRECIATION_TIERS } from "../data/curriculum";
import type { AssessmentResult, LampStatus } from "../types";

export interface PdfReportPayload {
  nama: string;
  kelas: string;
  noAbsen: string;
  sekolah: string;
  topicDisplay: string;
  bestResult: AssessmentResult;
  attemptsCount: number;
  mood: string;
  hardPart: string;
}

// Replace unsupported Unicode/emoji characters so standard PDF fonts render cleanly
function sanitizePdfText(value: string): string {
  return value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, "...")
    .replace(/[–—]/g, "-")
    .replace(/·/g, "|")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSafeFilename(nama: string): string {
  const cleanName = nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  const stamp = new Date().toISOString().slice(0, 10);
  return `Rekap_Misiku_${cleanName || "Siswa"}_${stamp}.pdf`;
}

function getStatusStyle(status: LampStatus): {
  label: string;
  bg: [number, number, number];
  text: [number, number, number];
  border: [number, number, number];
} {
  if (status === "ok") {
    return {
      label: "TERPENUHI",
      bg: [220, 252, 231],
      text: [6, 95, 70],
      border: [134, 239, 172],
    };
  }
  if (status === "half") {
    return {
      label: "HAMPIR",
      bg: [254, 243, 199],
      text: [146, 64, 14],
      border: [252, 211, 77],
    };
  }
  return {
    label: "BELUM",
    bg: [255, 228, 230],
    text: [159, 18, 57],
    border: [253, 164, 175],
  };
}

export function generateReportPdf(payload: PdfReportPayload): {
  filename: string;
  blob: Blob;
} {
  const {
    nama,
    kelas,
    noAbsen,
    sekolah,
    topicDisplay,
    bestResult,
    attemptsCount,
    mood,
    hardPart,
  } = payload;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 18;
  let y = 16;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  // ---- Header Banner ----
  doc.setFillColor(67, 56, 202); // indigo-700
  doc.roundedRect(marginX, y, contentWidth, 26, 4, 4, "F");
  doc.setFillColor(251, 191, 36); // amber-400 accent strip
  doc.rect(marginX, y + 23, contentWidth, 3, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("MISIKU: PANGGUNG GAGASAN", marginX + 7, y + 10.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(224, 231, 255);
  doc.text(
    "Rekap Hasil Belajar Berbicara Teks Eksposisi | Bahasa Indonesia Kelas VI SD",
    marginX + 7,
    y + 17.5
  );

  y += 33;

  // ---- Section 1: Identitas & Capaian Terbaik ----
  const tier = APPRECIATION_TIERS[bestResult.metCount] ?? APPRECIATION_TIERS[0];
  const scoreLabel = `${bestResult.total.toFixed(1).replace(".0", "")} / 5 (${bestResult.metCount} dari 5 indikator penuh)`;
  const statusTuntas = bestResult.total >= 3 ? "Tuntas" : "Terus Berlatih";

  doc.setTextColor(30, 27, 75);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("Identitas Siswa & Capaian Terbaik", marginX, y);
  y += 4;

  const rows: Array<[string, string]> = [
    ["Nama Lengkap", sanitizePdfText(nama || "-")],
    ["Kelas / Nomor Absen", sanitizePdfText(`${kelas || "-"} | No. Absen ${noAbsen || "-"}`)],
    ["Nama Sekolah", sanitizePdfText(sekolah || "-")],
    ["Tanggal", sanitizePdfText(bestResult.tanggal || "-")],
    ["Topik Presentasi", sanitizePdfText(topicDisplay || "-")],
    ["Skor Terbaik", sanitizePdfText(scoreLabel)],
    ["Predikat Apresiasi", sanitizePdfText(tier.title)],
    ["Jumlah Percobaan", `${attemptsCount} kali`],
    ["Status Tuntas", statusTuntas],
  ];

  const labelColW = 48;
  const valColW = contentWidth - labelColW;

  rows.forEach(([label, rawVal], idx) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const valLines = doc.splitTextToSize(rawVal, valColW - 6) as string[];
    const rowH = Math.max(7.5, valLines.length * 4.8 + 3);
    ensureSpace(rowH);

    // Label cell
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(marginX, y, labelColW, rowH, "FD");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(71, 85, 105);
    doc.text(label, marginX + 3, y + 5);

    // Value cell
    doc.setFillColor(idx % 2 === 0 ? 255 : 252, idx % 2 === 0 ? 255 : 252, 255);
    doc.rect(marginX + labelColW, y, valColW, rowH, "FD");
    if (label === "Status Tuntas") {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(
        bestResult.total >= 3 ? 5 : 180,
        bestResult.total >= 3 ? 122 : 83,
        bestResult.total >= 3 ? 85 : 9
      );
    } else if (label === "Skor Terbaik") {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(49, 46, 129);
    } else {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
    }
    doc.text(valLines, marginX + labelColW + 3, y + 5);
    y += rowH;
  });

  y += 7;

  // ---- Section 2: Refleksi Siswa ----
  ensureSpace(24);
  doc.setTextColor(30, 27, 75);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("Refleksi Siswa", marginX, y);
  y += 3.5;

  const reflW = contentWidth / 2 - 2;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, y, reflW, 15, 2, 2, "FD");
  doc.roundedRect(marginX + reflW + 4, y, reflW, 15, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.setTextColor(100, 116, 139);
  doc.text("Perasaan Berbicara di Panggung", marginX + 3.5, y + 5.2);
  doc.text("Bagian Paling Menantang", marginX + reflW + 7.5, y + 5.2);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(30, 27, 75);
  doc.text(sanitizePdfText(mood || "-"), marginX + 3.5, y + 11.2);
  doc.text(sanitizePdfText(hardPart || "-"), marginX + reflW + 7.5, y + 11.2);

  y += 22;

  // ---- Section 3: Rincian 5 Lampu Penilaian ----
  ensureSpace(14);
  doc.setTextColor(30, 27, 75);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("Rincian 5 Lampu Penilaian", marginX, y);
  y += 4;

  for (const lamp of bestResult.lamps) {
    const st = getStatusStyle(lamp.status);
    const detailClean = sanitizePdfText(lamp.detail);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const detailLines = doc.splitTextToSize(detailClean, contentWidth - 36) as string[];
    const cardH = Math.max(13, detailLines.length * 4.4 + 8.5);
    ensureSpace(cardH + 2);

    doc.setFillColor(st.bg[0], st.bg[1], st.bg[2]);
    doc.setDrawColor(st.border[0], st.border[1], st.border[2]);
    doc.roundedRect(marginX, y, contentWidth, cardH, 2.5, 2.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${lamp.index}. ${sanitizePdfText(lamp.label)}`, marginX + 4, y + 5.5);

    // Status pill text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(st.text[0], st.text[1], st.text[2]);
    doc.text(st.label, marginX + contentWidth - 4, y + 5.5, { align: "right" });

    // Detail explanation
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    doc.text(detailLines, marginX + 4, y + 10.5);

    y += cardH + 2.5;
  }

  y += 4.5;

  // ---- Section 4: Transkrip Presentasi Terbaik ----
  ensureSpace(16);
  doc.setTextColor(30, 27, 75);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text("Transkrip Presentasi Terbaik", marginX, y);
  y += 4;

  const transcriptClean = sanitizePdfText(bestResult.transkrip || "-");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const trLines = doc.splitTextToSize(transcriptClean, contentWidth - 8) as string[];
  const lineHeight = 5;

  let lineIdx = 0;
  while (lineIdx < trLines.length) {
    const availH = bottomLimit - y - 6;
    const maxLinesHere = Math.max(1, Math.floor(availH / lineHeight));
    const slice = trLines.slice(lineIdx, lineIdx + maxLinesHere);
    const boxH = slice.length * lineHeight + 7;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, y, contentWidth, boxH, 2.5, 2.5, "FD");
    doc.setTextColor(30, 41, 59);
    doc.text(slice, marginX + 4, y + 5.5);

    lineIdx += slice.length;
    y += boxH + 4;
    if (lineIdx < trLines.length) {
      doc.addPage();
      y = 18;
    }
  }

  // ---- Footer on every page ----
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "Misiku: Panggung Gagasan | Universitas Pendidikan Indonesia Kampus di Sumedang",
      marginX,
      pageHeight - 7.5
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 7.5, {
      align: "right",
    });
  }

  const filename = buildSafeFilename(nama);
  const blob = doc.output("blob");
  return { filename, blob };
}

export function downloadReportPdf(payload: PdfReportPayload): string {
  const { filename, blob } = generateReportPdf(payload);
  const blobUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Give browser time to finish saving before revoking blob URL
  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 5000);

  return filename;
}
