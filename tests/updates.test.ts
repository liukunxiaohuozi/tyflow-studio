import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import { UpdateManager, newer, validateUpdateZip } from "../src/main/updates";
import { initialSettings } from "../src/main/store";
import { zipFixture } from "./fixtures/zip";

jest.setTimeout(30000);
let root: string;
const manifestUrl = "https://updates.example.invalid/manifest.json",
  packageUrl = "https://updates.example.invalid/studio.zip";
const payload = zipFixture([
  { name: "TingYun Studio.exe", body: "fixture executable" },
  { name: "resources/app.asar", body: "fixture app archive" },
  { name: "resources/studio-version.json", body: '{"version":"0.3.1"}' },
  {
    name: "resources/bundle/tyflow/shared/WORKFLOW.md",
    body: "fixture workflow",
  },
  {
    name: "resources/bundle/skills/frontend-test/SKILL.md",
    body: "fixture skill",
  },
]);
function fixture(
  overrides: Record<string, unknown> = {},
  transport?: typeof fetch,
) {
  const settings = initialSettings();
  settings.updates = {
    manifestUrl,
    githubRepository: "",
    checkOnLaunch: false,
  };
  const asset = {
    platform: "win32",
    arch: "x64",
    name: "studio.zip",
    url: packageUrl,
    sha256: createHash("sha256").update(payload).digest("hex"),
    size: payload.length,
    ...overrides,
  };
  const request =
    transport ??
    ((async (url: string | URL | Request) =>
      new Response(
        String(url) === manifestUrl
          ? JSON.stringify({
              schemaVersion: 1,
              version: "0.3.1",
              assets: [asset],
            })
          : new Uint8Array(payload),
      )) as typeof fetch);
  const original = path.join(root, "original.exe");
  fs.writeFileSync(original, "original fixture");
  return new UpdateManager({
    directory: root,
    version: "0.3.0",
    platform: "win32",
    arch: "x64",
    executable: original,
    settings: () => settings,
    secret: () => "fixture-private-token",
    fetch: request,
  });
}
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "studio-updates-"));
});
afterEach(async () => {
  await fs.promises.rm(root, { recursive: true, force: true, maxRetries: 5 });
});

test("versions compare numeric components and do not downgrade", () => {
  expect(newer("0.3.10", "0.3.9")).toBe(true);
  expect(newer("0.3.0", "0.3.1")).toBe(false);
  expect(newer("0.3.0", "0.3.0")).toBe(false);
});

function installedManager(runtimeVersion: string, executable: string) {
  fs.writeFileSync(executable, "fixture executable");
  return new UpdateManager({
    directory: root,
    version: runtimeVersion,
    platform: process.platform,
    arch: process.arch,
    executable,
    settings: () => initialSettings(),
    secret: () => undefined,
  });
}

test("a manual newer installation replaces stale updater selection without jumping backwards", () => {
  const oldExecutable = path.join(root, "old.exe");
  const selectedExecutable = path.join(root, "selected.exe");
  fs.writeFileSync(selectedExecutable, "old selected fixture");
  installedManager("0.3.4", oldExecutable).select({
    executable: selectedExecutable,
    version: "0.3.5",
  });
  const manualExecutable = path.join(root, "manual.exe");
  const manual = installedManager("0.3.12", manualExecutable);
  expect(manual.preferredExecutable()).toBeUndefined();
  const state = JSON.parse(
    fs.readFileSync(path.join(root, "updates/state.json"), "utf8"),
  );
  expect(state.active).toEqual({
    executable: manualExecutable,
    version: "0.3.12",
  });
  expect(state.previous).toEqual({
    executable: selectedExecutable,
    version: "0.3.5",
  });
  expect(installedManager("0.3.4", oldExecutable).preferredExecutable()).toBe(
    manualExecutable,
  );
});

test("manual upgrade at the old executable path is not mistaken for explicit rollback", () => {
  const executable = path.join(root, "original.exe");
  const selectedExecutable = path.join(root, "selected.exe");
  fs.writeFileSync(selectedExecutable, "fixture");
  installedManager("0.3.4", executable).select({
    executable: selectedExecutable,
    version: "0.3.5",
  });
  expect(
    installedManager("0.3.12", executable).preferredExecutable(),
  ).toBeUndefined();
});

