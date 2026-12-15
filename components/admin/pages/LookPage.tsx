"use client";

import { useAdmin } from "../AdminContext";
import AdminPageFrame from "../AdminPageFrame";
import GeneralSection from "../settings/GeneralSection";
import SiteBarSettings from "../settings/SiteBarSettings";
import { SavedAsTyped } from "../useAutosave";

export default function LookPage() {
  const { draft, themePacks } = useAdmin();
  return (
    <AdminPageFrame page="look" save={draft} cards>
      <SavedAsTyped status={draft.status}>
        <GeneralSection d={draft} themePacks={themePacks} only="look" />
        <SiteBarSettings d={draft} />
      </SavedAsTyped>
    </AdminPageFrame>
  );
}
