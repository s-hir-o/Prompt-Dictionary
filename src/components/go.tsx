"use client";
import { useState, type ComponentProps } from "react";
import Link from "next/link";

/*
  A link that fetches the next page as soon as you point at it, so it opens at once.
  Keep it on "auto": in a static export, prefetch={true} asks for the page's HTML instead of its data
  (Next 16.5), and the click then waits for ever.
*/
export function Go(props: ComponentProps<typeof Link>) {
  const [near, setNear] = useState(false);
  return <Link {...props} prefetch={near ? "auto" : false} onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} />;
}
