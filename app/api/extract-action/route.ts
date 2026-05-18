import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

const VALID_SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;
const VALID_STATUSES = ["planned", "in_progress", "completed"] as const;

function sanitize(parsed: Record<string, unknown>, currentYear: number) {
  return {
    title: typeof parsed.title === "string" && parsed.title.trim()
      ? parsed.title.trim().slice(0, 200)
      : "Untitled action",
    sector: VALID_SECTORS.includes(parsed.sector as typeof VALID_SECTORS[number])
      ? parsed.sector as string
      : "transport",
    estimatedReduction: typeof parsed.estimatedReduction === "number" && parsed.estimatedReduction >= 0
      ? Math.round(parsed.estimatedReduction)
      : 0,
    status: VALID_STATUSES.includes(parsed.status as typeof VALID_STATUSES[number])
      ? parsed.status as string
      : "planned",
    startYear: typeof parsed.startYear === "number"
      && parsed.startYear >= 2000
      && parsed.startYear <= 2100
      ? Math.round(parsed.startYear)
      : currentYear,
  };
}

export async function POST(req: NextRequest) {
  const { text } = await req.json();
  if (!text || typeof text !== "string") {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }
  if (text.length > 3000) {
    return NextResponse.json(
      { error: `Text too long (${text.length} characters). Paste a single paragraph — max 3000 characters.` },
      { status: 400 }
    );
  }

  const currentYear = new Date().getFullYear();

  let message;
  try {
    message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: `Extract a climate action from the following text and return ONLY a JSON object with these fields:
- title: string (concise name for the action)
- sector: one of "transport", "energy", "buildings", "waste", "land use"
- estimatedReduction: number (estimated annual CO2 reduction in tons/year; use 0 if unknown)
- status: one of "planned", "in_progress", "completed"
- startYear: number (4-digit year; use ${currentYear} if unknown)

Text:
"""
${text}
"""

Respond with only the JSON object, no explanation.`,
        },
      ],
    });
  } catch (e) {
    let msg = "AI extraction failed. Please try again.";
    if (e instanceof Error) {
      const match = e.message.match(/"message":"([^"]+)"/);
      msg = match ? match[1] : e.message;
    }
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const raw = message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found");
    const parsed = JSON.parse(jsonMatch[0]);
    return NextResponse.json(sanitize(parsed, currentYear));
  } catch {
    return NextResponse.json({ error: "Failed to parse LLM response", raw }, { status: 422 });
  }
}
