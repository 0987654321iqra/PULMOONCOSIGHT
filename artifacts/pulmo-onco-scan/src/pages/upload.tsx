// import { useState, useCallback, useRef } from "react";
// import { Layout } from "@/components/layout/layout";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
// import { Progress } from "@/components/ui/progress";
// import { UploadCloud, AlertTriangle, CheckCircle, Activity, Loader2, X } from "lucide-react";
// import { motion, AnimatePresence } from "framer-motion";
// import { toast } from "sonner";
// import { cn } from "@/lib/utils";
// import { SliceViewer } from "./SliceViewer";

// const API = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

// type SliceResult = {
//   name: string;
//   prediction: "Normal" | "Malignant" | "Benign";
//   confidence: number;
// };

// type PipelineResult = {
//   patient_name: string;
//   patient_id: string;
//   total: number;
//   kept: number;
//   discarded_small: number;
//   malignant_slices: number;
//   benign_slices: number;
//   normal_slices: number;
//   final_prediction: "Normal" | "Malignant" | "Benign";
//   abnormal_percentage: number;
//   slices: SliceResult[];
// };

// // ── per-class color tokens ──────────────────────────────────────────────────
// const PRED_STYLES: Record<
//   "Normal" | "Malignant" | "Benign",
//   { bg: string; border: string; text: string; progress: string }
// > = {
//   Normal: {
//     bg: "bg-accent/10",
//     border: "border-accent",
//     text: "text-accent",
//     progress: "bg-accent",
//   },
//   Benign: {
//     bg: "bg-yellow-500/10",
//     border: "border-yellow-500",
//     text: "text-yellow-500",
//     progress: "bg-yellow-500",
//   },
//   Malignant: {
//     bg: "bg-destructive/10",
//     border: "border-destructive",
//     text: "text-destructive",
//     progress: "bg-destructive",
//   },
// };

// function PredictionIcon({ prediction }: { prediction: "Normal" | "Malignant" | "Benign" }) {
//   if (prediction === "Malignant") return <AlertTriangle className="w-10 h-10" />;
//   if (prediction === "Benign") return <Activity className="w-10 h-10" />;
//   return <CheckCircle className="w-10 h-10" />;
// }

// // ───────────────────────────────────────────────────────────────────────────

// export default function UploadPage() {
//   const [file, setFile] = useState<File | null>(null);
//   const [isDragging, setIsDragging] = useState(false);
//   const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "done" | "error">("idle");
//   const [result, setResult] = useState<PipelineResult | null>(null);
//   const [animatedProgress, setAnimatedProgress] = useState(0);
//   const [selectedSlice, setSelectedSlice] = useState<string | null>(null);
//   const [sliceImage, setSliceImage] = useState<string | null>(null);
//   const [jobId, setJobId] = useState<string | null>(null);
//   const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

//   const handleDragOver = useCallback((e: React.DragEvent) => {
//     e.preventDefault();
//     setIsDragging(true);
//   }, []);

//   const handleDragLeave = useCallback((e: React.DragEvent) => {
//     e.preventDefault();
//     setIsDragging(false);
//   }, []);

//   const handleDrop = useCallback((e: React.DragEvent) => {
//     e.preventDefault();
//     setIsDragging(false);
//     if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
//       setFile(e.dataTransfer.files[0]);
//     }
//   }, []);

//   const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     if (e.target.files && e.target.files.length > 0) {
//       setFile(e.target.files[0]);
//     }
//   };

//   const handleSliceClick = async (sliceName: string) => {
//     if (!jobId) return;
//     setSelectedSlice(sliceName);
//     setSliceImage(null);
//     try {
//       const res = await fetch(`${API}/predict/slice/${jobId}/${sliceName}`);
//       const data = await res.json();
//       setSliceImage(`data:image/png;base64,${data.image}`);
//     } catch {
//       toast.error("Could not load slice image.");
//     }
//   };

//   const handleAnalyze = async () => {
//     if (!file) return;
//     setStatus("uploading");
//     setAnimatedProgress(0);

