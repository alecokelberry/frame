// The values an issue's status, priority and list order can take. Plain lists with no
// library in them, so the app can import them without paying for Zod or the database code.
export const issueStatuses = ["open", "in_progress", "done"] as const;
export const issuePriorities = ["low", "medium", "high"] as const;
export const issueSorts = ["updated", "created", "priority"] as const;
