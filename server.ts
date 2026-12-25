import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const CHECK_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description:
        "A warm, encouraging, specific 2-3 sentence teacher summary tailored to the student's grade level.",
    },
    overallBand: {
      type: "string",
      description:
        "A concise qualitative label such as 'Strong Draft', 'Solid Work', 'Getting Close', or 'Needs Revision'.",
    },
    scores: {
      type: "object",
      properties: {
        spelling: {
          type: "object",
          properties: {
            score: {
              type: "integer",
              description: "Score from 1 to 10 for spelling accuracy.",
            },
            band: {
              type: "string",
              description: "Short label: Exemplary, Strong, Developing, or Needs Polish.",
            },
            comment: {
              type: "string",
              description: "One brief sentence explaining the spelling score.",
            },
          },
          required: ["score", "band", "comment"],
        },
        grammar: {
          type: "object",
          properties: {
            score: {
              type: "integer",
              description: "Score from 1 to 10 for grammar and punctuation.",
            },
            band: {
              type: "string",
              description: "Short label: Exemplary, Strong, Developing, or Needs Polish.",
            },
            comment: {
              type: "string",
              description: "One brief sentence explaining the grammar score.",
            },
          },
          required: ["score", "band", "comment"],
        },
        sentence: {
          type: "object",
          properties: {
            score: {
              type: "integer",
              description: "Score from 1 to 10 for sentence construction, flow, and clarity.",
            },
            band: {
              type: "string",
              description: "Short label: Exemplary, Strong, Developing, or Needs Polish.",
            },
            comment: {
              type: "string",
              description: "One brief sentence explaining the sentence construction score.",
            },
          },
          required: ["score", "band", "comment"],
        },
      },
      required: ["spelling", "grammar", "sentence"],
    },
    strengths: {
      type: "array",
      items: { type: "string" },
      description: "2 to 3 specific strengths observed in this student's writing.",
    },
    revisionGoals: {
      type: "array",
      items: { type: "string" },
      description: "2 concrete, actionable revision goals for the student's next draft.",
    },
    sentenceMetrics: {
      type: "object",
      properties: {
        totalSentences: { type: "integer" },
        averageWordsPerSentence: { type: "number" },
        shortCount: {
          type: "integer",
          description: "Number of short sentences (1-10 words).",
        },
        mediumCount: {
          type: "integer",
          description: "Number of medium sentences (11-20 words).",
        },
        longCount: {
          type: "integer",
          description: "Number of long sentences (21+ words).",
        },
        varietyNote: {
          type: "string",
          description: "One concise sentence about sentence length rhythm and variety.",
        },
      },
      required: [
        "totalSentences",
        "averageWordsPerSentence",
        "shortCount",
        "mediumCount",
        "longCount",
        "varietyNote",
      ],
    },
    issues: {
      type: "array",
      description:
        "Ordered list of specific spelling, grammar, and sentence construction issues found in the text.",
      items: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["spelling", "grammar", "sentence"],
          },
          rule: {
            type: "string",
            description:
              "Short rule name, e.g., 'Homophone', 'Subject-Verb Agreement', 'Run-on Sentence', 'Misspelling', 'Comma Splice', 'Passive Voice', 'Parallel Structure', 'Fragment'.",
          },
          original: {
            type: "string",
            description:
              "Exact verbatim substring copied character-for-character from the student's text that needs fixing. Keep it concise (the specific word, phrase, or short clause).",
          },
          suggestion: {
            type: "string",
            description: "The corrected replacement text for `original`.",
          },
          explanation: {
            type: "string",
            description:
              "Clear, kind, student-friendly explanation of why this change improves the writing.",
          },
          example: {
            type: "string",
            description:
              "A short, fresh example sentence demonstrating the same rule correctly.",
          },
          context: {
            type: "string",
            description:
              "A slightly longer verbatim snippet (about 6-14 words) from the student's text surrounding `original` to uniquely locate it.",
          },
        },
        required: [
          "category",
          "rule",
          "original",
          "suggestion",
          "explanation",
          "example",
          "context",
        ],
      },
    },
    revisedText: {
      type: "string",
      description:
        "The full student homework with all recommended spelling, grammar, and sentence construction fixes naturally applied while preserving the student's voice and meaning.",
    },
  },
  required: [
    "summary",
    "overallBand",
    "scores",
    "strengths",
    "revisionGoals",
    "sentenceMetrics",
    "issues",
    "revisedText",
  ],
};

