"use client";
import { useId, useMemo, useRef, useState } from "react";
import { flag, PLACES, placeName } from "@/lib/places";

type Props = {
  label: string;
  hint?: string;
  value: string[];
  onChange: (codes: string[]) => void;
  multiple?: boolean;
  placeholder: string;
  max?: number;
};

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Searchable country picker that works with mouse, touch and keyboard. */
export function PlacePicker({ label, hint, value, onChange, multiple = false, placeholder, max = Infinity }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const full = multiple && value.length >= max;

  const options = useMemo(() => {
    const q = fold(query.trim());
    const pool = PLACES.filter((p) => !(multiple && value.includes(p.code)));
    if (!q) return pool;
    const starts = pool.filter((p) => fold(p.name).startsWith(q) || p.code.toLowerCase() === q);
    return [...starts, ...pool.filter((p) => !starts.includes(p) && fold(p.name).includes(q))];
  }, [query, value, multiple]);

  function choose(code: string) {
    onChange(multiple ? [...value, code] : [code]);
    setQuery("");
    setActive(0);
    if (!multiple) setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const next = Math.max(0, Math.min(options.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
      setActive(next);
      document.getElementById(`${id}-${options[next]?.code}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && open && options[active]) {
      e.preventDefault();
      choose(options[active].code);
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && !query && multiple && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  const single = !multiple && value[0] ? `${flag(value[0])}  ${placeName(value[0])}` : "";

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false);
          setQuery("");
        }
      }}
    >
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {multiple && value.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {value.map((code) => (
            <li key={code}>
              <button
                type="button"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-butter px-2.5 text-sm font-semibold text-on-tint hover:brightness-95"
                onClick={() => onChange(value.filter((c) => c !== code))}
              >
                <span aria-hidden>{flag(code)}</span> {placeName(code)}
                <span aria-hidden>×</span>
                <span className="sr-only">Remove</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <input
          ref={input}
          id={id}
          className="field pr-16"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-activedescendant={open && options[active] ? `${id}-${options[active].code}` : undefined}
          placeholder={full ? `Up to ${max} countries` : placeholder}
          disabled={full}
          value={open ? query : query || single}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {!multiple && value[0] && (
          <button type="button" className="link absolute inset-y-0 right-3 text-sm" onClick={() => { onChange([]); input.current?.focus(); }}>
            Clear
          </button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
      {open && !full && (
        <ul
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          className="pop absolute inset-x-0 z-40 mt-1 max-h-64 overflow-auto rounded-lg bg-surface p-1 shadow-[0_12px_32px_rgb(16_48_61/0.28)]"
        >
          {options.map((p, i) => (
            <li
              key={p.code}
              id={`${id}-${p.code}`}
              role="option"
              aria-selected={value.includes(p.code)}
              className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 ${i === active ? "bg-sunk" : ""}`}
              onPointerMove={() => setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(p.code)}
            >
              <span aria-hidden>{flag(p.code)}</span>
              {p.name}
            </li>
          ))}
          {!options.length && <li className="px-2.5 py-2 text-muted">No country matches “{query}”.</li>}
        </ul>
      )}
    </div>
  );
}