//     const formData = new FormData();
//     formData.append("files", file);

//     try {
//       console.log("Sending to:", `${API}/predict`);  // ← add karo
//       const res = await fetch(`${API}/predict`, {
//         method: "POST",
//         body: formData,
//       });
//       console.log("Response status:", res.status);  // ← add karo
//       const data = await res.json();
//       console.log("Response data:", data);
//       const jobIdToUse = data.jobId ?? data.job_id;
//       setJobId(jobIdToUse);
//       setStatus("processing");

//       pollRef.current = setInterval( () => {
//         const r = await fetch(`${API}/predict/status/${jobIdToUse}`);

//         pollRef.current = setasyncInterval(async () => {
//           const r = await fetch(`${API}/predict/status/${data.jobId}`);
//           const pollData = await r.json();

//           if (pollData.status === "done") {
//            clearInterval(pollRef.current!);
//             setResult(pollData.result);
//             setStatus("done");

//             const target = pollData.result.abnormal_percentage;
//             let current = 0;
//             const interval = setInterval(() => {
//               current += 2;
//               if (current >= target) {
//                 setAnimatedProgress(target);
//                 clearInterval(interval);
//               } else {
//                 setAnimatedProgress(current);
//               }
//             }, 20);

//           } else if (pollData.status === "error") {
//             clearInterval(pollRef.current!);
//             setStatus("error");
//             toast.error("Pipeline failed. Please try again.");
//           }
//         }, 3000);

//       } catch {
//         setStatus("error");
//         toast.error("Upload failed. Please try again.");
//       }
//     };

//     const reset = () => {
//       if (pollRef.current) clearInterval(pollRef.current);
//       setFile(null);
//       setStatus("idle");
//       setResult(null);
//       setAnimatedProgress(0);
//       setSelectedSlice(null);
//       setSliceImage(null);
//       setJobId(null);
//     };

//     const isProcessing = status === "uploading" || status === "processing";

//     // Derive styles for current result (safe fallback to Normal styles)
//     const predStyles =
//       result ? PRED_STYLES[result.final_prediction] ?? PRED_STYLES.Normal : PRED_STYLES.Normal;

//     return (
//       <Layout>
//         <div className="container mx-auto px-4 py-12 max-w-4xl">


//           <div className="grid md:grid-cols-[1fr_300px] gap-8 items-stretch">
//             <div className="space-y-6">

//               {/* Upload Zone */}
//               {status === "idle" && (
//                 <Card
//                   className={cn(
//                     "border-dashed border-2 bg-secondary/20 transition-all duration-200",
//                     isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
//                   )}
//                   onDragOver={handleDragOver}
//                   onDragLeave={handleDragLeave}
//                   onDrop={handleDrop}
//                 >
//                   <CardContent className="flex flex-col items-center justify-center py-24 text-center">
//                     <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-6">
//                       <UploadCloud className="w-8 h-8 text-muted-foreground" />
//                     </div>
//                     <h3 className="text-xl font-medium mb-2">Upload DICOM Data</h3>
//                     <p className="text-sm text-muted-foreground mb-6 max-w-xs">
//                       Upload a ZIP (DICOM folder), individual DICOM files, or PNG/JPG images. Max 500MB.
//                     </p>
//                     <label>
//                       <Button variant="secondary" className="cursor-pointer" asChild>
//                         <span>Browse Files</span>
//                       </Button>
//                       <input
//                         type="file"
//                         className="hidden"
//                         accept=".zip,.dcm,.dicom,.png,.jpg,.jpeg"
//                         onChange={handleFileChange}
//                       />
//                     </label>
//                     {file && (
//                       <p className="mt-4 text-sm text-primary font-medium">
//                         {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)
//                       </p>
//                     )}
//                   </CardContent>
//                 </Card>
//               )}

