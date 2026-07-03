import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  HeartPulse,
  Loader2,
  Salad,
  Sparkles,
  Stethoscope,
  Upload,
  X,
} from "lucide-react";
import { analyzeReport, type ReportAnalysis } from "@/lib/analyze-report.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VitalRead — AI Health Report Analyser" },
      {
        name: "description",
        content:
          "Upload a blood test or lab report and instantly get a plain-English breakdown of what each value means, possible causes, and doctor-style next steps.",
      },
      { property: "og:title", content: "VitalRead — AI Health Report Analyser" },
      {
        property: "og:description",
        content:
          "Understand your blood test in seconds. Findings, possible causes, and doctor suggestions from your lab report.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MAX_MB = 15;

function Index() {
  const analyze = useServerFn(analyzeReport);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReportAnalysis | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  const handleFile = (f: File | null) => {
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) {
      toast.error(`File is too large. Max ${MAX_MB}MB.`);
      return;
    }
    const ok =
      f.type === "application/pdf" ||
      f.type.startsWith("image/");
    if (!ok) {
      toast.error("Please upload a PDF or image (JPG/PNG) of your report.");
      return;
    }
    setFile(f);
    setResult(null);
    if (f.type.startsWith("image/")) {
      const url = URL.createObjectURL(f);
      setPreview(url);
    } else {
      setPreview(null);
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const toDataUrl = (f: File) =>
    new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result as string);
      r.onerror = () => rej(r.error);
      r.readAsDataURL(f);
    });

  const submit = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    try {
      const dataUrl = await toDataUrl(file);
      const analysis = await analyze({
        data: { fileData: dataUrl, mimeType: file.type, fileName: file.name },
      });
      setResult(analysis);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Toaster richColors position="top-center" />

      {/* Header */}
      <header className="border-b border-border/70 bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl grid place-items-center text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold tracking-tight">VitalRead</div>
              <div className="text-xs text-muted-foreground -mt-0.5">AI Health Report Analyser</div>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Powered by Lovable AI
          </div>
        </div>
      </header>

      {/* Hero + Upload */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 opacity-70" style={{ background: "var(--gradient-hero)" }} />
        <div className="mx-auto max-w-6xl px-6 pt-16 pb-14">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-3 py-1 bg-card border border-border text-muted-foreground">
                <Activity className="h-3.5 w-3.5 text-primary" /> Blood tests · Lipid · CBC · Thyroid · more
              </span>
              <h1 className="mt-4 text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
                Understand your lab report{" "}
                <span className="text-primary">in seconds.</span>
              </h1>
              <p className="mt-4 text-muted-foreground text-lg max-w-lg">
                Upload a PDF or photo of your blood test. Get a plain-English breakdown of every value,
                possible causes for abnormal readings, and clear doctor-style next steps.
              </p>
              <ul className="mt-6 space-y-2 text-sm">
                {[
                  "Extracts each marker with its reference range",
                  "Flags high, low and borderline values",
                  "Explains possible conditions & causes",
                  "Suggests what to discuss with your doctor",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    <span className="text-foreground/80">{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <UploadCard
              file={file}
              preview={preview}
              loading={loading}
              inputRef={inputRef}
              onFile={handleFile}
              onClear={clearFile}
              onSubmit={submit}
            />
          </div>
        </div>
      </section>

      {/* Results */}
      <section ref={resultsRef} className="mx-auto max-w-6xl px-6 pb-20">
        {loading && <LoadingBlock />}
        {result && !loading && <Results data={result} />}
        {!result && !loading && <HowItWorks />}
      </section>

      <footer className="border-t border-border/70 py-6 text-center text-xs text-muted-foreground">
        VitalRead is for educational information only and is not a substitute for professional medical advice.
      </footer>
    </div>
  );
}

function UploadCard({
  file,
  preview,
  loading,
  inputRef,
  onFile,
  onClear,
  onSubmit,
}: {
  file: File | null;
  preview: string | null;
  loading: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFile: (f: File | null) => void;
  onClear: () => void;
  onSubmit: () => void;
}) {
  const [drag, setDrag] = useState(false);
  return (
    <div
      className="rounded-2xl bg-card border border-border p-6"
      style={{ boxShadow: "var(--shadow-soft)" }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="h-8 w-8 rounded-lg bg-secondary grid place-items-center">
          <Upload className="h-4 w-4 text-primary" />
        </div>
        <div>
          <div className="font-medium">Upload your report</div>
          <div className="text-xs text-muted-foreground">PDF or image · up to {MAX_MB}MB</div>
        </div>
      </div>

      {!file ? (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files?.[0];
            if (f) onFile(f);
          }}
          className={`flex flex-col items-center justify-center text-center border-2 border-dashed rounded-xl px-6 py-10 cursor-pointer transition ${
            drag ? "border-primary bg-secondary/60" : "border-border hover:border-primary/60 hover:bg-secondary/40"
          }`}
        >
          <div className="h-12 w-12 rounded-full bg-secondary grid place-items-center mb-3">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div className="font-medium">Drop your file here</div>
          <div className="text-sm text-muted-foreground mt-1">or click to browse</div>
          <div className="text-xs text-muted-foreground mt-3">Supported: PDF, JPG, PNG</div>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,image/*"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          />
        </label>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          {preview ? (
            <div className="aspect-video bg-muted grid place-items-center overflow-hidden">
              <img src={preview} alt={file.name} className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <div className="aspect-video bg-muted grid place-items-center">
              <div className="text-center">
                <FileText className="h-10 w-10 text-primary mx-auto" />
                <div className="text-sm mt-2 font-medium">{file.name}</div>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between px-4 py-3 bg-card border-t border-border">
            <div className="truncate text-sm">
              <span className="font-medium">{file.name}</span>
              <span className="text-muted-foreground ml-2">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>
            <button
              onClick={onClear}
              className="text-muted-foreground hover:text-foreground p-1 rounded"
              aria-label="Remove file"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <Button
        onClick={onSubmit}
        disabled={!file || loading}
        className="w-full mt-4 h-11 text-base"
        size="lg"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Analysing…
          </>
        ) : (
          <>
            Analyse report <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>

      <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
        Your file is sent securely to the AI model for analysis and is not stored on our servers.
      </p>
    </div>
  );
}

function LoadingBlock() {
  return (
    <div className="mt-12 rounded-2xl border border-border bg-card p-8 text-center" style={{ boxShadow: "var(--shadow-card)" }}>
      <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
      <div className="mt-3 font-medium">Reading your report…</div>
      <div className="text-sm text-muted-foreground mt-1">
        Extracting markers, cross-checking reference ranges and preparing recommendations.
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Upload, title: "1. Upload", body: "Add a PDF or photo of your lab report." },
    { icon: Sparkles, title: "2. AI reads it", body: "Every marker is extracted and compared to normal ranges." },
    { icon: Stethoscope, title: "3. Get guidance", body: "See possible causes and what to ask your doctor." },
  ];
  return (
    <div className="mt-12">
      <h2 className="text-2xl font-semibold tracking-tight text-center">How it works</h2>
      <div className="mt-6 grid sm:grid-cols-3 gap-4">
        {steps.map((s) => (
          <div key={s.title} className="rounded-xl border border-border bg-card p-6" style={{ boxShadow: "var(--shadow-card)" }}>
            <div className="h-10 w-10 rounded-lg bg-secondary grid place-items-center">
              <s.icon className="h-5 w-5 text-primary" />
            </div>
            <div className="mt-3 font-medium">{s.title}</div>
            <div className="text-sm text-muted-foreground mt-1">{s.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function statusStyles(status: string) {
  switch (status) {
    case "high":
      return { label: "High", bg: "oklch(0.95 0.06 25)", fg: "oklch(0.45 0.2 25)" };
    case "low":
      return { label: "Low", bg: "oklch(0.94 0.06 260)", fg: "oklch(0.4 0.18 260)" };
    case "borderline":
      return { label: "Borderline", bg: "oklch(0.95 0.08 80)", fg: "oklch(0.45 0.14 60)" };
    case "normal":
      return { label: "Normal", bg: "oklch(0.94 0.07 155)", fg: "oklch(0.38 0.14 155)" };
    default:
      return { label: "—", bg: "oklch(0.94 0.01 200)", fg: "oklch(0.4 0.02 210)" };
  }
}

function Results({ data }: { data: ReportAnalysis }) {
  return (
    <div className="mt-12 space-y-6">
      {/* Summary */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8" style={{ boxShadow: "var(--shadow-card)" }}>
        <div className="flex items-center gap-2 text-primary text-sm font-medium">
          <Sparkles className="h-4 w-4" /> Report summary
        </div>
        <p className="mt-3 text-lg leading-relaxed">{data.summary}</p>
      </div>

      {/* Red flags */}
      {data.redFlags?.length > 0 && (
        <div className="rounded-2xl border p-6" style={{ background: "oklch(0.97 0.04 25)", borderColor: "oklch(0.85 0.1 25)" }}>
          <div className="flex items-center gap-2 font-semibold" style={{ color: "oklch(0.4 0.2 25)" }}>
            <AlertTriangle className="h-5 w-5" /> Urgent — please consult a doctor
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {data.redFlags.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ background: "oklch(0.55 0.22 25)" }} />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Findings table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden" style={{ boxShadow: "var(--shadow-card)" }}>
        <div className="px-6 py-4 border-b border-border flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Findings</h3>
          <span className="text-xs text-muted-foreground">({data.findings.length} markers)</span>
        </div>
        <div className="divide-y divide-border">
          {data.findings.map((f, i) => {
            const s = statusStyles(f.status);
            return (
              <div key={i} className="px-6 py-4 grid sm:grid-cols-[1.4fr_1fr_1fr_2fr] gap-3 items-start">
                <div className="font-medium">{f.marker}</div>
                <div className="text-sm">
                  <span className="font-semibold">{f.value}</span>
                </div>
                <div>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full text-xs font-medium px-2.5 py-1"
                    style={{ background: s.bg, color: s.fg }}
                  >
                    {s.label}
                  </span>
                  <div className="text-xs text-muted-foreground mt-1">Ref: {f.reference}</div>
                </div>
                <div className="text-sm text-muted-foreground">{f.note}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two columns */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-6" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="flex items-center gap-2 font-semibold">
            <HeartPulse className="h-5 w-5 text-primary" /> Possible conditions & causes
          </div>
          <div className="mt-4 space-y-3">
            {data.possibleConditions.length === 0 && (
              <p className="text-sm text-muted-foreground">No specific conditions flagged.</p>
            )}
            {data.possibleConditions.map((c, i) => {
              const sev =
                c.severity === "high"
                  ? { bg: "oklch(0.95 0.06 25)", fg: "oklch(0.45 0.2 25)" }
                  : c.severity === "moderate"
                    ? { bg: "oklch(0.95 0.08 80)", fg: "oklch(0.45 0.14 60)" }
                    : { bg: "oklch(0.94 0.05 200)", fg: "oklch(0.4 0.1 210)" };
              return (
                <div key={i} className="rounded-xl border border-border p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium">{c.name}</div>
                    <span className="text-[11px] uppercase tracking-wide font-semibold rounded-full px-2 py-0.5" style={{ background: sev.bg, color: sev.fg }}>
                      {c.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{c.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="flex items-center gap-2 font-semibold">
            <Stethoscope className="h-5 w-5 text-primary" /> Doctor suggestions
          </div>
          <ul className="mt-4 space-y-2.5 text-sm">
            {data.doctorSuggestions.map((d, i) => (
              <li key={i} className="flex gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <span>{d}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 pt-6 border-t border-border">
            <div className="flex items-center gap-2 font-semibold">
              <Salad className="h-5 w-5 text-primary" /> Lifestyle & diet
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              {data.lifestyleRecommendations.map((r, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground text-center max-w-2xl mx-auto">{data.disclaimer}</p>
    </div>
  );
}
