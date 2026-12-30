// Runs before an update goes to everybody: it has to be exactly what is on GitHub's main.
import { execFileSync } from "node:child_process";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

git("fetch", "--quiet", "origin", "main");
const problems = [];
if (git("rev-parse", "HEAD") !== git("rev-parse", "origin/main")) {
  problems.push("This isn't the newest main on GitHub. Merge your changes there, then get main.");
}
// New files that aren't in git only matter where the app could pick them up.
const changed = [git("diff", "HEAD", "--name-only"), git("ls-files", "--others", "--exclude-standard", "src", "assets")]
  .filter(Boolean)
  .join("\n");
if (changed) problems.push(`These files aren't committed:\n${changed}`);

if (problems.length > 0) {
  console.error(`No update sent.\n\n${problems.join("\n\n")}`);
  process.exit(1);
}
