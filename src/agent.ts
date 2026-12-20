// Frame's agent bridge (ui-sdk): lets an AI agent in the browser read the ui-sdk components on
// the page and call their actions, through the browser's WebMCP tools. It sees what a person
// sees and no more; anything marked `data-agent-confirm` is left to the person.
import { createAgent, registerTools } from "@ui-sdk/react/agent";

// The WebMCP agent isn't ours, so each step it asks for goes through here. Refuse the steps
// marked for a person; the rest run (every change callback still applies).
export const allowStep = (step: { confirm?: string }) => !step.confirm;

export function startAgent() {
	const agent = createAgent();
	const stop = registerTools(agent, { allow: allowStep });
	return { agent, stop };
}
