# Importing from Uploadcare

Read this when a person wants the files of an Uploadcare project in Dynjandi. The command runs on their machine,
changes nothing in Uploadcare and needs no server.

## Before you run it

- Get the CLI as [references/keys.md](keys.md#get-the-cli) says. `import` is a newer command: run
  `dynjandi import uploadcare --help` first, and if the CLI answers that `import` is unknown, the version you
  have predates it. Build the CLI from a checkout instead
  ([CLI, run it from a checkout](https://github.com/dynjandi-dev/dynjandi/blob/main/packages/cli/README.md#run-it-from-a-checkout)).
- It needs four environment variables, and **no option takes a key** (an option is a usage error, exit `2`).
  Never print, `cat` or paste any of them, and do not put one in a command line
  ([CLI, the credentials](https://github.com/dynjandi-dev/dynjandi/blob/main/packages/cli/README.md#the-credentials)):

  | Variable | Is |
  |---|---|
  | `UPLOADCARE_PUBLIC_KEY`, `UPLOADCARE_SECRET_KEY` | the Uploadcare project's keys; the person sets them |
  | `DYNJANDI_PROJECT_KEY` | the Dynjandi project key, which `dynjandi setup` writes to an env file |
  | `DYNJANDI_ORIGIN` | the Dynjandi origin; default `https://cdn.dynjandi.dev`, so leave it unset for the live service |

- If a variable is missing the command exits `3` and names it. Ask the person to set it; do not ask them to paste
  a secret into the conversation. An env file is not read by the command: start it with the shell's or Node's own
  loading, for example `node --env-file`.

## Run it in this order

```sh
dynjandi import uploadcare --dry-run --json
dynjandi import uploadcare --limit 2 --json
dynjandi import uploadcare --json
```

1. `--dry-run` lists and counts, and downloads, uploads and writes nothing. It needs only the two Uploadcare
   variables. Show the person `wouldImport`, `wouldBytes` and `skippedNotImage`, and let them decide.
2. `--limit 2` is a trial of two files. Check the exit code and the report before going on.
3. The whole project. `--concurrency <n>` (1 to 16, default 4) sets the files in flight, each held in memory;
   `--report <path>` names the report (default `dynjandi-import.jsonl` in the working directory).

Do not run step 3 without the person saying so: it uploads, and the uploads count against the project's
storage quota.

## Read the result

Standard output holds one object with `--json`; progress lines go to standard error. Its fields, with a real run's
values:

```json
{"dryRun":false,"imported":2,"skippedNotImage":1,"skippedAlreadyImported":0,"failed":1,"bytes":806,"report":"dynjandi-import.jsonl","stopped":null}
```

`bytes` is what was uploaded. A dry run has `report: null` and adds `wouldImport` and `wouldBytes`. `stopped` is
why the run ended early, or `null`. The object holds no credential.

| Exit code | Means | What to do |
|---|---|---|
| `0` | every file was imported or skipped, or a dry run | report the counts |
| `1` | a file failed, or the run stopped (a full storage quota, a failed listing, a report that cannot be written) | read `stopped`, and the lines of the report whose `status` is `failed`; run the same command again once the cause is gone |
| `2` | a usage error, or a `DYNJANDI_ORIGIN` that is not accepted | the message names the fix |
| `3` | a credential is missing or was refused, by Uploadcare or by Dynjandi | tell the person which variable; do not guess a key |

Not an image (`is_image` false in Uploadcare) is **skipped**, not failed, and is never downloaded. A file Dynjandi
refuses (an unsupported image, an empty file, one over the maximum size) is **failed** and the run goes on.

## The report, and the ids

The report is a JSON Lines file, one object per file, `{uuid, status, id, bytes, name, reason}` with `status` one
of `imported`, `skipped` or `failed`. It holds no credential. It is appended to as each file finishes, so it is
valid after an interruption.

**The files get new Dynjandi ids, not their Uploadcare UUIDs.** The report is the only map from one to the other:
tell the person to keep it, and to rewrite any URL that held a UUID through it. Do not build a Dynjandi URL from an
Uploadcare UUID.

Run the same command again after an interruption or a failure: every UUID the report says was `imported` is
skipped, so no file is uploaded twice because of a restart, and a `failed` file is tried again. A `failed` file whose
reason ends `not retried, as Dynjandi may have stored the file` may already be in the project: tell the person before
the re-run, which uploads it again. The full option
list, the retries and what stops a run are in the
[CLI README](https://github.com/dynjandi-dev/dynjandi/blob/main/packages/cli/README.md#dynjandi-import-uploadcare).
