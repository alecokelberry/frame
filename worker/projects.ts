// Reads projects from D1 and checks every row against the shared schema before it leaves.
import { desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { AnyD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { projects, projectSchema } from "./db/schema";
import type { Project } from "./db/schema";

const projectList = z.array(projectSchema);

export async function listProjects(db: AnyD1Database): Promise<Array<Project>> {
	const rows = await drizzle(db).select().from(projects).orderBy(desc(projects.updatedAt));
	return projectList.parse(rows);
}
