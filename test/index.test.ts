import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

it("responds with Hello from Frame", async () => {
	const response = await exports.default.fetch("https://example.com/");
	expect(response.status).toBe(200);
	expect(await response.text()).toBe("Hello from Frame");
});
