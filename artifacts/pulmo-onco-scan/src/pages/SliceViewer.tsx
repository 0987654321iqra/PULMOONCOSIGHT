// // // SliceViewer.tsx
// // // Upload.tsx ke results section mein ye component add karo

// // import { useEffect, useRef, useState, useCallback } from "react";
// // import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
// // import { Badge } from "@/components/ui/badge";
// // import { Button } from "@/components/ui/button";
// // import { Slider } from "@/components/ui/slider";
// // import { AlertTriangle, CheckCircle, Play, Pause, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
// // import { cn } from "@/lib/utils";

// // const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// // type SliceResult = {
// //   name: string;
// //   prediction: "Normal" | "Abnormal";
// //   confidence: number;
// // };

// // type SliceViewerProps = {
// //   slices: SliceResult[];
// //   jobId: string;
// // };

// // export function SliceViewer({ slices, jobId }: SliceViewerProps) {
// //   const [currentIdx, setCurrentIdx] = useState(0);
// //   const [images, setImages] = useState<Record<string, string>>({});
// //   const [loading, setLoading] = useState<Record<string, boolean>>({});
// //   const [isPlaying, setIsPlaying] = useState(false);
// //   const [playSpeed, setPlaySpeed] = useState(400); // ms per slice
// //   const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
// //   const preloadRadius = 5; // aage peeche kitne images preload karein

// //   const currentSlice = slices[currentIdx];

// //   // Image fetch karo
// //   const fetchImage = useCallback(async (sliceName: string) => {
// //     if (images[sliceName] || loading[sliceName]) return;

// //     setLoading(prev => ({ ...prev, [sliceName]: true }));
// //     try {
// //       const res = await fetch(`${API}/predict/slice/${jobId}/${sliceName}`);
// //       const data = await res.json();
// //       setImages(prev => ({ ...prev, [sliceName]: `data:image/png;base64,${data.image}` }));
// //     } catch {
// //       // silently fail
// //     } finally {
// //       setLoading(prev => ({ ...prev, [sliceName]: false }));
// //     }
// //   }, [images, loading, jobId]);

// //   // Current + nearby slices preload karo
// //   useEffect(() => {
// //     const start = Math.max(0, currentIdx - preloadRadius);
// //     const end = Math.min(slices.length - 1, currentIdx + preloadRadius);
// //     for (let i = start; i <= end; i++) {
// //       fetchImage(slices[i].name);
// //     }
// //   }, [currentIdx, slices, fetchImage]);

// //   // Autoplay
// //   useEffect(() => {
// //     if (isPlaying) {
// //       intervalRef.current = setInterval(() => {
// //         setCurrentIdx(prev => {
// //           if (prev >= slices.length - 1) {
// //             setIsPlaying(false);
// //             return prev;
// //           }
// //           return prev + 1;
// //         });
// //       }, playSpeed);
// //     } else {
// //       if (intervalRef.current) clearInterval(intervalRef.current);
// //     }
// //     return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
// //   }, [isPlaying, playSpeed, slices.length]);

// //   // Keyboard navigation
// //   useEffect(() => {
// //     const handler = (e: KeyboardEvent) => {
// //       if (e.key === "ArrowRight") setCurrentIdx(p => Math.min(p + 1, slices.length - 1));
// //       if (e.key === "ArrowLeft") setCurrentIdx(p => Math.max(p - 1, 0));
// //       if (e.key === " ") { e.preventDefault(); setIsPlaying(p => !p); }
// //     };
// //     window.addEventListener("keydown", handler);
// //     return () => window.removeEventListener("keydown", handler);
// //   }, [slices.length]);

// //   const isAbnormal = currentSlice?.prediction === "Abnormal";
// //   const currentImage = images[currentSlice?.name];
// //   const isLoadingCurrent = loading[currentSlice?.name];

