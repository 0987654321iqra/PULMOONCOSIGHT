import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const steps = [
  {
    id: "01",
    label: "DICOM Input",
    sublabel: "ZIP upload · patient metadata",
    color: "#1D9E75",
    dimColor: "rgba(29,158,117,0.15)",
    border: "rgba(29,158,117,0.4)",
    desc: "Patient CT scan uploaded as a ZIP of .dcm files. pydicom reads each slice, extracting PatientName, PatientID, and SeriesDescription. Lung series filtered by keywords: lung, thorax, chest, hrct.",
  },
  {
    id: "02",
    label: "HU Conversion",
    sublabel: "RescaleSlope · RescaleIntercept",
    color: "#378ADD",
    dimColor: "rgba(55,138,221,0.15)",
    border: "rgba(55,138,221,0.4)",
    desc: "Raw pixel values converted to Hounsfield Units: HU = pixel × RescaleSlope + RescaleIntercept. Gives tissue-specific densities — air (−1000 HU), soft tissue (~40 HU), bone (+400 HU).",
  },
  {
    id: "03",
    label: "Lung Windowing",
    sublabel: "HU −1000 to +400 · uint8",
    color: "#534AB7",
    dimColor: "rgba(83,74,183,0.15)",
    border: "rgba(83,74,183,0.4)",
    desc: "HU values clipped to [−1000, +400] — the optimal lung window. Normalised to uint8 [0–255]. Maximises contrast for pulmonary structures, removes irrelevant tissue densities.",
  },
  {
    id: "04",
    label: "U-Net Segmentation",
    sublabel: "Attention U-Net · 5% threshold",
    color: "#BA7517",
    dimColor: "rgba(186,117,23,0.15)",
    border: "rgba(186,117,23,0.4)",
    desc: "Attention U-Net processes each 256×256 grayscale slice. Binary mask output at threshold > 0.1. Slices where lung area < 5% of total pixels are discarded as non-pulmonary.",
  },
  {
    id: "05",
    label: "Lung Crop",
    sublabel: "Bounding box · INTER_CUBIC",
    color: "#D85A30",
    dimColor: "rgba(216,90,48,0.15)",
    border: "rgba(216,90,48,0.4)",
    desc: "OpenCV findContours on binary mask. Bounding box computed across all lung contours. ROI cropped from masked image and resized to 256×256 using INTER_CUBIC interpolation.",
  },
  {
    id: "06",
    label: "DCSwinTiny",
    sublabel: "CNN + Swin Transformer · ONNX",
    color: "#7F77DD",
    dimColor: "rgba(127,119,221,0.15)",
    border: "rgba(127,119,221,0.4)",
    desc: "Dual-branch model: InceptionV3 CNN extracts local texture features; Swin Transformer captures global context. Features fused via ConvMLP + GAP. Softmax over 3 classes via ONNX runtime.",
  },
  {
    id: "07",
    label: "Final Prediction",
    sublabel: "Threshold aggregation · 3 classes",
    color: "#A32D2D",
    dimColor: "rgba(163,45,45,0.15)",
    border: "rgba(163,45,45,0.4)",
    desc: "Slice-level votes aggregated via threshold rule: Malignant if ≥15% slices, Benign if ≥10%, else Normal. Prioritises clinical safety.",
  },
];

