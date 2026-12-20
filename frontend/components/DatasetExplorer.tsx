"use client";

import { Box, ChevronDown } from "lucide-react";
import dynamic from "next/dynamic";
import { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { formatNumber, smsColors, smsLabels, type DatasetPoint } from "@/lib/dataset-space";

const Plot = dynamic(() => import("./DatasetPlot"), { ssr: false, loading: () => <p className="plot-note">Memuat grafik 3D…</p> });

class PlotBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? <p className="plot-note">Grafik 3D gagal dimuat. Ringkasan dataset tetap bisa digunakan.</p>
      : this.props.children;
  }
}

function supportsWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

let webglSupport: boolean | undefined;
const subscribeToWebGL = () => () => undefined;
const serverWebGLSnapshot = () => null;
const clientWebGLSnapshot = () => webglSupport ??= supportsWebGL();

export function DatasetExplorer({ points }: { points: DatasetPoint[] }) {
  const [open, setOpen] = useState(true);
  const [nearPlot, setNearPlot] = useState(false);
  const plotArea = useRef<HTMLDivElement>(null);
  const webgl = useSyncExternalStore(
    subscribeToWebGL,
    nearPlot ? clientWebGLSnapshot : serverWebGLSnapshot,
    serverWebGLSnapshot,
  );

  useEffect(() => {
    if (!open || nearPlot || !plotArea.current) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setNearPlot(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setNearPlot(true);
      }
    }, { rootMargin: "100px" });
    observer.observe(plotArea.current);
    return () => observer.disconnect();
  }, [open, nearPlot]);
  const [filter, setFilter] = useState<number | null>(null);
  const [view, setView] = useState<"front" | "space">("space");
  const [selected, setSelected] = useState<DatasetPoint | null>(null);

  const ranges = useMemo(() => ({
    characters: Math.ceil(Math.max(...points.map((point) => point.characters)) / 50) * 50 || 50,
    digits: Math.ceil(Math.max(...points.map((point) => point.digitPercent)) / 10) * 10 || 10,
  }), [points]);
  const visible = useMemo(() => filter === null ? points : points.filter((point) => point.label === filter), [points, filter]);

  return <details id="eksplorasi-3d" className="dataset-details" open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary><Box size={19} aria-hidden="true" /> Eksplorasi 3D <ChevronDown size={16} aria-hidden="true" /></summary>
      {open && (webgl !== false ? <div className="dataset-plot" data-testid="dataset-plot">
        <p>Satu titik mewakili satu SMS. Putar plot atau klik titik untuk melihat panjang pesan, persentase digit, dan jumlah jenis pola.</p>
        <div className="plot-toolbar">
          <div className="chart-options" aria-label="Filter kelas">
            <button type="button" aria-pressed={filter === null} onClick={() => { setFilter(null); setSelected(null); }}>Semua</button>
            {smsLabels.map((label, index) => <button type="button" key={label} aria-pressed={filter === index}
              onClick={() => { setFilter(index); setSelected(null); }}>
              <i style={{ background: smsColors[index] }} aria-hidden="true" />{label}
            </button>)}
          </div>
          <div className="chart-options" aria-label="Sudut pandang grafik">
            <button type="button" aria-pressed={view === "space"} onClick={() => setView("space")}>Tiga sumbu</button>
            <button type="button" aria-pressed={view === "front"} onClick={() => setView("front")}>Tampak depan</button>
          </div>
        </div>
        <div ref={plotArea} className="plot-canvas" aria-hidden="true">
          <PlotBoundary>
            {webgl === null ? <p className="plot-note">Memuat grafik 3D.</p> :
              <Plot points={visible} ranges={ranges} view={view} onSelect={setSelected} />}
          </PlotBoundary>
        </div>
        <p className="plot-note" role="status">{selected
          ? smsLabels[selected.label] + " · " + formatNumber(selected.characters) + " karakter · " +
            formatNumber(selected.digitPercent) + "% digit · " + selected.signals + " jenis pola"
          : formatNumber(visible.length) + " SMS ditampilkan."}</p>
      </div> : <p className="plot-note" data-testid="dataset-fallback">Grafik 3D memerlukan WebGL. Perbandingan tiap kelas tersedia di ringkasan dataset.</p>)}
  </details>;
}
