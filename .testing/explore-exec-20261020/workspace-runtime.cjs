var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// <stdin>
var stdin_exports = {};
__export(stdin_exports, {
  inspectRepository: () => inspectRepository,
  prepareWorkspace: () => prepareWorkspace
});
module.exports = __toCommonJS(stdin_exports);

// src/main/workspaces.ts
var import_node_fs2 = __toESM(require("node:fs"));
var import_node_path3 = __toESM(require("node:path"));

// src/main/providers/scm.ts
var import_node_child_process2 = require("node:child_process");
var import_promises = require("node:fs/promises");
var import_node_path2 = require("node:path");

// src/main/process.ts
var import_node_child_process = require("node:child_process");
var import_node_fs = __toESM(require("node:fs"));
var import_node_path = __toESM(require("node:path"));
var import_node_os = __toESM(require("node:os"));
var import_node_string_decoder = require("node:string_decoder");
function childDirectories(root, suffix, paths = import_node_path.default) {
  try {
    return import_node_fs.default.readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => paths.join(root, entry.name, ...suffix));
  } catch {
    return [];
  }
}
function executablePath(preferredCommand = "", current = process.env.PATH ?? "", platform = process.platform, home = import_node_os.default.homedir()) {
  const separator = platform === "win32" ? ";" : ":";
  const paths = platform === "win32" ? import_node_path.default.win32 : import_node_path.default.posix;
  const preferred = preferredCommand.trim();
  const directories = [
    paths.isAbsolute(preferred) ? paths.dirname(preferred) : "",
    ...current.split(separator)
  ];
  if (platform === "darwin")
    directories.push(
      "/opt/homebrew/bin",
      "/usr/local/bin",
      paths.join(home, ".npm-global", "bin"),
      paths.join(home, ".volta", "bin"),
      paths.join(home, ".local", "bin"),
      paths.join(home, ".asdf", "shims"),
      paths.join(home, ".local", "share", "mise", "shims"),
      ...childDirectories(
        paths.join(home, ".nvm", "versions", "node"),
        ["bin"],
        paths
      ),
      ...childDirectories(
        paths.join(home, ".fnm", "node-versions"),
        ["installation", "bin"],
        paths
      )
    );
  return [...new Set(directories.filter(Boolean))].join(separator);
}
function which(name, searchPath) {
  return findCommands(name, searchPath)[0];
}
function findCommands(name, searchPath = executablePath()) {
  if (import_node_path.default.isAbsolute(name)) return import_node_fs.default.existsSync(name) ? [name] : [];
  const matches = [];
  const directories = searchPath.split(import_node_path.default.delimiter);
  if (process.platform === "darwin")
    directories.push(
      "/opt/homebrew/bin",
      "/usr/local/bin",
      import_node_path.default.join(import_node_os.default.homedir(), ".local", "bin")
    );
  const extensions = process.platform === "win32" ? [".exe", ".cmd", ".bat"] : [""];
  for (const dir of directories)
    for (const ext of extensions) {
      const candidate = import_node_path.default.join(
        dir,
        name.endsWith(ext) && ext ? name : name + ext
      );
      if (import_node_fs.default.existsSync(candidate) && import_node_fs.default.statSync(candidate).isFile())
        matches.push(candidate);
    }
  return [...new Set(matches)];
}
function resolveCommand(command, preferredCommand = "") {
  const searchPath = executablePath(preferredCommand);
  const executable = which(command, searchPath);
  if (!executable)
    throw new Error(`\u627E\u4E0D\u5230\u547D\u4EE4 ${command}\uFF0C\u8BF7\u5728\u5F00\u53D1\u914D\u7F6E\u4E2D\u586B\u5199\u53EF\u6267\u884C\u6587\u4EF6\u8DEF\u5F84`);
  if (/\.(cmd|bat|ps1)$/i.test(executable)) {
    const dir = import_node_path.default.dirname(executable);
    const base = import_node_path.default.basename(executable).split(".")[0].toLowerCase();
    const known = {
      codex: import_node_path.default.join(
        dir,
        "node_modules",
        "@openai",
        "codex",
        "bin",
        "codex.js"
      ),
      npm: import_node_path.default.join(dir, "node_modules", "npm", "bin", "npm-cli.js"),
      pnpm: import_node_path.default.join(dir, "node_modules", "pnpm", "bin", "pnpm.cjs"),
      yarn: import_node_path.default.join(dir, "node_modules", "yarn", "bin", "yarn.js")
    };
    const js = [
      known[base],
      ...["pnpm", "yarn"].includes(base) ? [import_node_path.default.join(dir, "node_modules", "corepack", "dist", `${base}.js`)] : []
    ].find((candidate) => candidate && import_node_fs.default.existsSync(candidate));
    const node = which("node", searchPath);
    if (js && node && import_node_fs.default.existsSync(js))
      return {
        executable: node,
        args: [js],
        ...preferredCommand ? { env: { PATH: searchPath } } : {}
      };
    throw new Error(
      "\u8BF7\u9009\u62E9\u539F\u751F\u53EF\u6267\u884C\u6587\u4EF6\uFF0C\u6216\u53D7\u652F\u6301\u7684 codex / npm \u547D\u4EE4\uFF1B\u4E0D\u6267\u884C\u4EFB\u610F shell \u811A\u672C"
    );
  }
  if (/\.m?js$/i.test(executable)) {
    const node = which("node", searchPath);
    if (!node) throw new Error("\u8BF7\u5B89\u88C5 Node.js");
    return {
      executable: node,
      args: [executable],
      ...preferredCommand ? { env: { PATH: searchPath } } : {}
    };
  }
  return {
    executable,
    args: [],
    ...preferredCommand ? { env: { PATH: searchPath } } : {}
  };
}
function killTree(child) {
  if (!child.pid) return;
  if (process.platform === "win32") {
    const killer = (0, import_node_child_process.spawnSync)(
      "taskkill",
      ["/pid", String(child.pid), "/T", "/F"],
      {
        windowsHide: true,
        stdio: "ignore",
        timeout: 5e3
      }
    );
    if (killer.error) child.kill();
  } else {
    const group = child.pid;
    try {
      process.kill(-group, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
    setTimeout(() => {
      try {
        process.kill(-group, "SIGKILL");
      } catch {
      }
    }, 1500).unref();
  }
}
var ProcessExecutionError = class extends Error {
  constructor(reason, message, exitCode = null, lastOutputAt = (/* @__PURE__ */ new Date()).toISOString(), durationMs = 0) {
    super(message);
    this.reason = reason;
    this.exitCode = exitCode;
    this.lastOutputAt = lastOutputAt;
    this.durationMs = durationMs;
    this.name = "ProcessExecutionError";
  }
};
async function runCommand(command, args, options) {
  if (options.signal?.aborted)
    throw new ProcessExecutionError("CANCELLED", "\u4EFB\u52A1\u5DF2\u505C\u6B62");
  return new Promise((resolve, reject) => {
    const child = (0, import_node_child_process.spawn)(command.executable, [...command.args, ...args], {
      cwd: options.cwd,
      env: { ...process.env, ...command.env, ...options.env },
      shell: false,
      windowsHide: true,
      detached: process.platform !== "win32",
      stdio: ["pipe", "pipe", "pipe"]
    });
    options.onChild?.(child);
    let stdout = "";
    let stderr = "";
    let settled = false;
    const startedAt = Date.now();
    let lastActivity = startedAt;
    let timeoutReason;
    let idleTimer;
    let warningTimer;
    let terminationTimer;
    const buffers = ["", ""];
    const decoders = [new import_node_string_decoder.StringDecoder("utf8"), new import_node_string_decoder.StringDecoder("utf8")];
    const consume = (chunk, index) => {
      if (settled) return;
      lastActivity = Date.now();
      options.onActivity?.(new Date(lastActivity).toISOString());
      resetIdle();
      const value = decoders[index].write(chunk);
      if (index === 0) stdout = (stdout + value).slice(-2e6);
      else stderr = (stderr + value).slice(-2e4);
      buffers[index] += value;
      const lines2 = buffers[index].split(/\r?\n/);
      buffers[index] = lines2.pop() ?? "";
      for (const line of lines2)
        options.onLine?.(line.slice(0, 12e3), index === 1);
      if (buffers[index].length > 12e3) {
        options.onLine?.(buffers[index].slice(0, 12e3), index === 1);
        buffers[index] = "";
      }
    };
    child.stdout.on("data", (b) => consume(b, 0));
    child.stderr.on("data", (b) => consume(b, 1));
    const terminate = () => {
      killTree(child);
      terminationTimer ??= setTimeout(() => finish(processError()), 5e3);
    };
    const abort = () => terminate();
    const processError = (code = null) => {
      const reason = options.signal?.aborted ? "CANCELLED" : timeoutReason ?? (/ECONNRESET|ENETUNREACH|ETIMEDOUT|EAI_AGAIN|socket hang up|connection (?:reset|closed)/i.test(
        stderr + stdout
      ) ? "NETWORK_LOST" : "ABNORMAL_EXIT");
      const message = reason === "CANCELLED" ? "\u4EFB\u52A1\u5DF2\u505C\u6B62" : reason === "IDLE_TIMEOUT" ? "\u547D\u4EE4\u957F\u65F6\u95F4\u65E0\u8F93\u51FA\uFF0C\u5DF2\u6682\u505C\u6267\u884C\u5E76\u4FDD\u7559\u5F53\u524D\u4EE3\u7801\uFF1B\u53EF\u68C0\u67E5\u65E5\u5FD7\u540E\u91CD\u8BD5" : reason === "TOTAL_TIMEOUT" ? "\u547D\u4EE4\u6267\u884C\u8D85\u65F6" : `\u547D\u4EE4\u9000\u51FA\u7801 ${code}: ${stderr.slice(-1500)}`;
      return new ProcessExecutionError(
        reason,
        message,
        code,
        new Date(lastActivity).toISOString(),
        Date.now() - startedAt
      );
    };
    const resetIdle = () => {
      if (idleTimer) clearTimeout(idleTimer);
      if (warningTimer) clearTimeout(warningTimer);
      if (options.idleTimeout)
        idleTimer = setTimeout(() => {
          timeoutReason ??= "IDLE_TIMEOUT";
          terminate();
        }, options.idleTimeout);
      if (options.idleWarningAfter && options.onIdle)
        warningTimer = setTimeout(
          () => options.onIdle?.(Date.now() - lastActivity),
          options.idleWarningAfter
        );
    };
    resetIdle();
    options.signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => {
      timeoutReason ??= "TOTAL_TIMEOUT";
      terminate();
    }, options.timeout ?? 6e5);
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (idleTimer) clearTimeout(idleTimer);
      if (warningTimer) clearTimeout(warningTimer);
      if (terminationTimer) clearTimeout(terminationTimer);
      options.signal?.removeEventListener("abort", abort);
      buffers.forEach((s, i) => {
        const tail = decoders[i].end();
        if (i === 0) stdout += tail;
        const line = s + tail;
        if (line) options.onLine?.(line, i === 1);
      });
      if (error) reject(error);
      else resolve(stdout);
    };
    child.on(
      "error",
      (e) => finish(
        new ProcessExecutionError(
          "START_FAILED",
          e.message,
          null,
          new Date(lastActivity).toISOString(),
          Date.now() - startedAt
        )
      )
    );
    child.on(
      "close",
      (code) => finish(
        options.signal?.aborted ? processError(code) : timeoutReason ? processError(code) : code !== 0 ? processError(code) : void 0
      )
    );
    child.stdin.on("error", () => {
    });
    child.stdin.end(options.input ?? "");
  });
}

