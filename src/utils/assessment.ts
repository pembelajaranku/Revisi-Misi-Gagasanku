import {
  CUSTOM_TOPIC_EXAMPLE,
  KATA_MUBAZIR,
  KATA_TIDAK_BAKU_STRICT,
  PENANDA_ALASAN,
  PENANDA_ARGUMEN,
  PENANDA_PENEGASAN,
  PENANDA_TESIS,
  TOPIK_LIST,
} from "../data/curriculum";
import type {
  AssessmentResult,
  LampResult,
  LampStatus,
  NonStandardMatch,
  TranscriptToken,
} from "../types";

function normalisasi(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^\w\sàáâãäåèéêëìíîïòóôõöùúûüñç]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cariPosisi(teks: string, penanda: string, mode: "first" | "last" = "first") {
  const escaped = penanda.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  const re = new RegExp(`\\b${escaped}\\b`, "gi");
  let chosen: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;
  while ((match = re.exec(teks)) !== null) {
    chosen = match;
    if (mode === "first") break;
  }
  if (!chosen) {
    return { ada: false, relatif: 0, absolut: -1, teksDitemukan: "" };
  }
  const rel = teks.length ? chosen.index / teks.length : 0;
  return {
    ada: true,
    relatif: rel,
    absolut: chosen.index,
    teksDitemukan: chosen[0],
  };
}

function hitungKemunculan(teks: string, daftar: string[]): number {
  let n = 0;
  for (const p of daftar) {
    const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const re = new RegExp(`\\b${escaped}\\b`, "g");
    const m = teks.match(re);
    if (m) n += m.length;
  }
  return n;
}

function getTopicExample(topicName: string) {
  const found = TOPIK_LIST.find((t) => t.nama === topicName);
  return found ? found.example : CUSTOM_TOPIC_EXAMPLE;
}

export function buildColorizedTokens(raw: string): TranscriptToken[] {
  if (!raw.trim()) return [];

  const words = raw.split(/(\s+)/);
  const tokens: TranscriptToken[] = [];

  for (const part of words) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      tokens.push({ text: part, kind: "normal" });
      continue;
    }
    const clean = part.toLowerCase().replace(/^[^\w]+|[^\w]+$/g, "");
    if (clean && KATA_TIDAK_BAKU_STRICT[clean] !== undefined) {
      tokens.push({
        text: part,
        kind: "bad",
        suggestion: KATA_TIDAK_BAKU_STRICT[clean] || "hapus kata sisipan",
      });
      continue;
    }

    const low = part.toLowerCase();
    if (
      ["menurut", "berpendapat", "setuju", "yakin", "percaya", "sebaiknya", "seharusnya", "penting", "bermanfaat", "berguna", "mendukung", "menolak"].includes(clean)
    ) {
      tokens.push({ text: part, kind: "thesis" });
    } else if (
      ["pertama", "kedua", "ketiga", "selain", "berikutnya", "selanjutnya", "alasannya", "contohnya", "misalnya", "faktanya", "buktinya", "seperti", "karena", "sebab", "sehingga", "akibatnya", "dampaknya", "manfaatnya", "bahkan", "apalagi"].includes(clean)
    ) {
      tokens.push({ text: part, kind: "arg" });
    } else if (
      ["kesimpulannya", "demikian", "jadi", "marilah", "disimpulkan"].includes(clean) ||
      low.startsWith("kesimpulan")
    ) {
      tokens.push({ text: part, kind: "close" });
    } else {
      tokens.push({ text: part, kind: "normal" });
    }
  }

  return tokens;
}

const KATA_SIKAP_TESIS = [
  "penting",
  "baik",
  "buruk",
  "bagus",
  "hebat",
  "sehat",
  "nyaman",
  "berguna",
  "bermanfaat",
  "membantu",
  "membuat",
  "berbahaya",
  "merugikan",
  "menguntungkan",
  "harus",
  "perlu",
  "wajib",
  "sebaiknya",
  "seharusnya",
  "semestinya",
  "mampu",
  "dapat",
  "meningkatkan",
  "menjaga",
  "mencegah",
  "melatih",
  "setuju",
  "yakin",
  "percaya",
  "mendukung",
  "menolak",
  "pendapat",
  "pandangan",
  "lebih",
  "paling",
  "sangat",
];

