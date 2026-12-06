import { describe, expect, it } from "vitest";
import { UsageError } from "../../src/errors.js";
import { IMPORT_HELP, parseImportOptions } from "../../src/import/options.js";

// Expected values come from the plan (read 2026-12-06), not from the code under test:
// - D1: `import` takes the source as its first positional; `uploadcare` is the only one;
// - D3: no option carries a key; one named for a key is refused with the environment variable named, and the value
//   given is never echoed (`setup` does the same for --api-key);
// - D7: --concurrency is 1 to 16, default 4;
// - D8: --report defaults to `dynjandi-import.jsonl` in the working directory, which `run` resolves, so the parser
//   leaves it undefined when it is not given;
// - D9: --dry-run, --limit <n> (a whole number of at least 1) and --json;
// - the Phase 3 scope: usage errors for an unknown source, an unknown option, --concurrency outside 1-16 and
//   --limit below 1, each naming the fix.
function parse(...args: string[]) {
  return parseImportOptions(args);
}

function usageMessage(...args: string[]): string {
  try {
    parse(...args);
  } catch (error) {
    if (error instanceof UsageError) return error.message;
    throw error;
  }
  throw new Error("expected a UsageError");
}

describe("parseImportOptions", () => {
  it("runs the uploadcare source with the defaults", () => {
    expect(parse("uploadcare")).toEqual({
      kind: "run",
      options: {
        source: "uploadcare",
        concurrency: 4,
        limit: undefined,
        report: undefined,
        dryRun: false,
        json: false,
      },
    });
  });

  it("reads every option", () => {
    expect(
      parse(
        "uploadcare",
        "--concurrency",
        "16",
        "--limit",
        "2",
        "--report",
        "out/map.jsonl",
        "--dry-run",
        "--json",
      ),
    ).toEqual({
      kind: "run",
      options: {
        source: "uploadcare",
        concurrency: 16,
        limit: 2,
        report: "out/map.jsonl",
        dryRun: true,
        json: true,
      },
    });
  });

  it("accepts the source after the options too", () => {
    expect(parse("--dry-run", "uploadcare")).toMatchObject({
      kind: "run",
      options: { source: "uploadcare", dryRun: true },
    });
  });

  it("accepts the two ends of the concurrency range", () => {
    expect(parse("uploadcare", "--concurrency=1")).toMatchObject({
      options: { concurrency: 1 },
    });
    expect(parse("uploadcare", "--concurrency=16")).toMatchObject({
      options: { concurrency: 16 },
    });
  });

  it("returns help for --help, with or without a source", () => {
    expect(parse("uploadcare", "--help")).toEqual({ kind: "help" });
    expect(parse("--help")).toEqual({ kind: "help" });
  });
});

describe("parseImportOptions: usage errors", () => {
  it("needs a source and names the one there is", () => {
    expect(usageMessage()).toContain("uploadcare");
    expect(usageMessage("--dry-run")).toContain("uploadcare");
  });

  it("refuses an unknown source, naming the known one", () => {
    const message = usageMessage("cloudinary");
    expect(message).toContain('"cloudinary"');
    expect(message).toContain("uploadcare");
  });

  it("refuses a second positional", () => {
    expect(usageMessage("uploadcare", "extra")).toContain("extra");
  });

  it("refuses an unknown option", () => {
    expect(usageMessage("uploadcare", "--frobnicate")).toContain("--frobnicate");
  });

  it.each(["0", "17", "-1", "abc", "2.5", ""])("refuses --concurrency %j", (value) => {
    const message = usageMessage("uploadcare", `--concurrency=${value}`);
    expect(message).toContain("--concurrency");
    expect(message).toContain("1 to 16");
  });

  it.each(["0", "-3", "abc", "1.5", ""])("refuses --limit %j", (value) => {
    const message = usageMessage("uploadcare", `--limit=${value}`);
    expect(message).toContain("--limit");
    expect(message).toContain("at least 1");
  });

  it("refuses an empty --report", () => {
    expect(usageMessage("uploadcare", "--report", "")).toContain("--report");
  });

  it.each([
    ["--public-key", "UPLOADCARE_PUBLIC_KEY"],
    ["--secret-key", "UPLOADCARE_SECRET_KEY"],
    ["--project-key", "DYNJANDI_PROJECT_KEY"],
  ])("refuses %s and names %s, never the value", (option, variable) => {
    for (const args of [
      ["uploadcare", option, "sekret-value-123"],
      ["uploadcare", `${option}=sekret-value-123`],
    ]) {
      const message = usageMessage(...args);
      expect(message).toContain(option);
      expect(message).toContain(variable);
      expect(message).not.toContain("sekret-value-123");
    }
  });

  it.each(["--api-key", "--key", "--token", "--secret"])(
    "refuses %s and names all three variables",
    (option) => {
      const message = usageMessage("uploadcare", option, "sekret-value-123");
      expect(message).not.toContain("sekret-value-123");
      for (const variable of [
        "UPLOADCARE_PUBLIC_KEY",
        "UPLOADCARE_SECRET_KEY",
        "DYNJANDI_PROJECT_KEY",
      ]) {
        expect(message).toContain(variable);
      }
    },
  );
});

describe("IMPORT_HELP", () => {
  it("names every option, the three variables, the default report and the exit codes", () => {
    for (const word of [
      "--concurrency",
      "--limit",
      "--report",
      "--dry-run",
      "--json",
      "--help",
      "UPLOADCARE_PUBLIC_KEY",
      "UPLOADCARE_SECRET_KEY",
      "DYNJANDI_PROJECT_KEY",
      "DYNJANDI_ORIGIN",
      "dynjandi-import.jsonl",
      "Exit codes",
    ]) {
      expect(IMPORT_HELP, word).toContain(word);
    }
  });
});
