import neo4j, { Driver } from "neo4j-driver";
import dotenv from "dotenv";
dotenv.config();

const { COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD } = process.env;

if (!COGNODB_URI || !COGNODB_USER || !COGNODB_PASSWORD) {
  throw new Error("Missing CognoDB connection env vars. Check your .env file.");
}

export const driver: Driver = neo4j.driver(
  COGNODB_URI,
  neo4j.auth.basic(COGNODB_USER, COGNODB_PASSWORD)
);

export async function verifyConnection() {
  try {
    await driver.verifyConnectivity();
    console.log("✅ Connected to CognoDB");
  } catch (err) {
    console.error("❌ Could not connect to CognoDB:", (err as Error).message);
    process.exit(1);
  }
}