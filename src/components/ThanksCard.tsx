"use client";
import { useEffect, useRef, useState } from "react";
import { CARD, drawCard } from "@/lib/card";
import { formatDate } from "@/lib/format";
import { placeName } from "@/lib/places";
import { useToday } from "@/lib/store";
import type { MapFile } from "./map-types";
import { PlacePicker } from "./PlacePicker";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const FILE = "abroad-ground-supporter.png";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

export function ThanksCard() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const today = useToday();
  const [name, setName] = useState("");
  const [country, setCountry] = useState<string | null>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [map, setMap] = useState<MapFile | null>(null);
  const [fontReady, setFontReady] = useState(false);
  const [problem, setProblem] = useState("");

  // Each part is optional: the card still works if one of them fails to load.
  useEffect(() => {
    const font = getComputedStyle(document.body).fontFamily;
    loadImage(`${BASE}/apple-icon.png`).then(setLogo, console.error);
    fetch(`${BASE}/map/countries.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Map: ${r.status}`)))).then(setMap, console.error);
    Promise.all([document.fonts.load(`500 30px ${font}`), document.fonts.load(`720 66px ${font}`)]).catch(console.error).finally(() => setFontReady(true));
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawCard(ctx, { name, country, photo, map, logo, font: getComputedStyle(document.body).fontFamily, date: today ? formatDate(today) : "" });
  }, [name, country, photo, map, logo, fontReady, today]);

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      setPhoto(await loadImage(url));
      setProblem("");
    } catch {
      setProblem("This photo could not be opened. Try a JPG or PNG.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const toFile = () =>
    new Promise<File>((resolve, reject) =>
      canvas.current!.toBlob((blob) => (blob ? resolve(new File([blob], FILE, { type: "image/png" })) : reject(new Error("No image"))), "image/png"),
    );

  async function save(share: boolean) {
    setProblem("");
    try {
      const file = await toFile();
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = FILE;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      if (share) setProblem("This browser cannot share pictures, so the card was downloaded instead.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return; // They closed the share menu.
      console.error(error);
      setProblem("The card could not be saved. Try again, or take a screenshot of it.");
    }
  }

  return (
    <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_27rem]">
      <div className="grid max-w-xl gap-6">
        <label className="block font-semibold">
          Your name
          <input className="field mt-1.5 font-normal" autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <PlacePicker label="Your dream destination" placeholder="Type a country" value={country ? [country] : []} onChange={([code]) => setCountry(code ?? null)} />
        <div>
          <p className="mb-1.5 font-semibold">Your photo (optional)</p>
          <input ref={picker} type="file" accept="image/*" className="hidden" onChange={(e) => { choosePhoto(e.target.files?.[0]); e.target.value = ""; }} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-quiet" onClick={() => picker.current?.click()}>{photo ? "Change photo" : "Add a photo"}</button>
            {photo && <button type="button" className="btn btn-quiet" onClick={() => setPhoto(null)}>Remove photo</button>}
          </div>
          <p className="mt-2 text-sm text-muted">Your name and photo stay on your device. Nothing is uploaded.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-main" onClick={() => save(false)}>Download card</button>
          <button type="button" className="btn btn-quiet" onClick={() => save(true)}>Share card</button>
        </div>
        <p role="status" className="min-h-6">{problem}</p>
      </div>
      <canvas
        ref={canvas}
        width={CARD.width}
        height={CARD.height}
        role="img"
        aria-label={`Supporter card for ${name.trim() || "you"}, destination ${country ? placeName(country) : "anywhere"}`}
        className="h-auto w-full max-w-md rounded-xl max-lg:row-start-1 max-lg:max-w-[20rem]"
      />
    </div>
  );
}
