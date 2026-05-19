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
      ? (parsed.sector as string)
      : "transport",
    estimatedReduction: typeof parsed.estimatedReduction === "number" && parsed.estimatedReduction >= 0
      ? Math.round(parsed.estimatedReduction)
      : 0,
    status: VALID_STATUSES.includes(parsed.status as typeof VALID_STATUSES[number])
      ? (parsed.status as string)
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

  // Mock mode: when no API key is set, return a plausible extraction derived
  // from keywords in the pasted text so the UI flow can be demonstrated.
  if (!process.env.ANTHROPIC_API_KEY) {
    const lower = text.toLowerCase();
    const sector =
      lower.includes("bike") || lower.includes("bus") || lower.includes("transit") || lower.includes("transport") || lower.includes("ev") || lower.includes("vehicle")
        ? "transport"
        : lower.includes("solar") || lower.includes("wind") || lower.includes("energy") || lower.includes("renewable")
        ? "energy"
        : lower.includes("building") || lower.includes("retrofit") || lower.includes("heat pump")
        ? "buildings"
        : lower.includes("waste") || lower.includes("compost") || lower.includes("landfill")
        ? "waste"
        : lower.includes("tree") || lower.includes("forest") || lower.includes("land")
        ? "land use"
        : "transport";

    const reductionMatch = text.match(/(\d[\d,]*)\s*(tons?|t\b)/i);
    const estimatedReduction = reductionMatch
      ? parseInt(reductionMatch[1].replace(/,/g, ""), 10)
      : 10_000;

    const yearMatch = text.match(/20\d{2}/);
    const startYear = yearMatch ? parseInt(yearMatch[0], 10) : currentYear;

    const status = lower.includes("complet") || lower.includes("finished") || lower.includes("done")
      ? "completed"
      : lower.includes("underway") || lower.includes("ongoing") || lower.includes("progress")
      ? "in_progress"
      : "planned";

    const sentences = text.split(/[.!?]/);
    const title = sentences[0].trim().slice(0, 80) || "Climate action";

    return NextResponse.json(
      sanitize({ title, sector, estimatedReduction, status, startYear }, currentYear)
    );
  }

  let message;
  try {
    message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      tools: [
        {
          name: "extract_climate_action",
          description: "Extract a structured climate action from the provided text.",
          input_schema: {
            type: "object" as const,
            properties: {
              title: {
                type: "string",
                description: "Concise name for the climate action (e.g. 'Expand bike lane network')",
              },
              sector: {
                type: "string",
                enum: ["transport", "energy", "buildings", "waste", "land use"],
                description: "The sector this action belongs to",
              },
              estimatedReduction: {
                type: "number",
                description: "Estimated annual CO2 reduction in tons/year. Use 0 if unknown.",
              },
              status: {
                type: "string",
                enum: ["planned", "in_progress", "completed"],
                description: "Current implementation status",
              },
              startYear: {
                type: "number",
                description: `4-digit year when the action starts or started. Use ${currentYear} if unknown.`,
              },
            },
            required: ["title", "sector", "estimatedReduction", "status", "startYear"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "extract_climate_action" },
      messages: [
        {
          role: "user",
          content: `Extract the climate action from this text:\n\n"""\n${text}\n"""`,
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

  const toolBlock = message.content.find((b) => b.type === "tool_use");
  if (!toolBlock || toolBlock.type !== "tool_use") {
    return NextResponse.json({ error: "Model did not return a structured result" }, { status: 422 });
  }

  return NextResponse.json(sanitize(toolBlock.input as Record<string, unknown>, currentYear));
}
