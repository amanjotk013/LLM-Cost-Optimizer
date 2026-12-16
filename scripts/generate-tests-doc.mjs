import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const rootDir = process.cwd();
const outPath = path.join(rootDir, "TESTS.md");
const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
const reportFile = path.join(os.tmpdir(), `tokendiet-vitest-${process.pid}.json`);

try {
  execSync(`${npxCmd} vitest run --reporter=json --outputFile="${reportFile}"`, {
    cwd: rootDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

  const report = JSON.parse(fs.readFileSync(reportFile, "utf8"));
  const runDate = new Date(report.startTime || Date.now()).toISOString().slice(0, 10);

  const lines = [
    "# TokenDiet Test Suite",
    "",
    `> Auto-generated from live Vitest execution via \`scripts/generate-tests-doc.mjs\`.`,
    `> Run date: **${runDate}** | Status: **${report.success ? "PASS" : "FAIL"}** | Passed: **${report.numPassedTests}/${report.numTotalTests}** tests across **${report.numTotalTestSuites}** suites`,
    "",
    "## Summary by File",
    "",
    "| File | Suite | Passed | Failed | Duration (ms) |",
    "| :--- | :--- | ---: | ---: | ---: |",
  ];

  for (const fileResult of report.testResults) {
    const relPath = path.relative(rootDir, fileResult.name).replace(/\\/g, "/");
    const assertions = fileResult.assertionResults || [];
    const passed = assertions.filter((a) => a.status === "passed").length;
    const failed = assertions.filter((a) => a.status === "failed").length;
    const duration = Math.round((fileResult.endTime ?? 0) - (fileResult.startTime ?? 0));
    const suiteTitle = assertions[0]?.ancestorTitles?.[0] ?? relPath;
    lines.push(`| \`${relPath}\` | ${suiteTitle} | ${passed} | ${failed} | ${duration} |`);
  }

  lines.push("", "## Test Cases", "");

  for (const fileResult of report.testResults) {
    const relPath = path.relative(rootDir, fileResult.name).replace(/\\/g, "/");
    lines.push(`### \`${relPath}\``, "");
    lines.push("| Status | Test | Duration (ms) |");
    lines.push("| :--- | :--- | ---: |");
    for (const assertion of fileResult.assertionResults || []) {
      const statusIcon = assertion.status === "passed" ? "PASS" : "FAIL";
      const dur = Math.round(assertion.duration ?? 0);
      lines.push(`| ${statusIcon} | ${assertion.fullName} | ${dur} |`);
    }
    lines.push("");
  }

  fs.writeFileSync(outPath, lines.join("\n"), "utf8");
  console.log(`Generated ${outPath}`);
} finally {
  if (fs.existsSync(reportFile)) {
    fs.unlinkSync(reportFile);
  }
}
