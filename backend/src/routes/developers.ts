import { Router } from "express";
import { driver } from "../db";

const router = Router();

// GET /api/developers  — list all
router.get("/", async (_req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(
      `MATCH (d:Developer)
       OPTIONAL MATCH (d)-[:HAS_SKILL]->(s:Skill)
       RETURN d.id AS id, d.name AS name, collect(s.name) AS skills
       ORDER BY d.name`
    );
    const developers = result.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      skills: r.get("skills"),
    }));
    res.json(developers);
  } catch (err) {
    console.error(err);
    res.status(503).json({ error: "Database unavailable. Please try again shortly." });
  } finally {
    await session.close();
  }
});

// GET /api/developers/:id — single developer with skills, projects, company
router.get("/:id", async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(
      `MATCH (d:Developer {id: $id})
       OPTIONAL MATCH (d)-[hs:HAS_SKILL]->(s:Skill)
       OPTIONAL MATCH (d)-[:WORKED_ON]->(p:Project)
       OPTIONAL MATCH (d)-[:WORKED_AT]->(c:Company)
       RETURN d.id AS id, d.name AS name,
              collect(DISTINCT {name: s.name, level: hs.level}) AS skills,
              collect(DISTINCT p.name) AS projects,
              collect(DISTINCT c.name) AS companies`,
      { id: req.params.id }
    );
    if (result.records.length === 0) {
      return res.status(404).json({ error: "Developer not found" });
    }
    const r = result.records[0];
    res.json({
      id: r.get("id"),
      name: r.get("name"),
      skills: r.get("skills"),
      projects: r.get("projects"),
      companies: r.get("companies"),
    });
  } catch (err) {
    console.error(err);
    res.status(503).json({ error: "Database unavailable. Please try again shortly." });
  } finally {
    await session.close();
  }
});

// GET /api/developers/:id/network — 2-hop "connected through shared skills" query
// This is the multi-hop traversal + the query that's awkward in SQL.
router.get("/:id/network", async (req, res) => {
  const session = driver.session();
  try {
    const result = await session.run(
      `MATCH (me:Developer {id: $id})-[:HAS_SKILL]->(shared:Skill)<-[:HAS_SKILL]-(other:Developer)
       WHERE other.id <> me.id
       WITH other, collect(DISTINCT shared.name) AS sharedSkills, count(shared) AS strength
       RETURN other.id AS id, other.name AS name, sharedSkills, strength
       ORDER BY strength DESC`,
      { id: req.params.id }
    );
    const network = result.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      sharedSkills: r.get("sharedSkills"),
      strength: r.get("strength").toNumber ? r.get("strength").toNumber() : r.get("strength"),
    }));
    res.json(network);
  } catch (err) {
    console.error(err);
    res.status(503).json({ error: "Database unavailable. Please try again shortly." });
  } finally {
    await session.close();
  }
});

export default router;