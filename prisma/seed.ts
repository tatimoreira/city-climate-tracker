import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:./dev.db" });
const db = new PrismaClient({ adapter });

async function main() {
  await db.climateAction.deleteMany();
  await db.city.deleteMany();

  const city = await db.city.create({
    data: {
      name: "San Jose",
      baselineEmissions: 5_200_000,
      targetYear: 2040,
      actions: {
        create: [
          {
            title: "Expand bike lane network",
            sector: "transport",
            estimatedReduction: 45_000,
            status: "in_progress",
            startYear: 2023,
          },
          {
            title: "Solar panels on public buildings",
            sector: "energy",
            estimatedReduction: 120_000,
            status: "completed",
            startYear: 2022,
          },
          {
            title: "Building energy efficiency retrofit",
            sector: "buildings",
            estimatedReduction: 85_000,
            status: "planned",
            startYear: 2025,
          },
          {
            title: "Organic waste composting program",
            sector: "waste",
            estimatedReduction: 30_000,
            status: "in_progress",
            startYear: 2024,
          },
          {
            title: "Urban reforestation initiative",
            sector: "land use",
            estimatedReduction: 20_000,
            status: "planned",
            startYear: 2025,
          },
          {
            title: "Electric bus fleet transition",
            sector: "transport",
            estimatedReduction: 95_000,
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
