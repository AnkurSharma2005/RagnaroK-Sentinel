#!/usr/bin/env node
/**
 * Tailwind CSS v4 uses lightningcss, which ships per-OS native binaries.
 * node_modules copied from Windows → Linux will fail with:
 *   Cannot find module '../lightningcss.linux-x64-gnu.node'
 */
const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const frontendRoot = path.join(__dirname, "..");
const fix = process.argv.includes("--fix");

function lightningcssOk() {
  try {
    require("lightningcss");
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return !message.includes("lightningcss");
  }
}

function reinstall() {
  const nextDir = path.join(frontendRoot, ".next");
  const modulesDir = path.join(frontendRoot, "node_modules");

  console.log(`Platform: ${process.platform}-${process.arch}`);
  console.log("Removing node_modules and .next for a clean native reinstall...");
  fs.rmSync(modulesDir, { recursive: true, force: true });
  fs.rmSync(nextDir, { recursive: true, force: true });

  execSync("npm install --include=optional", {
    cwd: frontendRoot,
    stdio: "inherit",
  });
}

if (lightningcssOk()) {
  process.exit(0);
}

console.error(
  "ERROR: lightningcss native binary is missing for this platform.\n" +
    "This usually means node_modules was installed on a different OS " +
    "(e.g. Windows) and copied to Linux.\n"
);

if (fix) {
  reinstall();
  if (lightningcssOk()) {
    console.log("Native dependencies installed successfully.");
    process.exit(0);
  }
}

console.error(
  "Fix on Linux/macOS:\n" +
    "  cd frontend && rm -rf node_modules .next && npm install\n"
);
process.exit(1);
