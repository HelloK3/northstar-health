import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Adds matchers like expect(el).toBeInTheDocument() and toHaveAccessibleName(),
// and removes rendered components after each test so tests stay independent.
afterEach(() => cleanup());

// jsdom doesn't implement scrolling; give elements a no-op so components that scroll still run.
Element.prototype.scrollIntoView = () => {};