// //   return (
// //     <Card className="border-border bg-card">
// //       <CardHeader>
// //         <div className="flex items-center justify-between">
// //           <div>
// //             <CardTitle>CT Slice Viewer</CardTitle>
// //             <CardDescription>
// //               {slices.length} slices · Pipeline enhanced · Arrow keys to navigate · Space to play
// //             </CardDescription>
// //           </div>
// //           <Badge
// //             variant="outline"
// //             className={cn(
// //               isAbnormal
// //                 ? "bg-destructive/10 text-destructive border-destructive/30"
// //                 : "bg-accent/10 text-accent border-accent/30"
// //             )}
// //           >
// //             {isAbnormal
// //               ? <AlertTriangle className="w-3 h-3 mr-1" />
// //               : <CheckCircle className="w-3 h-3 mr-1" />
// //             }
// //             {currentSlice?.prediction}
// //           </Badge>
// //         </div>
// //       </CardHeader>

// //       <CardContent className="space-y-4">
// //         {/* Main image viewer */}
// //         <div className="relative bg-black rounded-xl overflow-hidden aspect-square max-w-sm mx-auto border border-border">
// //           {isLoadingCurrent ? (
// //             <div className="absolute inset-0 flex items-center justify-center">
// //               <Loader2 className="w-8 h-8 animate-spin text-primary" />
// //             </div>
// //           ) : currentImage ? (
// //             <img
// //               src={currentImage}
// //               alt={currentSlice?.name}
// //               className="w-full h-full object-contain"
// //             />
// //           ) : (
// //             <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
// //               Loading...
// //             </div>
// //           )}

// //           {/* Slice name overlay */}
// //           <div className="absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur-sm px-3 py-2 flex justify-between items-center">
// //             <span className="font-mono text-xs text-white/80">{currentSlice?.name}</span>
// //             <span className={cn(
// //               "text-xs font-bold",
// //               isAbnormal ? "text-red-400" : "text-green-400"
// //             )}>
// //               {(currentSlice?.confidence * 100).toFixed(1)}%
// //             </span>
// //           </div>

// //           {/* Slice counter */}
// //           <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded px-2 py-0.5 text-xs text-white/70 font-mono">
// //             {currentIdx + 1} / {slices.length}
// //           </div>
// //         </div>

// //         {/* Filmstrip thumbnails */}
// //         <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
// //           {slices.map((s, i) => (
// //             <button
// //               key={s.name}
// //               onClick={() => { setCurrentIdx(i); setIsPlaying(false); }}
// //               className={cn(
// //                 "shrink-0 w-12 h-12 rounded border-2 overflow-hidden bg-black transition-all",
// //                 i === currentIdx
// //                   ? "border-primary scale-110"
// //                   : s.prediction === "Abnormal"
// //                   ? "border-destructive/40 opacity-70 hover:opacity-100"
// //                   : "border-border opacity-50 hover:opacity-80"
// //               )}
// //             >
// //               {images[s.name] ? (
// //                 <img src={images[s.name]} alt={s.name} className="w-full h-full object-cover" />
// //               ) : (
// //                 <div className={cn(
// //                   "w-full h-full",
// //                   s.prediction === "Abnormal" ? "bg-destructive/20" : "bg-secondary/30"
// //                 )} />
// //               )}
// //             </button>
// //           ))}
// //         </div>

// //         {/* Controls */}
// //         <div className="flex items-center gap-3">
// //           <Button
// //             variant="outline"
// //             size="icon"
// //             onClick={() => { setCurrentIdx(p => Math.max(p - 1, 0)); setIsPlaying(false); }}
// //             disabled={currentIdx === 0}
// //           >
// //             <ChevronLeft className="w-4 h-4" />
// //           </Button>

// //           <Button
// //             variant={isPlaying ? "destructive" : "default"}
// //             size="icon"
// //             onClick={() => setIsPlaying(p => !p)}
// //           >
// //             {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
// //           </Button>

// //           <Button
// //             variant="outline"
// //             size="icon"
// //             onClick={() => { setCurrentIdx(p => Math.min(p + 1, slices.length - 1)); setIsPlaying(false); }}
// //             disabled={currentIdx === slices.length - 1}
// //           >
// //             <ChevronRight className="w-4 h-4" />
// //           </Button>

