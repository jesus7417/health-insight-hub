import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({
  fileData: z.string().min(1), // data URL: data:<mime>;base64,...
  mimeType: z.string().min(1),
  fileName: z.string().min(1),
});

export type ReportAnalysis = {
  summary: string;
  findings: Array<{
    marker: string;
    value: string;
    status: "normal" | "low" | "high" | "borderline" | "unknown";
    reference: string;
    note: string;
  }>;
  possibleConditions: Array<{ name: string; explanation: string; severity: "low" | "moderate" | "high" }>;
  doctorSuggestions: string[];
  lifestyleRecommendations: string[];
  redFlags: string[];
  disclaimer: string;
};

const SYSTEM_PROMPT = `You are an experienced physician assistant that analyzes patient blood test / health lab reports.
You will be given a lab report (PDF or image). Your job:
1. Extract each measured marker with its value, reference range, and status (normal/low/high/borderline).
2. Explain in plain, patient-friendly language what abnormal values could mean (possible diseases or causes).
3. Give doctor-style suggestions for next steps to investigate or manage the issue.
4. Give lifestyle / diet recommendations relevant to the abnormal findings.
5. Flag any urgent red-flag values that need immediate medical attention.
6. Always include a disclaimer that this is not a substitute for a professional medical diagnosis.

Return ONLY valid JSON matching the given schema. Be specific, avoid generic advice, and refer to the actual values you extracted.`;

const jsonSchema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          marker: { type: "string" },
          value: { type: "string" },
          status: { type: "string", enum: ["normal", "low", "high", "borderline", "unknown"] },
          reference: { type: "string" },
          note: { type: "string" },
        },
        required: ["marker", "value", "status", "reference", "note"],
      },
    },
    possibleConditions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          explanation: { type: "string" },
          severity: { type: "string", enum: ["low", "moderate", "high"] },
        },
        required: ["name", "explanation", "severity"],
      },
    },
    doctorSuggestions: { type: "array", items: { type: "string" } },
    lifestyleRecommendations: { type: "array", items: { type: "string" } },
    redFlags: { type: "array", items: { type: "string" } },
    disclaimer: { type: "string" },
  },
  required: [
    "summary",
    "findings",
    "possibleConditions",
    "doctorSuggestions",
    "lifestyleRecommendations",
    "redFlags",
    "disclaimer",
  ],
};

export const analyzeReport = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<ReportAnalysis> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

    const isImage = data.mimeType.startsWith("image/");
    const isPdf = data.mimeType === "application/pdf";
    if (!isImage && !isPdf) {
      throw new Error("Only image or PDF reports are supported.");
    }

    const contentBlock = isImage
      ? { type: "image_url", image_url: { url: data.fileData } }
      : {
          type: "file",
          file: { filename: data.fileName, file_data: data.fileData },
        };

    const body = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this health/blood test report and return the JSON described in the system prompt.",
            },
            contentBlock,
          ],
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "report_analysis", strict: true, schema: jsonSchema },
      },
    };

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      if (res.status === 429) throw new Error("Rate limit reached. Please try again in a moment.");
      if (res.status === 402) throw new Error("AI credits exhausted. Please add credits in your workspace.");
      throw new Error(`AI request failed (${res.status}): ${text.slice(0, 300)}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error("No response from AI");

    try {
      return JSON.parse(content) as ReportAnalysis;
    } catch {
      throw new Error("AI returned an invalid response. Please try again.");
    }
  });