//               {/* Processing */}
//               {isProcessing && (
//                 <Card className="border-border bg-card">
//                   <CardContent className="flex flex-col items-center justify-center py-16 text-center">
//                     <Activity className="w-12 h-12 text-primary animate-pulse mb-4" />
//                     <p className="text-lg font-medium mb-2">
//                       {status === "uploading" ? "Uploading..." : "Running AI Pipeline..."}
//                     </p>
//                     <div className="flex flex-col gap-2 mt-6 text-left w-full max-w-sm">
//                       {[
//                         "Reading DICOM metadata",
//                         "HU Conversion + Lung Windowing",
//                         "Attention U-Net Segmentation (Batch)",
//                         "Filtering lung slices (5% threshold)",
//                         "DCSwinTiny Classification (Batch)",
//                         "Generating report",
//                       ].map((step, i) => (
//                         <div key={i} className="flex items-center gap-3 text-muted-foreground text-sm">
//                           <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
//                           {step}
//                         </div>
//                       ))}
//                     </div>
//                   </CardContent>
//                 </Card>
//               )}

//               {/* Slice Image Viewer */}
//               {selectedSlice && (
//                 <Card className="border-border bg-card">
//                   <CardHeader className="flex flex-row items-center justify-between">
//                     <CardTitle className="text-sm font-mono">{selectedSlice}</CardTitle>
//                     <Button
//                       variant="ghost"
//                       size="sm"
//                       onClick={() => { setSelectedSlice(null); setSliceImage(null); }}
//                     >
//                       <X className="w-4 h-4" />
//                     </Button>
//                   </CardHeader>
//                   <CardContent className="flex items-center justify-center bg-black rounded-lg min-h-64">
//                     {sliceImage ? (
//                       <img src={sliceImage} alt={selectedSlice} className="max-w-full rounded" />
//                     ) : (
//                       <Loader2 className="w-8 h-8 animate-spin text-primary" />
//                     )}
//                   </CardContent>
//                 </Card>
//               )}

//               {/* Slice Table */}
//               {status === "done" && result && jobId && (
//                 <SliceViewer
//                   slices={result.slices}
//                   jobId={jobId}
//                   finalPrediction={result.final_prediction}
//                 />
//               )}

//             </div>

//             {/* Results Panel */}
//             <div className="sticky top-24 h-full">
//               <Card className="border-border bg-card/50 backdrop-blur">
//                 <CardHeader>
//                   <CardTitle>Results</CardTitle>
//                   <CardDescription>AI Pipeline Classification</CardDescription>
//                 </CardHeader>
//                 <CardContent>
//                   <AnimatePresence mode="wait">

//                     {/* Idle */}
//                     {status === "idle" && (
//                       <motion.div
//                         key="empty"
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         className="text-center py-8 text-muted-foreground"
//                       >
//                         <MicroscopeIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
//                         <p className="text-sm">Awaiting scan analysis...</p>
//                       </motion.div>
//                     )}

//                     {/* Processing */}
//                     {isProcessing && (
//                       <motion.div
//                         key="loading"
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         className="text-center py-8"
//                       >
//                         <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
//                         <p className="text-sm text-muted-foreground">Processing via AI pipeline...</p>
//                       </motion.div>
//                     )}

//                     {/* Done */}
//                     {status === "done" && result && (
//                       <motion.div
//                         key="result"
//                         initial={{ opacity: 0, scale: 0.95 }}
//                         animate={{ opacity: 1, scale: 1 }}
//                         className="space-y-6"
//                       >
//                         {/* Patient info */}
//                         <div className="text-center border-b border-border pb-4">
//                           <p className="text-xs text-muted-foreground mb-1">Patient</p>
//                           <p className="font-bold">{result.patient_name}</p>
//                           <p className="text-xs text-muted-foreground">ID: {result.patient_id}</p>
//                         </div>

//                         {/* Prediction badge */}
//                         <div className="flex flex-col items-center text-center">
//                           <div
//                             className={cn(
//                               "w-20 h-20 rounded-full flex items-center justify-center mb-4 border-4",
//                               predStyles.bg,
//                               predStyles.border,
//                               predStyles.text
//                             )}
//                           >
//                             <PredictionIcon prediction={result.final_prediction} />
//                           </div>

