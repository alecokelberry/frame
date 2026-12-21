// Signs a made-up user in once per project (with the dev setup code) and saves the browser
// state the other tests start from. Each project has its own account, and so its own issues,
// so a test that files an issue can't change what the other project sees. The sign-in screens
// themselves are tested in sign-in.spec.ts.
import { expect, test as setup } from "@playwright/test";

for (const project of ["desktop", "phone"]) {
	setup(`sign in for ${project}`, async ({ request }) => {
		const response = await request.post("/api/auth/setup/claim", {
			data: { code: "dev-setup-code", email: `e2e-${project}@frame.test`, name: "E2E User" },
		});
		expect(response.status()).toBe(200);
		await request.storageState({ path: `test-results/signed-in-${project}.json` });
	});
}
