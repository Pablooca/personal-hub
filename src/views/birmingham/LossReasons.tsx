import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { cx } from "../../components/ui";
import {
  LOSS_REASONS,
  RIVAL_CONCEDES,
  cleanReason,
  isBuiltIn,
  reasonLabel,
} from "../../lib/pokemon/quickLog";
import { useData } from "../../state/data";
import { readCustomReasons, saveCustomReasons } from "./logData";

/** On a win: one tap to note that the rival conceded. */
export function RivalConcedes({
  reasons,
  onReasons,
}: {
  reasons: string[];
  onReasons: (r: string[]) => void;
}) {
  const on = reasons.includes(RIVAL_CONCEDES);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={on}
        onClick={() =>
          onReasons(
            on
              ? reasons.filter((r) => r !== RIVAL_CONCEDES)
              : [...reasons, RIVAL_CONCEDES],
          )
        }
        className={cx(
          "min-h-8 rounded-full border px-3 text-xs transition pointer-coarse:min-h-11",
          on
            ? "border-emerald-500/60 bg-emerald-500/15 font-semibold text-emerald-800 dark:text-emerald-200"
            : "border-line bg-surface text-muted hover:text-fg",
        )}
      >
        🏳️ El rival concede
      </button>
    </div>
  );
}

/** The one-line note of a game that was not lost (QuickLog can write it on any result). */
export function LessonField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="label">Nota de la partida</span>
      <input
        className="field"
        maxLength={200}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/** Why a game was lost: one-tap chips (several at once, custom ones too) and one line of what to do differently. */
export function LossReasons({
  reasons,
  onReasons,
  lesson,
  onLesson,
  onEnter,
}: {
  reasons: string[];
  onReasons: (r: string[]) => void;
  lesson: string;
  onLesson: (v: string) => void;
  onEnter?: () => void;
}) {
  const { data } = useData();
  const [customs, setCustoms] = useState(readCustomReasons);
  const [editChips, setEditChips] = useState(false);
  const [newChip, setNewChip] = useState("");
  // Custom reasons: the ones added here plus any already used in my games.
  const chips = useMemo(() => {
    const used = [...data.pokemon_matches, ...data.tournament_rounds]
      .flatMap((r) => r.reasons ?? [])
      .filter((r) => !isBuiltIn(r));
    return [
      ...LOSS_REASONS.map(([k]) => k as string),
      ...new Set([
        ...customs,
        ...used,
        ...reasons.filter((r) => !isBuiltIn(r)),
      ]),
    ];
  }, [customs, data.pokemon_matches, data.tournament_rounds, reasons]);

  const toggleReason = (r: string) =>
    onReasons(
      reasons.includes(r) ? reasons.filter((y) => y !== r) : [...reasons, r],
    );
  function addChip() {
    const c = cleanReason(newChip);
    if (!c) return;
    const list =
      customs.includes(c) || isBuiltIn(c) ? customs : [...customs, c];
    setCustoms(list);
    saveCustomReasons(list);
    if (!reasons.includes(c)) onReasons([...reasons, c]);
    setNewChip("");
  }
  function dropChip(c: string) {
    const list = customs.filter((x) => x !== c);
    setCustoms(list);
    saveCustomReasons(list);
    onReasons(reasons.filter((y) => y !== c));
  }

  return (
    <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="label mb-0">¿Por qué perdiste?</span>
        <button
          type="button"
          className="text-xs text-muted hover:text-fg pointer-coarse:-my-2 pointer-coarse:min-h-11 pointer-coarse:px-2"
          onClick={() => setEditChips((x) => !x)}
          aria-pressed={editChips}
        >
          {editChips ? "Listo" : "Editar motivos"}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => {
          const on = reasons.includes(c);
          const custom = !isBuiltIn(c);
          return (
            <span key={c} className="inline-flex">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggleReason(c)}
                className={cx(
                  "min-h-8 rounded-full border px-3 text-xs transition pointer-coarse:min-h-11",
                  on
                    ? "border-rose-500/60 bg-rose-500/20 font-semibold text-rose-800 dark:text-rose-200"
                    : "border-line bg-surface text-muted hover:text-fg",
                  editChips && custom && "rounded-r-none",
                )}
              >
                {reasonLabel(c)}
              </button>
              {editChips && custom && customs.includes(c) && (
                <button
                  type="button"
                  aria-label={`Quitar el motivo ${c}`}
                  onClick={() => dropChip(c)}
                  className="grid min-h-8 place-items-center rounded-r-full border border-l-0 border-line px-1.5 text-muted hover:text-rose-600 pointer-coarse:min-h-11"
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          );
        })}
        {editChips && (
          <form
            className="inline-flex"
            onSubmit={(e) => {
              e.preventDefault();
              addChip();
            }}
          >
            <input
              className="field h-8 w-40 rounded-r-none py-0 text-xs pointer-coarse:h-11"
              placeholder="Nuevo motivo…"
              maxLength={40}
              value={newChip}
              onChange={(e) => setNewChip(e.target.value)}
              aria-label="Nuevo motivo"
            />
            <button
              type="submit"
              className="grid h-8 place-items-center rounded-r-lg border border-l-0 border-line px-2 text-muted hover:text-fg pointer-coarse:h-11"
              aria-label="Añadir motivo"
            >
              <Plus className="size-3.5" />
            </button>
          </form>
        )}
      </div>
      <input
        className="field mt-2 text-sm"
        maxLength={200}
        value={lesson}
        placeholder="¿Qué haría diferente? (opcional)"
        aria-label="¿Qué haría diferente?"
        onChange={(e) => onLesson(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !(e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onEnter?.();
          }
        }}
      />
    </div>
  );
}