//                           <h3
//                             className={cn(
//                               "text-2xl font-bold font-heading uppercase tracking-widest",
//                               predStyles.text
//                             )}
//                           >
//                             {result.final_prediction}
//                           </h3>

//                           {/* Subtitle hint per class */}
//                           <p className="text-xs text-muted-foreground mt-1">
//                             {result.final_prediction === "Malignant" && "High-risk finding — clinical review recommended"}
//                             {result.final_prediction === "Benign" && "Low-risk finding — routine follow-up advised"}
//                             {result.final_prediction === "Normal" && "No significant abnormality detected"}
//                           </p>
//                         </div>


//                         {/* Stats */}
//                         <div className="pt-4 border-t border-border space-y-3 text-xs text-muted-foreground">
//                           <div className="flex justify-between">
//                             <span>Total Slices:</span>
//                             <span className="text-foreground">{result.total}</span>
//                           </div>
//                           <div className="flex justify-between">
//                             <span>Analyzed:</span>
//                             <span className="text-foreground">{result.kept}</span>
//                           </div>



//                           <div className="flex justify-between">
//                             <span>Model:</span>
//                             <span className="text-foreground">ViT v1.0-DUHS</span>
//                           </div>
//                         </div>

//                         {/* Reset */}
//                         <Button variant="outline" size="sm" className="w-full mt-2" onClick={reset}>
//                           Analyze Another Scan
//                         </Button>
//                       </motion.div>
//                     )}

//                     {/* Error */}
//                     {status === "error" && (
//                       <motion.div
//                         key="error"
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         exit={{ opacity: 0 }}
//                         className="text-center py-8"
//                       >
//                         <AlertTriangle className="w-10 h-10 text-destructive mx-auto mb-4" />
//                         <p className="text-sm text-destructive font-medium mb-4">Pipeline failed</p>
//                         <Button variant="outline" size="sm" onClick={reset}>Try Again</Button>
//                       </motion.div>
//                     )}

//                   </AnimatePresence>
//                 </CardContent>
//               </Card>

//               {status === "idle" && file && (
//                 <Button size="lg" className="w-full h-14 text-lg mt-4" onClick={handleAnalyze}>
//                   <Activity className="w-5 h-5 mr-2" />
//                   Analyze Scan
//                 </Button>
//               )}
//             </div>
//           </div>
//         </div>
//       </Layout>
//     );
//   }

//   function MicroscopeIcon(props: React.SVGProps<SVGSVGElement>) {
//     return (
//       <svg
//         {...props}
//         xmlns="http://www.w3.org/2000/svg"
//         width="24"
//         height="24"
//         viewBox="0 0 24 24"
//         fill="none"
//         stroke="currentColor"
//         strokeWidth="2"
//         strokeLinecap="round"
//         strokeLinejoin="round"
//       >
//         <path d="M6 18h8" />
//         <path d="M3 22h18" />
//         <path d="M14 22a7 7 0 1 0 0-14h-1" />
//         <path d="M9 14h2" />
//         <path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z" />
//         <path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3" />
//       </svg>
//     );
//   }



import { useState, useCallback, useRef } from "react";
import { Layout } from "@/components/layout/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UploadCloud, AlertTriangle, CheckCircle, Activity, Loader2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SliceViewer } from "./SliceViewer";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

type SliceResult = {
  name: string;
  prediction: "Normal" | "Malignant" | "Benign";
  confidence: number;
  image?: string;
};

type PipelineResult = {
  patient_name: string;
  patient_id: string;
  total: number;
  kept: number;
  discarded_small: number;
  final_prediction: "Normal" | "Malignant" | "Benign";
  abnormal_percentage: number;
  slices: SliceResult[];
};

const PRED_STYLES: Record<"Normal" | "Malignant" | "Benign", { bg: string; border: string; text: string; progress: string }> = {
  Normal: { bg: "bg-accent/10", border: "border-accent", text: "text-accent", progress: "bg-accent" },
  Benign: { bg: "bg-yellow-500/10", border: "border-yellow-500", text: "text-yellow-500", progress: "bg-yellow-500" },
  Malignant: { bg: "bg-destructive/10", border: "border-destructive", text: "text-destructive", progress: "bg-destructive" },
};

