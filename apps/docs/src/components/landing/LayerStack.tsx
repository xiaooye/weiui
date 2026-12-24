"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "../../i18n/client";
import { homeMessages } from "../../i18n/home";
import { markPath } from "./Mark";

const face =
  "M289 42Q320 26 351 42L553 148Q585 165 553 182L351 288Q320 304 289 288L87 182Q55 165 87 148Z";
const edge =
  "M71 165Q71 174 87 182L289 288Q320 304 351 288L553 182Q569 174 569 165V185Q569 194 553 202L351 308Q320 324 289 308L87 202Q71 194 71 185Z";
const rim = "M71 165Q71 174 87 182L289 288Q320 304 351 288L553 182Q569 174 569 165";
const planes = [
  { name: "tokens", offset: 192, spread: 42, anchor: 394, end: 435 },
  { name: "css", offset: 128, spread: 14, anchor: 302, end: 319 },
  { name: "headless", offset: 64, spread: -14, anchor: 210, end: 200 },
  { name: "native", offset: 0, spread: -42, anchor: 118, end: 84 },
] as const;

function Plate({ top, index }: { top: boolean; index: number }) {
  return (
    <>
      <path
        d={edge}
        fill={top ? "url(#wei-blue-edge)" : "url(#wei-glass-edge)"}
        stroke={top ? "#1c45cc" : "#789be5"}
        strokeWidth=".9"
      />
      <path d={rim} transform="translate(0 17)" fill="none" stroke="#fff" opacity=".55" />
      <path
        d={face}
        fill={top ? "url(#wei-blue)" : "url(#wei-glass)"}
        stroke={top ? "#578cff" : "#729af4"}
      />
      {!top && (
        <>
          <path d={face} fill="url(#wei-etch)" opacity=".6" />
          <path
            d={face}
            transform="translate(15 8) scale(.953)"
            fill="none"
            stroke="#618fee"
            strokeDasharray="3 5"
            opacity=".55"
          />
          <path
            d={face}
            transform="translate(0 -2)"
            fill="none"
            stroke="white"
            strokeWidth="2"
            opacity=".93"
          />
          <path
            d={face}
            transform="translate(24 -12) scale(.925)"
            fill="#164be8"
            opacity={index === 2 ? ".28" : ".15"}
            filter="url(#wei-haze)"
            clipPath="url(#wei-cut)"
          />
        </>
      )}
      <path d={rim} fill="none" stroke="white" strokeWidth="2" opacity=".9" />
      <path d={rim} transform="translate(0 3)" fill="none" stroke="white" opacity=".35" />
      <g transform="matrix(1 .525 0 1 114 204)" fill={top ? "#9acfff" : "#275be6"}>
        <rect width="23" height="4" rx="2" />
        <rect x="28" width="6" height="4" rx="2" />
      </g>
      <g
        transform="matrix(1 -.525 0 1 470 233)"
        stroke={top ? "#adccff" : "#668ee8"}
        strokeWidth="1.5"
      >
        <path d="M0 0v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7m5-7v7" />
      </g>
      {top && (
        <>
          <path d={face} fill="url(#wei-highlight)" />
          <path
            d={face}
            transform="translate(7 4) scale(.978)"
            stroke="#fff"
            strokeWidth="1.2"
            opacity=".38"
            fill="none"
          />
          <g transform="matrix(3.98 -2.09 3.98 2.09 148 176)">
            <path d={markPath} fill="#0629af" opacity=".45" transform="translate(-1 1)" />
            <path d={markPath} fill="#afcbff" transform="translate(-.6 .6)" />
            <path d={markPath} fill="white" />
          </g>
        </>
      )}
    </>
  );
}

