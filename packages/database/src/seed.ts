import "dotenv/config";

import { queryClient } from "./index";
import { seedDatabase } from "./seed-data";

seedDatabase()
  .then(async () => {
    console.log("Seeded sample events");
    await queryClient.end();
  })
  .catch(async (error) => {
    console.error(error);
    await queryClient.end();
    process.exit(1);
  });
