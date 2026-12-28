"use client";

/* Plain <img> on purpose: the pictures belong to the publishers, so they load
   from their servers and next/image must not store resized copies of them. */
/* eslint-disable @next/next/no-img-element */

import { useState, type CSSProperties } from "react";
import type { Pair, Side } from "./data";
import s from "./compare.module.css";

const ZOOM = 2.5;

/** Keeps the zoomed area inside the picture. */
function origin(at: number, zoom: number) {
  const edge = (at - 0.5 / zoom) / (1 - 1 / zoom);
  return `${Math.min(1, Math.max(0, edge)) * 100}%`;
}

/* A picture can load or fail before React attaches its handlers, so each one is
   also checked when it mounts. */
const checkImage = (n: HTMLImageElement | null, fail: () => void, ready?: () => void) => {
  if (!n?.complete || !n.currentSrc) return;
  if (n.naturalWidth) ready?.();
  else fail();
};

/** Give it `key={id}` so that a new pair starts fresh. */
export function Viewer({ pair }: { pair: Pair }) {
  const [failed, setFailed] = useState(false);
  const fail = () => setFailed(true);

  return (
    <figure className={s.viewer}>
      {failed ? (
        <p className={s.failed}>
          This picture didn&apos;t load from {pair.credit}.{" "}
          <a href={pair.source} target="_blank" rel="noreferrer">
            See it on their page
          </a>
        </p>
      ) : pair.single ? (
        <Single pair={pair} onError={fail} />
      ) : pair.side ? (
        <SideBySide pair={pair} onError={fail} />
      ) : (
        <Divider pair={pair} onError={fail} />
      )}
      <figcaption className={s.caption}>
        <p>{pair.look}</p>
        <p className={s.credit}>
          {pair.game}. {pair.video ? "Video" : "Image"}:{" "}
          <a href={pair.source} target="_blank" rel="noreferrer">
            {pair.credit}
          </a>
        </p>
      </figcaption>
    </figure>
  );
}

type Part = { pair: Pair; onError: () => void };

function Divider({ pair, onError }: Part) {
  const [at, setAt] = useState(50);
  const [zoomed, setZoomed] = useState(Boolean(pair.zoom));
  const zoom = zoomed ? (pair.zoom ?? ZOOM) : 1;
  const [x, y] = pair.focus ?? [0.5, 0.5];
  const start = pair.zoom ?? ZOOM;
  const picture: CSSProperties = {
    transform: `scale(${zoom})`,
    transformOrigin: `${origin(x, start)} ${origin(y, start)}`,
  };

  return (
    <>
      <div
        className={s.stage}
        style={{ "--at": `${at}%`, "--ratio": pair.ratio ?? 16 / 9 } as CSSProperties}
      >
        <span className={s.wait} aria-hidden="true">
          Loading the full-size pictures
        </span>
        <Picture side={pair.after} pair={pair} style={picture} onError={onError} />
        <div className={s.clip}>
          <Picture side={pair.before} pair={pair} style={picture} onError={onError} />
        </div>
        <span className={s.line} aria-hidden="true" />
        <span className={s.tag} data-side="before" data-hidden={at < 12}>
          {pair.before[0]}
        </span>
        <span className={s.tag} data-side="after" data-hidden={at > 88}>
          {pair.after[0]}
        </span>
        <input
          className={s.range}
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label={`Compare ${pair.setting}: ${pair.before[0]} on the left, ${pair.after[0]} on the right`}
          aria-valuetext={`${Math.round(at)}% ${pair.before[0]}`}
        />
      </div>
      {pair.focus && (
        <button
          type="button"
          className="pill small justify-self-start"
          onClick={() => setZoomed(!zoomed)}
        >
          {zoomed ? "Show whole picture" : "Zoom to the change"}
        </button>
      )}
    </>
  );
}

function Picture({
  side,
  pair,
  style,
  onError,
}: Part & { side: Side; style?: CSSProperties }) {
  const [ready, setReady] = useState(false);
  return (
    <img
      className={s.picture}
      data-ready={ready}
      style={style}
      src={side[1]}
      alt={`${pair.game}, ${pair.setting}: ${side[0]}`}
      loading="lazy"
      decoding="async"
      draggable={false}
      ref={(n) => checkImage(n, onError, () => setReady(true))}
      onLoad={() => setReady(true)}
      onError={onError}
    />
  );
}

/** A picture or clip shown whole, without a divider. */
function Media({ side, alt, video, onError }: { side: Side; alt: string; video?: boolean; onError: () => void }) {
  return video ? (
    <video
      src={side[1]}
      controls
      muted
      loop
      playsInline
      preload="metadata"
      ref={(n) => {
        if (n?.error) onError();
      }}
      aria-label={alt}
      onError={onError}
    />
  ) : (
    <img
      src={side[1]}
      alt={alt}
      loading="lazy"
      decoding="async"
      ref={(n) => checkImage(n, onError)}
      onError={onError}
    />
  );
}

function SideBySide({ pair, onError }: Part) {
  return (
    <div className={s.pairs}>
      {[pair.before, pair.after].map((side, i) => (
        <div key={side[1]} className={s.half}>
          <p>
            {!pair.plain && <b>{i ? "After " : "Before "}</b>}
            {side[0] !== "Before" && side[0] !== "After" && side[0]}
          </p>
          <Media
            side={side}
            alt={`${pair.game}, ${pair.setting}: ${side[0]}`}
            video={pair.video}
            onError={onError}
          />
        </div>
      ))}
    </div>
  );
}

function Single({ pair, onError }: Part) {
  const [before, after] = [pair.before[0], pair.after[0]];
  const label = `${before}, ${after[0].toLowerCase()}${after.slice(1)}`;
  return (
    <div className={s.half}>
      <p>{label}</p>
      <Media
        side={pair.before}
        alt={`${pair.game}, ${pair.setting}: ${label}`}
        video={pair.video}
        onError={onError}
      />
    </div>
  );
}
