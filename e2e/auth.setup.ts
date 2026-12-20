// Signs a made-up user in once (with the dev setup code) and saves the browser state the
// other tests start from. The sign-in screens themselves are tested in sign-in.spec.ts.
import { expect, test as setup } from "@playwright/test";

setup("sign in", async ({ request }) => {
	const response = await request.post("/api/auth/setup/claim", {
		data: { code: "dev-setup-code", email: "e2e@frame.test", name: "E2E User" },
	});
	expect(response.status()).toBe(200);
	await request.storageState({ path: "test-results/signed-in.json" });
});