test("explicit rollback still works from the exact runtime that selected it", () => {
  const executable = path.join(root, "current.exe");
  const olderExecutable = path.join(root, "older.exe");
  fs.writeFileSync(olderExecutable, "fixture");
  const current = installedManager("0.3.12", executable);
  current.select({ executable: olderExecutable, version: "0.3.11" });
  expect(current.preferredExecutable()).toBe(olderExecutable);
  expect(installedManager("0.3.12", executable).preferredExecutable()).toBe(
    olderExecutable,
  );
  expect(
    installedManager("0.3.11", olderExecutable).preferredExecutable(),
  ).toBeUndefined();
});

test("same GitHub manifest version is current without requiring a matching package", async () => {
  const settings = initialSettings();
  settings.updates = {
    manifestUrl: "",
    githubRepository: "fixture/studio",
    checkOnLaunch: true,
  };
  const request = jest.fn(
    async () =>
      new Response(
        JSON.stringify({
          schemaVersion: 1,
          version: "0.3.4",
          assets: [
            {
              platform: "win32",
              arch: "x64",
              name: "fixture.zip",
              url: "https://github.com/fixture/studio/releases/download/v0.3.4/fixture.zip",
              size: 100,
              sha256: "0".repeat(64),
            },
          ],
        }),
      ),
  );
  const manager = new UpdateManager({
    directory: root,
    version: "0.3.4",
    platform: "darwin",
    arch: "arm64",
    executable: "fixture",
    settings: () => settings,
    secret: () => undefined,
    fetch: request,
  });
  expect((await manager.check()).status).toBe("current");
  expect((await manager.check()).status).toBe("current");
  expect(request).toHaveBeenCalledTimes(2);
});

test("public GitHub updates use the release manifest without consuming API rate limits", async () => {
  const settings = initialSettings();
  settings.updates = {
    manifestUrl: "",
    githubRepository: "fixture/studio",
    checkOnLaunch: true,
  };
  const seen: string[] = [];
  const request = jest.fn(async (input: string | URL | Request) => {
    const url = String(input);
    seen.push(url);
    if (
      url ===
      "https://github.com/fixture/studio/releases/latest/download/update-manifest.json"
    )
      return new Response(
        JSON.stringify({
          schemaVersion: 1,
          version: "0.3.33",
          assets: [
            {
              platform: "win32",
              arch: "x64",
              name: "studio.zip",
              url: "https://github.com/fixture/studio/releases/download/v0.3.33/studio.zip",
              size: 100,
              sha256: "0".repeat(64),
            },
          ],
        }),
      );
    if (url.includes("api.github.com"))
      return new Response(null, { status: 403 });
    throw new Error(`Unexpected request: ${url}`);
  });
  const manager = new UpdateManager({
    directory: root,
    version: "0.3.31",
    platform: "win32",
    arch: "x64",
    executable: "fixture",
    settings: () => settings,
    secret: () => undefined,
    fetch: request as typeof fetch,
  });

  expect(await manager.check()).toMatchObject({
    status: "available",
    version: "0.3.33",
  });
  expect(seen).toEqual([
    "https://github.com/fixture/studio/releases/latest/download/update-manifest.json",
  ]);
});