function PredictionIcon({ prediction }: { prediction: "Normal" | "Malignant" | "Benign" }) {
  if (prediction === "Malignant") return <AlertTriangle className="w-10 h-10" />;
  if (prediction === "Benign") return <Activity className="w-10 h-10" />;
  return <CheckCircle className="w-10 h-10" />;
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "done" | "error">("idle");
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [selectedSlice, setSelectedSlice] = useState<string | null>(null);
  const [sliceImage, setSliceImage] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files?.[0]) setFile(e.dataTransfer.files[0]);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setFile(e.target.files[0]);
  };

  const handleSliceClick = async (sliceName: string) => {
    if (!jobId) return;
    setSelectedSlice(sliceName);
    setSliceImage(null);
    try {
      const res = await fetch(`${API}/predict/slice/${jobId}/${sliceName}`);
      const data = await res.json();
      setSliceImage(`data:image/png;base64,${data.image}`);
    } catch {
      toast.error("Could not load slice image.");
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setStatus("uploading");
    setAnimatedProgress(0);

    const formData = new FormData();
    formData.append("files", file);

    try {
      const res = await fetch(`${API}/predict`, { method: "POST", body: formData });
      const data = await res.json();
      console.log("Response data:", data);
      const jobIdToUse = data.jobId ?? data.job_id;
      setJobId(jobIdToUse);
      setStatus("processing");

      pollRef.current = setInterval(async () => {
        const r = await fetch(`${API}/predict/status/${jobIdToUse}`);
        const pollData = await r.json();

        if (pollData.status === "done") {
          clearInterval(pollRef.current!);
          setResult(pollData.result);
          setStatus("done");
          const target = pollData.result.abnormal_percentage ?? 0;
          let current = 0;
          const interval = setInterval(() => {
            current += 2;
            if (current >= target) { setAnimatedProgress(target); clearInterval(interval); }
            else setAnimatedProgress(current);
          }, 20);
        } else if (pollData.status === "error") {
          clearInterval(pollRef.current!);
          setStatus("error");
          toast.error("Pipeline failed. Please try again.");
        }
      }, 3000);

    } catch {
      setStatus("error");
      toast.error("Upload failed. Please try again.");
    }
  };

  const reset = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setFile(null); setStatus("idle"); setResult(null);
    setAnimatedProgress(0); setSelectedSlice(null); setSliceImage(null); setJobId(null);
  };

  const isProcessing = status === "uploading" || status === "processing";
  const predStyles = result ? PRED_STYLES[result.final_prediction] ?? PRED_STYLES.Normal : PRED_STYLES.Normal;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="grid md:grid-cols-[1fr_300px] gap-8 items-stretch">
          <div className="space-y-6">

            {status === "idle" && (
              <Card
                className={cn("border-dashed border-2 bg-secondary/20 transition-all duration-200",
                  isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50")}
                onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
              >
                <CardContent className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-6">
                    <UploadCloud className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-medium mb-2">Upload Scan</h3>
                  <p className="text-sm text-muted-foreground mb-6 max-w-xs">
                    Upload a ZIP (DICOM folder), individual DICOM files, or PNG/JPG images. Max 500MB.
                  </p>
                  <label>
                    <Button variant="secondary" className="cursor-pointer" asChild><span>Browse Files</span></Button>
                    <input type="file" className="hidden" accept=".zip,.dcm,.dicom,.png,.jpg,.jpeg" onChange={handleFileChange} />
                  </label>
                  {file && <p className="mt-4 text-sm text-primary font-medium">{file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</p>}
                </CardContent>
              </Card>
            )}

            {isProcessing && (
              <Card className="border-border bg-card">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <Activity className="w-12 h-12 text-primary animate-pulse mb-4" />
                  <p className="text-lg font-medium mb-2">{status === "uploading" ? "Uploading..." : "Running AI Pipeline..."}</p>
                  <div className="flex flex-col gap-2 mt-6 text-left w-full max-w-sm">
                    {["Reading metadata", "HU Conversion + Lung Windowing", "Attention U-Net Segmentation", "Filtering lung slices", "DCSwinTiny Classification", "Generating report"].map((step, i) => (
                      <div key={i} className="flex items-center gap-3 text-muted-foreground text-sm">
                        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />{step}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {selectedSlice && (
              <Card className="border-border bg-card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-mono">{selectedSlice}</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => { setSelectedSlice(null); setSliceImage(null); }}>
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="flex items-center justify-center bg-black rounded-lg min-h-64">
                  {sliceImage ? <img src={sliceImage} alt={selectedSlice} className="max-w-full rounded" /> : <Loader2 className="w-8 h-8 animate-spin text-primary" />}
                </CardContent>
              </Card>
            )}

            {status === "done" && result && jobId && result.slices && result.slices.length > 0 && (
              <SliceViewer slices={result.slices} jobId={jobId} finalPrediction={result.final_prediction} />
            )}
          </div>

          <div className="sticky top-24 h-full">
            <Card className="border-border bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle>Results</CardTitle>
                <CardDescription>AI Pipeline Classification</CardDescription>
              </CardHeader>
              <CardContent>
                <AnimatePresence mode="wait">
                  {status === "idle" && (
                    <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-8 text-muted-foreground">
                      <MicroscopeIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      <p className="text-sm">Awaiting scan analysis...</p>
                    </motion.div>
                  )}
                  {isProcessing && (
                    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
                      <p className="text-sm text-muted-foreground">Processing via AI pipeline...</p>
                    </motion.div>
                  )}
                  {status === "done" && result && (
                    <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
                      <div className="text-center border-b border-border pb-4">
                        <p className="text-xs text-muted-foreground mb-1">Patient</p>
                        <p className="font-bold">{result.patient_name}</p>
                        <p className="text-xs text-muted-foreground">ID: {result.patient_id}</p>
                      </div>
                      <div className="flex flex-col items-center text-center">
                        <div className={cn("w-20 h-20 rounded-full flex items-center justify-center mb-4 border-4", predStyles.bg, predStyles.border, predStyles.text)}>
                          <PredictionIcon prediction={result.final_prediction} />
                        </div>
                        <h3 className={cn("text-2xl font-bold font-heading uppercase tracking-widest", predStyles.text)}>{result.final_prediction}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          {result.final_prediction === "Malignant" && "High-risk finding — clinical review recommended"}
                          {result.final_prediction === "Benign" && "Low-risk finding — routine follow-up advised"}
                          {result.final_prediction === "Normal" && "No significant abnormality detected"}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-border space-y-3 text-xs text-muted-foreground">
                        <div className="flex justify-between"><span>Total:</span><span className="text-foreground">{result.total}</span></div>
                        <div className="flex justify-between"><span>Analyzed:</span><span className="text-foreground">{result.kept}</span></div>
                        <div className="flex justify-between"><span>Model:</span><span className="text-foreground">ViT v1.0-DUHS</span></div>
                      </div>
                      <Button variant="outline" size="sm" className="w-full mt-2" onClick={reset}>Analyze Another Scan</Button>
                    </motion.div>
                  )}
                  {status === "error" && (
                    <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-8">
                      <AlertTriangle className="w-10 h-10 text-destructive mx-auto mb-4" />
                      <p className="text-sm text-destructive font-medium mb-4">Pipeline failed</p>
                      <Button variant="outline" size="sm" onClick={reset}>Try Again</Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
            {status === "idle" && file && (
              <Button size="lg" className="w-full h-14 text-lg mt-4" onClick={handleAnalyze}>
                <Activity className="w-5 h-5 mr-2" />Analyze Scan
              </Button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function MicroscopeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 18h8" /><path d="M3 22h18" /><path d="M14 22a7 7 0 1 0 0-14h-1" />
      <path d="M9 14h2" /><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z" />
      <path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3" />
    </svg>
  );
}