import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "../lib/seed";

const prisma = new PrismaClient();

seedDatabase()
  .then((n) => console.log(`Seeded ${n} patients.`))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
