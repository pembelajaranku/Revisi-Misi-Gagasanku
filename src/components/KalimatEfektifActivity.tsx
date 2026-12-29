import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Shuffle,
  Sparkles,
  Square,
  CheckSquare,
} from "lucide-react";
import { KALIMAT_EFEKTIF_BANK } from "../data/curriculum";
import type { EfektifSentenceItem } from "../types";
import { soundEngine } from "../utils/soundEngine";

interface KalimatEfektifActivityProps {
  studentName: string;
  onCompleted?: () => void;
}

function buildShuffledSet(): EfektifSentenceItem[] {
  const rules: Array<EfektifSentenceItem["rule"]> = [
    "struktur",
    "kehematan",
    "keparalelan",
  ];
  const picked: EfektifSentenceItem[] = [];

  // Always include 1 effective and 1 ineffective example per rule (preferring core examples on round 1)
  for (const rule of rules) {
    const ineffectivePool = KALIMAT_EFEKTIF_BANK.filter(
      (item) => item.rule === rule && !item.isEffective
    );
    const effectivePool = KALIMAT_EFEKTIF_BANK.filter(
      (item) => item.rule === rule && item.isEffective
    );
    const pickNo =
      ineffectivePool[Math.floor(Math.random() * ineffectivePool.length)];
    const pickOk =
      effectivePool[Math.floor(Math.random() * effectivePool.length)];
    if (pickNo) picked.push(pickNo);
    if (pickOk) picked.push(pickOk);
  }

  // Fisher-Yates shuffle so effective & ineffective sentences are thoroughly mixed
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }
  return picked;
}

const initialDefaultSet: EfektifSentenceItem[] = (() => {
  const baseIds = [
    "ef-str-no-1",
    "ef-hem-ok-1",
    "ef-par-no-1",
    "ef-str-ok-1",
    "ef-hem-no-1",
    "ef-par-ok-1",
  ];
  const items = baseIds
    .map((id) => KALIMAT_EFEKTIF_BANK.find((item) => item.id === id))
    .filter((item): item is EfektifSentenceItem => Boolean(item));
  // Shuffle on initial render so order is never predictable
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
})();