test("private GitHub updates fall back to authenticated release assets", async () => {
  const settings = initialSettings();
  settings.updates = {
    manifestUrl: "",
    githubRepository: "fixture/private-studio",
    checkOnLaunch: true,
  };
  const seen: string[] = [];
  const request = jest.fn(async (input: string | URL | Request) => {
    const url = String(input);
    seen.push(url);
    if (
      url.includes("github.com/fixture/private-studio/releases/latest/download")
    )
      return new Response(null, { status: 404 });
    if (url.endsWith("/releases/latest"))
      return new Response(
        JSON.stringify({
          tag_name: "v0.3.33",
          assets: [
            {
              name: "update-manifest.json",
              url: "https://api.github.com/repos/fixture/private-studio/releases/assets/1",
            },
            {
              name: "studio.zip",
              url: "https://api.github.com/repos/fixture/private-studio/releases/assets/2",
            },
          ],
        }),
      );
    if (url.endsWith("/releases/assets/1"))
      return new Response(
        JSON.stringify({
          schemaVersion: 1,
          version: "0.3.33",
          assets: [
            {
              platform: "win32",
              arch: "x64",
              name: "studio.zip",
              url: "https://github.com/fixture/private-studio/releases/download/v0.3.33/studio.zip",
              size: 100,
              sha256: "0".repeat(64),
            },
          ],
        }),
      );
    throw new Error(`Unexpected request: ${url}`);
  });
  const manager = new UpdateManager({
    directory: root,
    version: "0.3.31",
    platform: "win32",
    arch: "x64",
    executable: "fixture",
    settings: () => settings,
    secret: () => "private-token",
    fetch: request as typeof fetch,
  });

  expect(await manager.check()).toMatchObject({
    status: "available",
    version: "0.3.33",
  });
  expect(seen).toEqual([
    "https://github.com/fixture/private-studio/releases/latest/download/update-manifest.json",
    "https://api.github.com/repos/fixture/private-studio/releases/latest",
    "https://api.github.com/repos/fixture/private-studio/releases/assets/1",
  ]);
});

test("equal manifest version needs no matching installable platform", async () => {
  const transport = jest.fn(
    async () =>
      new Response(
        JSON.stringify({
          schemaVersion: 1,
          version: "0.3.0",
          assets: [
            {
              platform: "darwin",
              arch: "arm64",
              name: "mac.zip",
              url: packageUrl,
              size: 100,
              sha256: "0".repeat(64),
            },
          ],
        }),
      ),
  );
  expect((await fixture({}, transport).check()).status).toBe("current");
});

test("transport failure has an actionable message and never falsely claims the latest version", async () => {
  const manager = fixture({}, async () => {
    throw new TypeError("fetch failed");
  });
  const result = await manager.check();
  expect(result.status).toBe("failed");
  expect(result.error).toContain("网络");
  expect(result.error).not.toBe("fetch failed");
  expect(result.version).toBeUndefined();
});

test("checking metadata uses a short timeout rather than the package-download timeout", async () => {
  const timeout = jest.spyOn(AbortSignal, "timeout");
  try {
    await fixture().check();
    expect(timeout).toHaveBeenCalledWith(15000);
  } finally {
    timeout.mockRestore();
  }
});

test("permission and timeout failures remain distinct from an up-to-date result", async () => {
  const denied = await fixture(
    {},
    async () => new Response(null, { status: 403 }),
  ).check();
  expect(denied.status).toBe("failed");
  expect(denied.error).toContain("HTTP 403");
  expect(denied.error).toContain("Token");
  const timedOut = await fixture({}, async () => {
    throw new DOMException("The operation timed out", "TimeoutError");
  }).check();
  expect(timedOut.status).toBe("failed");
  expect(timedOut.error).toContain("超时");
});

test("a failed recheck never reuses a previous successful current result", async () => {
  let offline = false;
  const manager = fixture({}, async () => {
    if (offline) throw new TypeError("fetch failed");
    return new Response(
      JSON.stringify({
        schemaVersion: 1,
        version: "0.3.0",
        assets: [
          {
            platform: "win32",
            arch: "x64",
            name: "studio.zip",
            url: packageUrl,
            sha256: "0".repeat(64),
            size: 100,
          },
        ],
      }),
    );
  });
  expect((await manager.check()).status).toBe("current");
  offline = true;
  const result = await manager.check();
  expect(result.status).toBe("failed");
  expect(result.error).toContain("未能确认");
});

