import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const client = new Anthropic();

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;

type Suggestion = {
  title: string;
  sector: string;
  estimatedReduction: number;
  rationale: string;
  startYear: number;
};

function mockSuggestions(
  gap: number,
  existingSectors: string[],
  currentYear: number
): Suggestion[] {
  const missingSectors = SECTORS.filter((s) => !existingSectors.includes(s));
  const targets = missingSectors.length >= 2 ? missingSectors : SECTORS.filter((s) => !existingSectors.slice(0, 3).includes(s));

  const templates: Record<string, Suggestion> = {
    transport: {
      title: "Electric vehicle charging network expansion",
      sector: "transport",
      estimatedReduction: Math.round(gap * 0.2),
      rationale: "Transport is a high-impact sector not yet covered. EV infrastructure accelerates fleet electrification.",
      startYear: currentYear + 1,
    },
    energy: {
      title: "Community solar energy program",
      sector: "energy",
      estimatedReduction: Math.round(gap * 0.25),
      rationale: "Renewable energy programs typically deliver the largest single reductions in urban emissions.",
      startYear: currentYear + 1,
    },
    buildings: {
      title: "Residential building energy efficiency grants",
      sector: "buildings",
      estimatedReduction: Math.round(gap * 0.15),
      rationale: "Buildings account for ~30% of urban emissions. Retrofit grants have high uptake and measurable impact.",
      startYear: currentYear + 1,
    },
    waste: {
      title: "Zero-waste district pilot programme",
      sector: "waste",
      estimatedReduction: Math.round(gap * 0.1),
      rationale: "Waste reduction closes a gap that other sectors cannot address and has low implementation cost.",
      startYear: currentYear + 1,
    },
    "land use": {
      title: "Urban tree canopy and green corridor initiative",
      sector: "land use",
      estimatedReduction: Math.round(gap * 0.08),
      rationale: "Land use carbon sinks complement emission-reduction actions and improve city resilience.",
      startYear: currentYear + 1,
    },
  };

  return targets.slice(0, 3).map((s) => templates[s]).filter(Boolean);
}

export async function POST(req: NextRequest) {
  const { cityId } = await req.json();
  if (!cityId || typeof cityId !== "number") {
    return NextResponse.json({ error: "cityId is required" }, { status: 400 });
  }

  const city = await db.city.findUnique({
    where: { id: cityId },
    include: { actions: true },
  });

  if (!city) {
    return NextResponse.json({ error: "City not found" }, { status: 404 });
  }

  const currentYear = new Date().getFullYear();
  const totalReduction = city.actions.reduce((s, a) => s + a.estimatedReduction, 0);
  const yearsLeft = city.targetYear - currentYear;
  const requiredPerYear = city.baselineEmissions / Math.max(yearsLeft, 1);
  const gap = Math.round(requiredPerYear - totalReduction);
  const existingSectors = [...new Set(city.actions.map((a) => a.sector))];
  const existingTitles = city.actions.map((a) => a.title);

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(mockSuggestions(gap, existingSectors, currentYear));
  }

  let message;
  try {
    message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      tools: [
        {
          name: "suggest_climate_actions",
          description: "Suggest 2-3 targeted climate actions to help a city close its emissions gap.",
          input_schema: {
            type: "object" as const,
            properties: {
              suggestions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string", description: "Concise action title" },
                    sector: {
                      type: "string",
                      enum: ["transport", "energy", "buildings", "waste", "land use"],
                    },
                    estimatedReduction: {
                      type: "number",
                      description: "Estimated annual CO2 reduction in tons/year",
                    },
                    rationale: {
                      type: "string",
                      description: "One sentence explaining why this action suits this city",
                    },
                    startYear: { type: "number", description: "Realistic start year" },
                  },
                  required: ["title", "sector", "estimatedReduction", "rationale", "startYear"],
                },
                minItems: 2,
                maxItems: 3,
              },
            },
            required: ["suggestions"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "suggest_climate_actions" },
      messages: [
        {
          role: "user",
          content: `City: ${city.name}
Baseline emissions: ${city.baselineEmissions.toLocaleString()} t CO2/yr
Net zero target: ${city.targetYear} (${yearsLeft} years left)
Required annual reduction pace: ${Math.round(requiredPerYear).toLocaleString()} t/yr
Current planned reduction: ${totalReduction.toLocaleString()} t/yr
Gap to close: ${gap.toLocaleString()} t/yr

Sectors already covered: ${existingSectors.length > 0 ? existingSectors.join(", ") : "none"}
Existing actions: ${existingTitles.length > 0 ? existingTitles.join("; ") : "none"}

Suggest 2-3 new climate actions to help close the gap. Prioritise sectors not yet covered or underrepresented. Do not duplicate existing action titles. Each suggestion should be realistic for a city government to implement.`,
        },
      ],
    });
  } catch (e) {
    let msg = "AI suggestion failed. Please try again.";
    if (e instanceof Error) {
      const match = e.message.match(/"message":"([^"]+)"/);
      msg = match ? match[1] : e.message;
    }
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const toolBlock = message.content.find((b) => b.type === "tool_use");
  if (!toolBlock || toolBlock.type !== "tool_use") {
    return NextResponse.json({ error: "Model did not return suggestions" }, { status: 422 });
  }

  const { suggestions } = toolBlock.input as { suggestions: Suggestion[] };
  return NextResponse.json(suggestions);
}
