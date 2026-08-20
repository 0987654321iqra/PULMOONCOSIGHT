import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import axios from "axios";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { db, scansTable } from "@workspace/db";
import { type AuthRequest } from "../lib/auth";
import AdmZip from "adm-zip";

const router: IRouter = Router();

const jobs: Record<string, {
  status: string;
  result?: any;
  error?: string;
  dcmPaths?: any;
  uploadedFiles?: string[];
}> = {};

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const outputBaseDir = path.join(process.cwd(), "outputs");
if (!fs.existsSync(outputBaseDir)) fs.mkdirSync(outputBaseDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = /\.(dcm|dicom|zip|png|jpg|jpeg)$/i;
    if (file.originalname.match(allowedExtensions)) cb(null, true);
    else cb(new Error("Only DCM, DICOM, ZIP, PNG, JPG, JPEG files are allowed"));
  },
  limits: { fileSize: 500 * 1024 * 1024 },
});

const extractZip = async (zipPath: string, extractTo: string): Promise<string[]> => {
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(extractTo, true);

  const getAllDcmFiles = (dir: string): string[] => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...getAllDcmFiles(fullPath));
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.dcm' || ext === '.dicom' || ext === '') {
          files.push(fullPath);
        }
      }
    }
    return files;
  };

  const dcmFiles = getAllDcmFiles(extractTo);
  console.log("DCM files found in ZIP:", dcmFiles.length);
  return dcmFiles;
};

const groupFiles = (files: Express.Multer.File[]): {
  dicomFiles: string[];
  imageFiles: string[];
  zipFiles: string[];
} => {
  const result = { dicomFiles: [] as string[], imageFiles: [] as string[], zipFiles: [] as string[] };
  for (const file of files) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.dcm' || ext === '.dicom') result.dicomFiles.push(file.path);
    else if (ext === '.zip') result.zipFiles.push(file.path);
    else if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') result.imageFiles.push(file.path);
  }
  return result;
};

router.post("/predict", upload.array("files", 10), async (req: AuthRequest, res): Promise<void> => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ error: "No files provided." });
      return;
    }

    const jobId = uuidv4();
    const jobDir = path.join(outputBaseDir, jobId);
    const extractedDir = path.join(jobDir, "extracted");
    if (!fs.existsSync(jobDir)) fs.mkdirSync(jobDir, { recursive: true });
    if (!fs.existsSync(extractedDir)) fs.mkdirSync(extractedDir, { recursive: true });

    const { dicomFiles, imageFiles, zipFiles } = groupFiles(files);
    let allDicomPaths: string[] = [...dicomFiles];

    console.log("=== FILE DEBUG ===");
    console.log("Files received:", files.map(f => ({ name: f.originalname, ext: path.extname(f.originalname) })));
    console.log("DICOM:", dicomFiles.length, "Images:", imageFiles.length, "ZIP:", zipFiles.length);

    for (const zipPath of zipFiles) {
      try {
        const extracted = await extractZip(zipPath, extractedDir);
        console.log("Extracted DCM count:", extracted.length);
        allDicomPaths.push(...extracted);
      } catch (e) {
        console.error("ZIP extract error:", e);
      }
    }

    console.log("Total allDicomPaths:", allDicomPaths.length);

    const hasDicomFiles = allDicomPaths.length > 0;
    const hasImageFiles = imageFiles.length > 0;

    if (!hasDicomFiles && !hasImageFiles) {
      res.status(400).json({ error: "No valid DICOM or image files found in upload." });
      return;
    }

    jobs[jobId] = { status: "processing", uploadedFiles: files.map(f => f.originalname), dcmPaths: {} };
    res.json({ jobId, fileCount: files.length, hasDicom: hasDicomFiles, hasImages: hasImageFiles });

    (async () => {
      try {
        let pipelineResult;

        if (hasDicomFiles) {
          // jobs[jobId].dcmPaths = allDicomPaths;
          const dcmPathsMap: Record<string, string> = {};
          for (const p of allDicomPaths) {
            const sliceName = path.basename(p, path.extname(p));
            dcmPathsMap[sliceName] = p;}
          jobs[jobId].dcmPaths = dcmPathsMap;
          const inputDir = path.dirname(allDicomPaths[0]);
          const response = await axios.post("http://127.0.0.1:5000/process", {
            input_path: inputDir.replace(/\\/g, "/"),
            output_dir: jobDir.replace(/\\/g, "/"),
            file_type: "dicom_series"
          }, { timeout: 300000 });
          pipelineResult = response.data;
        } else if (hasImageFiles) {
          const results = [];
          for (const imagePath of imageFiles) {
            const response = await axios.post("http://127.0.0.1:5000/process-image", {
              input_path: imagePath.replace(/\\/g, "/"),
              output_dir: jobDir.replace(/\\/g, "/"),
            }, { timeout: 120000 });
            results.push(response.data);
          }
          pipelineResult = results.length === 1 ? results[0] : {
            patient_name: "Unknown", patient_id: "N/A",
            final_prediction: results.some(r => r.final_prediction === "Malignant") ? "Malignant" :
              results.some(r => r.final_prediction === "Benign") ? "Benign" : "Normal",
            slices: results.flatMap(r => r.slices),
            kept: results.reduce((a, r) => a + r.kept, 0),
            total: results.length, discarded_small: 0
          };
          const dcmPathsMap: Record<string, string> = {};
          for (const r of results) {
            for (const slice of r.slices) dcmPathsMap[slice.name] = slice.image;
          }
          jobs[jobId].dcmPaths = dcmPathsMap;
        }

        await db.insert(scansTable).values({
          userId: req.user?.userId ?? null,
          imagePath: null,
          prediction: pipelineResult.final_prediction,
          confidence: (pipelineResult.abnormal_percentage || 0) / 100,
        }).catch(e => console.error("DB insert failed:", e));

        jobs[jobId] = {
          status: "done",
          result: pipelineResult,
          dcmPaths: jobs[jobId].dcmPaths,
          uploadedFiles: jobs[jobId].uploadedFiles
        };

      } catch (error: any) {
        console.error("AI SERVER ERROR:", error.response?.data || error.message);
        jobs[jobId] = { status: "error", error: error.response?.data?.detail || "AI Processing failed" };
      }
    })();

  } catch (e) {
    console.error("SERVER ROUTE ERROR:", e);
    res.status(500).json({ error: String(e) });
  }
});

router.get("/predict/status/:jobId", (req, res) => {
  const job = jobs[req.params.jobId];
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(job);
});

router.get("/predict/result/:jobId", (req, res) => {
  const job = jobs[req.params.jobId];
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  if (job.status === "done") res.json({ status: "done", result: job.result });
  else if (job.status === "error") res.json({ status: "error", error: job.error });
  else res.json({ status: "processing" });
});

router.get("/predict/slice/:jobId/:sliceName", async (req, res) => {
  const { jobId, sliceName } = req.params;
  const job = jobs[jobId];
  if (!job || !job.dcmPaths || !job.dcmPaths[sliceName]) {
    return res.status(404).json({ error: "Slice image data not found" });
  }
  const pathOrBase64 = job.dcmPaths[sliceName];
  if (!pathOrBase64.includes("/") && !pathOrBase64.includes("\\")) {
    return res.json({ image: pathOrBase64 });
  }
  try {
    const response = await axios.get(`http://127.0.0.1:5000/render-slice`, {
      params: { dcm_path: pathOrBase64 }
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: "Failed to render slice" });
  }
});

export default router;