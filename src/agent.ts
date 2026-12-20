// Frame's agent bridge (ui-sdk): lets an AI agent in the browser read the ui-sdk components on
// the page and call their actions, through the browser's WebMCP tools. It sees what a person
// sees and no more. Nothing is blocked, risky controls included, so agents can drive the whole
// app in tests. If a control ever needs a person's OK, mark it `data-agent-confirm="what it does"`
// and make `allow` ask them (ui-sdk then waits for their answer instead of refusing).
import { createAgent, registerTools } from "@ui-sdk/react/agent";

export function startAgent() {
	const agent = createAgent();
	const stop = registerTools(agent, { allow: () => true });
	return { agent, stop };
}
