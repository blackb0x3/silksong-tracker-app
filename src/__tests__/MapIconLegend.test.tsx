import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MapCategoryFilters } from "../components/MapCategoryFilters";
import { MapIconLegend } from "../components/MapIconLegend";
import { completedMarkerBadgeUrl, getMarkerTypeIcon } from "../lib/atlasMarkerIcons";
import { markerTypeId } from "../lib/atlasMarkerTypes";
import { roomAtlas } from "../lib/roomAtlas";

const berry = roomAtlas.locations.find(marker => markerTypeId(marker) === "category.mossberries");
const needle = roomAtlas.locations.find(marker => markerTypeId(marker) === "map-type.needle");
if (!berry || !needle) throw new Error("Missing legend fixture types");
const available = [berry, needle];

describe("map palette icon key", () => {
  it("pairs coverage-available type labels with the same local images as markers without changing checkbox names", () => {
    const changed = vi.fn();
    render(<MapCategoryFilters selection={[]} markers={[]} availableMarkers={available} onChange={changed} />);
    const berryCheckbox = screen.getByRole("checkbox", { name: /^Mossberries 0 locations$/ });
    const needleCheckbox = screen.getByRole("checkbox", { name: /^Needle upgrades 0 locations$/ });
    const berryImage = berryCheckbox.closest("label")?.querySelector("img");
    const needleImage = needleCheckbox.closest("label")?.querySelector("img");
    expect(berryImage).toHaveAttribute("src", getMarkerTypeIcon("category.mossberries").src);
    expect(needleImage).toHaveAttribute("src", getMarkerTypeIcon("map-type.needle").src);
    expect(berryImage).toHaveAttribute("alt", "");
    expect(berryImage).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("checkbox", { name: /Tool Pouch/ })).not.toBeInTheDocument();
    fireEvent.click(berryCheckbox);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("keeps the type key available when types are hidden and respects empty coverage", () => {
    const view = render(<MapCategoryFilters selection={["category.none"]} markers={[]} availableMarkers={available} onChange={() => {}} />);
    const checkbox = screen.getByRole("checkbox", { name: /Mossberries/ });
    expect(checkbox).not.toBeChecked();
    expect(checkbox.closest("label")?.querySelector("img")).toHaveAttribute("src", getMarkerTypeIcon("category.mossberries").src);
    view.rerender(<MapCategoryFilters selection={[]} markers={[]} availableMarkers={[]} onChange={() => {}} />);
    expect(screen.getByText("No item types are available in this map coverage.")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByText("Map key").tagName).toBe("SUMMARY");
  });

  it("explains completion, unknown evidence, overlap counts and the general image separately", () => {
    render(<MapIconLegend />);
    const summary = screen.getByText("Map key");
    expect(summary.closest("details")).not.toHaveAttribute("open");
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Missing")).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
    expect(screen.getByText(/No reliable completion evidence/)).toBeInTheDocument();
    expect(screen.getByText(/A number counts visible locations grouped together/)).toBeInTheDocument();
    expect(screen.getByText(/It does not indicate completion/)).toBeInTheDocument();
    const completed = screen.getByText("Completed");
    expect(completed.querySelector(`image[href="${completedMarkerBadgeUrl}"]`)).toBeInTheDocument();
    const fallback = screen.getByText("Other location").querySelector("img");
    expect(fallback).toHaveAttribute("src", getMarkerTypeIcon("unrecognized").src);
  });
});
