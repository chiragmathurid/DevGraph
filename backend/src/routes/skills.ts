import { Router } from "express";
import { driver } from "../db";

const router = Router();

// GET /api/skills/:name/related — "developers with this skill also know..."
// Multi-hop: Skill -> Developer -> other Skill, ranked by frequency
router.get("/:name/related", async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(
      `MATCH (s:Skill {name: $name})<-[:HAS_SKILL]-(d:Developer)-[:HAS_SKILL]->(other:Skill)
       WHERE other.name <> s.name
       RETURN other.name AS skill, count(DISTINCT d) AS developerCount
       ORDER BY developerCount DESC
       LIMIT 10`,
      { name: req.params.name }
    );
    const related = result.records.map((r) => ({
      skill: r.get("skill"),
      developerCount: r.get("developerCount").toNumber
        ? r.get("developerCount").toNumber()
        : r.get("developerCount"),
    }));
    res.json(related);
  } catch (err) {
    console.error(err);
    res.status(503).json({ error: "Database unavailable. Please try again shortly." });
  } finally {
    await session.close();
  }
});

router.get("/", async (_req, res) => {
  const session = driver.session();
  try {
    const result = await session.run("MATCH (s:Skill) RETURN s.name AS name ORDER BY s.name");
    res.json(result.records.map((r) => r.get("name")));
  } catch (err) {
    res.status(503).json({ error: "Database unavailable. Please try again shortly." });
  } finally {
    await session.close();
  }
});

export default router;