import { destroyDb, getDb } from "@app/core";

// Run manually with npm run job:example-daily or on schedule via jobs.json.
async function main(): Promise<void> {
  await getDb().insertInto("example_heartbeats")
    .values({ message: "self-hosted heartbeat" }).execute();
  console.log("Inserted self-hosted heartbeat");
  await destroyDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
