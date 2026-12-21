import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import { ChangelogList } from "./changelog-list";
it("renders the entire log and groups dates without a request", () => {
  const entries = Array.from({ length: 25 }, (_, i) => ({
    id: String(i),
    description: "Update",
    date: "2025-06-15",
    createdAt: "2025-06-15",
  }));
  render(<ChangelogList entries={entries} />);
  expect(screen.getAllByTestId("changelog-entry")).toHaveLength(25);
  expect(screen.getAllByText("Jun 15, 2025")).toHaveLength(1);
});

it("replaces action prefixes with distinct symbols and keeps the action accessible", () => {
  const entries = [
    "Added Zinc 15 mg",
    "Removed: Copper 1 mg",
    "Changed Vitamin D 500 → 750 IU",
    "Updated — Magnesium",
    "Dose reviewed",
  ].map((description, i) => ({
    id: String(i),
    description,
    date: "2026-04-05",
    createdAt: "2026-04-05",
  }));
  render(<ChangelogList entries={entries} />);
  const rows = screen.getAllByRole("listitem");
  for (const [index, symbol, label, text] of [
    [0, "+", "Added", "Zinc 15 mg"],
    [1, "−", "Removed", "Copper 1 mg"],
    [2, "↔", "Changed", "Vitamin D 500 → 750 IU"],
    [3, "↔", "Changed", "Magnesium"],
  ] as const) {
    expect(rows[index].querySelector('[aria-hidden="true"]')).toHaveTextContent(
      symbol,
    );
    expect(rows[index].querySelector(".sr-only")).toHaveTextContent(label);
    expect(rows[index].lastElementChild?.textContent).toBe(text);
  }
  expect(rows[4].textContent).toBe("Dose reviewed");
});