export function evaluatePresentation(
  rawTranscript: string,
  durationSeconds: number,
  topicName: string
): AssessmentResult {
  const raw = rawTranscript.trim();
  const teks = normalisasi(raw);
  const kata = teks.split(/\s+/).filter(Boolean);
  const jumlahKata = kata.length;
  const ex = getTopicExample(topicName);

  // ---- 1. TESIS ----
  let tesisStatus: LampStatus = "no";
  let tesisDetail =
    "Di bagian awal ucapan, Owi belum menangkap pendapat atau sikap utamamu. Kamu boleh langsung menyampaikan pendapatmu dengan kalimat sendiri!";
  let tesisPosisi = null as ReturnType<typeof cariPosisi> | null;

  for (const p of PENANDA_TESIS) {
    const pos = cariPosisi(teks, p, "first");
    if (pos.ada && (!tesisPosisi || pos.absolut < tesisPosisi.absolut)) {
      tesisPosisi = pos;
    }
  }

  const kalimatList = raw
    .split(/[.!?]+/)
    .map((s) => normalisasi(s))
    .filter(Boolean);
  const kalimatPertama = kalimatList[0] || "";
  const kataKalimatPertama = kalimatPertama.split(/\s+/).filter(Boolean);
  const adaSikapKalimatPertama =
    kataKalimatPertama.length >= 4 &&
    kataKalimatPertama.some((k) => KATA_SIKAP_TESIS.includes(k));

  if (tesisPosisi && jumlahKata >= 5) {
    const dalamKalimatPertama =
      kalimatPertama.length > 0 &&
      tesisPosisi.absolut < kalimatPertama.length + 2;
    if (tesisPosisi.relatif <= 0.42 || dalamKalimatPertama) {
      tesisStatus = "ok";
      tesisDetail = `Mantap! Pendapat atau sikap utamamu sudah jelas di awal: “${tesisPosisi.teksDitemukan}”.`;
    } else if (adaSikapKalimatPertama) {
      tesisStatus = "ok";
      tesisDetail =
        "Hebat! Kalimat pertamamu sudah langsung menyampaikan pendapat atau sikap yang jelas dengan bahasamu sendiri.";
    } else {
      tesisStatus = "half";
      tesisDetail = `Kamu sudah menyebut pendapat (“${tesisPosisi.teksDitemukan}”), tetapi posisinya agak di tengah (${Math.round(tesisPosisi.relatif * 100)}%). Coba sampaikan di kalimat awal ya!`;
    }
  } else if (adaSikapKalimatPertama && jumlahKata >= 5) {
    tesisStatus = "ok";
    tesisDetail =
      "Keren! Tanpa harus memakai awalan tertentu, kalimat pertamamu sudah menyampaikan pendapat atau sikap yang jelas.";
  } else {
    const kataPendapat = ["saya", "aku", "menurut", "pendapat", "setuju", "yakin", "rasa", "kita"];
    if (kataPendapat.some((k) => kata.includes(k)) && jumlahKata >= 5) {
      tesisStatus = "half";
      tesisDetail =
        "Sudah ada tanda pendapat, tetapi sikap utamanya belum terdengar jelas. Sampaikan satu kalimat pendapat di awal dengan kata-katamu sendiri!";
    }
  }

  // ---- 2. ARGUMEN BERALASAN ----
  const STOPWORDS_ID = new Set([
    "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "pada", "itu", "ini",
    "kita", "kami", "saya", "aku", "mereka", "dia", "ia", "adalah", "merupakan",
    "sebagai", "akan", "telah", "sudah", "sedang", "bisa", "dapat", "juga",
    "sangat", "lebih", "paling", "tidak", "bukan", "ada", "menjadi", "hal",
    "karena", "sebab", "sehingga", "agar", "supaya", "bahwa", "menurut",
    "pendapat", "pandangan", "yakin", "percaya", "setuju", "sebaiknya",
    "seharusnya", "semestinya", "pertama", "kedua", "ketiga", "selain",
    "samping", "berikutnya", "selanjutnya", "terakhir", "oleh", "demikian",
    "jadi", "mari", "marilah", "kesimpulannya", "kesimpulan", "maka", "kalau",
    "jika", "bila", "saat", "ketika", "dalam", "secara", "tentang", "setiap",
    "semua", "banyak", "satu", "dua", "tiga", "pun", "lagi", "bahkan", "apalagi",
    "hanya", "harus", "perlu", "wajib", "bagus", "baik", "sekali", "dong", "nih", "sih",
  ]);

  const ambilKataIsi = (kalimatNorm: string): Set<string> => {
    const hasil = new Set<string>();
    for (const w of kalimatNorm.split(/\s+/)) {
      if (w.length >= 3 && !STOPWORDS_ID.has(w)) {
        hasil.add(w);
      }
    }
    return hasil;
  };

  const hitungJaccard = (a: Set<string>, b: Set<string>): number => {
    if (a.size === 0 || b.size === 0) return 0;
    let irisan = 0;
    for (const w of a) {
      if (b.has(w)) irisan += 1;
    }
    const gabungan = a.size + b.size - irisan;
    return gabungan > 0 ? irisan / gabungan : 0;
  };

  const hitungKataBaru = (kandidat: Set<string>, pembanding: Set<string>): number => {
    let baru = 0;
    for (const w of kandidat) {
      if (!pembanding.has(w)) baru += 1;
    }
    return baru;
  };

  const pecahSegmenArgumen = (teksAsli: string): string[] => {
    const dariTandaBaca = teksAsli
      .split(/[.!?;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    // Jika transkrip suara minim tanda baca, pecah juga di batas frasa wacana alami
    const hasil: string[] = [];
    const batasWacana =
      /(?:,\s*|\s+)(?=(?:selain itu|di samping itu|tidak hanya itu|bukan hanya itu|lebih dari itu|ditambah lagi|berikutnya|selanjutnya|kedua|ketiga|yang terakhir|hal ini karena|alasannya|contohnya|misalnya|faktanya|buktinya|oleh karena itu|dengan demikian|kesimpulannya|dapat disimpulkan|pada akhirnya|jadi,|marilah kita|mari kita)\b)/i;

    for (const seg of dariTandaBaca) {
      if (seg.split(/\s+/).length >= 16) {
        const subSegs = seg
          .split(batasWacana)
          .map((s) => s.replace(/^[,.\s]+|[,.\s]+$/g, "").trim())
          .filter(Boolean);
        hasil.push(...subSegs);
      } else {
        hasil.push(seg);
      }
    }
    return hasil;
  };

  const segmenKandidat = pecahSegmenArgumen(raw);
  const segmenNorm = segmenKandidat.map((s) => normalisasi(s)).filter(Boolean);

  // Tentukan kalimat tesis (umumnya kalimat pertama) dan kalimat penutup (bila ada di akhir)
  const tesisSegIdx = segmenNorm.length >= 2 ? 0 : -1;
  const tesisKataIsi = tesisSegIdx >= 0 ? ambilKataIsi(segmenNorm[tesisSegIdx]) : new Set<string>();

  let penutupSegIdx = -1;
  if (segmenNorm.length >= 3) {
    const terakhir = segmenNorm[segmenNorm.length - 1];
    const punyaPenutup = PENANDA_PENEGASAN.some((p) => cariPosisi(terakhir, p, "first").ada);
    if (punyaPenutup) {
      penutupSegIdx = segmenNorm.length - 1;
    }
  }

  const PENANDA_BUKTI_CONTOH = [
    "contohnya",
    "misalnya",
    "seperti",
    "faktanya",
    "buktinya",
    "antara lain",
    "pengalaman",
    "penelitian",
    "data",
    "sehingga",
    "akibatnya",
    "dampaknya",
    "hasilnya",
  ];

  const kataRujukanTesis = [
    "hal ini",
    "hal tersebut",
    "kegiatan ini",
    "kebiasaan ini",
    "tindakan ini",
    "cara ini",
    "itu",
    "ini",
    "nya",
  ];

  interface AcceptedArg {
    text: string;
    kataIsi: Set<string>;
    hasBuktiContoh: boolean;
    hasReasonCue: boolean;
  }

  const acceptedArgs: AcceptedArg[] = [];
  let repeatedThesisCount = 0;
  let repeatedArgCount = 0;
  let unconnectedCount = 0;

  // Perhatikan jika kalimat pertama sudah menggabungkan tesis + alasan ("... karena ...")
  if (tesisSegIdx === 0 && segmenNorm[0]) {
    const klausaTesis = segmenNorm[0].split(/\b(?:karena|sebab)\b/);
    if (klausaTesis.length >= 2 && klausaTesis[1].trim().split(/\s+/).length >= 4) {
      const alasanDalamTesis = klausaTesis.slice(1).join(" ").trim();
      const kataIsiAlasan = ambilKataIsi(alasanDalamTesis);
      const kataIsiDepan = ambilKataIsi(klausaTesis[0]);
      if (kataIsiAlasan.size >= 2 && hitungKataBaru(kataIsiAlasan, kataIsiDepan) >= 2) {
        acceptedArgs.push({
          text: alasanDalamTesis,
          kataIsi: kataIsiAlasan,
          hasBuktiContoh:
            PENANDA_BUKTI_CONTOH.some((p) => cariPosisi(alasanDalamTesis, p, "first").ada) ||
            /\d+/.test(alasanDalamTesis),
          hasReasonCue: true,
        });
      }
    }
  }

  for (let i = 0; i < segmenNorm.length; i++) {
    if (i === tesisSegIdx || i === penutupSegIdx) continue;
    const seg = segmenNorm[i];
    const words = seg.split(/\s+/).filter(Boolean);
    if (words.length < 4) continue;

    const kataIsi = ambilKataIsi(seg);

    // 1. Cek apakah sekadar mengulang tesis
    if (tesisKataIsi.size > 0) {
      const simTesis = hitungJaccard(kataIsi, tesisKataIsi);
      const kataBaruDariTesis = hitungKataBaru(kataIsi, tesisKataIsi);
      if (simTesis >= 0.62 || (kataIsi.size >= 2 && kataBaruDariTesis <= 1)) {
        repeatedThesisCount += 1;
        continue;
      }
    }

    // 2. Cek apakah berisi alasan, penjelasan, contoh, atau fakta (tidak wajib diawali "Pertama"/"Kedua")
    const hasReasonCue = PENANDA_ALASAN.some((p) => cariPosisi(seg, p, "first").ada);
    const hasBuktiContoh =
      PENANDA_BUKTI_CONTOH.some((p) => cariPosisi(seg, p, "first").ada) || /\d+/.test(seg);
    const hasSubstantiveContent =
      words.length >= 6 &&
      (tesisKataIsi.size === 0 ? kataIsi.size >= 3 : hitungKataBaru(kataIsi, tesisKataIsi) >= 3);

    if (!hasReasonCue && !hasBuktiContoh && !hasSubstantiveContent) {
      continue;
    }

    // 3. Cek keterkaitan dukungan terhadap tesis / topik (termasuk rujukan seperti "hal ini")
    let terhubungTesis = true;
    if (tesisKataIsi.size >= 2 && kataIsi.size >= 2) {
      let irisanTesis = 0;
      for (const w of kataIsi) {
        if (tesisKataIsi.has(w)) irisanTesis += 1;
      }
      const punyaRujukan = kataRujukanTesis.some((r) => seg.includes(r));
      const kataIsiTopik = ambilKataIsi(normalisasi(topicName));
      let irisanTopik = 0;
      for (const w of kataIsi) {
        if (kataIsiTopik.has(w)) irisanTopik += 1;
      }
      if (irisanTesis === 0 && irisanTopik === 0 && !punyaRujukan && !hasReasonCue && !hasBuktiContoh) {
        terhubungTesis = false;
      }
    }

    if (!terhubungTesis) {
      unconnectedCount += 1;
      continue;
    }

    // 4. Cek apakah argumen berbeda dari argumen sebelumnya (bukan pengulangan)
    const isDuplicate = acceptedArgs.some((prev) => {
      const sim = hitungJaccard(kataIsi, prev.kataIsi);
      const kataBaru = hitungKataBaru(kataIsi, prev.kataIsi);
      return sim >= 0.55 || (kataIsi.size >= 2 && kataBaru <= 1);
    });

    if (isDuplicate) {
      repeatedArgCount += 1;
      continue;
    }

    acceptedArgs.push({
      text: seg,
      kataIsi,
      hasBuktiContoh,
      hasReasonCue: hasReasonCue || hasBuktiContoh,
    });
  }

  const nArgValid = acceptedArgs.length;
  const nDenganBukti = acceptedArgs.filter((a) => a.hasBuktiContoh).length;
  const nAlasanGlobal = hitungKemunculan(teks, PENANDA_ALASAN);
  let argumenStatus: LampStatus = "no";
  let argumenDetail =
    "Owi belum menemukan minimal 2 alasan berbeda yang mendukung pendapatmu. Kamu bebas mengawalinya dengan kata apa saja atau langsung kalimat alasannya!";

  if (nArgValid >= 2 && jumlahKata >= 12) {
    argumenStatus = "ok";
    const bonusBukti =
      nDenganBukti >= 1
        ? ` dan sudah diperkuat contoh, fakta, atau penjelasan sebab-akibat`
        : "";
    argumenDetail = `Mantap! Ditemukan ${nArgValid} argumen berbeda yang jelas dan mendukung tesis${bonusBukti}.`;
  } else if (nArgValid === 1) {
    argumenStatus = "half";
    if (repeatedArgCount > 0) {
      argumenDetail =
        "Sudah ada 1 argumen yang jelas, tetapi kalimat berikutnya masih mengulang argumen yang sama. Tambahkan 1 alasan lain yang berbeda ya!";
    } else if (repeatedThesisCount > 0) {
      argumenDetail =
        "Sudah ada 1 argumen pendukung, tetapi ada kalimat yang hanya mengulang tesis. Ganti dengan 1 alasan baru yang berbeda ya!";
    } else {
      argumenDetail =
        "Baru ditemukan 1 argumen penjelas yang mendukung tesis. Tambahkan minimal 1 alasan berbeda lagi agar pendapatmu makin kuat!";
    }
  } else if (repeatedThesisCount > 0 || repeatedArgCount > 0) {
    argumenStatus = "no";
    argumenDetail =
      "Kalimat pendukungmu masih mengulang pendapat awal (tesis). Coba tambahkan minimal 2 alasan berbeda yang menjelaskan mengapa pendapatmu benar!";
  } else if (unconnectedCount > 0) {
    argumenStatus = "half";
    argumenDetail =
      "Ada kalimat tambahan, tetapi hubungannya dengan pendapat utamamu belum jelas. Pastikan kedua alasanmu mendukung tesis!";
  } else if (nAlasanGlobal >= 1 && jumlahKata >= 10) {
    argumenStatus = "half";
    argumenDetail =
      "Sudah terlihat 1 tanda alasan, tetapi belum tersusun menjadi 2 argumen berbeda yang lengkap. Tambahkan 1 alasan lain yang berbeda ya!";
  }

  // ---- 3. PENEGASAN ULANG ----
  let penegasanStatus: LampStatus = "no";
  let penegasanDetail =
    "Di bagian akhir, belum ada kalimat penutup yang menegaskan kembali pendapatmu.";
  let penegasanPosisi = null as ReturnType<typeof cariPosisi> | null;

  for (const p of PENANDA_PENEGASAN) {
    const pos = cariPosisi(teks, p, "last");
    if (pos.ada && (!penegasanPosisi || pos.absolut > penegasanPosisi.absolut)) {
      penegasanPosisi = pos;
    }
  }

  if (penegasanPosisi && jumlahKata >= 8) {
    if (penegasanPosisi.relatif >= 0.58) {
      penegasanStatus = "ok";
      penegasanDetail = `Bagus! Penutup ditemukan di bagian akhir: “${penegasanPosisi.teksDitemukan}”.`;
    } else {
      penegasanStatus = "half";
      penegasanDetail = `Kata penutup “${penegasanPosisi.teksDitemukan}” muncul terlalu awal (${Math.round(penegasanPosisi.relatif * 100)}%). Letakkan di kalimat paling akhir ya!`;
    }
  }

  // ---- 4. KALIMAT EFEKTIF ----
  let mubazirCount = 0;
  const temuanMubazir: string[] = [];
  for (const m of KATA_MUBAZIR) {
    const re = new RegExp(`\\b${m.replace(/\s+/g, "\\s+")}\\b`, "g");
    const found = teks.match(re);
    if (found) {
      mubazirCount += found.length;
      temuanMubazir.push(m);
    }
  }
  for (let i = 1; i < kata.length; i++) {
    if (kata[i] === kata[i - 1] && kata[i].length > 2) {
      mubazirCount++;
      temuanMubazir.push(`${kata[i]} ${kata[i]}`);
    }
  }

  let efektifStatus: LampStatus = "ok";
  let efektifDetail = "Kalimatmu jelas, hemat kata, dan tidak berbelit-belit!";
  if (jumlahKata < 10) {
    efektifStatus = "half";
    efektifDetail =
      "Ucapanmu masih terlalu singkat (kurang dari 10 kata). Ucapkan minimal 3 kalimat lengkap agar keefektifan kalimat terlihat jelas.";
  } else if (mubazirCount === 2) {
    efektifStatus = "half";
    efektifDetail = `Ada 2 kata/frasa berulang atau mubazir (${temuanMubazir.slice(0, 2).join(", ")}). Yuk ringkas supaya lebih padat!`;
  } else if (mubazirCount >= 3) {
    efektifStatus = "no";
    efektifDetail = `Ditemukan ${mubazirCount} pengulangan atau frasa mubazir (${temuanMubazir.slice(0, 3).join(", ")}). Coba ucapkan lebih ringkas ya.`;
  } else if (mubazirCount === 1) {
    efektifStatus = "ok";
    efektifDetail = `Kalimatmu sudah cukup efektif (hanya 1 pengulangan kecil: “${temuanMubazir[0]}”).`;
  }

  // ---- 5. BAHASA BAKU ----
  let tidakBakuCount = 0;
  const kataPerbaikan: NonStandardMatch[] = [];
  for (const [wrong, correct] of Object.entries(KATA_TIDAK_BAKU_STRICT)) {
    const re = new RegExp(`\\b${wrong}\\b`, "g");
    const found = teks.match(re);
    if (found) {
      tidakBakuCount += found.length;
      kataPerbaikan.push({
        wrong,
        correct: correct || "(tidak perlu diucapkan)",
      });
    }
  }

  let bakuStatus: LampStatus = "ok";
  let bakuDetail = "Hebat! Kosakata yang kamu gunakan sudah baku dan sopan.";
  if (jumlahKata < 10) {
    bakuStatus = "half";
    bakuDetail =
      "Ucapan masih terlalu singkat untuk menilai penggunaan bahasa baku secara menyeluruh. Coba tambah beberapa kalimat lagi ya!";
  } else if (tidakBakuCount === 1 || tidakBakuCount === 2) {
    bakuStatus = "half";
    bakuDetail = `Ada ${tidakBakuCount} kata tidak baku yang masih terdengar. Yuk ganti dengan padanan bakunya!`;
  } else if (tidakBakuCount >= 3) {
    bakuStatus = "no";
    bakuDetail = `Ditemukan ${tidakBakuCount} kata tidak baku dalam ucapanmu. Perhatikan kartu perbaikan di bawah ini ya.`;
  }

  const lamps: LampResult[] = [
    {
      key: "tesis",
      index: 1,
      label: "Tesis di awal",
      status: tesisStatus,
      detail: tesisDetail,
      saran:
        tesisStatus === "ok"
          ? "Pendapat utamamu sudah jelas sejak awal!"
          : "Sampaikan pendapat atau sikap utamamu di kalimat pertama. Kamu boleh memakai kalimat sendiri atau contoh pembuka seperti “Saya yakin bahwa ...” / “Menurut pendapat saya ...” / “Sebaiknya ...”.",
      scaffoldingSteps: [
        "1. Ucapkan pendapat atau sikapmu di kalimat PALING AWAL.",
        "2. Kamu bebas memakai kalimat sendiri. Contoh bantuan (tidak wajib): “Saya berpendapat bahwa ...”, “Saya yakin bahwa ...”, “Saya setuju bahwa ...”, “Sebaiknya ...”, atau “... sangat penting karena ...”.",
        "3. Pastikan pendengar langsung tahu apa pendapatmu tentang topik tersebut.",
      ],
      contohKalimat: ex.tesis,
      kataPerbaikan: [],
    },
    {
      key: "argumen",
      index: 2,
      label: "Argumen beralasan",
      status: argumenStatus,
      detail: argumenDetail,
      saran:
        argumenStatus === "ok"
          ? "Kedua argumenmu berbeda, beralasan jelas, dan mendukung tesis dengan baik!"
          : "Sampaikan minimal 2 alasan berbeda yang mendukung pendapat utamamu. Kamu tidak wajib memakai kata “Pertama” atau “Kedua”—boleh langsung kalimat alasannya atau pakai contoh bantuan seperti “Selain itu...”, “Hal ini karena...”, atau “Contohnya...”.",
      scaffoldingSteps: [
        "1. Berikan minimal 2 argumen berbeda yang benar-benar mendukung tesis (jangan mengulang tesis atau alasan pertama).",
        "2. Perkuat tiap argumen dengan penjelasan yang jelas, contoh nyata, atau fakta.",
        "3. Bebas pakai kata awal apa saja atau langsung kalimat alasannya. Contoh bantuan (tidak wajib): “Selain itu, ...”, “Hal ini karena ...”, “Contohnya, ...”, atau “Faktanya, ...”.",
      ],
      contohKalimat: `${ex.argumen1} ${ex.argumen2}`,
      kataPerbaikan: [],
    },
    {
      key: "penegasan",
      index: 3,
      label: "Penegasan ulang",
      status: penegasanStatus,
      detail: penegasanDetail,
      saran:
        penegasanStatus === "ok"
          ? "Kalimat penutupmu merangkum pendapat dengan mantap!"
          : "Tutup presentasi di kalimat TERAKHIR dengan: “Dengan demikian, ...” atau “Oleh karena itu, mari kita ...”.",
      scaffoldingSteps: [
        "1. Simpan kalimat penutup di bagian PALING AKHIR ucapanmu.",
        "2. Mulai dengan penanda: “Dengan demikian, ...” atau “Oleh karena itu, ...”.",
        "3. Ulangi inti pendapatmu atau beri ajakan positif.",
      ],
      contohKalimat: ex.penegasan,
      kataPerbaikan: [],
    },
    {
      key: "efektif",
      index: 4,
      label: "Kalimat efektif",
      status: efektifStatus,
      detail: efektifDetail,
      saran:
        efektifStatus === "ok"
          ? "Kalimatmu ringkas dan mudah dipahami!"
          : "Perhatikan 3 ciri kalimat efektif: struktur subjek-predikat jelas, hemat kata, dan bentuk kata sejajar.",
      scaffoldingSteps: [
        "1. Kesepadanan struktur: pastikan subjek dan predikat jelas (jangan taruh kata depan seperti 'Bagi' di depan subjek).",
        "2. Kehematan kata: jangan mengulang subjek atau memakai kata berlebihan (misalnya 'para siswa-siswa' atau 'agar supaya').",
        "3. Keparalelan bentuk: samakan imbuhan dalam satu rangkaian (misalnya menanam, menyiram, dan merawat).",
      ],
      contohKalimat: `${ex.tesis} ${ex.penegasan}`,
      kataPerbaikan: temuanMubazir.map((m) => ({
        wrong: m,
        correct: m.includes("agar")
          ? "agar"
          : m.includes("demi")
          ? "untuk"
          : m.includes("adalah")
          ? "adalah"
          : m.split(" ")[0],
      })),
    },
    {
      key: "baku",
      index: 5,
      label: "Bahasa baku",
      status: bakuStatus,
      detail: bakuDetail,
      saran:
        bakuStatus === "ok"
          ? "Pilihan katamu sudah baku sekali!"
          : "Ganti kata santai sehari-hari (seperti 'gak', 'udah', 'bikin', 'tapi') menjadi kata baku saat presentasi.",
      scaffoldingSteps: [
        "1. Ingat 4 kata kunci baku: tidak (bukan gak/nggak), sudah (bukan udah), tetapi (bukan tapi), karena (bukan karna).",
        "2. Ganti kata 'bikin' menjadi 'membuat', dan 'kayak' menjadi 'seperti'.",
        "3. Latih membaca kalimat contoh di bawah ini dengan suara lantang sebelum merekam lagi.",
      ],
      contohKalimat: `${ex.tesis} ${ex.argumen1}`,
      kataPerbaikan,
    },
  ];

  const scoreMap: Record<LampStatus, number> = { ok: 1, half: 0.5, no: 0 };
  const total = lamps.reduce((acc, l) => acc + scoreMap[l.status], 0);
  const metCount = lamps.filter((l) => l.status === "ok").length;
  const halfCount = lamps.filter((l) => l.status === "half").length;

  let prioritas = 0;
  for (const target of ["no", "half", "ok"] as LampStatus[]) {
    const idx = lamps.findIndex((l) => l.status === target);
    if (idx !== -1) {
      prioritas = idx;
      break;
    }
  }

  return {
    tanggal: new Date().toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    transkrip: raw,
    jumlahKata,
    durasi: durationSeconds,
    lamps,
    total,
    metCount,
    halfCount,
    prioritas,
    tokens: buildColorizedTokens(raw),
  };
}
