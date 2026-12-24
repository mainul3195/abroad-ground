"use client";
import { useEffect, useRef } from "react";

/**
 * The text is also kept in the address bar, which updates a moment after each key. The box holds its own text so
 * the cursor stays put, and follows the address only while nobody is typing in it.
 */
export function SearchField({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (value: string) => void }) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (box.current && box.current !== document.activeElement) box.current.value = value;
  }, [value]);
  return <input ref={box} type="search" className="field mt-1.5 font-normal" placeholder={placeholder} defaultValue={value} onChange={(e) => onChange(e.target.value)} />;
}
