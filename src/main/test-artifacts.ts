import fs from "node:fs";
import path from "node:path";

function isReservedArtifact(parts: string[]) {
  if (parts[0] === "test-results" && parts.length >= 2) return true;
  if (parts[0] !== ".planning" || parts[1] !== "phases" || parts.length < 4)
    return false;
  const name = parts.at(-1)?.toLowerCase() ?? "";
  return (
    /\.(?:md|json|log|txt|xml)$/.test(name) ||
    ["jest.config.cjs", "jest.transform.cjs", "typecheck.cjs"].includes(name)
  );
}

// Only untracked, physically isolated files in reserved workflow roots are
// evidence. Tracked/staged files, links, source files and similarly named
// business directories stay protected.
export function isTestArtifact(root: string, file: string, changeType: string) {
  const normalized = file.replace(/\\/g, "/");
  const parts = normalized.split("/");
  if (
    changeType !== "untracked" ||
    !isReservedArtifact(parts) ||
    parts.some(
      (part) => !part || part === "." || part === ".." || part.includes(":"),
    )
  )
    return false;
  try {
    let current = root;
    for (let i = 0; i < parts.length; i++) {
      current = path.join(current, parts[i]);
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) return false;
      if (i < parts.length - 1 && !stat.isDirectory()) return false;
      if (i === parts.length - 1 && (!stat.isFile() || stat.nlink !== 1))
        return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isArtifactState(
  root: string,
  file: string,
  state: string | undefined,
) {
  return isTestArtifact(root, file, state?.split(":", 1)[0] ?? "");
}
