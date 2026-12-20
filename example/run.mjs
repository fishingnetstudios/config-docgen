import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

// Use Git Bash on Windows even when the system bash.exe launches WSL.
const bash =
  process.platform === "win32"
    ? resolve(
        execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim(),
        "../../../bin/bash.exe",
      )
    : "bash";
execFileSync(bash, ["example/run.sh", ...process.argv.slice(2)], {
  stdio: "inherit",
});
