import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Highlighter,
  RefreshCw,
} from "lucide-react";
import { TANDAI_ARGUMEN_PASSAGES } from "../data/curriculum";
import { soundEngine } from "../utils/soundEngine";

interface TandaiArgumenActivityProps {
  selectedTopicId: string;
  studentName: string;
  onCompleted?: () => void;
}

export const TandaiArgumenActivity: React.FC<TandaiArgumenActivityProps> = ({
  selectedTopicId,
  studentName,
  onCompleted,
}) => {
  const initialIndex = useMemo(() => {
    const found = TANDAI_ARGUMEN_PASSAGES.findIndex(
      (p) => p.topicId === selectedTopicId
    );
    return found >= 0 ? found : 0;
  }, [selectedTopicId]);

  const [passageIdx, setPassageIdx] = useState(initialIndex);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const passage = TANDAI_ARGUMEN_PASSAGES[passageIdx % TANDAI_ARGUMEN_PASSAGES.length];

  const totalArgs = useMemo(
    () => passage.sentences.filter((s) => s.role === "argumen").length,
    [passage]
  );

  const toggleSentence = (id: string) => {
    if (checked) return;
    soundEngine.playPop();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCheck = () => {
    if (selectedIds.length === 0) return;
    const correctSelected = passage.sentences.filter(
      (s) => s.role === "argumen" && selectedIds.includes(s.id)
    ).length;
    const wrongSelected = passage.sentences.filter(
      (s) => s.role !== "argumen" && selectedIds.includes(s.id)
    ).length;
    setChecked(true);
    if (correctSelected === totalArgs && wrongSelected === 0) {
      soundEngine.playAppreciationMelody(5);
    } else if (correctSelected >= 1) {
      soundEngine.playAppreciationMelody(3);
    } else {
      soundEngine.playPop();
    }
    onCompleted?.();
  };

  const handleRetry = () => {
    soundEngine.playPop();
    setSelectedIds([]);
    setChecked(false);
  };

  const handleNextPassage = () => {
    soundEngine.playPop();
    setPassageIdx((prev) => (prev + 1) % TANDAI_ARGUMEN_PASSAGES.length);
    setSelectedIds([]);
    setChecked(false);
  };

  const correctPicked = passage.sentences.filter(
    (s) => s.role === "argumen" && selectedIds.includes(s.id)
  ).length;
  const wrongPicked = passage.sentences.filter(
    (s) => s.role !== "argumen" && selectedIds.includes(s.id)
  ).length;
  const missedArgs = totalArgs - correctPicked;

  return (
    <div className="space-y-5">
      {/* Header & Instructions */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-base sm:text-lg font-bold text-amber-950 font-display">
              <Highlighter className="h-5 w-5 text-amber-600 shrink-0" />
              <span>Latihan Tandai Argumen</span>
            </div>
            <p className="mt-1 text-sm text-amber-950/90 leading-relaxed">
              Yuk, {studentName}! Baca teks eksposisi pendek di bawah ini.{" "}
              <strong>Ketuk kalimat yang merupakan argumen (alasan pendukung)</strong> sampai
              tersorot kuning. Ketuk lagi jika ingin membatalkan pilihanmu.
            </p>
          </div>
          <button
            type="button"
            onClick={handleNextPassage}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Ganti Teks</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-200 px-2.5 py-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-300" />
            Argumen = alasan, fakta, atau contoh yang mendukung pendapat
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1">
            Teks ini berisi {totalArgs} kalimat argumen
          </span>
        </div>
      </div>

      {/* Interactive Short Exposition Text */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 className="font-display text-lg font-bold text-indigo-950">
            Judul: {passage.title}
          </h3>
          {!checked && (
            <span className="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-800 tabular-nums">
              {selectedIds.length} kalimat ditandai
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {passage.sentences.map((sentence, idx) => {
            const isSelected = selectedIds.includes(sentence.id);
            const isArg = sentence.role === "argumen";

            let stateClass =
              "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-amber-300 hover:bg-amber-50/40";
            let statusBadge: React.ReactNode = null;

            if (!checked && isSelected) {
              stateClass =
                "border-amber-500 bg-amber-100 text-slate-950 shadow-xs ring-2 ring-amber-200";
              statusBadge = (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                  Ditandai
                </span>
              );
            } else if (checked) {
              if (isArg && isSelected) {
                stateClass = "border-emerald-400 bg-emerald-50 text-emerald-950";
                statusBadge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <CheckCircle2 className="h-3 w-3" />
                    Benar · {sentence.roleLabel}
                  </span>
                );
              } else if (isArg && !isSelected) {
                stateClass =
                  "border-dashed border-amber-500 bg-amber-50 text-amber-950";
                statusBadge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <AlertTriangle className="h-3 w-3" />
                    Terlewat · {sentence.roleLabel}
                  </span>
                );
              } else if (!isArg && isSelected) {
                stateClass = "border-rose-400 bg-rose-50 text-rose-950";
                statusBadge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <XCircle className="h-3 w-3" />
                    Kurang tepat · {sentence.roleLabel}
                  </span>
                );
              } else {
                stateClass = "border-slate-200 bg-slate-50 text-slate-700";
                statusBadge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                    {sentence.roleLabel}
                  </span>
                );
              }
            }

            return (
              <button
                key={sentence.id}
                type="button"
                onClick={() => toggleSentence(sentence.id)}
                disabled={checked}
                aria-pressed={isSelected}
                className={`w-full text-left rounded-xl border-2 px-4 py-3.5 transition-all ${
                  checked ? "cursor-default" : "cursor-pointer active:scale-[0.99]"
                } ${stateClass}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                        !checked && isSelected
                          ? "bg-amber-500 text-white"
                          : checked && isArg && isSelected
                          ? "bg-emerald-600 text-white"
                          : checked && !isArg && isSelected
                          ? "bg-rose-600 text-white"
                          : checked && isArg && !isSelected
                          ? "bg-amber-500 text-white"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm sm:text-base leading-relaxed font-medium">
                      {sentence.text}
                    </span>
                  </div>
                  {statusBadge && <div className="shrink-0">{statusBadge}</div>}
                </div>

                {checked && (
                  <p className="mt-2 ml-8 text-xs sm:text-sm leading-relaxed text-slate-700 bg-white/80 rounded-lg px-3 py-2 border border-slate-200/70">
                    <strong>Penjelasan:</strong> {sentence.explanation}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Result Summary Banner */}
        {checked && (
          <div
            className={`rounded-2xl border p-4 text-sm sm:text-base font-medium ${
              correctPicked === totalArgs && wrongPicked === 0
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            {correctPicked === totalArgs && wrongPicked === 0 ? (
              <span>
                🎉 <strong>Luar biasa, {studentName}!</strong> Kamu berhasil menandai semua{" "}
                {totalArgs} argumen dengan tepat tanpa salah pilih!
              </span>
            ) : (
              <span>
                Bagus sudah mencoba, {studentName}! Kamu menemukan{" "}
                <strong>
                  {correctPicked} dari {totalArgs}
                </strong>{" "}
                argumen
                {missedArgs > 0 ? `, ada ${missedArgs} argumen terlewat` : ""}
                {wrongPicked > 0
                  ? `, dan ${wrongPicked} pilihan yang bukan argumen`
                  : ""}
                . Yuk baca penjelasan singkat pada tiap kalimat di atas!
              </span>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {!checked ? (
            <>
              <span className="text-xs text-slate-500">
                {selectedIds.length === 0
                  ? "Ketuk minimal satu kalimat argumen untuk mulai memeriksa."
                  : "Sudah yakin dengan pilihanmu? Klik Periksa Jawaban."}
              </span>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleCheck}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm sm:text-base font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Periksa Jawaban</span>
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 w-full justify-between">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Ulangi Teks Ini</span>
              </button>
              <button
                type="button"
                onClick={handleNextPassage}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Coba Teks Eksposisi Lain</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
