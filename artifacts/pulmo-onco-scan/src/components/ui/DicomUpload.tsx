// pulmo-onco-scan/src/components/DicomUpload.tsx
import { useState, useRef } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
const POLL_INTERVAL = 3000;

type SliceResult = {
  name: string;
  prediction: "Normal" | "Abnormal";
  confidence: number;
};

type PipelineResult = {
  patient_name: string;
  patient_id: string;
  total: number;
  kept: number;
  discarded_small: number;
  abnormal_slices: number;
  normal_slices: number;
  final_prediction: "Normal" | "Abnormal";
  abnormal_percentage: number;
  slices: SliceResult[];
};

export default function DicomUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "done" | "error">("idle");
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [error, setError] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setStatus("uploading");

    const formData = new FormData();
    formData.append("dicom", file);

    try {
      const res = await fetch(`${API}/predict`, {
        method: "POST",
        body: formData,
      });
      const { jobId } = await res.json();
      setStatus("processing");

      pollRef.current = setInterval(async () => {
        const r = await fetch(`${API}/predict/status/${jobId}`);
        const data = await r.json();

        if (data.status === "done") {
          clearInterval(pollRef.current!);
          setResult(data.result);
          setStatus("done");
        } else if (data.status === "error") {
          clearInterval(pollRef.current!);
          setError(data.error || "Pipeline failed");
          setStatus("error");
        }
      }, POLL_INTERVAL);

    } catch (e) {
      setStatus("error");
      setError("Upload failed");
    }
  };

  const reset = () => {
    setFile(null);
    setStatus("idle");
    setResult(null);
    setError("");
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8 flex flex-col items-center">
      <h1 className="text-4xl font-bold text-cyan-400 mb-2">PulmoOncoScan</h1>
      <p className="text-gray-400 mb-10">AI-Powered Lung Cancer Detection</p>

      {/* Upload Section */}
      {status === "idle" && (
        <div className="w-full max-w-lg">
          <label
            htmlFor="dicom-input"
            className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-cyan-700 rounded-2xl cursor-pointer hover:border-cyan-400 transition-all bg-gray-900"
          >
            <span className="text-4xl mb-3">📁</span>
            <span className="text-cyan-400 font-medium">
              {file ? file.name : "Click to upload DICOM ZIP or folder"}
            </span>
            <span className="text-gray-500 text-sm mt-1">ZIP, DCM, DICOM supported • Max 500MB</span>
            <input
              id="dicom-input"
              type="file"
              accept=".zip,.dcm,.dicom"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          <button
            onClick={handleUpload}
            disabled={!file}
            className="mt-4 w-full py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl font-semibold transition-all"
          >
            Run Pipeline
          </button>
        </div>
      )}

      {/* Processing */}
      {(status === "uploading" || status === "processing") && (
        <div className="w-full max-w-lg bg-gray-900 rounded-2xl p-8 text-center">
          <div className="text-5xl mb-4 animate-pulse">🫁</div>
          <h2 className="text-xl font-semibold text-cyan-400 mb-6">
            {status === "uploading" ? "Uploading..." : "Processing CT Scan..."}
          </h2>
          <div className="flex flex-col gap-3 text-left">
            {[
              "Reading DICOM metadata",
              "HU Conversion + Lung Windowing",
              "Attention U-Net Segmentation",
              "Filtering lung slices (5% threshold)",
              "EfficientNetB0 Classification",
              "Generating report",
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-3 text-gray-400">
                <span className="animate-spin text-cyan-400">⏳</span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {status === "error" && (
        <div className="w-full max-w-lg bg-red-950 border border-red-700 rounded-2xl p-8 text-center">
          <div className="text-4xl mb-3">❌</div>
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={reset} className="px-6 py-2 bg-red-700 hover:bg-red-600 rounded-lg">
            Try Again
          </button>
        </div>
      )}

      {/* Results */}
      {status === "done" && result && (
        <div className="w-full max-w-2xl">

          {/* Patient Info */}
          <div className="bg-gray-900 rounded-2xl p-6 mb-4">
            <h2 className="text-gray-400 text-sm mb-1">Patient</h2>
            <p className="text-xl font-bold">{result.patient_name}</p>
            <p className="text-gray-500 text-sm">ID: {result.patient_id}</p>
          </div>

          {/* Final Prediction */}
          <div className={`rounded-2xl p-8 mb-4 text-center ${
            result.final_prediction === "Abnormal"
              ? "bg-red-950 border border-red-700"
              : "bg-green-950 border border-green-700"
          }`}>
            <div className="text-5xl mb-3">
              {result.final_prediction === "Abnormal" ? "⚠️" : "✅"}
            </div>
            <h2 className={`text-3xl font-bold mb-2 ${
              result.final_prediction === "Abnormal" ? "text-red-400" : "text-green-400"
            }`}>
              {result.final_prediction}
            </h2>
            <p className="text-gray-400">
              {result.abnormal_percentage}% slices flagged as abnormal
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: "Total Slices", value: result.total },
              { label: "Analyzed", value: result.kept, color: "text-cyan-400" },
              { label: "Abnormal", value: result.abnormal_slices, color: "text-red-400" },
              { label: "Discarded", value: result.discarded_small, color: "text-gray-400" },
            ].map((s) => (
              <div key={s.label} className="bg-gray-900 rounded-xl p-4 text-center">
                <div className={`text-2xl font-bold ${s.color || "text-white"}`}>{s.value}</div>
                <div className="text-gray-500 text-xs mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Slice Table */}
          <div className="bg-gray-900 rounded-2xl p-4 mb-4 max-h-64 overflow-y-auto">
            <h3 className="text-gray-400 text-sm mb-3">Slice-level Results</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 border-b border-gray-800">
                  <th className="text-left py-2">Slice</th>
                  <th className="text-left py-2">Prediction</th>
                  <th className="text-left py-2">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {result.slices.map((s, i) => (
                  <tr key={i} className="border-b border-gray-800">
                    <td className="py-2 text-gray-400">{s.name}</td>
                    <td className={`py-2 font-medium ${
                      s.prediction === "Abnormal" ? "text-red-400" : "text-green-400"
                    }`}>
                      {s.prediction}
                    </td>
                    <td className="py-2 text-gray-400">
                      {(s.confidence * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            onClick={reset}
            className="w-full py-3 bg-gray-800 hover:bg-gray-700 rounded-xl font-medium transition-all"
          >
            Scan Another Patient
          </button>
        </div>
      )}
    </div>
  );
}