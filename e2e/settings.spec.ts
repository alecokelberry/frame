// Settings on the production build: the account menu leads there, sections open, and the color
// mode sticks across a reload. A phone opens the list first; desktop opens Account.
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

test("the account menu opens Settings", async ({ page }, testInfo) => {
	const phone = testInfo.project.name === "phone";
	await page.goto("/");
	if (phone) {
		await page.getByRole("button", { name: "Toggle Sidebar" }).click();
	}
	await page.getByRole("button", { name: /^e2e-(desktop|phone)@frame\.test/ }).click();
	await page.getByRole(phone ? "link" : "menuitem", { name: "Settings" }).click();
	await expect(page).toHaveTitle("Settings · Frame");
	if (phone) {
		// The sidebar sheet is gone and the list of sections is the page.
		await expect(page).toHaveURL(/\/settings$/);
		await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
		await page.getByRole("link", { name: "Appearance" }).click();
		await expect(page.getByRole("heading", { level: 1, name: "Appearance" })).toBeVisible();
	} else {
		await expect(page).toHaveURL(/\/settings\/account$/);
		await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
	}
	// Desktop: the section list beside Account reaches Appearance.
	if (!phone) {
		await page.getByRole("link", { name: "Appearance" }).click();
		await expect(page.getByRole("radio", { name: "Dark" })).toBeVisible();
	}
});

test("Account shows the email and a log-out link", async ({ page, isMobile }) => {
	await page.goto("/settings/account");
	const profile = page.getByRole("region", { name: "Profile" });
	await expect(profile.getByText(`e2e-${isMobile ? "phone" : "desktop"}@frame.test`)).toBeVisible();
	await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
});

test("the color mode choice applies at once and survives a reload", async ({ page }) => {
	await page.goto("/settings/appearance");
	await page.getByRole("radio", { name: "Dark" }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
});

test("Connect shows this site's MCP address", async ({ page, baseURL }) => {
	await page.goto("/settings/connect");
	await expect(page.getByText(`${baseURL}/mcp`, { exact: true })).toBeVisible();
	await expect(page.getByRole("button", { name: "Copy" })).toBeVisible();
});

test("a new full name is saved and the sidebar initials follow", async ({ page, isMobile }) => {
	test.skip(isMobile, "the account button is inside the sidebar drawer on a phone");
	await page.goto("/settings/account");
	const field = page.getByRole("textbox", { name: "Full name" });
	const original = await field.inputValue();
	const next = "Zed Quill";
	try {
		await field.fill(next);
		await page.getByRole("button", { name: "Save" }).click();
		await expect(page.getByText("Saved")).toBeVisible();
		await page.reload();
		await expect(page.getByRole("textbox", { name: "Full name" })).toHaveValue(next);
		await expect(
			page.getByRole("button", { name: /^e2e-(desktop|phone)@frame\.test/ }),
		).toContainText("ZQ");
	} finally {
		await page.getByRole("textbox", { name: "Full name" }).fill(original);
		await page.getByRole("button", { name: "Save" }).click();
		await expect(page.getByText("Saved")).toBeVisible();
	}
});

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

test("passkeys can be added and removed, but never the last one", async ({ page }, testInfo) => {
	test.skip(testInfo.project.name !== "desktop", "edits the shared user, so desktop only");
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
