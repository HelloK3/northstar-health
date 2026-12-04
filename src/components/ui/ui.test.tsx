import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./button";
import { Checkbox, SelectField, TextField } from "./field";
import { Rating } from "./rating";

/*
 * Component tests render a component into a simulated page and interact with
 * it the way a person would. Queries like getByRole and getByLabelText find
 * elements by what assistive technology sees, so these tests also check
 * accessibility.
 */

describe("Button", () => {
  it("defaults to type='button' so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "button");
  });

  it("calls onClick when clicked, but not when disabled", async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("TextField", () => {
  it("connects its label, so clicking the label focuses the input", async () => {
    render(<TextField label="Email" />);
    await userEvent.click(screen.getByText("Email"));
    expect(screen.getByLabelText("Email")).toHaveFocus();
  });

  it("announces hint and error text through aria-describedby", () => {
    render(<TextField label="Email" hint="We'll send your confirmation here." error="Enter a valid email." />);
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("We'll send your confirmation here. Enter a valid email.");
  });

  it("is not marked invalid without an error", () => {
    render(<TextField label="Name" />);
    expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveAttribute("aria-invalid");
  });

  it("keeps the required asterisk out of the accessible name", () => {
    render(<TextField label="First name" required />);
    expect(screen.getByRole("textbox")).toHaveAccessibleName("First name");
  });
});

describe("SelectField and Checkbox", () => {
  it("can be found and used by their labels", async () => {
    render(
      <>
        <SelectField label="Specialty" defaultValue="">
          <option value="">All</option>
          <option value="cardiology">Cardiology</option>
        </SelectField>
        <Checkbox label="Offers video visits" />
      </>,
    );
    await userEvent.selectOptions(screen.getByLabelText("Specialty"), "cardiology");
    expect(screen.getByLabelText("Specialty")).toHaveValue("cardiology");

    await userEvent.click(screen.getByText("Offers video visits"));
    expect(screen.getByRole("checkbox", { name: "Offers video visits" })).toBeChecked();
  });
});

describe("Rating", () => {
  it("gives screen readers a sentence instead of five star icons", () => {
    render(<Rating value={4.8} count={212} />);
    expect(screen.getByText("Rated 4.8 out of 5, from 212 patient reviews")).toBeInTheDocument();
  });
});
