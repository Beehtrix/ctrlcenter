// The old copies of the config beside it that still hold credentials in
// plaintext (#888). Encrypting the stored credentials (#370, #886, #889)
// covers config.yaml; two older copies keep what they were written with:
//
// - config.yaml.bak, copied byte for byte before an import or a format
//   change (lib/config/store.ts). One written by 3.6 or earlier holds
//   two-factor secrets in plaintext until the next import replaces it.
// - config.v2.bak.yaml (or a dated config.v2.bak.<day>.yaml), the 2.x file
//   kept for good after the upgrade to 3.0 (lib/config/upgrade.ts), from
//   before encryption existed.
//
// The Security checklist says so, file by file, and deletes one only when
// the admin presses its button: never on its own.
import fs from "node:fs/promises";
import path from "node:path";
import { configFromText } from "./config";
import { plaintextCredentials } from "./config-crypto";

export type OldCopy = { name: string; plaintext: number };

// Resolved when asked, as tests point CONFIG_PATH at a scratch folder.
// turbopackIgnore: a runtime path, not a build input.
function configPath(): string {
  return process.env.CONFIG_PATH || path.join(/* turbopackIgnore: true */ process.cwd(), "config", "config.yaml");
}

const V2_COPY = /^config\.v2\.bak(\.[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?)?\.yaml$/;
const isOldCopy = (name: string, base: string) => name === `${base}.bak` || V2_COPY.test(name);

// The copies that hold a credential in plaintext, by name, with how many.
// One that can't be read as a config is left out: there's no telling.
export async function oldConfigCopies(): Promise<OldCopy[]> {
  const file = configPath();
  const dir = path.dirname(file);
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch {
    return [];
  }
  const out: OldCopy[] = [];
  for (const name of names.filter((n) => isOldCopy(n, path.basename(file))).sort()) {
    try {
      const plaintext = plaintextCredentials(configFromText(await fs.readFile(path.join(dir, name), "utf8")));
      if (plaintext > 0) out.push({ name, plaintext });
    } catch {
      // Gone meanwhile, or not a config: nothing to say of it.
    }
  }
  return out;
}

// Delete one, by its name as oldConfigCopies gives it: only a copy that's
// there and holds a plaintext credential, never another file or a path.
// Whether it was deleted.
export async function deleteOldConfigCopy(name: string): Promise<boolean> {
  if (!(await oldConfigCopies()).some((c) => c.name === name)) return false;
  await fs.unlink(path.join(path.dirname(configPath()), name));
  return true;
}
