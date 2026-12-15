"use client";

import type { InstanceOf } from "@/lib/schema";
import { Hint, SelectField } from "../../ui";
import type { InstanceEditorProps } from "./index";

// An integration tile's fields in its editor (Admin → Boards & widgets) (#301): which
// integration, and who sees it. The tile is the one the Monitor shows; a
// tile for everyone shows only counts and states.
export default function IntegrationTileSettings({ w, onChange, integrations }: InstanceEditorProps<"integration">) {
  const tile: InstanceOf<"integration"> = w;
  const chosen = integrations.find((i) => i.id === tile.integration);
  const known = chosen !== undefined;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Integration"
          value={tile.integration}
          onChange={(e) => onChange({ integration: e.target.value })}
        >
          <option value="">Choose one…</option>
          {integrations.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
            </option>
          ))}
          {tile.integration && !known && <option value={tile.integration}>{tile.integration} (gone)</option>}
        </SelectField>
        <SelectField
          label="Who sees it"
          value={tile.visibility}
          onChange={(e) => onChange({ visibility: e.target.value === "public" ? "public" : "admin" })}
        >
          <option value="admin">Only me</option>
          <option value="public">Everyone</option>
        </SelectField>
      </div>
      <Hint>
        {tile.visibility === "public"
          ? "Everyone sees a reduced tile: counts and states only — no names, titles, hosts or errors."
          : // A lighter one has no page: its tile leads to the service (#916).
            chosen?.lite
            ? `Only you, signed in, see this tile; it opens ${chosen.label} itself.`
            : "Only you, signed in, see this tile; it opens the integration's page."}
        {integrations.length === 0 && " Set up an integration under Admin → Integrations first."}
      </Hint>
    </>
  );
}
