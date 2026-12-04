import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Adds matchers like expect(el).toBeInTheDocument() and toHaveAccessibleName(),
// and removes rendered components after each test so tests stay independent.
afterEach(() => cleanup());

// jsdom doesn't implement scrolling; give elements a no-op so components that scroll still run.
Element.prototype.scrollIntoView = () => {};

// jsdom doesn't implement <dialog>'s showModal() and close() yet. This minimal
// stand-in opens and closes it, and fires the "close" event like a browser.
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}
