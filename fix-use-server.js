import fs from "fs";
import path from "path";

function fixUseServer(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, "utf-8");
  if (content.includes('"use server";')) {
    let newContent = content.replace(/"use server";\n?/g, "");
    newContent = '"use server";\n' + newContent;
    fs.writeFileSync(filePath, newContent, "utf-8");
  }
}

const files = [
  "src/app/actions/issues.ts",
  "src/app/actions/verify.ts",
  "src/app/actions/status.ts",
  "src/app/actions/complaint.ts",
  "src/app/actions/insights.ts",
  "src/app/actions/admin.ts",
  "src/lib/services/issue.service.ts",
  "src/lib/services/ai.service.ts",
  "src/lib/services/storage.service.ts",
  "src/lib/services/email.service.ts",
  "src/lib/services/gamification.service.ts",
  "src/lib/services/status.service.ts",
  "src/lib/services/verification.service.ts"
];

files.forEach(f => fixUseServer(path.join(process.cwd(), f)));