const ICONS: Record<string, JSX.Element> = {
  "01": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <rect x="8" y="4" width="24" height="32" rx="3" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="14" y="4" width="12" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <line x1="14" y1="18" x2="26" y2="18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="14" y1="23" x2="22" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="14" y1="28" x2="24" y2="28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="26" y="28" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <line x1="30" y1="33" x2="36" y2="33" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="30" y1="37" x2="34" y2="37" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  "02": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <rect x="4" y="18" width="40" height="12" rx="4" stroke="currentColor" strokeWidth="1.5"/>
      <line x1="16" y1="18" x2="16" y2="30" stroke="currentColor" strokeWidth="1" opacity="0.4"/>
      <line x1="28" y1="18" x2="28" y2="30" stroke="currentColor" strokeWidth="1" opacity="0.4"/>
      <text x="10" y="27" fontSize="7" fill="currentColor" fontFamily="monospace">−1k</text>
      <text x="20" y="27" fontSize="7" fill="currentColor" fontFamily="monospace">0</text>
      <text x="31" y="27" fontSize="7" fill="currentColor" fontFamily="monospace">+4k</text>
      <path d="M4 10 L12 10 M36 10 L44 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M4 38 L12 38 M36 38 L44 38" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  "03": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <rect x="4" y="8" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.4"/>
      <rect x="4" y="8" width="18" height="18" rx="2" fill="currentColor" opacity="0.1"/>
      <rect x="26" y="8" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <ellipse cx="35" cy="17" rx="5" ry="4" stroke="currentColor" strokeWidth="1.2"/>
      <ellipse cx="35" cy="17" rx="2.5" ry="2" stroke="currentColor" strokeWidth="1"/>
      <path d="M24 17 L26 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" markerEnd="url(#a)"/>
      <text x="6" y="36" fontSize="7" fill="currentColor" fontFamily="monospace">−1000</text>
      <text x="28" y="36" fontSize="7" fill="currentColor" fontFamily="monospace">+400</text>
      <path d="M22 33 L26 33" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  "04": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <rect x="4" y="8" width="18" height="32" rx="3" stroke="currentColor" strokeWidth="1.5" opacity="0.5"/>
      <rect x="8" y="12" width="10" height="4" rx="1" fill="currentColor" opacity="0.3"/>
      <rect x="9" y="18" width="8" height="4" rx="1" fill="currentColor" opacity="0.4"/>
      <rect x="10" y="24" width="6" height="4" rx="1" fill="currentColor" opacity="0.6"/>
      <rect x="9" y="30" width="8" height="4" rx="1" fill="currentColor" opacity="0.4"/>
      <rect x="8" y="36" width="10" height="4" rx="1" fill="currentColor" opacity="0.3"/>
      <rect x="26" y="8" width="18" height="32" rx="3" stroke="currentColor" strokeWidth="1.5"/>
      <ellipse cx="35" cy="24" rx="7" ry="9" fill="currentColor" opacity="0.4"/>
      <ellipse cx="35" cy="24" rx="4" ry="5" fill="currentColor" opacity="0.2"/>
      <path d="M22 24 L26 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  "05": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <rect x="4" y="8" width="40" height="32" rx="3" stroke="currentColor" strokeWidth="1.5" opacity="0.3"/>
      <ellipse cx="24" cy="24" rx="14" ry="11" fill="currentColor" opacity="0.15"/>
      <ellipse cx="24" cy="24" rx="9" ry="7" fill="currentColor" opacity="0.1"/>
      <rect x="10" y="14" width="28" height="20" rx="1" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2"/>
      <line x1="10" y1="14" x2="4" y2="8" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
      <line x1="38" y1="14" x2="44" y2="8" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
      <line x1="10" y1="34" x2="4" y2="40" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
      <line x1="38" y1="34" x2="44" y2="40" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
    </svg>
  ),
  "06": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <rect x="4" y="8" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <text x="13" y="17" fontSize="6" fill="currentColor" textAnchor="middle" fontFamily="monospace">CNN</text>
      <rect x="4" y="28" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      <text x="13" y="37" fontSize="6" fill="currentColor" textAnchor="middle" fontFamily="monospace">Swin</text>
      <rect x="18" y="16" width="14" height="16" rx="3" stroke="currentColor" strokeWidth="1.5"/>
      <text x="25" y="26" fontSize="6" fill="currentColor" textAnchor="middle">fuse</text>
      <rect x="36" y="10" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
      <rect x="36" y="20" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="36" y="30" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1" opacity="0.5"/>
      <line x1="22" y1="14" x2="18" y2="20" stroke="currentColor" strokeWidth="1"/>
      <line x1="22" y1="34" x2="18" y2="32" stroke="currentColor" strokeWidth="1"/>
      <line x1="32" y1="24" x2="36" y2="24" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  ),
  "07": (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none">
      <circle cx="24" cy="22" r="14" stroke="currentColor" strokeWidth="1.5"/>
      <line x1="24" y1="12" x2="24" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="24" cy="27" r="1.5" fill="currentColor"/>
      <line x1="14" y1="38" x2="34" y2="38" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
};

