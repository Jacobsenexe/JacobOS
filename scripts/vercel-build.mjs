import { execSync } from "node:child_process";

function run(command, env = process.env) {
  execSync(command, { stdio: "inherit", env });
}

run("npx prisma generate");

const dbUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL;

if (dbUrl && dbUrl.trim().length > 0) {
  run("npx prisma db push --skip-generate", {
    ...process.env,
    DATABASE_URL: dbUrl,
  });
} else {
  console.log(
    "[vercel-build] DATABASE_URL is not set; skipping `prisma db push`."
  );
}

run("npx next build");