// src/main/providers/scm.ts
var LIMIT = 2 * 1024 * 1024;
async function run(directory, args, env = {}, timeout = 15e3, signal) {
  if (signal?.aborted) throw new Error("\u4EFB\u52A1\u5DF2\u505C\u6B62");
  return new Promise((resolve, reject) => {
    const child = (0, import_node_child_process2.spawn)("git", args, {
      cwd: directory,
      shell: false,
      windowsHide: true,
      detached: process.platform !== "win32",
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        GCM_INTERACTIVE: "Never",
        LC_ALL: "C",
        ...env
      }
    });
    let output = "";
    let errors = "";
    let size = 0;
    let failure;
    const timer = setTimeout(() => {
      failure = new Error("Git command timed out");
      killTree(child);
    }, timeout);
    const abort = () => {
      failure = new Error("\u4EFB\u52A1\u5DF2\u505C\u6B62");
      killTree(child);
    };
    signal?.addEventListener("abort", abort, { once: true });
    const collect = (chunk, error) => {
      size += chunk.length;
      if (size > LIMIT) {
        failure = new Error("Git output exceeded safe limit");
        killTree(child);
        return;
      }
      if (error) errors += chunk.toString("utf8");
      else output += chunk.toString("utf8");
    };
    child.stdout.on("data", (chunk) => collect(chunk, false));
    child.stderr.on("data", (chunk) => collect(chunk, true));
    child.on("error", (error) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (failure) reject(failure);
      else if (code !== 0)
        reject(new Error(errors.trim() || `Git exited ${code}`));
      else resolve(output.trimEnd());
    });
  });
}
async function repositoryRoot(directory) {
  if (!directory || !(0, import_node_path2.isAbsolute)(directory))
    throw new Error("Select an absolute project directory");
  const resolved = await (0, import_promises.realpath)(directory);
  if (!(await (0, import_promises.stat)(resolved)).isDirectory())
    throw new Error("Project directory is unavailable");
  if ((await run(resolved, ["rev-parse", "--is-inside-work-tree"])).trim() !== "true")
    throw new Error("Project is not a Git working tree");
  const top = await (0, import_promises.realpath)(
    (await run(resolved, ["rev-parse", "--show-toplevel"])).trim()
  );
  if (process.platform === "win32" ? top.toLowerCase() !== resolved.toLowerCase() : top !== resolved)
    throw new Error("Choose the repository root directory");
  return resolved;
}
function lines(value) {
  return value.split(/\r?\n/).filter(Boolean);
}
async function inspectRepository(directory) {
  const cwd = await repositoryRoot(directory);
  const [branch, refs, tags, commit, porcelain, remoteRefs, remotes] = await Promise.all([
    run(cwd, ["branch", "--show-current"]),
    run(cwd, [
      "for-each-ref",
      "--format=%(refname)%09%(objectname)%09%(upstream)%09%(upstream:track)",
      "refs/heads"
    ]),
    run(cwd, ["tag", "--list"]),
    run(cwd, ["rev-parse", "--verify", "HEAD"]),
    run(cwd, ["status", "--porcelain=v1", "-z", "--untracked-files=normal"]),
    run(cwd, [
      "for-each-ref",
      "--format=%(refname)%09%(objectname)%09%(symref)",
      "refs/remotes"
    ]),
    run(cwd, ["remote"])
  ]);
  const remoteNames = lines(remotes).sort((a, b) => b.length - a.length);
  const remoteBranches = lines(remoteRefs).flatMap((line) => {
    const [ref, hash, symbolic] = line.split("	");
    if (symbolic) return [];
    const name = ref.slice("refs/remotes/".length);
    const remote = remoteNames.find((r) => name.startsWith(r + "/"));
    return remote ? [
      {
        ref,
        name,
        remote,
        branch: name.slice(remote.length + 1),
        commit: hash
      }
    ] : [];
  });
  const branchStates = lines(refs).map((line) => {
    const [ref, hash, upstream, track = ""] = line.split("	");
    return {
      name: ref.slice("refs/heads/".length),
      commit: hash,
      upstream: upstream || void 0,
      ahead: Number(track.match(/ahead (\d+)/)?.[1] || 0),
      behind: Number(track.match(/behind (\d+)/)?.[1] || 0),
      upstreamMissing: track.includes("gone")
    };
  });
  let scripts = [];
  try {
    const contents = await (0, import_promises.readFile)((0, import_node_path2.join)(cwd, "package.json"), "utf8");
    if (contents.length < LIMIT) {
      const pkg = JSON.parse(contents);
      scripts = Object.keys(pkg.scripts || {}).filter((key) => typeof pkg.scripts[key] === "string").sort();
    }
  } catch {
  }
  return {
    branch: branch.trim(),
    branches: branchStates.map((b) => b.name).sort(),
    branchStates,
    remoteBranches,
    remotes: lines(remotes).sort(),
    tags: lines(tags).sort(),
    commit: commit.trim(),
    dirty: porcelain.length > 0,
    changes: porcelain.split("\0").filter(Boolean),
    scripts
  };
}

