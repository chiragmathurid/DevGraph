import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { verifyConnection } from "./db";
import developerRoutes from "./routes/developers";
import skillRoutes from "./routes/skills";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/developers", developerRoutes);
app.use("/api/skills", skillRoutes);

const PORT = process.env.PORT || 4000;

verifyConnection().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
});