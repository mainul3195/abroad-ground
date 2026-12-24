"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useState, type ReactNode } from "react";

export type Params = Pick<URLSearchParams, "get">;
type Render = (params: Params) => ReactNode;
const NONE: Params = new URLSearchParams();

/*
 * A static page cannot know the address parameters, so Next leaves components that read them out of the HTML.
 * Both wrappers first render without parameters, which gives search engines, AI crawlers and slow phones the full page.
 */

function Report({ to }: { to: (params: Params) => void }) {
  const params = useSearchParams();
  useLayoutEffect(() => to(params), [params, to]);
  return null;
}

/** For components that follow the address as it changes. The prebuilt elements stay, so nothing is painted twice. */
export function WithSearchParams({ children }: { children: Render }) {
  const [params, setParams] = useState(NONE);
  return <><Suspense fallback={null}><Report to={setParams} /></Suspense>{children(params)}</>;
}

const Read = ({ children }: { children: Render }) => children(useSearchParams());

/** For components that copy the parameters into their own state once: they start again when the address is known. */
export function WithStartParams({ children }: { children: Render }) {
  return <Suspense fallback={children(NONE)}><Read>{children}</Read></Suspense>;
}
