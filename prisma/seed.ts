import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:./dev.db" });
const db = new PrismaClient({ adapter });

async function main() {
  await db.climateAction.deleteMany();
  await db.city.deleteMany();

  const greenville = await db.city.create({
    data: {
      name: "Greenville",
      baselineEmissions: 500_000,
      targetYear: 2035,
      actions: {
        create: [
          { title: "Expand bike lane network", sector: "transport", estimatedReduction: 12_000, status: "in_progress", startYear: 2024 },
          { title: "Solar panel incentive program", sector: "energy", estimatedReduction: 45_000, status: "in_progress", startYear: 2023 },
          { title: "Municipal building retrofits", sector: "buildings", estimatedReduction: 18_000, status: "planned", startYear: 2026 },
          { title: "Organic waste composting program", sector: "waste", estimatedReduction: 8_000, status: "completed", startYear: 2022 },
          { title: "Urban reforestation initiative", sector: "land use", estimatedReduction: 15_000, status: "planned", startYear: 2025 },
          { title: "EV fleet transition for public transit", sector: "transport", estimatedReduction: 30_000, status: "planned", startYear: 2026 },
        ],
      },
    },
  });

  const riverside = await db.city.create({
    data: {
      name: "Riverside",
      baselineEmissions: 1_200_000,
      targetYear: 2040,
      actions: {
        create: [
          { title: "Wind energy procurement agreement", sector: "energy", estimatedReduction: 210_000, status: "in_progress", startYear: 2023 },
          { title: "Commercial building energy codes", sector: "buildings", estimatedReduction: 95_000, status: "planned", startYear: 2025 },
          { title: "Congestion pricing downtown", sector: "transport", estimatedReduction: 55_000, status: "planned", startYear: 2027 },
          { title: "Methane capture at landfill", sector: "waste", estimatedReduction: 40_000, status: "completed", startYear: 2021 },
        ],
      },
    },
  });

  const maplewood = await db.city.create({
    data: {
      name: "Maplewood",
      baselineEmissions: 280_000,
      targetYear: 2028,
      actions: {
        create: [
          { title: "100% renewable electricity by 2028", sector: "energy", estimatedReduction: 85_000, status: "in_progress", startYear: 2024 },
          { title: "Zero-emission school bus fleet", sector: "transport", estimatedReduction: 12_000, status: "completed", startYear: 2022 },
          { title: "Residential heat pump rebates", sector: "buildings", estimatedReduction: 22_000, status: "in_progress", startYear: 2023 },
          { title: "Community forest restoration", sector: "land use", estimatedReduction: 9_000, status: "planned", startYear: 2025 },
          { title: "Food waste reduction program", sector: "waste", estimatedReduction: 6_000, status: "planned", startYear: 2026 },
        ],
      },
    },
  });

  console.log(`Seeded: ${greenville.name}, ${riverside.name}, ${maplewood.name}`);
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