test("startup keeps only the active and previous managed versions and removes consumed downloads", () => {
  const versions = path.join(root, "updates", "versions");
  const downloads = path.join(root, "updates", "downloads");
  const stale = path.join(versions, "0.3.1-stale");
  const previous = path.join(versions, "0.3.2-previous");
  const active = path.join(versions, "0.3.3-active");
  for (const directory of [stale, previous, active]) {
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, "TingYun Studio.exe"), "fixture");
  }
  fs.mkdirSync(downloads, { recursive: true });
  const consumed = path.join(downloads, "consumed.zip");
  const orphan = path.join(downloads, "orphan.zip");
  fs.writeFileSync(consumed, "consumed");
  fs.writeFileSync(orphan, "orphan");
  fs.mkdirSync(path.join(root, "updates"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "updates", "state.json"),
    JSON.stringify({
      active: {
        executable: path.join(active, "TingYun Studio.exe"),
        version: "0.3.3",
      },
      previous: {
        executable: path.join(previous, "TingYun Studio.exe"),
        version: "0.3.2",
      },
      downloaded: {
        version: "0.3.3",
        asset: {
          platform: "win32",
          arch: "x64",
          name: "studio.zip",
          url: packageUrl,
          sha256: "0".repeat(64),
          size: 1,
        },
        file: consumed,
      },
    }),
  );

  installedManager("0.3.3", path.join(active, "TingYun Studio.exe"));

  expect(fs.existsSync(stale)).toBe(false);
  expect(fs.existsSync(previous)).toBe(true);
  expect(fs.existsSync(active)).toBe(true);
  expect(fs.readdirSync(downloads)).toEqual([]);
  expect(
    JSON.parse(
      fs.readFileSync(path.join(root, "updates", "state.json"), "utf8"),
    ).downloaded,
  ).toBeUndefined();
});
test("downloads a matching package and persists its verified identity across restarts", async () => {
  const manager = fixture();
  expect((await manager.check()).status).toBe("available");
  expect((await manager.download()).status).toBe("downloaded");
  expect((await fixture().check()).status).toBe("downloaded");
  const state = JSON.parse(
    fs.readFileSync(path.join(root, "updates", "state.json"), "utf8"),
  );
  expect(fs.readFileSync(state.downloaded.file)).toEqual(payload);
  expect(JSON.stringify(state)).not.toContain("fixture-private-token");
});
test("wrong architecture and checksum never produce an activatable download", async () => {
  expect((await fixture({ arch: "arm64" }).check()).status).toBe("failed");
  const manager = fixture({ sha256: "0".repeat(64) });
  expect((await manager.download()).status).toBe("failed");
  await expect(manager.prepareActivation()).rejects.toThrow("请先下载");
  expect(fs.readdirSync(path.join(root, "updates", "downloads"))).toEqual([]);
});
test("partial transfers cannot be mistaken for a complete package", async () => {
  const manager = fixture({ size: payload.length + 2 });
  expect((await manager.download()).error).toContain("完整性");
});
test("authenticated redirects never forward credentials to another origin", async () => {
  const seen: { url: string; authorization?: string }[] = [];
  const transport = (async (
    url: string | URL | Request,
    init?: RequestInit,
  ) => {
    seen.push({
      url: String(url),
      authorization:
        new Headers(init?.headers).get("Authorization") ?? undefined,
    });
    return seen.length === 1
      ? new Response(null, {
          status: 302,
          headers: { Location: "https://cdn.example.invalid/manifest.json" },
        })
      : new Response("{}", { status: 404 });
  }) as typeof fetch;
  const result = await fixture({}, transport).check();
  expect(result.status).toBe("failed");
  expect(seen[0].authorization).toBe("Bearer fixture-private-token");
  expect(seen[1].authorization).toBeUndefined();
});