export const KalimatEfektifActivity: React.FC<KalimatEfektifActivityProps> = ({
  studentName,
  onCompleted,
}) => {
  const [items, setItems] = useState<EfektifSentenceItem[]>(initialDefaultSet);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const totalEffective = useMemo(
    () => items.filter((item) => item.isEffective).length,
    [items]
  );

  const toggleItem = (id: string) => {
    if (checked) return;
    soundEngine.playPop();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCheck = () => {
    if (selectedIds.length === 0) return;
    const correctDecisions = items.filter((item) => {
      const picked = selectedIds.includes(item.id);
      return picked === item.isEffective;
    }).length;

    setChecked(true);
    if (correctDecisions === items.length) {
      soundEngine.playAppreciationMelody(5);
    } else if (correctDecisions >= Math.ceil(items.length / 2)) {
      soundEngine.playAppreciationMelody(3);
    } else {
      soundEngine.playPop();
    }
    onCompleted?.();
  };

  const handleShuffleRetry = () => {
    soundEngine.playPop();
    setItems(buildShuffledSet());
    setSelectedIds([]);
    setChecked(false);
  };

  const correctDecisions = items.filter(
    (item) => selectedIds.includes(item.id) === item.isEffective
  ).length;

  return (
    <div className="space-y-5">
      {/* Friendly Guide to the 3 Rules */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:p-5 space-y-3">
        <div>
          <div className="flex items-center gap-2 text-base sm:text-lg font-bold text-sky-950 font-display">
            <Sparkles className="h-5 w-5 text-sky-600 shrink-0" />
            <span>Latihan Pilih Kalimat Efektif</span>
          </div>
          <p className="mt-1 text-sm text-sky-950/90 leading-relaxed">
            Di bawah ini ada campuran <strong>kalimat efektif</strong> dan{" "}
            <strong>kalimat tidak efektif</strong> yang diacak. Centang semua kalimat yang menurutmu{" "}
            <strong>efektif</strong>, lalu tekan <strong>Periksa Jawaban</strong>!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl border border-sky-200 bg-white p-3">
            <div className="font-bold text-sky-900">a. Kesepadanan struktur</div>
            <p className="mt-0.5 text-slate-600 leading-snug">
              Subjek dan predikat jelas, tanpa subjek ganda atau kata depan yang merusak subjek.
            </p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-white p-3">
            <div className="font-bold text-sky-900">b. Kehematan kata</div>
            <p className="mt-0.5 text-slate-600 leading-snug">
              Tidak mengulang subjek dan tidak memakai kata yang berlebihan.
            </p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-white p-3">
            <div className="font-bold text-sky-900">c. Keparalelan bentuk</div>
            <p className="mt-0.5 text-slate-600 leading-snug">
              Imbuhan atau kelas kata dalam satu rangkaian harus sejajar.
            </p>
          </div>
        </div>
      </div>

      {/* Shuffled Mixed Sentence List */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <p className="text-sm font-bold text-slate-800">
            Pilih mana yang termasuk kalimat efektif (ada {totalEffective} kalimat efektif):
          </p>
          {!checked && (
            <span className="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-800 tabular-nums">
              {selectedIds.length} kalimat dipilih
            </span>
          )}
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isSelected = selectedIds.includes(item.id);

            let cardStyle =
              "border-slate-200 bg-slate-50/70 text-slate-900 hover:border-indigo-300 hover:bg-indigo-50/40";
            let badge: React.ReactNode = null;

            if (!checked && isSelected) {
              cardStyle =
                "border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs";
            } else if (checked) {
              if (item.isEffective && isSelected) {
                cardStyle = "border-emerald-400 bg-emerald-50 text-emerald-950";
                badge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <CheckCircle2 className="h-3 w-3" />
                    Tepat · Efektif
                  </span>
                );
              } else if (item.isEffective && !isSelected) {
                cardStyle =
                  "border-dashed border-amber-500 bg-amber-50 text-amber-950";
                badge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <AlertTriangle className="h-3 w-3" />
                    Terlewat · Efektif
                  </span>
                );
              } else if (!item.isEffective && isSelected) {
                cardStyle = "border-rose-400 bg-rose-50 text-rose-950";
                badge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <XCircle className="h-3 w-3" />
                    Kurang tepat · Tidak efektif
                  </span>
                );
              } else {
                cardStyle = "border-emerald-200 bg-slate-50 text-slate-800";
                badge = (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-600 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                    <CheckCircle2 className="h-3 w-3" />
                    Berhasil dihindari · Tidak efektif
                  </span>
                );
              }
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                disabled={checked}
                aria-pressed={isSelected}
                className={`w-full text-left rounded-xl border-2 px-4 py-3.5 transition-all ${
                  checked ? "cursor-default" : "cursor-pointer active:scale-[0.99]"
                } ${cardStyle}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <span className="mt-0.5 shrink-0">
                      {!checked ? (
                        isSelected ? (
                          <CheckSquare className="h-5 w-5 text-indigo-600" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-400" />
                        )
                      ) : (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 tabular-nums">
                          {idx + 1}
                        </span>
                      )}
                    </span>
                    <span className="text-sm sm:text-base font-semibold leading-relaxed">
                      “{item.text}”
                    </span>
                  </div>
                  {badge && <div className="shrink-0">{badge}</div>}
                </div>

                {checked && (
                  <div className="mt-2.5 ml-8 space-y-1.5 rounded-lg bg-white/85 border border-slate-200/80 p-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <div>
                      <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 mr-2">
                        Ciri: {item.ruleLabel}
                      </span>
                      {item.explanation}
                    </div>
                    {!item.isEffective && item.correction && (
                      <div className="font-semibold text-emerald-800">
                        Versi efektif: “{item.correction}”
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Summary Banner */}
        {checked && (
          <div
            className={`rounded-2xl border p-4 text-sm sm:text-base font-medium ${
              correctDecisions === items.length
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            {correctDecisions === items.length ? (
              <span>
                🎉 <strong>Hebat sekali, {studentName}!</strong> Semua{" "}
                {items.length} kalimat berhasil kamu bedakan dengan tepat!
              </span>
            ) : (
              <span>
                Semangat, {studentName}!{" "}
                <strong>
                  {correctDecisions} dari {items.length}
                </strong>{" "}
                penilaianmu sudah tepat. Yuk pelajari alasan dan versi efektifnya pada tiap kartu
                di atas!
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
                  ? "Centang kalimat yang menurutmu efektif terlebih dahulu."
                  : "Sudah selesai memilih? Klik Periksa Jawaban."}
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
            <div className="flex w-full justify-end">
              <button
                type="button"
                onClick={handleShuffleRetry}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="h-4 w-4" />
                <span>Coba Lagi (Acak Soal Baru)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
