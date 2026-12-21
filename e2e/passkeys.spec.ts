// Passkeys in Settings. These run in their own Playwright project, after every other test: once
// any passkey exists, the setup code stops working for everyone, and sign-in.spec.ts makes an
// account with it.
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

// Each call is a new security key: a fresh Chrome WebAuthn test authenticator, so Frame can register
// it (Chrome allows only one internal one, hence USB).
const authenticators: Array<string> = [];
async function addVirtualAuthenticator(page: Page) {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send("WebAuthn.enable");
	// Chrome refuses a new passkey when any attached key already holds one for the account, so
	// only the newest key stays attached.
	for (const id of authenticators) {
		await cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId: id });
	}
	authenticators.length = 0;
	const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
		options: {
			protocol: "ctap2",
			transport: "usb",
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true,
			automaticPresenceSimulation: true,
		},
	});
	authenticators.push(authenticatorId);
}

test("passkeys can be added and removed, but never the last one", async ({ page }) => {
	await page.goto("/settings/account");
	const region = page.getByRole("region", { name: "Passkeys" });
	const rows = region.getByRole("listitem");
	await expect(region.getByRole("button", { name: "Add a passkey" })).toBeVisible();
	const before = await rows.count();

	await addVirtualAuthenticator(page);
	await region.getByRole("button", { name: "Add a passkey" }).click();
	await expect(region.getByText("Passkey added.")).toBeVisible();
	await expect(rows).toHaveCount(before + 1);
	await addVirtualAuthenticator(page);
	await region.getByRole("button", { name: "Add a passkey" }).click();
	await expect(rows).toHaveCount(before + 2);

	// Remove until one is left (the database may hold passkeys from earlier runs); that one can't go.
	while ((await rows.count()) > 1) {
		const count = await rows.count();
		await rows
			.first()
			.getByRole("button", { name: /^Remove/ })
			.click();
		await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
		await expect(rows).toHaveCount(count - 1);
	}
	await expect(region.getByText("Passkey removed.")).toBeVisible();
	await expect(rows.first().getByRole("button", { name: /^Remove/ })).toBeDisabled();
});
