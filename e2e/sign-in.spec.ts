// The sign-in screens, signed out, with a virtual passkey (Chrome's WebAuthn test authenticator):
// set up an account, sign out, sign back in with the passkey. Plus axe scans of the screens.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

test.use({ storageState: { cookies: [], origins: [] }, signedOut: true });

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Setup closes for good once any test has added a passkey, so the tests that only look at the
// form say it is still open.
const offerSetup = (page: Page) =>
	page.route("**/api/auth/setup/status", (route) => route.fulfill({ json: { open: true } }));

async function addVirtualPasskey(page: Page) {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send("WebAuthn.enable");
	await cdp.send("WebAuthn.addVirtualAuthenticator", {
		options: {
			protocol: "ctap2",
			transport: "internal",
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true,
			automaticPresenceSimulation: true,
		},
	});
}

test("asks anyone who isn't signed in to sign in, and keeps the API closed", async ({
	page,
	request,
}) => {
	await page.goto("/issues");
	await expect(page.getByRole("heading", { level: 1, name: "Sign in to Frame" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Issues" })).toHaveCount(0);
	expect((await request.get("/api/issues")).status()).toBe(401);
	expect((await request.get("/api/me")).status()).toBe(401);
});

test("sets up an account with the setup code, then signs in again with its passkey", async ({
	page,
}, testInfo) => {
	// Once the first passkey exists setup is closed, so this runs once, on desktop.
	test.skip(testInfo.project.name !== "desktop", "setup can only be finished once");
	await addVirtualPasskey(page);
	await page.goto("/");
	await page.getByRole("button", { name: "First time here? Set up" }).click();
	await page.getByLabel("Name").fill("Pat Passkey");
	await page.getByLabel("Email").fill(`pat-${Date.now()}@frame.test`);
	await page.getByLabel("Setup code").fill("dev-setup-code");
	await page.getByRole("button", { name: "Make account and add a passkey" }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Issues" })).toBeVisible();

	// Sign out from the account menu.
	await page.getByRole("button", { name: /^pat-.*@frame\.test/ }).click();
	await page.getByRole("menuitem", { name: "Log out" }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Sign in to Frame" })).toBeVisible();

	await page.getByRole("button", { name: "Sign in with a passkey" }).click();
	await expect(page.getByRole("heading", { level: 1, name: "Issues" })).toBeVisible();
});

test("a wrong setup code is refused and says so", async ({ page }) => {
	await offerSetup(page);
	await page.goto("/");
	await page.getByRole("button", { name: "First time here? Set up" }).click();
	await page.getByLabel("Name").fill("Nope");
	await page.getByLabel("Email").fill("nope@frame.test");
	await page.getByLabel("Setup code").fill("not-the-code");
	await page.getByRole("button", { name: "Make account and add a passkey" }).click();
	await expect(page.getByRole("alert")).toHaveText("That setup code isn't right");
});

for (const colorScheme of ["light", "dark"] as const) {
	for (const contrast of ["no-preference", "more"] as const) {
		for (const setup of [false, true]) {
			test(`the ${setup ? "setup" : "sign-in"} screen has no axe violations (${colorScheme}, contrast ${contrast})`, async ({
				page,
			}) => {
				await page.emulateMedia({ colorScheme, contrast });
				await offerSetup(page);
				await page.goto("/");
				if (setup) {
					await page.getByRole("button", { name: "First time here? Set up" }).click();
				}
				await expect(page.locator("main h1")).toBeVisible();
				const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
				expect(violations.map((v) => v.id)).toEqual([]);
			});
		}
	}
}
