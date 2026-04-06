import { render } from "@testing-library/react";
import { BrandCatIcon } from "../components/BrandCatIcon";

describe("BrandCatIcon", () => {
  it("renders the brand cat SVG icon", () => {
    const { container } = render(<BrandCatIcon data-testid="brand-icon" />);

    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("viewBox", "0 0 96 96");
    expect(container.querySelectorAll("path, circle, ellipse").length).toBeGreaterThan(0);
  });
});