// //           {/* Slider for scrubbing */}
// //           <div className="flex-1">
// //             <Slider
// //               min={0}
// //               max={slices.length - 1}
// //               value={[currentIdx]}
// //               onValueChange={([v]) => { setCurrentIdx(v); setIsPlaying(false); }}
// //               className="w-full"
// //             />
// //           </div>

// //           {/* Speed control */}
// //           <div className="flex items-center gap-1 text-xs text-muted-foreground">
// //             <span>Speed</span>
// //             <select
// //               className="bg-secondary border border-border rounded px-1 py-0.5 text-xs"
// //               value={playSpeed}
// //               onChange={e => setPlaySpeed(Number(e.target.value))}
// //             >
// //               <option value={800}>0.5x</option>
// //               <option value={400}>1x</option>
// //               <option value={200}>2x</option>
// //               <option value={100}>4x</option>
// //             </select>
// //           </div>
// //         </div>

// //         {/* Prediction bar */}
// //         <div className="grid grid-cols-2 gap-2 text-xs">
// //           <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-2 text-center">
// //             <p className="text-destructive font-bold text-lg">
// //               {slices.filter(s => s.prediction === "Abnormal").length}
// //             </p>
// //             <p className="text-muted-foreground">Abnormal Slices</p>
// //           </div>
// //           <div className="bg-accent/10 border border-accent/20 rounded-lg p-2 text-center">
// //             <p className="text-accent font-bold text-lg">
// //               {slices.filter(s => s.prediction === "Normal").length}
// //             </p>
// //             <p className="text-muted-foreground">Normal Slices</p>
// //           </div>
// //         </div>
// //       </CardContent>
// //     </Card>
// //   );
// // }


// // SliceViewer.tsx
// import { useEffect, useRef, useState, useCallback } from "react";
// import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import { Slider } from "@/components/ui/slider";
// import { AlertTriangle, CheckCircle, Play, Pause, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
// import { cn } from "@/lib/utils";

// const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

// type SliceResult = {
//   name: string;
//   prediction: "Normal" | "Abnormal";
//   confidence: number;
// };

// type SliceViewerProps = {
//   slices: SliceResult[];
//   jobId: string;
// };

// export function SliceViewer({ slices, jobId }: SliceViewerProps) {
//   const [currentIdx, setCurrentIdx] = useState(0);
//   const [images, setImages] = useState<Record<string, string>>({});
//   const [loading, setLoading] = useState<Record<string, boolean>>({});
//   const [isPlaying, setIsPlaying] = useState(false);
//   const [playSpeed, setPlaySpeed] = useState(400);
//   const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

//   const currentSlice = slices[currentIdx];
//   const isAbnormal = currentSlice?.prediction === "Abnormal";

//   const fetchImage = useCallback(async (sliceName: string) => {
//     if (images[sliceName] || loading[sliceName]) return;
//     setLoading(prev => ({ ...prev, [sliceName]: true }));
//     try {
//       const res = await fetch(`${API}/predict/slice/${jobId}/${sliceName}`);
//       const data = await res.json();
//       setImages(prev => ({ ...prev, [sliceName]: `data:image/png;base64,${data.image}` }));
//     } catch {
//       // silent fail
//     } finally {
//       setLoading(prev => ({ ...prev, [sliceName]: false }));
//     }
//   }, [images, loading, jobId]);

//   // Preload nearby
//   useEffect(() => {
//     const start = Math.max(0, currentIdx - 5);
//     const end = Math.min(slices.length - 1, currentIdx + 5);
//     for (let i = start; i <= end; i++) fetchImage(slices[i].name);
//   }, [currentIdx, slices, fetchImage]);

//   // Autoplay
//   useEffect(() => {
//     if (isPlaying) {
//       intervalRef.current = setInterval(() => {
//         setCurrentIdx(prev => {
//           if (prev >= slices.length - 1) { setIsPlaying(false); return prev; }
//           return prev + 1;
//         });
//       }, playSpeed);
//     } else {
//       if (intervalRef.current) clearInterval(intervalRef.current);
//     }
//     return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
//   }, [isPlaying, playSpeed, slices.length]);

