"use client";

// ───────────────────────────────────────────────────────────────────────────────
// Render Module — Mermaid View Component
//
// Renders Mermaid diagram definitions into SVG using the mermaid library.
// Supports pan (drag), zoom in/out, and fit-to-view controls.
// ───────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef, useState, useCallback } from "react";
import mermaid from "mermaid";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

// ── Initialize mermaid once at module level ───────────────────────────────

let initialized = false;
function ensureInit() {
  if (typeof window === "undefined") return;
  if (!initialized) {
    mermaid.initialize({
      startOnLoad: false,
      theme: "default",
      securityLevel: "loose",
      // Turn OFF mermaid's built-in error rendering so it does not emit the
      // "Syntax error" HTML/SVG popup when a diagram cannot be rendered.
      // render() then throws and the error is shown through a clean custom UI.
      suppressErrorRendering: true,
    });
    initialized = true;
  }
}

// Mermaid keeps its parser/config state in module-level singletons, so
// overlapping parse/render calls (React StrictMode double-effects, several
// diagrams on screen at once) can corrupt each other and make a perfectly
// valid diagram fail intermittently. Serialize every call through one chain.
let mermaidQueue: Promise<unknown> = Promise.resolve();
function enqueueMermaid<T>(task: () => Promise<T>): Promise<T> {
  const run = mermaidQueue.then(task, task);
  mermaidQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

// ── Props ─────────────────────────────────────────────────────────────────

export interface MermaidRendererProps {
  /** Mermaid diagram source code */
  chart: string;
  /** Optional CSS class name */
  className?: string;
}

// ── Constants ─────────────────────────────────────────────────────────────

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

// ── Component ─────────────────────────────────────────────────────────────

export default function MermaidRenderer({ chart, className = "" }: MermaidRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const renderIdRef = useRef(0);

  // Pan / Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  // isDragging is state so CSS (cursor, transition) updates reactively
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });

  // Touch state (mobile)
  const touchStart = useRef({ x: 0, y: 0 });
  const pinchStartDist = useRef(0);
  const pinchStartZoom = useRef(1);
  const lastTouchDistance = useRef(0);

  // Reset pan/zoom when the chart changes. Uses the render-time adjustment
  // pattern (not setState inside an effect) to avoid cascading renders.
  const [prevChart, setPrevChart] = useState(chart);
  if (chart !== prevChart) {
    setPrevChart(chart);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  // Mermaid render
  useEffect(() => {
    ensureInit();

    const id = ++renderIdRef.current;
    const renderId = `mermaid-${id}`;
    let cancelled = false;

    // Render directly instead of pre-validating with mermaid.parse(). Render
    // already parses and, because suppressErrorRendering is enabled, throws on
    // invalid input. Skipping the separate parse avoids a redundant concurrent
    // pass over mermaid's shared parser state (the source of intermittent
    // "Invalid Mermaid diagram definition." failures).
    void enqueueMermaid(() => {
      if (cancelled || id !== renderIdRef.current) return Promise.resolve(null);
      return mermaid.render(renderId, chart);
    })
      .then((result) => {
        if (!result || cancelled || id !== renderIdRef.current) return;
        const { svg } = result;

        // Belt-and-suspenders: some malformed diagrams still resolve with an
        // error-text SVG. Detect it and route to the clean error UI.
        const hasSyntaxError =
          svg.includes('class="error-text"') ||
          svg.includes("Syntax error in text");

        if (hasSyntaxError) {
          const match = svg.match(
            /<text[^>]*class="error-text"[^>]*>([\s\S]*?)<\/text>/,
          );
          setError(
            match ? match[1].trim() : "Syntax error in diagram definition",
          );
          setSvgContent(null);
        } else {
          setSvgContent(svg);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled || id !== renderIdRef.current) return;
        // A failed render can leave its temporary container behind.
        if (typeof document !== "undefined") {
          document.getElementById(`d${renderId}`)?.remove();
        }
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg || "Invalid Mermaid diagram definition.");
        setSvgContent(null);
      });

    return () => {
      cancelled = true;
    };
  }, [chart]);

  // ── Pan handlers (mouse) ──────────────────────────────────────────────
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    panStart.current = { x: pan.x, y: pan.y };
    e.preventDefault();
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPan({
      x: panStart.current.x + dx,
      y: panStart.current.y + dy,
    });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // ── Pan / Pinch handlers (touch / mobile) ────────────────────────────
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      // Single finger → pan
      setIsDragging(true);
      const touch = e.touches[0];
      touchStart.current = { x: touch.clientX, y: touch.clientY };
      panStart.current = { x: pan.x, y: pan.y };
    } else if (e.touches.length === 2) {
      // Two fingers → pinch zoom
      setIsDragging(false);
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      pinchStartDist.current = Math.hypot(
        t2.clientX - t1.clientX,
        t2.clientY - t1.clientY,
      );
      pinchStartZoom.current = zoom;
    }
  }, [pan, zoom]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      // Single finger → continue pan
      const touch = e.touches[0];
      const dx = touch.clientX - touchStart.current.x;
      const dy = touch.clientY - touchStart.current.y;
      setPan({
        x: panStart.current.x + dx,
        y: panStart.current.y + dy,
      });
    } else if (e.touches.length === 2) {
      // Two fingers → continue pinch zoom
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(
        t2.clientX - t1.clientX,
        t2.clientY - t1.clientY,
      );
      if (pinchStartDist.current > 0) {
        const scale = dist / pinchStartDist.current;
        const newZoom = Math.min(
          Math.max(pinchStartZoom.current * scale, MIN_ZOOM),
          MAX_ZOOM,
        );
        setZoom(newZoom);
      }
    }
  }, [isDragging]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    setIsDragging(false);
    // If all fingers lifted, reset pinch tracking
    if (e.touches.length === 0) {
      pinchStartDist.current = 0;
    }
  }, []);

  // ── Zoom handlers ────────────────────────────────────────────────────
  const zoomIn = useCallback(() => {
    setZoom((prev) => Math.min(prev + ZOOM_STEP, MAX_ZOOM));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((prev) => Math.max(prev - ZOOM_STEP, MIN_ZOOM));
  }, []);

  const fitToView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    setZoom((prev) => Math.min(Math.max(prev + delta, MIN_ZOOM), MAX_ZOOM));
  }, []);

  // ── Error state ─────────────────────────────────────────────────
  if (error) {
    return (
      <div className={`rm-mermaid-error ${className}`} style={{ color: "#e06c75", fontSize: "0.75rem", fontFamily: "monospace", padding: "0.5rem", background: "#3b1a1a", borderRadius: "8px" }}>
        <p style={{ fontWeight: 600, marginBottom: "0.25rem" }}>Mermaid render error:</p>
        <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{error}</pre>
      </div>
    );
  }

  // ── Rendered SVG with pan/zoom wrapper ──────────────────────────
  if (svgContent) {
    return (
      <div className={`rm-mermaid-wrapper ${className}`} style={{ position: "relative", width: "100%" }}>
        {/* Toolbar */}
        <div
          style={{
            position: "absolute",
            top: "0.5rem",
            right: "0.5rem",
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
            background: "rgba(255,255,255,0.9)",
            backdropFilter: "blur(4px)",
            border: "1px solid #e5e7eb",
            borderRadius: "8px",
            padding: "0.25rem",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          }}
        >
          <button
            type="button"
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            style={{
              padding: "0.25rem",
              color: zoom >= MAX_ZOOM ? "#d1d5db" : "#4b5563",
              border: "none",
              background: "transparent",
              borderRadius: "4px",
              cursor: zoom >= MAX_ZOOM ? "not-allowed" : "pointer",
            }}
            title="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <span
            style={{
              fontSize: "0.65rem",
              fontFamily: "monospace",
              color: "#6b7280",
              minWidth: "36px",
              textAlign: "center",
              userSelect: "none",
            }}
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            style={{
              padding: "0.25rem",
              color: zoom <= MIN_ZOOM ? "#d1d5db" : "#4b5563",
              border: "none",
              background: "transparent",
              borderRadius: "4px",
              cursor: zoom <= MIN_ZOOM ? "not-allowed" : "pointer",
            }}
            title="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
          <div style={{ width: "1px", height: "1rem", background: "#e5e7eb", margin: "0 0.125rem" }} />
          <button
            type="button"
            onClick={fitToView}
            style={{
              padding: "0.25rem",
              color: "#4b5563",
              border: "none",
              background: "transparent",
              borderRadius: "4px",
              cursor: "pointer",
            }}
            title="Reset view"
          >
            <Maximize2 size={16} />
          </button>
        </div>

        {/* Container handles ALL interaction — the SVG viewport layer below is
            pointer-events:none so mermaid's SVG elements can't intercept events */}
        <div
          ref={containerRef}
          style={{
            overflow: "hidden",
            border: "1px solid #e5e7eb",
            borderRadius: "8px",
            background: "#ffffff",
            cursor: isDragging ? "grabbing" : "grab",
            minHeight: 320,
            maxHeight: 600,
            touchAction: "none",
            position: "relative",
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onWheel={handleWheel}
        >
          <div
            ref={viewportRef}
            style={{
              // SVG elements injected by mermaid can capture touch/pointer events
              // and interrupt the drag. pointerEvents:none makes this layer
              // transparent to all input — the container above handles everything.
              pointerEvents: "none",
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "0 0",
              // During drag: no transition so transform follows finger instantly.
              // After drag: 0.1s ease gives a smooth settle for zoom button clicks.
              transition: isDragging ? "none" : "transform 0.1s ease",
            }}
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        </div>
      </div>
    );
  }

  // Loading state
  return (
    <div
      ref={containerRef}
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        background: "#ffffff",
        minHeight: 120,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#9ca3af",
        fontSize: "0.85rem",
        animation: "pulse 1.5s ease-in-out infinite",
      }}
      className={className}
    >
      Rendering diagram...
    </div>
  );
}
