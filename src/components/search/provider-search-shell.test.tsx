import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseFilters } from "@/lib/search";
import { ProviderSearchShell } from "./provider-search-shell";

/*
 * The search sidebar's job is to turn filter changes into a URL.
 * We replace the router with a mock and check which URL it was asked to load.
 */
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

function renderShell(params: Record<string, string> = {}) {
  return render(
    <ProviderSearchShell filters={parseFilters(params)} languages={["English", "Spanish"]}>
      <p>results go here</p>
    </ProviderSearchShell>,
  );
}

beforeEach(() => replace.mockReset());

describe("ProviderSearchShell", () => {
  it("shows the current filters from the URL", () => {
    renderShell({ specialty: "cardiology", telehealth: "1", q: "heart" });
    expect(screen.getByRole("combobox", { name: "Specialty" })).toHaveValue("cardiology");
    expect(screen.getByRole("checkbox", { name: "Offers video visits" })).toBeChecked();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("heart");
  });

  it("applies dropdowns and checkboxes immediately, keeping the URL short", async () => {
    renderShell();
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Specialty" }), "cardiology");
    expect(replace).toHaveBeenLastCalledWith("/providers?specialty=cardiology", { scroll: false });

    await userEvent.click(screen.getByRole("checkbox", { name: "Accepting new patients" }));
    expect(replace).toHaveBeenLastCalledWith("/providers?specialty=cardiology&newPatients=1", { scroll: false });
  });

  it("waits for Enter before searching typed text", async () => {
    renderShell();
    const box = screen.getByRole("searchbox", { name: "Search" });
    await userEvent.type(box, "knee pain");
    expect(replace).not.toHaveBeenCalled();
    await userEvent.type(box, "{Enter}");
    expect(replace).toHaveBeenCalledWith("/providers?q=knee+pain", { scroll: false });
  });

  it("adds the sort only when it isn't the default", async () => {
    renderShell({ sort: "rating" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Sort by" }), "relevance");
    expect(replace).toHaveBeenLastCalledWith("/providers", { scroll: false });
  });

  it("shows how many filters are active on the mobile toggle", async () => {
    renderShell({ specialty: "cardiology", language: "Spanish" });
    const toggle = screen.getByRole("button", { name: /show filters/i });
    expect(toggle).toHaveTextContent("2");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(screen.getByRole("button", { name: /hide filters/i })).toHaveAttribute("aria-expanded", "true");
  });

  it("renders the server-provided results inside", () => {
    renderShell();
    expect(screen.getByText("results go here")).toBeInTheDocument();
  });
});
