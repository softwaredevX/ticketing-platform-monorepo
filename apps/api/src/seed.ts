export async function runSeed() {
  const { seedDatabase } = await import("@repo/database");
  await seedDatabase();
}
