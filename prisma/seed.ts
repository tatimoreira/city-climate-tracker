import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:./dev.db" });
const db = new PrismaClient({ adapter });

async function main() {
  await db.climateAction.deleteMany();
  await db.city.deleteMany();

  const city = await db.city.create({
    data: {
      name: "Greenville",
      baselineEmissions: 500_000,
      targetYear: 2035,
      actions: {
        create: [
          {
            title: "Expand bike lane network",
            sector: "transport",
            estimatedReduction: 12_000,
            status: "in_progress",
            startYear: 2024,
          },
          {
            title: "Solar panel incentive program",
            sector: "energy",
            estimatedReduction: 45_000,
            status: "in_progress",
            startYear: 2023,
          },
          {
            title: "Municipal building retrofits",
            sector: "buildings",
            estimatedReduction: 18_000,
            status: "planned",
            startYear: 2026,
          },
          {
            title: "Organic waste composting program",
            sector: "waste",
            estimatedReduction: 8_000,
            status: "completed",
            startYear: 2022,
          },
          {
            title: "Urban reforestation initiative",
            sector: "land use",
            estimatedReduction: 15_000,
            status: "planned",
            startYear: 2025,
          },
          {
            title: "EV fleet transition for public transit",
            sector: "transport",
            estimatedReduction: 30_000,
            status: "planned",
            startYear: 2026,
          },
        ],
      },
    },
  });

  console.log(`Seeded city: ${city.name} (id: ${city.id})`);
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
