// jsdom gaps that ui-sdk components touch (ui-sdk testing guide), plus a desktop-width matchMedia.
import { cleanup } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

declare global {
	var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

HTMLElement.prototype.showPopover = function showPopover() {};
HTMLElement.prototype.hidePopover = function hidePopover() {};
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = function scrollIntoView() {};
Element.prototype.checkVisibility = () => true;
Object.defineProperty(Element.prototype, "getClientRects", { value: () => [] });
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver ??= class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
window.matchMedia = (query: string) =>
	Object.assign(new EventTarget(), {
		matches: false,
		media: query,
		onchange: null,
		addListener() {},
		removeListener() {},
	});

document.head.append(
	Object.assign(document.createElement("style"), {
		textContent: "[popover] { display: block !important }",
	}),
);

afterEach(() => {
	cleanup();
	localStorage.clear();
});
