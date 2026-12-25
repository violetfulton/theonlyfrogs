// npm run cloudflare: builds the site and puts it on Cloudflare.
// The first run also makes the guestbook database and asks for your guestbook password.
// It does not touch theonlyfrogs.com: the site gets its own workers.dev address.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const NAME = "theonlyfrogs-guestbook"; // same as database_name in wrangler.jsonc
const CONFIG = "wrangler.jsonc";

function run(command, args, { capture = false } = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", stdio: ["inherit", capture ? "pipe" : "inherit", "inherit"] });
  if (result.status !== 0) {
    if (capture && result.stdout) console.error(result.stdout);
    console.error(`\nStopped at: ${command} ${args.join(" ")}\nNothing on theonlyfrogs.com has changed.`);
    process.exit(1);
  }
  return result.stdout;
}
const wrangler = (args, options) => run("npx", ["--yes", "wrangler@4", ...args], options);
const list = (args) => {
  const text = wrangler(args, { capture: true });
  return JSON.parse(text.slice(text.search(/^\[/m)));
};
const step = (text) => console.log(`\n🐸 ${text}`);

step("Finding the guestbook database");
const find = () => list(["d1", "list", "--json"]).find((db) => db.name === NAME);
let db = find();
if (!db) {
  wrangler(["d1", "create", NAME, "--location", "weur", "--update-config=false"]);
  db = find();
}
if (!db?.uuid) {
  console.error("Couldn't find the database after making it.");
  process.exit(1);
}
const config = fs.readFileSync(CONFIG, "utf8");
fs.writeFileSync(CONFIG, config.replace(/"database_id": "[^"]*"/, `"database_id": "${db.uuid}"`));

step("Building the site");
fs.rmSync("public", { recursive: true, force: true }); // old pages would hang around otherwise
run("npm", ["run", "build"]);

step("Setting up the database tables");
wrangler(["d1", "migrations", "apply", "DB", "--remote"]);

step("Sending the site to Cloudflare (the first time takes a while)");
wrangler(["deploy"]);

if (!list(["secret", "list", "--format", "json"]).some((secret) => secret.name === "GUESTBOOK_KEY")) {
  step("Make up a long guestbook password and paste it here (it stays hidden). Save it somewhere safe!");
  wrangler(["secret", "put", "GUESTBOOK_KEY"]);
}

step("Done! The address is the workers.dev one just above.");