test("redirect transport failures explain the one-time manual installation instead of claiming current", async () => {
  const result = await fixture({}, (async () => {
    throw new Error("Redirect was cancelled");
  }) as typeof fetch).check();
  expect(result.status).toBe("failed");
  expect(result.error).toContain("手动下载");
  expect(result.error).not.toBe("Redirect was cancelled");
});
test("ZIP traversal, duplicate paths and escaping links are rejected; contained macOS links work", async () => {
  for (const entries of [
    [{ name: "../outside", body: "bad" }],
    [
      { name: "a", body: "one" },
      { name: "A", body: "two" },
    ],
    [{ name: "app/link", body: "../../outside", mode: 0o120777 }],
  ]) {
    const file = path.join(root, "unsafe.zip");
    fs.writeFileSync(file, zipFixture(entries));
    await expect(validateUpdateZip(file)).rejects.toThrow();
  }
  const file = path.join(root, "mac.zip");
  fs.writeFileSync(
    file,
    zipFixture([
      { name: "App/Framework/Current", body: "Versions/A", mode: 0o120777 },
    ]),
  );
  await expect(validateUpdateZip(file)).resolves.toBeUndefined();
});
test("tampered downloads are rejected before OS extraction", async () => {
  const manager = fixture();
  await manager.download();
  const state = JSON.parse(
    fs.readFileSync(path.join(root, "updates", "state.json"), "utf8"),
  );
  fs.appendFileSync(state.downloaded.file, "tampered");
  await expect(manager.prepareActivation()).rejects.toThrow("已变化");
});
(process.platform === "win32" ? test : test.skip)(
  "activates a bounded update and rolls back without overwriting user configuration",
  async () => {
    const manager = fixture();
    await manager.download();
    fs.writeFileSync(
      path.join(root, "state.json"),
      "fixture user settings and tasks",
    );
    const installed = await manager.prepareActivation();
    expect(fs.existsSync(installed.executable)).toBe(true);
    manager.select(installed);
    expect(fs.readdirSync(path.join(root, "updates", "downloads"))).toEqual([]);
    expect(await manager.prepareActivation(true)).toEqual({
      executable: path.join(root, "original.exe"),
      version: "0.3.0",
    });
    expect(fs.readFileSync(path.join(root, "state.json"), "utf8")).toBe(
      "fixture user settings and tasks",
    );
    expect(manager.preferredExecutable()).toBe(installed.executable);
  },
);

(process.platform === "darwin" ? test : test.skip)(
  "macOS extracts the matching app with ditto and preserves rollback state",
  async () => {
    const macPayload = zipFixture([
      {
        name: "TingYun Studio.app/Contents/MacOS/TingYun Studio",
        body: "fixture binary",
        mode: 0o100755,
      },
      {
        name: "TingYun Studio.app/Contents/Resources/app.asar",
        body: "fixture archive",
      },
      {
        name: "TingYun Studio.app/Contents/Resources/studio-version.json",
        body: '{"version":"0.3.1"}',
      },
      {
        name: "TingYun Studio.app/Contents/Resources/bundle/tyflow/shared/WORKFLOW.md",
        body: "fixture workflow",
      },
      {
        name: "TingYun Studio.app/Contents/Resources/bundle/skills/frontend-test/SKILL.md",
        body: "fixture skill",
      },
    ]);
    const settings = initialSettings();
    settings.updates = {
      manifestUrl,
      githubRepository: "",
      checkOnLaunch: false,
    };
    const asset = {
      platform: "darwin",
      arch: process.arch,
      name: "studio.zip",
      url: packageUrl,
      size: macPayload.length,
      sha256: createHash("sha256").update(macPayload).digest("hex"),
    };
    const original = path.join(root, "previous-app");
    fs.writeFileSync(original, "previous");
    const transport = (async (url: string | URL | Request) =>
      new Response(
        String(url) === manifestUrl
          ? JSON.stringify({
              schemaVersion: 1,
              version: "0.3.1",
              assets: [asset],
            })
          : new Uint8Array(macPayload),
      )) as typeof fetch;
    const manager = new UpdateManager({
      directory: root,
      version: "0.3.0",
      platform: "darwin",
      arch: process.arch,
      executable: original,
      settings: () => settings,
      secret: () => undefined,
      fetch: transport,
    });
    expect((await manager.download()).status).toBe("downloaded");
    const next = await manager.prepareActivation();
    manager.select(next);
    expect(fs.existsSync(next.executable)).toBe(true);
    expect((await manager.prepareActivation(true)).executable).toBe(original);
  },
);