//   // Keyboard
//   useEffect(() => {
//     const handler = (e: KeyboardEvent) => {
//       if (e.key === "ArrowRight") setCurrentIdx(p => Math.min(p + 1, slices.length - 1));
//       if (e.key === "ArrowLeft") setCurrentIdx(p => Math.max(p - 1, 0));
//       if (e.key === " ") { e.preventDefault(); setIsPlaying(p => !p); }
//     };
//     window.addEventListener("keydown", handler);
//     return () => window.removeEventListener("keydown", handler);
//   }, [slices.length]);

//   return (
//     <Card className="border-border bg-card w-full max-w-xl">
//       <CardHeader className="pb-3">
//         <div className="flex items-center justify-between flex-wrap gap-2">
//           <div>
//             <CardTitle className="text-base">CT Slice Viewer</CardTitle>
//             <CardDescription className="text-xs">
//               {slices.length} slices · Space to play · Arrow keys to navigate
//             </CardDescription>
//           </div>
//           <Badge variant="outline" className={cn(
//             "text-xs",
//             isAbnormal
//               ? "bg-destructive/10 text-destructive border-destructive/30"
//               : "bg-accent/10 text-accent border-accent/30"
//           )}>
//             {isAbnormal ? <AlertTriangle className="w-3 h-3 mr-1" /> : <CheckCircle className="w-3 h-3 mr-1" />}
//             {currentSlice?.prediction} · {(currentSlice?.confidence * 100).toFixed(1)}%
//           </Badge>
//         </div>
//       </CardHeader>

//       <CardContent className="space-y-3 px-4 pb-4">

//         {/* Main Image — fixed height, no overflow */}
//         <div className="relative w-full bg-black rounded-lg overflow-hidden flex items-center justify-center" style={{ height: "clamp(280px, 45vh, 480px)" }}>
//           {loading[currentSlice?.name] && !images[currentSlice?.name] ? (
//             <div className="absolute inset-0 flex items-center justify-center">
//               <Loader2 className="w-8 h-8 animate-spin text-primary" />
//             </div>
//           ) : images[currentSlice?.name] ? (
//             <img
//               src={images[currentSlice.name]}
//               alt={currentSlice.name}
//               className="w-full h-full object-contain object-center"
//             />
//           ) : (
//             <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-xs">
//               Loading slice...
//             </div>
//           )}

//           {/* Bottom overlay */}
//           <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2 flex justify-between items-center">
//             <span className="font-mono text-xs text-white/70 truncate max-w-[65%]">{currentSlice?.name}</span>
//             <span className={cn("text-xs font-bold", isAbnormal ? "text-red-400" : "text-green-400")}>
//               {isAbnormal ? "ABNORMAL" : "NORMAL"}
//             </span>
//           </div>

//           {/* Counter */}
//           <div className="absolute top-2 right-2 bg-black/60 rounded px-2 py-0.5 text-xs text-white/60 font-mono">
//             {currentIdx + 1}/{slices.length}
//           </div>
//         </div>

//         {/* Filmstrip */}
//         <div className="flex gap-1 overflow-x-auto pb-1" style={{ scrollbarWidth: "thin" }}>
//           {slices.map((s, i) => (
//             <button
//               key={s.name}
//               onClick={() => { setCurrentIdx(i); setIsPlaying(false); }}
//               className={cn(
//                 "shrink-0 w-10 h-10 rounded border overflow-hidden bg-black transition-all",
//                 i === currentIdx
//                   ? "border-primary ring-1 ring-primary"
//                   : s.prediction === "Abnormal"
//                   ? "border-destructive/40 opacity-60 hover:opacity-100"
//                   : "border-border/40 opacity-40 hover:opacity-80"
//               )}
//             >
//               {images[s.name] ? (
//                 <img src={images[s.name]} alt={s.name} className="w-full h-full object-cover" />
//               ) : (
//                 <div className={cn("w-full h-full", s.prediction === "Abnormal" ? "bg-destructive/20" : "bg-secondary/20")} />
//               )}
//             </button>
//           ))}
//         </div>