function mapGeminiError(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; message?: string; code?: string };
  const rawMessage = errorObj?.message || "Unexpected error while checking homework.";
  const status = typeof errorObj?.status === "number" ? errorObj.status : 500;

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED")
  ) {
    return {
      status: 403,
      message:
        "Your Gemini API key could not be verified. Please check it in Settings > Secrets.",
    };
  }

  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "The feedback service is temporarily rate-limited. Please wait a moment and try again.",
    };
  }

  if (status === 404 || rawMessage.includes("NOT_FOUND")) {
    return {
      status: 404,
      message: "The requested model is unavailable right now.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: "We could not finish checking your homework. Please try again.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.post("/api/check", async (req, res) => {
    try {
      const { text, title, gradeLevel, assignmentType } = req.body ?? {};

      if (typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Please enter some homework text to check." });
        return;
      }

      const trimmedText = text.trim();
      if (trimmedText.length > 20000) {
        res.status(400).json({
          error: "Homework text is too long. Please submit under 20,000 characters at a time.",
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.",
        });
        return;
      }

      const safeGrade =
        typeof gradeLevel === "string" && gradeLevel.trim()
          ? gradeLevel.trim().slice(0, 80)
          : "Middle School (Grades 6–8)";
      const safeType =
        typeof assignmentType === "string" && assignmentType.trim()
          ? assignmentType.trim().slice(0, 80)
          : "General";
      const safeTitle =
        typeof title === "string" && title.trim()
          ? title.trim().slice(0, 140)
          : "Untitled Homework";

      const systemInstruction = `You are a thoughtful, encouraging writing teacher reviewing a student's homework.
Adapt your tone, rubric expectations, and explanation simplicity to the student's level: ${safeGrade}.
Assignment type: ${safeType}.

Evaluate the homework carefully across three categories:
1. "spelling": Misspellings, typos, homophone confusions (their/there/they're, affect/effect, lose/loose), and missing apostrophes in contractions/possessives that are spelling slips.
2. "grammar": Subject-verb agreement, verb tense consistency, pronoun reference, articles, capitalization, commas, apostrophes, and punctuation mechanics.
3. "sentence": Sentence construction, including run-on sentences, comma splices, fragments, wordy or awkward phrasing, weak passive voice, missing transitions, and non-parallel lists.

Important rules:
- For every issue, copy "original" and "context" EXACTLY character-for-character from the student's submitted text (preserving capitalization, spacing, and typos). Do not paraphrase "original".
- Keep each "original" span focused on the exact word, phrase, or clause being corrected—avoid overlapping spans across two issues.
- Preserve the student's natural voice and meaning in "suggestion" and "revisedText"; do not rewrite clean sentences unnecessarily.
- If the writing is already strong with no errors, return an empty "issues" array and celebrate what works well.
- Provide constructive, plain-language explanations and a fresh short example sentence for each issue so the student learns the rule.
- Ensure "sentenceMetrics" counts match the actual submitted text accurately.
- Return valid JSON matching the schema.`;

      const prompt = `Assignment Title: ${safeTitle}
Grade Level: ${safeGrade}
Assignment Type: ${safeType}

Student Homework:
"""
${trimmedText}
"""`;

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: CHECK_RESPONSE_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: "Received an empty response while analyzing the homework. Please try again.",
        });
        return;
      }

      const parsed = JSON.parse(rawJson);

      const issues = Array.isArray(parsed.issues)
        ? parsed.issues.map((issue: Record<string, unknown>, idx: number) => ({
            id: `issue-${idx + 1}-${Date.now()}`,
            category:
              issue.category === "spelling" ||
              issue.category === "grammar" ||
              issue.category === "sentence"
                ? issue.category
                : "grammar",
            rule: String(issue.rule || "Writing Tip"),
            original: String(issue.original || ""),
            suggestion: String(issue.suggestion || ""),
            explanation: String(issue.explanation || ""),
            example: String(issue.example || ""),
            context: String(issue.context || ""),
            status: "open",
          }))
        : [];

      const clampScore = (val: unknown) => {
        const n = Number(val);
        if (!Number.isFinite(n)) return 7;
        return Math.max(1, Math.min(10, Math.round(n)));
      };

      const result = {
        summary: String(parsed.summary || ""),
        overallBand: String(parsed.overallBand || "Reviewed"),
        scores: {
          spelling: {
            score: clampScore(parsed.scores?.spelling?.score),
            band: String(parsed.scores?.spelling?.band || "Solid"),
            comment: String(parsed.scores?.spelling?.comment || ""),
          },
          grammar: {
            score: clampScore(parsed.scores?.grammar?.score),
            band: String(parsed.scores?.grammar?.band || "Solid"),
            comment: String(parsed.scores?.grammar?.comment || ""),
          },
          sentence: {
            score: clampScore(parsed.scores?.sentence?.score),
            band: String(parsed.scores?.sentence?.band || "Solid"),
            comment: String(parsed.scores?.sentence?.comment || ""),
          },
        },
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.map(String).slice(0, 4)
          : [],
        revisionGoals: Array.isArray(parsed.revisionGoals)
          ? parsed.revisionGoals.map(String).slice(0, 3)
          : [],
        sentenceMetrics: {
          totalSentences: Number(parsed.sentenceMetrics?.totalSentences) || 0,
          averageWordsPerSentence:
            Number(parsed.sentenceMetrics?.averageWordsPerSentence) || 0,
          shortCount: Number(parsed.sentenceMetrics?.shortCount) || 0,
          mediumCount: Number(parsed.sentenceMetrics?.mediumCount) || 0,
          longCount: Number(parsed.sentenceMetrics?.longCount) || 0,
          varietyNote: String(parsed.sentenceMetrics?.varietyNote || ""),
        },
        issues,
        revisedText: String(parsed.revisedText || trimmedText),
      };

      res.json(result);
    } catch (err) {
      console.error("[POST /api/check]", err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post("/api/transcribe", async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body ?? {};
      const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

      if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
        res.status(400).json({ error: "Please upload an image file." });
        return;
      }

      if (typeof mimeType !== "string" || !allowedTypes.has(mimeType)) {
        res.status(400).json({
          error: "Only PNG, JPG, and WebP homework photos are supported.",
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.",
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: "text",
            text: "Transcribe the student's written homework from this image as faithfully as possible, keeping EVERY original spelling mistake, grammar error, punctuation choice, and paragraph break exactly as written so a homework checker can review it. Return only the transcribed plain text with no extra commentary.",
          },
        ],
        generation_config: {
          thinking_level: "low",
        },
        store: false,
      });

      const transcribed = interaction.output_text?.trim() || "";
      if (!transcribed) {
        res.status(422).json({
          error: "We could not read text from that image. Please try a clearer photo.",
        });
        return;
      }

      res.json({ text: transcribed });
    } catch (err) {
      console.error("[POST /api/transcribe]", err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Enlight Homework Checker server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
