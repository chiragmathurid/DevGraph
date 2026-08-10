import { driver, verifyConnection } from "./db";

const developers = [
  { id: "d1", name: "Asha Rao" },
  { id: "d2", name: "Ravi Menon" },
  { id: "d3", name: "Priya Nair" },
  { id: "d4", name: "Kabir Shah" },
  { id: "d5", name: "Meera Iyer" },
];

const skills = ["React", "TypeScript", "Node.js", "Python", "GraphQL", "Neo4j", "Tailwind CSS", "Docker"];

const companies = [
  { id: "c1", name: "Nimbus Labs" },
  { id: "c2", name: "Orbit Systems" },
];

const projects = [
  { id: "p1", name: "Inventory Tracker", companyId: "c1", skills: ["React", "TypeScript", "Node.js"] },
  { id: "p2", name: "Realtime Dashboard", companyId: "c1", skills: ["React", "GraphQL", "Docker"] },
  { id: "p3", name: "Data Pipeline", companyId: "c2", skills: ["Python", "Docker", "Neo4j"] },
];

// who worked on what, and their skill levels
const devSkills: { devId: string; skill: string; level: string }[] = [
  { devId: "d1", skill: "React", level: "expert" },
  { devId: "d1", skill: "TypeScript", level: "expert" },
  { devId: "d1", skill: "Tailwind CSS", level: "intermediate" },
  { devId: "d2", skill: "Node.js", level: "expert" },
  { devId: "d2", skill: "Docker", level: "intermediate" },
  { devId: "d3", skill: "Python", level: "expert" },
  { devId: "d3", skill: "Neo4j", level: "intermediate" },
  { devId: "d4", skill: "React", level: "intermediate" },
  { devId: "d4", skill: "GraphQL", level: "expert" },
  { devId: "d5", skill: "TypeScript", level: "intermediate" },
  { devId: "d5", skill: "Docker", level: "expert" },
];

const devProjects: { devId: string; projectId: string }[] = [
  { devId: "d1", projectId: "p1" },
  { devId: "d2", projectId: "p1" },
  { devId: "d1", projectId: "p2" },
  { devId: "d4", projectId: "p2" },
  { devId: "d3", projectId: "p3" },
  { devId: "d5", projectId: "p3" },
];

const devCompanies: { devId: string; companyId: string }[] = [
  { devId: "d1", companyId: "c1" },
  { devId: "d2", companyId: "c1" },
  { devId: "d4", companyId: "c1" },
  { devId: "d3", companyId: "c2" },
  { devId: "d5", companyId: "c2" },
];

async function seed() {
  await verifyConnection();
  const session = driver.session();
  try {
    console.log("Clearing existing data...");
    await session.run("MATCH (n) DETACH DELETE n");

    console.log("Creating constraints...");
    await session.run("CREATE CONSTRAINT dev_id IF NOT EXISTS FOR (d:Developer) REQUIRE d.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT skill_name IF NOT EXISTS FOR (s:Skill) REQUIRE s.name IS UNIQUE");
    await session.run("CREATE CONSTRAINT company_id IF NOT EXISTS FOR (c:Company) REQUIRE c.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT project_id IF NOT EXISTS FOR (p:Project) REQUIRE p.id IS UNIQUE");

    console.log("Creating developers...");
    for (const d of developers) {
      await session.run("CREATE (:Developer {id: $id, name: $name})", d);
    }

    console.log("Creating skills...");
    for (const name of skills) {
      await session.run("CREATE (:Skill {name: $name})", { name });
    }

    console.log("Creating companies...");
    for (const c of companies) {
      await session.run("CREATE (:Company {id: $id, name: $name})", c);
    }

    console.log("Creating projects + USES_SKILL + BUILT_AT...");
    for (const p of projects) {
      await session.run("CREATE (:Project {id: $id, name: $name})", { id: p.id, name: p.name });
      await session.run(
        `MATCH (p:Project {id: $id}), (c:Company {id: $companyId})
         CREATE (p)-[:BUILT_AT]->(c)`,
        { id: p.id, companyId: p.companyId }
      );
      for (const skillName of p.skills) {
        await session.run(
          `MATCH (p:Project {id: $id}), (s:Skill {name: $skillName})
           CREATE (p)-[:USES_SKILL]->(s)`,
          { id: p.id, skillName }
        );
      }
    }

    console.log("Creating HAS_SKILL relationships...");
    for (const ds of devSkills) {
      await session.run(
        `MATCH (d:Developer {id: $devId}), (s:Skill {name: $skill})
         CREATE (d)-[:HAS_SKILL {level: $level}]->(s)`,
        ds
      );
    }

    console.log("Creating WORKED_ON relationships...");
    for (const dp of devProjects) {
      await session.run(
        `MATCH (d:Developer {id: $devId}), (p:Project {id: $projectId})
         CREATE (d)-[:WORKED_ON]->(p)`,
        dp
      );
    }

    console.log("Creating WORKED_AT relationships...");
    for (const dc of devCompanies) {
      await session.run(
        `MATCH (d:Developer {id: $devId}), (c:Company {id: $companyId})
         CREATE (d)-[:WORKED_AT]->(c)`,
        dc
      );
    }

    console.log("✅ Seed complete.");
  } finally {
    await session.close();
    await driver.close();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});