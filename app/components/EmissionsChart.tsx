"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";

type Action = {
  startYear: number;
  estimatedReduction: number;
  status: string;
};

type Props = {
  baselineEmissions: number;
  targetYear: number;
  actions: Action[];
};

function buildChartData(baseline: number, targetYear: number, actions: Action[]) {
  const currentYear = new Date().getFullYear();
  const startYear = Math.min(currentYear, ...actions.map((a) => a.startYear));
  const endYear = targetYear + 2;

  return Array.from({ length: endYear - startYear + 1 }, (_, i) => {
    const year = startYear + i;

    // Required: linear decline from baseline to 0 at targetYear
    const yearsTotal = targetYear - currentYear;
    const yearsElapsed = year - currentYear;
    const required = Math.max(0, baseline * (1 - yearsElapsed / yearsTotal));

    // Projected: baseline minus cumulative reductions of actions that have started
    const activeReduction = actions
      .filter((a) => a.startYear <= year)
      .reduce((sum, a) => sum + a.estimatedReduction, 0);
    const projected = Math.max(0, baseline - activeReduction);

    return { year, required: Math.round(required), projected: Math.round(projected) };
  });
}

function formatTons(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M t`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k t`;
  return `${value} t`;
}

export default function EmissionsChart({ baselineEmissions, targetYear, actions }: Props) {
  const data = buildChartData(baselineEmissions, targetYear, actions);
  const currentYear = new Date().getFullYear();

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-8">
      <h2 className="text-sm font-semibold text-gray-700 mb-1 uppercase tracking-wide">
        Emissions Projection
      </h2>
      <p className="text-xs text-gray-400 mb-4">
        Required pace vs. projected based on planned actions
      </p>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />

          <XAxis
            dataKey="year"
            tick={{ fontSize: 11, fill: "#9ca3af" }}
            tickLine={false}
            axisLine={false}
          />

          <YAxis
            tickFormatter={formatTons}
            tick={{ fontSize: 11, fill: "#9ca3af" }}
            tickLine={false}
            axisLine={false}
            width={52}
          />

          <Tooltip
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formatter={((value: unknown, name: unknown) => [
              formatTons(Number(value)),
              name === "required" ? "Required pace" : "Projected",
            ]) as any}
            labelFormatter={(label) => `Year ${label}`}
            contentStyle={{
              fontSize: 12,
              border: "1px solid #e5e7eb",
              borderRadius: 6,
              boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
            }}
          />

          <Legend
            formatter={(value) => (
              <span style={{ fontSize: 12, color: "#6b7280" }}>
                {value === "required" ? "Required pace" : "Projected"}
              </span>
            )}
          />

          <ReferenceLine
            x={currentYear}
            stroke="#d1d5db"
            strokeDasharray="4 2"
            label={{ value: "Today", position: "top", fontSize: 10, fill: "#9ca3af" }}
          />

          <ReferenceLine
            x={targetYear}
            stroke="#d1d5db"
            strokeDasharray="4 2"
            label={{ value: "Target", position: "top", fontSize: 10, fill: "#9ca3af" }}
          />

          {/* Required pace — dashed grey */}
          <Line
            type="linear"
            dataKey="required"
            stroke="#9ca3af"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            dot={false}
            activeDot={{ r: 3 }}
          />

          {/* Projected — solid, green if below required, otherwise red */}
          <Line
            type="stepAfter"
            dataKey="projected"
            stroke="#22c55e"
            strokeWidth={2}
            dot={(props) => {
              const { cx, cy, payload } = props;
              const isActionYear = actions.some((a) => a.startYear === payload.year);
              if (!isActionYear) return <g key={`dot-${payload.year}`} />;
              return (
                <circle
                  key={`dot-${payload.year}`}
                  cx={cx}
                  cy={cy}
                  r={3}
                  fill="#22c55e"
                  stroke="#fff"
                  strokeWidth={1.5}
                />
              );
            }}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>

      <p className="text-xs text-gray-400 mt-2">
        Dots on the projected line mark years when new actions begin. Steps down as each action starts.
      </p>
    </div>
  );
}
