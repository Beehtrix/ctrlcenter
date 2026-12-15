import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { newInstance, type InstanceOf } from "@/lib/schema";
import IntegrationTileSettings from "./IntegrationTileSettings";

const tile = (integration: string): InstanceOf<"integration"> => ({ ...newInstance("integration", "tile-1"), integration, visibility: "admin" });
const show = (integration: string) =>
  render(
    <IntegrationTileSettings
      w={tile(integration)}
      label="Tile"
      onChange={() => {}}
      groups={[]}
      tags={[]}
      integrations={[
        { id: "sonarr", label: "Sonarr" },
        { id: "immich", label: "Immich", lite: true },
      ]}
    />
  );

// #916: a lighter integration's tile was said to open its page, which it
// hasn't.
describe("an integration tile's editor", () => {
  it("says a lighter one's tile opens the service itself", () => {
    show("immich");
    expect(screen.getByText("Only you, signed in, see this tile; it opens Immich itself.")).toBeTruthy();
  });
  it("says a full one's opens its page", () => {
    show("sonarr");
    expect(screen.getByText("Only you, signed in, see this tile; it opens the integration's page.")).toBeTruthy();
  });
});
