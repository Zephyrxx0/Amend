import fs from "fs";
import path from "path";

const rateLimitMap = {
  "src/app/api/heatmap/route.ts": "heatmapLimiter",
  "src/app/api/issues/route.ts": "issuesLimiter",
  "src/app/api/issues/nearby/route.ts": "issuesLimiter",
  "src/app/api/leaderboard/route.ts": "issuesLimiter",
  "src/app/api/users/route.ts": "issuesLimiter",
  "src/app/api/dashboard/admin/route.ts": "issuesLimiter",
  "src/app/api/dashboard/repairer/route.ts": "issuesLimiter",
  "src/app/api/auth/session/route.ts": "authLimiter",
  "src/app/api/user/me/route.ts": "authLimiter",
  "src/app/api/user/sync/route.ts": "authLimiter",
};

for (const [file, limiter] of Object.entries(rateLimitMap)) {
  const filePath = path.join(process.cwd(), file);
  if (!fs.existsSync(filePath)) continue;
  let content = fs.readFileSync(filePath, "utf-8");

  if (!content.includes(limiter + ".check")) {
    if (!content.includes(limiter)) {
      content = `import { ${limiter} } from "@/lib/rate-limit";\n` + content;
    }
    const rateLimitBlock = `\n  // RATE LIMITER\n  const ip = (request?.headers?.get("x-forwarded-for") ?? "anonymous").split(",")[0].trim();\n  const { allowed } = ${limiter}.check(\`${file.split('/')[3]}:\${ip}\`);\n  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });\n`;
    
    content = content.replace(/export async function (GET|POST|PUT|DELETE)\((.*?)\) \{/, (match, method, args) => {
       if (args === "") {
          return `export async function ${method}(request: Request) {${rateLimitBlock}`;
       } else if (args.startsWith("request")) {
          return `export async function ${method}(${args}) {${rateLimitBlock}`;
       } else if (args.startsWith("req")) {
          return `export async function ${method}(${args}) {${rateLimitBlock.replace(/request\?/g, 'req?')}`;
       } else {
          return `export async function ${method}(${args}) {${rateLimitBlock}`;
       }
    });

    fs.writeFileSync(filePath, content, "utf-8");
  }
}