// src/main/workspaces.ts
async function prepareWorkspace(project, task, root, signal) {
  if (!task.targetCommit || !/^[a-f0-9]{40,64}$/i.test(task.targetCommit))
    throw new Error("\u4EFB\u52A1\u8BC4\u4F30\u7248\u672C\u7F3A\u5931");
  if (!/^[\da-f-]{36}$/i.test(task.id)) throw new Error("\u4EFB\u52A1 ID \u65E0\u6548");
  const directory = import_node_path3.default.join(root, "workspaces", task.id);
  const branch = task.branch.mode === "new" ? task.branch.name : `studio/task-${task.id}`;
  if (import_node_fs2.default.existsSync(directory)) {
    const common = async (cwd) => import_node_fs2.default.realpathSync.native(
      import_node_path3.default.resolve(
        cwd,
        (await runCommand(
          resolveCommand("git"),
          ["rev-parse", "--git-common-dir"],
          { cwd, signal }
        )).trim()
      )
    );
    const info = await inspectRepository(directory);
    if (await common(directory) !== await common(project.directory) || info.branch !== branch || info.commit !== task.targetCommit)
      throw new Error("\u4EFB\u52A1\u5DE5\u4F5C\u533A\u4E0E\u8BC4\u4F30\u5FEB\u7167\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u68C0\u67E5\u540E\u91CD\u8BD5");
  } else {
    import_node_fs2.default.mkdirSync(import_node_path3.default.dirname(directory), { recursive: true });
    await runCommand(
      resolveCommand("git"),
      ["worktree", "add", "-b", branch, directory, task.targetCommit],
      { cwd: project.directory, signal }
    );
  }
  for (const name of [
    ".env",
    ".env.local",
    ".env.development",
    ".env.development.local",
    ".npmrc"
  ]) {
    const source = import_node_path3.default.join(project.directory, name), destination = import_node_path3.default.join(directory, name);
    if (!import_node_fs2.default.existsSync(source) || import_node_fs2.default.existsSync(destination) || !import_node_fs2.default.lstatSync(source).isFile())
      continue;
    try {
      await runCommand(
        resolveCommand("git"),
        ["check-ignore", "-q", "--", name],
        { cwd: directory, signal }
      );
      import_node_fs2.default.copyFileSync(source, destination, import_node_fs2.default.constants.COPYFILE_EXCL);
    } catch {
      if (signal.aborted) throw new Error("\u4EFB\u52A1\u5DF2\u505C\u6B62");
    }
  }
  return {
    directory,
    sourceDirectory: project.directory,
    branch,
    baseCommit: task.targetCommit
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  inspectRepository,
  prepareWorkspace
});