//         {/* Scrub slider */}
//         <Slider
//           min={0}
//           max={slices.length - 1}
//           value={[currentIdx]}
//           onValueChange={([v]) => { setCurrentIdx(v); setIsPlaying(false); }}
//         />

//         {/* Controls row */}
//         <div className="flex items-center gap-2 flex-wrap">
//           <Button variant="outline" size="icon" className="h-8 w-8"
//             onClick={() => { setCurrentIdx(p => Math.max(p - 1, 0)); setIsPlaying(false); }}
//             disabled={currentIdx === 0}>
//             <ChevronLeft className="w-4 h-4" />
//           </Button>

//           <Button size="icon" className="h-8 w-8"
//             variant={isPlaying ? "destructive" : "default"}
//             onClick={() => setIsPlaying(p => !p)}>
//             {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
//           </Button>

//           <Button variant="outline" size="icon" className="h-8 w-8"
//             onClick={() => { setCurrentIdx(p => Math.min(p + 1, slices.length - 1)); setIsPlaying(false); }}
//             disabled={currentIdx === slices.length - 1}>
//             <ChevronRight className="w-4 h-4" />
//           </Button>

//           <span className="text-xs text-muted-foreground">Speed</span>
//           <select
//             className="bg-secondary border border-border rounded px-1.5 py-0.5 text-xs text-foreground"
//             value={playSpeed}
//             onChange={e => setPlaySpeed(Number(e.target.value))}>
//             <option value={800}>0.5x</option>
//             <option value={400}>1x</option>
//             <option value={200}>2x</option>
//             <option value={100}>4x</option>
//           </select>

//           <span className="ml-auto text-xs text-muted-foreground font-mono">
//             {currentIdx + 1} / {slices.length}
//           </span>
//         </div>

//         {/* Stats */}
//         <div className="grid grid-cols-2 gap-2">
//           <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-2 text-center">
//             <p className="text-destructive font-bold text-xl">{slices.filter(s => s.prediction === "Abnormal").length}</p>
//             <p className="text-muted-foreground text-xs">Abnormal Slices</p>
//           </div>
//           <div className="bg-accent/10 border border-accent/20 rounded-lg p-2 text-center">
//             <p className="text-accent font-bold text-xl">{slices.filter(s => s.prediction === "Normal").length}</p>
//             <p className="text-muted-foreground text-xs">Normal Slices</p>
//           </div>
//         </div>

//       </CardContent>
//     </Card>
//   );
// }