export function PipelineAnimation() {
  const [active, setActive] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const goTo = (i: number) => {
    setActive(i);
    setAnimKey(k => k + 1);
  };

  const next = () => goTo((active + 1) % steps.length);
  const prev = () => goTo((active - 1 + steps.length) % steps.length);

  useEffect(() => {
    if (!hovered) {
      intervalRef.current = setInterval(next, 3500);
    }
    return () => { 
      if (intervalRef.current) clearInterval(intervalRef.current); 
    };
  }, [active, hovered, next]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, next, prev]);

  const step = steps[active];

  return (
    <div className="w-full select-none" ref={containerRef}>

      {/* Step pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {steps.map((s, i) => (
          <button
            key={s.id}
            onClick={() => goTo(i)}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200",
              i === active
                ? "border-2 bg-transparent"
                : "border bg-transparent text-muted-foreground hover:text-foreground border-border"
            )}
            style={i === active ? { borderColor: s.color, color: s.color } : {}}
          >
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ background: i === active ? s.color : "currentColor" }}
            />
            {s.label}
          </button>
        ))}
      </div>

      {/* Main viz card */}
      <div
        className="relative rounded-2xl overflow-hidden border border-border"
        style={{ background: "#08080f", minHeight: "320px" }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Grid bg */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(${step.border} 1px, transparent 1px), linear-gradient(90deg, ${step.border} 1px, transparent 1px)`,
            backgroundSize: "40px 40px",
          }}
        />

        {/* Step number watermark */}
        <div
          className="absolute top-4 right-6 font-mono text-7xl font-bold opacity-5 select-none pointer-events-none"
          style={{ color: step.color, lineHeight: 1 }}
        >
          {step.id}
        </div>

        {/* Content */}
        <div className="relative z-10 p-8 flex flex-col md:flex-row gap-8 items-center min-h-[280px]">

          {/* Icon area */}
          <div
            key={animKey}
            className="flex-shrink-0 flex items-center justify-center w-28 h-28 rounded-2xl border transition-all duration-300"
            style={{
              background: step.dimColor,
              borderColor: step.border,
              color: step.color,
            }}
          >
            <div style={{ width: 56, height: 56 }}>
              {ICONS[step.id]}
            </div>
          </div>

          {/* Text */}
          <div key={animKey + "t"} className="flex-1 transition-all duration-300">
            <div className="text-xs font-mono mb-2" style={{ color: step.color }}>
              Step {step.id} of 07
            </div>
            <h3 className="text-xl font-semibold text-white mb-1">{step.label}</h3>
            <p className="text-sm mb-4" style={{ color: step.color, opacity: 0.7 }}>{step.sublabel}</p>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-lg">{step.desc}</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-800">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${((active + 1) / steps.length) * 100}%`,
              background: step.color,
            }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between mt-4">
        <button
          onClick={prev}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg border border-border hover:border-border/80"
        >
          ← Prev
        </button>

        <div className="flex gap-1.5">
          {steps.map((s, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className="w-2 h-2 rounded-full transition-all duration-200"
              style={{ 
                background: i === active ? step.color : "rgb(39, 39, 42)",
                width: i === active ? "8px" : "6px",
                height: i === active ? "8px" : "6px" 
              }}
            />
          ))}
        </div>

        <button
          onClick={next}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg border border-border hover:border-border/80"
        >
          Next →
        </button>
      </div>
    </div>
  );
}