/** Each fork terminates on the same isometric guide as its source. */
function SignalTree() {
  return (
    <g className="wei-traces" fill="none">
      {[-1, 1].map((side) => (
        <g key={side} transform={side === 1 ? "translate(640 0) scale(-1 1)" : undefined}>
          {[0, 1, 2, 3].map((level) => {
            const start = level * 96 + 107;
            const end = level * 64 + 165;
            const mid = (start + end) / 2;
            const d = `M-58 ${start - 14} l45 24 H8 Q18 ${start + 10} 25 ${mid} T58 ${end} H85`;
            return (
              <g key={start}>
                <path d={d} />
                <path d={`M-38 ${start + 34} L8 ${start + 10} M-35 ${mid + 32} L25 ${mid}`} />
                <circle cx="-13" cy={start + 10} r="3" />
                <circle cx="58" cy={end} r="3" />
                <path
                  className="wei-pulse"
                  d={d}
                  pathLength="100"
                  style={{ animationDelay: `${(3 - level) * 0.26 + (side === 1 ? 0.32 : 0)}s` }}
                />
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}

type Scene = ReturnType<typeof import("./layer-scene").mountScene>;

/** The SVG is the prerendered view and the fallback for unavailable WebGL. */
export function LayerStack() {
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(reduced.matches);
    sync();
    reduced.addEventListener("change", sync);
    return () => reduced.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let stale = false;
    const lost = () => setReady(false);
    const context = node.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!context) return;
    node.addEventListener("webglcontextlost", lost);
    void import("./layer-scene")
      .then(({ mountScene }) => {
        if (stale) return;
        scene.current = mountScene(node, context, () => {
          if (!stale) setReady(true);
        });
      })
      .catch(() => {
        if (!stale) setReady(false);
      });
    return () => {
      stale = true;
      node.removeEventListener("webglcontextlost", lost);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    if (ready) scene.current?.update(open, paused ?? true);
  }, [open, paused, ready]);
  const t = homeMessages(useLocale()).hero;
  return (
    <div
      className="wei-stack"
      data-open={open || undefined}
      data-rendered={ready || undefined}
      data-paused={paused || undefined}
      data-initial={paused === null || undefined}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || open) return;
        const node = event.currentTarget;
        const box = node.getBoundingClientRect();
        scene.current?.aim(
          (event.clientX - box.left) / box.width - 0.5,
          (event.clientY - box.top) / box.height - 0.5,
        );
        node.style.setProperty(
          "--turn",
          `${((event.clientX - box.left) / box.width - 0.5) * 14}deg`,
        );
        node.style.setProperty(
          "--lean",
          `${(0.5 - (event.clientY - box.top) / box.height) * 12}deg`,
        );
      }}
      onPointerLeave={({ currentTarget }) => {
        scene.current?.aim(0, 0);
        currentTarget.style.removeProperty("--turn");
        currentTarget.style.removeProperty("--lean");
      }}
    >
      <canvas ref={canvas} inert className="wei-stack__canvas" width="640" height="566" />
      <svg viewBox="0 -18 640 566" aria-hidden="true" className="wei-stack__drawing">
        <defs>
          <linearGradient id="wei-blue" x2=".84" y2=".96">
            <stop stopColor="#6296ff" />
            <stop offset=".32" stopColor="#306bff" />
            <stop offset=".65" stopColor="#144aff" />
            <stop offset="1" stopColor="#102ab7" />
          </linearGradient>
          <linearGradient id="wei-highlight" x2=".98" y2=".25">
            <stop stopColor="#b1ecff" stopOpacity=".66" />
            <stop offset=".46" stopColor="#6698ff" stopOpacity="0" />
            <stop offset=".91" stopColor="#4b85ff" stopOpacity=".42" />
            <stop offset="1" stopColor="#adeaff" stopOpacity=".68" />
          </linearGradient>
          <linearGradient id="wei-blue-edge">
            <stop stopColor="#0b47eb" />
            <stop offset=".035" stopColor="#83baff" />
            <stop offset=".12" stopColor="#315cf9" />
            <stop offset=".425" stopColor="#1342f2" />
            <stop offset=".493" stopColor="#427cff" />
            <stop offset=".54" stopColor="#092bc4" />
            <stop offset=".91" stopColor="#132aaa" />
            <stop offset=".976" stopColor="#4984ff" />
            <stop offset="1" stopColor="#0723a6" />
          </linearGradient>
          <linearGradient id="wei-glass" x2=".35" y2=".95">
            <stop stopColor="#f0f8ff" stopOpacity=".77" />
            <stop offset=".6" stopColor="#a4c8ff" stopOpacity=".7" />
            <stop offset="1" stopColor="#f4faff" stopOpacity=".91" />
          </linearGradient>
          <linearGradient id="wei-glass-edge">
            <stop stopColor="#6697fd" />
            <stop offset=".033" stopColor="#e9faff" />
            <stop offset=".12" stopColor="#bbd8ff" />
            <stop offset=".44" stopColor="#8eb2fc" />
            <stop offset=".49" stopColor="#e8f6ff" />
            <stop offset=".52" stopColor="#a3c6ff" />
            <stop offset=".62" stopColor="#658ae6" />
            <stop offset=".9" stopColor="#accdff" />
            <stop offset=".977" stopColor="#f3fbff" />
            <stop offset="1" stopColor="#86a8ea" />
          </linearGradient>
          <pattern id="wei-etch" width="52" height="27.3" patternUnits="userSpaceOnUse">
            <path d="M0 0 52 27.3M52 0 0 27.3" stroke="#739bff" fill="none" strokeWidth=".8" />
          </pattern>
          <pattern id="wei-grid" width="104" height="54.6" patternUnits="userSpaceOnUse">
            <path
              d="M0 0 104 54.6M104 0 0 54.6"
              fill="none"
              stroke="currentColor"
              strokeWidth=".8"
            />
          </pattern>
          <radialGradient id="wei-falloff">
            <stop offset=".32" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="wei-fade">
            <ellipse cx="320" cy="255" rx="460" ry="325" fill="url(#wei-falloff)" />
          </mask>
          <clipPath id="wei-cut">
            <path d={face} />
          </clipPath>
          <filter id="wei-haze" x="-40%" y="-50%" width="180%" height="200%">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>
        <g mask="url(#wei-fade)" opacity=".5">
          <path d="M-150 -80H800V600H-150Z" fill="url(#wei-grid)" />
        </g>
        <g stroke="currentColor" strokeWidth="1.4" fill="none">
          <path d="M85 65h12m-6-6v12m452 352h12m-6-6v12m-7-370h12m-6-6v12M79 437h12m-6-6v12" />
          <path d="M71 161V398M569 161V398M320 255V537" strokeDasharray="3 6" opacity=".8" />
        </g>
        <SignalTree />
        <g className="wei-stack__slabs">
          <path
            d={face}
            transform="translate(0 235)"
            fill="#2d5dee"
            opacity=".25"
            filter="url(#wei-haze)"
          />
          {planes.map(({ name, offset, spread }, i) => (
            <g key={name} transform={`translate(0 ${offset})`}>
              <g
                className="wei-stack__plate"
                style={{ transform: open ? `translateY(${spread}px)` : undefined }}
              >
                <Plate top={i === 3} index={i} />
              </g>
            </g>
          ))}
        </g>
        <g className="wei-stack__notes">
          {planes.map(({ name, anchor, end }) => (
            <g key={name}>
              <path
                d={`M415 ${anchor}L467 ${end}h24`}
                stroke="currentColor"
                fill="none"
                strokeWidth="1.6"
              />
              <circle
                cx="415"
                cy={anchor}
                r="4"
                fill="currentColor"
                stroke="#fff"
                strokeWidth="1.5"
              />
              <text x="503" y={end + 6} fill="currentColor">
                {t[name]}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <button
        type="button"
        className="wei-stack__motion"
        aria-label={paused ? t.play : t.pause}
        title={paused ? t.play : t.pause}
        onClick={() => setPaused(!paused)}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="currentColor">
          <path className="wei-play" d="M5 2L18 10 5 18Z" />
          <path className="wei-pause" d="M4 3h4v14H4Zm8 0h4v14h-4Z" />
        </svg>
      </button>
      <button
        type="button"
        className="wei-stack__switch"
        aria-pressed={open}
        onClick={() => setOpen(!open)}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5" />
        </svg>
        {open ? t.collapse : t.expand}
      </button>
    </div>
  );
}