import { useEffect, useRef, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AlertTriangle, CheckCircle, Activity, Play, Pause, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

type SliceResult = {
  name: string;
  prediction: "Normal" | "Malignant" | "Benign";
  confidence: number;
  image?: string;
};

type SliceViewerProps = {
  slices: SliceResult[];
  jobId: string;
  finalPrediction: "Normal" | "Malignant" | "Benign";
};

const SLICE_STYLES: Record<"Normal" | "Malignant" | "Benign", {
  badge: string;
  text: string;
  filmstrip: string;
  statBg: string;
  statBorder: string;
  label: string;
  overlayText: string;
}> = {
  Normal: {
    badge: "bg-accent/10 text-accent border-accent/30",
    text: "text-accent",
    filmstrip: "border-border/40 opacity-40 hover:opacity-80",
    statBg: "bg-accent/10",
    statBorder: "border-accent/20",
    label: "text-accent",
    overlayText: "text-green-400",
  },
  Benign: {
    badge: "bg-yellow-500/10 text-yellow-500 border-yellow-500/30",
    text: "text-yellow-500",
    filmstrip: "border-yellow-500/40 opacity-60 hover:opacity-100",
    statBg: "bg-yellow-500/10",
    statBorder: "border-yellow-500/20",
    label: "text-yellow-500",
    overlayText: "text-yellow-400",
  },
  Malignant: {
    badge: "bg-destructive/10 text-destructive border-destructive/30",
    text: "text-destructive",
    filmstrip: "border-destructive/40 opacity-60 hover:opacity-100",
    statBg: "bg-destructive/10",
    statBorder: "border-destructive/20",
    label: "text-destructive",
    overlayText: "text-red-400",
  },
};

function SliceIcon({ prediction }: { prediction: "Normal" | "Malignant" | "Benign" }) {
  if (prediction === "Malignant") return <AlertTriangle className="w-3 h-3 mr-1" />;
  if (prediction === "Benign") return <Activity className="w-3 h-3 mr-1" />;
  return <CheckCircle className="w-3 h-3 mr-1" />;
}

export function SliceViewer({ slices, jobId, finalPrediction }: SliceViewerProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [images, setImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(400);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentSlice = slices[currentIdx];
  const currentStyles = SLICE_STYLES[currentSlice?.prediction] ?? SLICE_STYLES.Normal;

  const fetchImage = useCallback(async (sliceName: string) => {
    if (images[sliceName] || loading[sliceName]) return;

    const slice = slices.find(s => s.name === sliceName);
    if ((slice as any).image) {
      setImages(prev => ({ ...prev, [sliceName]: `data:image/png;base64,${(slice as any).image}` }));
      return;
    }

    setLoading(prev => ({ ...prev, [sliceName]: true }));
    try {
      const res = await fetch(`${API}/predict/slice/${jobId}/${sliceName}`);
      const data = await res.json();
      setImages(prev => ({ ...prev, [sliceName]: `data:image/png;base64,${data.image}` }));
    } catch {
    } finally {
      setLoading(prev => ({ ...prev, [sliceName]: false }));
    }
  }, [images, loading, jobId, slices]);

  // Preload nearby
  useEffect(() => {
    const start = Math.max(0, currentIdx - 5);
    const end = Math.min(slices.length - 1, currentIdx + 5);
    for (let i = start; i <= end; i++) fetchImage(slices[i].name);
  }, [currentIdx, slices, fetchImage]);

  // Autoplay
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentIdx(prev => {
          if (prev >= slices.length - 1) { setIsPlaying(false); return prev; }
          return prev + 1;
        });
      }, playSpeed);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, playSpeed, slices.length]);

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setCurrentIdx(p => Math.min(p + 1, slices.length - 1));
      if (e.key === "ArrowLeft") setCurrentIdx(p => Math.max(p - 1, 0));
      if (e.key === " ") { e.preventDefault(); setIsPlaying(p => !p); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [slices.length]);

  return (
    <Card className="border-border bg-card w-full max-w-xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <CardTitle className="text-base">CT Slice Viewer</CardTitle>
            <CardDescription className="text-xs">
              {slices.length} slices · Space to play · Arrow keys to navigate
            </CardDescription>
          </div>
          <Badge variant="outline" className={cn("text-xs", currentStyles.badge)}>
            <SliceIcon prediction={currentSlice?.prediction} />
            {currentSlice?.prediction} · {(currentSlice?.confidence * 100).toFixed(1)}%
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 px-3 pb-3">

        {/* Main Image */}
        <div className="relative w-full bg-black rounded-lg overflow-hidden flex items-center justify-center" style={{ height: "clamp(200px, 30vh, 320px)" }}>
          {loading[currentSlice?.name] && !images[currentSlice?.name] ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : images[currentSlice?.name] ? (
            <img
              src={images[currentSlice.name]}
              alt={currentSlice.name}
              className="w-full h-full object-contain object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-xs">
              Loading slice...
            </div>
          )}

          {/* Bottom overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2 flex justify-between items-center">
            <span className="font-mono text-xs text-white/70 truncate max-w-[65%]">{currentSlice?.name}</span>
            <span className={cn("text-xs font-bold uppercase", currentStyles.overlayText)}>
              {currentSlice?.prediction}
            </span>
          </div>

          {/* Counter */}
          <div className="absolute top-2 right-2 bg-black/60 rounded px-2 py-0.5 text-xs text-white/60 font-mono">
            {currentIdx + 1}/{slices.length}
          </div>
        </div>

        {/* Filmstrip */}
        <div className="flex gap-1 overflow-x-auto pb-1" style={{ scrollbarWidth: "thin" }}>
          {slices.map((s, i) => (
            <button
              key={s.name}
              onClick={() => { setCurrentIdx(i); setIsPlaying(false); }}
              className={cn(
                "shrink-0 w-8 h-8 rounded border overflow-hidden bg-black transition-all",
                i === currentIdx
                  ? "border-primary ring-1 ring-primary"
                  : SLICE_STYLES[s.prediction]?.filmstrip ?? "border-border/40 opacity-40 hover:opacity-80"
              )}
            >
              {images[s.name] ? (
                <img src={images[s.name]} alt={s.name} className="w-full h-full object-cover" />
              ) : (
                <div className={cn("w-full h-full", SLICE_STYLES[s.prediction]?.statBg ?? "bg-secondary/20")} />
              )}
            </button>
          ))}
        </div>

        {/* Scrub slider */}
        <Slider
          min={0}
          max={slices.length - 1}
          value={[currentIdx]}
          onValueChange={([v]) => { setCurrentIdx(v); setIsPlaying(false); }}
        />

        {/* Controls row */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="icon" className="h-8 w-8"
            onClick={() => { setCurrentIdx(p => Math.max(p - 1, 0)); setIsPlaying(false); }}
            disabled={currentIdx === 0}>
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Button size="icon" className="h-8 w-8"
            variant={isPlaying ? "destructive" : "default"}
            onClick={() => setIsPlaying(p => !p)}>
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>

          <Button variant="outline" size="icon" className="h-8 w-8"
            onClick={() => { setCurrentIdx(p => Math.min(p + 1, slices.length - 1)); setIsPlaying(false); }}
            disabled={currentIdx === slices.length - 1}>
            <ChevronRight className="w-4 h-4" />
          </Button>

          <span className="text-xs text-muted-foreground">Speed</span>
          <select
            className="bg-secondary border border-border rounded px-1.5 py-0.5 text-xs text-foreground"
            value={playSpeed}
            onChange={e => setPlaySpeed(Number(e.target.value))}>
            <option value={800}>0.5x</option>
            <option value={400}>1x</option>
            <option value={200}>2x</option>
            <option value={100}>4x</option>
          </select>

          <span className="ml-auto text-xs text-muted-foreground font-mono">
            {currentIdx + 1} / {slices.length}
          </span>
        </div>

        {/* Stats — 3 classes */}
        {/* Stats — Threshold-based Aggregation */}
        {(() => {
          const total = slices.length;
          const counts = {
            Malignant: slices.filter(s => s.prediction === "Malignant").length,
            Benign: slices.filter(s => s.prediction === "Benign").length,
            Normal: slices.filter(s => s.prediction === "Normal").length,
          };

          const MALIGNANT_THRESHOLD = 0.15;
          const BENIGN_THRESHOLD = 0.10;

          const dominant: "Malignant" | "Benign" | "Normal" =
            (counts.Malignant / total) >= MALIGNANT_THRESHOLD ? "Malignant" :
              (counts.Benign / total) >= BENIGN_THRESHOLD ? "Benign" : "Normal";

          const styles = {
            Malignant: { bg: "bg-destructive/10", border: "border-destructive", text: "text-destructive" },
            Benign: { bg: "bg-yellow-500/10", border: "border-yellow-500", text: "text-yellow-500" },
            Normal: { bg: "bg-accent/10", border: "border-accent", text: "text-accent" },
          };
          const s = styles[dominant];

          return (
            <div className={cn("rounded-lg p-2 text-center border-2", s.bg, s.border)}>
              <p className={cn("font-bold text-3xl", s.text)}>{counts[dominant]}</p>
              <p className={cn("text-sm font-medium mt-1", s.text)}>{dominant} Slices</p>
              <p className="text-xs text-muted-foreground mt-1">
                {((counts[dominant] / total) * 100).toFixed(1)}% of {total} slices
              </p>
            </div>
          );
        })()}



      </CardContent>
    </Card>
  );
}
