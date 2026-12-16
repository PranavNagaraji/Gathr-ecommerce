"use client";
import { useEffect, useRef, useState } from "react";
import { getTokens } from "@/components/theme/tokens";

/**
 * Lightweight canvas bar chart shared by the merchant and carrier dashboards.
 * Same props as the per-page version it replaces. Redraws on container resize,
 * on device-pixel-ratio change and when the light/dark theme flips, and reads
 * its colours from the theme's hex token mirror.
 */
export default function CanvasBarChart({ labels = [], values = [], height = 160, color = undefined, grid = true, ariaLabel }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [tick, setTick] = useState(0); // bumps to force a redraw

  // Redraw triggers: container width, theme class on <html>, DPR change
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const bump = () => setTick((t) => t + 1);

    const ro = new ResizeObserver(bump);
    ro.observe(wrap);

    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let mql;
    const watchDpr = () => {
      mql?.removeEventListener?.("change", onDpr);
      mql = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      mql.addEventListener?.("change", onDpr);
    };
    function onDpr() { bump(); watchDpr(); }
    watchDpr();

    return () => {
      ro.disconnect();
      mo.disconnect();
      mql?.removeEventListener?.("change", onDpr);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const isDark = document.documentElement.classList.contains("dark");
    const t = getTokens(isDark ? "dark" : "light");
    const barColor = color || t.primary;
    const axisColor = t.mutedForeground;
    const gridColor = t.border;

    const dpr = window.devicePixelRatio || 1;
    const widthCss = Math.max(240, wrap.clientWidth);
    const heightCss = height;
    canvas.width = Math.floor(widthCss * dpr);
    canvas.height = Math.floor(heightCss * dpr);
    canvas.style.width = widthCss + "px";
    canvas.style.height = heightCss + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padL = 28, padR = 12, padT = 12, padB = 22;
    const w = widthCss - padL - padR;
    const h = heightCss - padT - padB;

    ctx.clearRect(0, 0, widthCss, heightCss);

    const maxVal = Math.max(1, ...values);
    if (grid) {
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      const gridLines = 4;
      for (let i = 0; i <= gridLines; i++) {
        const y = Math.round(padT + (h * i) / gridLines) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + w, y);
        ctx.stroke();
      }
    }

    const n = values.length || 1;
    const gap = 8;
    const bw = Math.max(6, (w - gap * (n - 1)) / n);
    ctx.fillStyle = barColor;
    for (let i = 0; i < n; i++) {
      const v = values[i] || 0;
      const x = padL + i * (bw + gap);
      const hh = Math.max(4, (v / maxVal) * h);
      const y = padT + h - hh;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, bw, hh, [4, 4, 0, 0]);
      else ctx.rect(x, y, bw, hh);
      ctx.fill();
    }

    const bodyFont = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    ctx.fillStyle = axisColor;
    ctx.font = `500 10px ${bodyFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let i = 0; i < n; i++) {
      const x = padL + i * (bw + gap) + bw / 2;
      ctx.fillText(String(labels[i] || ""), x, padT + h + 6);
    }
  }, [labels, values, height, color, grid, tick]);

  const summary =
    ariaLabel ||
    `Bar chart: ${labels.map((l, i) => `${l} ${values[i] ?? 0}`).join(", ")}`;

  return (
    <div ref={wrapRef} className="w-full">
      <canvas ref={canvasRef} role="img" aria-label={summary} />
    </div>
  );
}
