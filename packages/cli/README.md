# @dynjandi/cli

The Dynjandi command line. `dynjandi setup` sets up a Dynjandi project for your app and writes its key to a
file Git ignores, so no one copies or prints a key. `dynjandi dev` runs a local Dynjandi server, so your app
and your tests can upload and fetch images without the live service. `dynjandi import uploadcare` copies the
stored files of an Uploadcare project into a Dynjandi project.

```sh
npx @dynjandi/cli setup           # set up the project for this directory (see "dynjandi setup" below)
```

The other commands, `dynjandi import uploadcare` (see [below](#dynjandi-import-uploadcare)) and:


```sh
dynjandi dev                      # 1. start the server (Docker starts the renderer)
```

```ts
// 2. point the SDK at it
import { createClient } from "@dynjandi/sdk";

const dynjandi = createClient({
  projectKey: process.env.DYNJANDI_PROJECT_KEY ?? "dynjandi-local",
  origin: process.env.DYNJANDI_ORIGIN ?? "http://127.0.0.1:4600",
});
```

```sh
dynjandi dev -- pnpm test         # 3. run your tests against it; the server stops when they end
```

Step 3 sets `DYNJANDI_ORIGIN` and `DYNJANDI_PROJECT_KEY` for the command, stops the server and the renderer
container when the command exits, and exits with the command's code.

**Status: on npm.** `npx @dynjandi/cli <command>` runs it with nothing installed, and `npm i -D @dynjandi/cli`
puts `dynjandi` in your project's scripts. Every version after the first is published by
[`publish-cli.yml`](../../.github/workflows/publish-cli.yml) when a release changes `version` here, through npm
trusted publishing with provenance and no token. Variants are rendered by the Dynjandi renderer, which `dev`
starts with Docker, or you can name one that is already running with `--renderer-url`. The renderer's image is
private until the organization makes it public, so until then only an account that can read it can use the Docker
default.

**Where it was run.** The `dynjandi dev` quick start (steps 1 to 3) has been run on macOS. For `dev`, Linux is
covered by CI for the parts that need no Docker; the Docker path has not run on a CI runner yet. Windows has not been
tried for `dev`, and nothing here claims it works there. `dynjandi setup` has not been run against the live
management API: its tests use a stub of it, and CI runs them on Linux, macOS and Windows (see
[Platforms and limits](#platforms-and-limits)). `dynjandi import uploadcare` has not been run against a live Uploadcare
project or the live service either: its tests and its end-to-end test use stubs of Uploadcare, and `dynjandi dev` as the
destination.

## Using Dynjandi from a coding agent

[`packages/agent-skills`](https://github.com/dynjandi-dev/dynjandi/tree/main/packages/agent-skills) holds
agent skills that teach a coding agent to run `dynjandi dev`, `dynjandi setup` and `dynjandi import` and use the SDK. They install from the GitHub repository, per
vendor: see the [install guide](https://github.com/dynjandi-dev/dynjandi/blob/main/packages/agent-skills/README.md#install).

## Run it from a checkout

```sh
pnpm install --frozen-lockfile
pnpm --filter @dynjandi/cli run build
node packages/cli/dist/cli.js dev
```

Node 22 or newer.

## `dynjandi setup`

`dynjandi setup` finds the Dynjandi project for the directory you are in (or creates it) and writes its
`DYNJANDI_PROJECT_KEY` and `DYNJANDI_PROJECT_ID` to an env file that your app reads and Git does not track. The
key is never printed, never put in an argument, and never saved anywhere else.

```sh
npx @dynjandi/cli setup
```

It prints a link, opens it in your browser, and carries on once you have signed in and approved. A CI job has no one
to approve anything: it sets `DYNJANDI_API_KEY` instead (see *The credential*).

```text
Created the project my-app (3f2a9c) and wrote DYNJANDI_PROJECT_KEY and DYNJANDI_PROJECT_ID to .env.local.
```

`npx @dynjandi/cli` fetches the published package, so nothing needs installing first.

Run it again and it changes nothing: it reads `DYNJANDI_PROJECT_ID` from the env file, finds the same project,
and says so. The one exception is a `.gitignore` that covers the env file but not its temporary file (one an earlier
version wrote, say): the first re-run adds the temporary file's entry, described under *Which file, and Git*. An agent should pass `--json`, which prints the result as one JSON object, and `--dry-run` first
if it wants to see what would happen:

```sh
npx @dynjandi/cli setup --json
npx @dynjandi/cli setup --dry-run
npx @dynjandi/cli setup --project my-project
npx @dynjandi/cli setup --name my-app
npx @dynjandi/cli setup --file config/app.env
npx @dynjandi/cli setup --force
```

### The credential

By default the credential is **your approval in the browser**. `setup` asks the dashboard for a one-time code
(the device-authorization grant, RFC 8628), prints `Approve this setup at <link>. The page shows the code
ABCD-EFGH.` on standard error, tries to open the link (`open` on macOS, `rundll32 url.dll,FileProtocolHandler` on
Windows, `xdg-open` elsewhere, never through a shell, and only for an `https://app.dynjandi.dev/` link), and polls
until you approve. If the browser does not open (SSH, a container, a server without a desktop) the printed link is
enough. You sign in, pick the workspace and approve; the credential it gets lasts 300 seconds, is held in memory for
that run, and is never written. Ctrl-C stops it with nothing changed. If you deny it, or the link (valid for 10
minutes) expires, `setup` exits `3`.

**An agent, or `--json`, has no one to wait for.** When standard input or standard error is not a terminal, or
`--json` is given, `setup` does not wait. It prints the link and exits `4` at once, so an agent that only sees output
when the command exits can show it to the person:

```text
Open https://app.dynjandi.dev/device?user_code=ABCD-EFGH and approve code ABCD-EFGH, then run this command again. The link expires in 10 minutes.
```

or, with `--json`, `{"status":"approval-pending","approval":{"url":"...","code":"ABCD-EFGH","expiresAt":"..."}}`. The
agent shows the link, the person approves it, and the agent runs the **same command again**. The second run waits up
to 60 seconds, then continues and finishes; or exits `4` again with the same link if the person has not yet approved;
or exits `3` if the link was denied or has expired. A person who runs it again at a terminal instead is waited for
as on a first run: the link is shown again, and the run waits until the link expires. Between the two runs the
one-time code is in `.dynjandi/setup-approval.json` (mode `0600` on macOS and Linux). That is the directory `dynjandi dev` keeps out of
Git with its own `.gitignore`, and `setup` creates it the same way. The file is deleted as soon as its code is used
or dead. The token is never written to any file. A `--dry-run` asks for the approval too, because its read-only calls
need a credential, so it can leave that file.

**CI sets `DYNJANDI_API_KEY`** to a **workspace** API key, made on the API keys page of the dashboard (not a project
key). With it set, nothing about approval runs. With `CI` set and no key, `setup` exits `3` and names the variable,
without starting an approval, because a CI job has no person to approve anything.

```sh
export DYNJANDI_API_KEY=dyn_...   # a workspace API key, from the API keys page of the dashboard
```

There is no option for the key, because an option lands in the process list and the shell history; `--api-key` is a
usage error that says so. Nothing is saved. A key the API refuses (`401`) exits `3`. After an approval, a `401` means
the 300 seconds ran out, and the message says so: run the command again.

### Options

| Option | Does |
|---|---|
| `--project <id>` | use that project; no such project in your workspace is an error |
| `--name <name>` | use the project with that name, or create it. Not together with `--project` |
| `--file <path>` | the file to write, relative to the working directory |
| `--force` | replace a different key or project id already in the env file, or let `--project` / `--name` disagree with the id it holds |
| `--dry-run` | do every check and every read-only call, then say what a real run would do and change nothing |
| `--json` | print the result as one JSON object |
| `--help` | print the help |

The file option is `--file`, not `--env-file`: Node reads `--env-file` itself, even after the command name, and
when that file does not exist yet it stops with `node: <file>: not found` and exit `9` before `setup` starts.
When the file does exist, `setup` refuses `--env-file` as a usage error that names `--file`.

### Which project

In this order:

1. `--project <id>`.
2. `--name <name>`.
3. The `DYNJANDI_PROJECT_ID` already in the env file, so a plain re-run in the same directory reconnects.
4. The `name` in `./package.json`, else the directory's name.

For a name (2 and 4), names are compared trimmed and ignoring the case of A-Z, the way the dashboard keeps them
unique in a workspace. No project has it: one is created. One has it: that one is used, and the summary shows
its stored name, which may differ in case. A create that finds the name taken a moment earlier uses the project
that took it. `setup` never makes a second project with a name the workspace already has. If the create's
answer is lost, or is a server error (`5xx`) that may have come after the project was made, the message says the
project may exist; running the same command again finds it by name.

### Which file, and Git

The env file is `--file`, else an existing `.env.local`, else an existing `.env`, else a new `.env.local`.
Inside a Git repository, before anything is created:

- a file Git **tracks** is refused, and the message gives `git rm --cached <file>`;
- a file Git does not ignore gets the entry `/<file name>` in the `.gitignore` beside it (created if needed,
  keeping its line endings);
- the temporary file the key sits in until the rename gets the entry `/<file name>.*.tmp` there whenever nothing
  ignores it already, even when the env file itself is ignored;
- Git is then asked again about both, and if a rule still keeps either from being ignored, `setup` refuses and
  names the rule;
- outside a repository there is nothing to commit the file to, so it is written, and `setup` says once that a
  repository created later must ignore it.

A symbolic link is refused: pass the file it points to. Only the two `DYNJANDI_PROJECT_*` lines are changed; every
other line, comment and line ending stays. The file is replaced atomically (a temporary file beside it, then a
rename) and comes out mode `0600` on macOS and Linux. A different key or id already in the file belongs to
another project, so it is refused unless you pass `--force`.

### The result

One sentence on standard output; everything else (the `.gitignore` entry, notes) is on standard error, and a run
that fails after writing the `.gitignore` entry still reports it there, before the error. With
`--json`, one object:

```json
{"dryRun":false,"project":{"id":"3f2a9c","name":"my-app","action":"create"},"envFile":{"path":".env.local","action":"write"},"gitignore":"add"}
```

`project.action` is `create` or `use`; `envFile.action` is `write` or `none` (nothing needed changing);
`gitignore` is `add`, `none` or `no-repo`. A dry run reports the same words with `dryRun: true`, and
`project.id` is `null` when it would create the project. The object never holds a credential. An error is one
line on standard error that names the fix.

| Exit code | When |
|---|---|
| `0` | done, or `--help`, or a dry run that a real run would carry out |
| `1` | a failure: the API refused or failed, or a Git or file check refused |
| `2` | a usage error |
| `3` | no usable credential: no key in CI, a malformed or refused key, or an approval denied or expired |
| `4` | waiting for approval in the browser: show the link, then run the same command again |

The order is the guarantee: the env file and Git are checked before the credential is asked for (a person is never
asked to approve a run that would then fail on a tracked file). A refusal before the `.gitignore` entry is written
has changed nothing in your project, and a pending approval has changed nothing outside `.dynjandi/`, where it keeps
the one-time code (above).

### Platforms and limits

`setup` is written for macOS, Linux and Windows and runs on Node 22 and later. CI runs the setup tests on Linux,
macOS and Windows with Node 24, and on Linux with Node 22 as well.

This prevents accidental exposure: a key does not travel through a transcript, a commit or a log. It does not
contain a compromised agent with shell access, which can still read the env file. If another program edits the env
file at the very moment `setup` replaces it, the replace can win.

## `dynjandi import uploadcare`

Copies the stored files of an Uploadcare project into a Dynjandi project: it lists them, downloads each original
and uploads it. It runs on your machine and nothing is installed on a server. Nothing is deleted or changed in
Uploadcare, and it makes no request to Uploadcare but the listing and the downloads.

**The files get new Dynjandi ids, not their Uploadcare UUIDs.** The report (below) maps each Uploadcare UUID to
the id it was given, so a URL that held a UUID has to be rewritten through the report.

`import` is newer than the other commands: a published `@dynjandi/cli` whose `--help` does not list `import`
predates it, and you run it [from a checkout](#run-it-from-a-checkout) until a release that does.

```sh
dynjandi import uploadcare --dry-run     # 1. list, and say how many files and bytes would move
dynjandi import uploadcare --limit 2     # 2. a trial run of two files
dynjandi import uploadcare               # 3. the whole project
```

### The credentials

All four come from the environment. There is no option for a key, because an option lands in the process list and
the shell history: `--public-key`, `--secret-key`, `--project-key`, `--api-key`, `--key`, `--token` and `--secret` are
a usage error that names the variable to set. A `.env` file is not read; use your shell or `node --env-file`.

| Variable | Is | Goes to |
|---|---|---|
| `UPLOADCARE_PUBLIC_KEY` | your Uploadcare project's public key | `api.uploadcare.com` |
| `UPLOADCARE_SECRET_KEY` | its secret key | `api.uploadcare.com` only |
| `DYNJANDI_PROJECT_KEY` | the Dynjandi project key (`dynjandi setup` writes it) | the Dynjandi origin only |
| `DYNJANDI_ORIGIN` | the Dynjandi origin; default `https://cdn.dynjandi.dev` | |

The originals are downloaded from the URL Uploadcare's listing names, with no `Authorization` header, so neither key
goes there. Every line the command prints passes a redaction of the keys. `DYNJANDI_ORIGIN` must be an `https` URL
without a user name or password; plain `http` is accepted only for `localhost`, `127.x.x.x` and `[::1]`, where
`dynjandi dev` listens, because the project key is sent to it. Anything else is exit `2`. A dry run uploads nothing,
so it needs the two Uploadcare variables only and does not read the other two.

### Options

| Option | Does |
|---|---|
| `--dry-run` | lists, then says how many files and bytes would move and how many are skipped; downloads, uploads and writes nothing, the report included |
| `--limit <n>` | stops after `n` files have been attempted (at least 1), for a trial run; a file skipped as not an image or as already imported is not an attempt |
| `--concurrency <n>` | files in flight at once, 1 to 16 (default 4). Each file is held in memory, so peak memory is this times your project's largest file |
| `--report <path>` | where the report goes (default `dynjandi-import.jsonl` in the working directory) |
| `--json` | prints the summary as one JSON object on standard output |
| `--help` | prints the usage |

The first argument is the source and the only one is `uploadcare`; another is a usage error. Progress is one line per
file on standard error, with or without `--json`.

### What is imported, skipped and failed

The listing is the project's **stored, not removed** files, oldest upload first. A file that is not stored is
temporary and Uploadcare deletes it, so it is not moved.

- **Imported**: the original was downloaded and Dynjandi answered `201`.
- **Skipped, not an image**: Uploadcare says `is_image` is false (a PDF, say). It is not downloaded. Every other file
  is sent, and Dynjandi's own answer is the verdict on whether it is a supported image.
- **Skipped, already imported**: the report already says this UUID was imported.
- **Failed**, and the run goes on: the download answered a non-success status, or Dynjandi refused this file (an
  unsupported image, an empty file, or one over the maximum size), or a listing entry was malformed.
  A failed request is retried up to 5 attempts in all (a wait of 1 second, doubling to 30, or the server's
  `Retry-After`) before the file counts as failed. Every `429`, `5xx` and network failure is retried on Uploadcare's
  side. The upload to Dynjandi is retried only where Dynjandi did not take the file: a `429`, a `503`, or a connection
  that was never made. Another `5xx`, a timeout or a connection lost mid-upload can come after the file was stored, so
  that file counts as failed at once, with a reason that says so. A re-run tries it again, so check the project for a
  copy first if duplicates matter.
- **The run stops** when every later file would fail the same way: `401` from Dynjandi (the project key is refused:
  exit `3`), `402` or a `413` that says the project's storage quota is full, a refused or failed listing, or a
  report that cannot be written (exit `1`; `401` from Uploadcare is exit `3`). The files in flight finish and are
  recorded, so more than one can fail in the run that stops.

### The report and resuming

The report is a JSON Lines file, one object per file, written as the file finishes (an interruption leaves a valid
file):

```json
{"uuid":"22240276-2f06-41f8-9411-755c8ce926ed","status":"imported","id":"b7feafb6-1ab5-4e55-9014-9d8ad969714b","bytes":642,"name":"pineapple.jpg"}
{"uuid":"0f1d4c8e-5b6a-4c3d-9e2f-1a2b3c4d5e6f","status":"skipped","name":"menu.pdf","reason":"not an image"}
```

`status` is `imported`, `skipped` or `failed`; `id` and `bytes` are on an imported file and `reason` on the others.
It holds filenames and ids and no credential, and it is appended to, never rewritten. It is the mapping from an
Uploadcare UUID to the new id. Run the same command again after an interruption or a failure: every UUID the report
says was imported is skipped, a failed file is tried again, and no file is uploaded twice because of a restart.
The command checks that the report is writable before the first upload, because an upload with no line to record it
would be repeated. A dry run reads the report and writes nothing.

### The result

One sentence on standard output (a dry run says how many files and bytes would be imported). With `--json`, one
object:

```json
{"dryRun":false,"imported":2,"skippedNotImage":1,"skippedAlreadyImported":0,"failed":1,"bytes":806,"report":"dynjandi-import.jsonl","stopped":null}
```

`bytes` is what was uploaded. In a dry run `report` is `null` and `wouldImport` and `wouldBytes` (the sizes the
listing gave) are present. `stopped` is the reason the run ended early, or `null`. The object never holds a
credential. An error is one line on standard error that names the fix.

| Exit code | When |
|---|---|
| `0` | every file was imported or skipped, or `--help`, or a dry run |
| `1` | at least one file failed, or the run stopped (a full storage quota, a failed listing, a report that cannot be written) |
| `2` | a usage error, or a `DYNJANDI_ORIGIN` that is not accepted |
| `3` | a credential is missing, or Uploadcare or Dynjandi refused it |

## `dynjandi dev`

```sh
dynjandi dev [options]
dynjandi dev [options] -- <command> [args...]
```

| Option | Meaning | Default |
|---|---|---|
| `--port <n>` | port to listen on; `0` takes a free one and the ready line shows it | `4600`; `0` under `--` |
| `--data-dir <path>` | where files are kept | `.dynjandi` in the working directory |
| `--project-key <key>` | the key the server accepts | `dynjandi-local` |
| `--renderer-url <url>` | a renderer that is already running (`http:` or `https:`), instead of starting one with Docker | starts one with Docker |
| `--no-renderer` | run without a renderer; variant URLs answer `502` (cannot be combined with `--renderer-url`) | off |
| `--max-file-size <bytes>` | largest upload accepted | `26214400` |
| `--allow-host <name>` | also answer to this `Host` name (repeatable; an exact DNS name, no port, no wildcard; see *Host names*) | none |
| `--containers` | also let containers reach the server (see *From containers*) | off |
| `--json` | print the ready line as one JSON object (see *Output and exit codes*) | off |
| `--help` | print the options | |

Without a renderer flag, `dev` starts the renderer with Docker (see *The renderer*). The server listens on
`127.0.0.1` only, and there is no `--host`: it takes no address of your choosing, because an address such as `0.0.0.0` would put an unauthenticated server and a printed key on your network. The one flag that listens anywhere else is `--containers` (see *From containers*), and it never listens on a wildcard address. A request for a `Host` name the server does not know is refused (see *Host names*).

### From containers

`--containers` is for an app that runs in a Docker container and calls this server. `dev` runs
`docker network inspect bridge` once, reads the default bridge's gateway (its IPv4 one, when the bridge also
has an IPv6 subnet), and listens on:

- `127.0.0.1`, as always; and
- the gateway too, but only when this machine holds that address. That is Docker Engine on Linux, where the
  gateway is typically `172.17.0.1`. On Docker Desktop (macOS) no interface holds it, so `dev` listens on
  `127.0.0.1` alone and a container reaches it as `host.docker.internal`.

Both listeners use one port; with `--port 0` the loopback one takes a free port and the other takes the same,
and when that port is taken on the gateway `dev` tries another, up to five ports in all. `dev` never
listens on `0.0.0.0` or `::`, which reach every network the machine is on. Both listeners accept the same `Host`
names and the same project key as without the flag, the default `dynjandi-local` included. The second listener
is for this machine and its containers, not for other machines; on Linux, check that your firewall does not
publish the bridge address.

The origin a container uses is `http://<gateway>:<port>` where `dev` listens on the gateway, and
`http://host.docker.internal:<port>` otherwise. `dev` reports it in three places, and only with `--containers`: a
`containers: <origin>` part first in the ready line's parentheses, `containerOrigin` in `--json`, and
`DYNJANDI_CONTAINER_ORIGIN` in the environment of a command under `--`. It exits `1` with one line on standard
error when `docker` is missing or its inspect fails, and when the gateway is not an IP address or is `0.0.0.0` or
`::`. A port already in use on the gateway fails the same way, naming `--port` (with `--port 0`, after the five
ports). A compose file that uses it is in *From an app in a container*.


### Host names

The server answers only when the request's `Host` is an IP address, `localhost` or a name under `.localhost`,
`host.docker.internal` (the name a container on Docker Desktop reaches your machine by), or a name you add with
`--allow-host <name>`. The port is ignored and case does not matter. Any other name gets
`421 {"error":"Host not allowed"}`, and one line on standard error quotes the refused host and names
`--allow-host`. The check runs before every route, `/health` included.

It exists because the default key is printed and documented. A web page that has used DNS rebinding to point its
own domain at `127.0.0.1` looks same-origin with the server, and without the check it could upload with that key
and read the answers. Such a page sends its own name in `Host`, which is not on the list. If you reach the server
by a name of your own, such as an `/etc/hosts` alias, add it: `dynjandi dev --allow-host dev.test`.

### The renderer

By default `dev` needs Docker on `PATH` and its daemon running. It uses
`ghcr.io/dynjandi-dev/renderer:0.2.0`, pinned by digest. It asks Docker whether the image is here
(`docker image inspect`) and pulls it only if it is not: the first pull is about 100 MB and its progress is
printed on standard error, and every later start makes no registry request, so it works offline. It runs the
image with `docker run --rm --read-only --tmpfs /tmp --sig-proxy=false`, its port published
on `127.0.0.1` only, under the name `dynjandi-renderer-<pid>-<random>`. `--sig-proxy=false` keeps a Ctrl-C,
which reaches `docker run` from the terminal too, from stopping the container under a command that is still
finishing: only `dev` stops it. There is no option to run another image;
to use a renderer you built yourself, start it and pass `--renderer-url`.

`dev` waits up to 60 seconds, counted from when the container starts (the pull does not count), for the
renderer's `GET /health` to answer, and only then prints the ready line, which names the image:
`renderer: docker (ghcr.io/dynjandi-dev/renderer:0.2.0)`. It stops the container when you press Ctrl-C, on
`SIGTERM`, and when start-up fails. Whatever `docker` prints stays off standard output.

Every container carries the label `dev.dynjandi.cli.owner=<hostname>:<pid>`. If `dev` is killed hard (`kill -9`),
its container keeps running; the next `dev` lists the containers with that label and stops each one that
this machine started and whose process is gone. A container of a `dev` that is still running, or one started on
another host, is left alone.

Each failure exits `1`, prints one line on standard error that names the fix and offers `--renderer-url <url>`
(a renderer you already run, such as a CI service container) and `--no-renderer` (run without one; variant URLs
answer `502`), and leaves standard output empty:

| Failure | The line says |
|---|---|
| `docker` is not on `PATH` | that `docker` was not found, and to install and start Docker |
| the daemon is not running | Docker's first line of standard error, and to start Docker |
| the image cannot be pulled, for example you cannot read it | Docker's first line of standard error, and a link to *If the image cannot be pulled* below |
| the renderer does not become healthy in 60 seconds, or its container exits | the last lines the container printed |

### If the image cannot be pulled

Today the renderer image can be read by accounts in the `dynjandi-dev` organization only; it becomes public
with `dynjandi-dev/dynjandi-core#373`. Until then, if you are not in the organization, the pull is denied and
Docker's first line of standard error says so. Two ways round it need no image:

- `--renderer-url <url>` uses a renderer that is already running (see *In CI, and with Docker Compose*).
- `--no-renderer` runs without one; variant URLs answer `502`.

If your account can read the image, sign in once with `docker login ghcr.io` (a personal access token with
`read:packages` as the password) and start `dev` again. Signing in does nothing for an account that cannot read
it. Once the image is public, no sign-in is needed.

### The project key

`POST /upload` and `GET /files/{id}` need the project key, as the live service does. The default is
`dynjandi-local`; `--project-key <key>` replaces it. The server reads it from `X-Project-Key` only, as the
service does, and treats an empty header as absent. It does not read `X-Public-Key`, the key's former header.

| Request | Answer |
|---|---|
| no key, or an empty one, or only `X-Public-Key` | `401 {"error":"Missing X-Project-Key"}` |
| any other key | `401 {"error":"Invalid project key"}` |

The key opens a server on your own machine that holds your own files, so the ready line prints the default key.
A key you pass with `--project-key` is never printed, on standard output or standard error.

### Routes

Every error is `{"error": "<message>"}` with `Cache-Control: no-store`, as in the
API description (`packages/spec/openapi.yaml`).

| Request | Answer |
|---|---|
| `POST /upload` | `201 {"file","id","url","focalX","focalY"}`, with `url` set to `/<id>`. The request is `multipart/form-data` with a `file` part and, optionally, both `focalX` and `focalY` (0 to 1). No point is chosen for you: without both, the point is `null`. |
| `GET /files/{id}` | `200` with the file's record: `id`, `contentType`, `bytes`, `originalFilename`, `source` (`"upload"`), `focalX`, `focalY`, `createdAt`. Needs the key. |
| `GET /<id>` | `200` with the original bytes under the type they were uploaded with. Needs no key. |
| `GET /<id>/-/<operations>` | A variant: the original, transformed by the renderer. See *Variant URLs*. |
| `GET /health` | `200 {"ok":true,"service":"dynjandi-dev","version":"<this CLI's version>","renderer":"docker"\|"url"\|"none"}`. No key. It tells a `dev` server from anything else on the port, and whether variants can render. |
| any request with a `Host` the server does not know | `421 {"error":"Host not allowed"}`, before any route; see *Host names* |
| any other `GET` | `404` |
| any other method | `405 {"error":"Method not allowed"}` |

The errors of `POST /upload` are `400` (`Expected multipart/form-data`, `Invalid multipart body`,
`No file provided`, `Both focalX and focalY are required`, `Invalid focal coordinates`) and `413`
(`File exceeds maximum allowed size`, once the file is larger than `--max-file-size`). An id that is not a
lowercase UUID, or that is unknown, is `404 {"error":"File not found"}`.

Originals carry `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff` and
`Content-Security-Policy: default-src 'none'; sandbox`, so an uploaded SVG or HTML file is shown under its own
type but cannot run script on the server's origin. The server sends no CORS headers: upload and read from
your server, not from a browser page, as with the live service.

### Variant URLs

`GET /<id>/-/<operations>` takes the same operation chain as the live service, for example
`/<id>/-/resize/800x600/format/webp` (the grammar is in `packages/spec/openapi.yaml`, *Variant URL grammar*).
The server parses the chain with `@dynjandi/transform-grammar` (pinned to `0.3.0`), and only then looks for the
file. It sends the original's bytes to `POST /transform` on the renderer, with the parsed chain in the
`X-Dynjandi-Ops` header (base64url of its JSON), and answers with the renderer's bytes and `Content-Type`.
Variants carry the same three headers as originals. Nothing is cached on the server: each request renders
again, and the browser keeps what it fetched. There is no `Accept` negotiation: the chain's `format` decides
the type, or the renderer does when the chain names none.

| Request | Answer |
|---|---|
| a chain that does not parse, or `/<id>/-/` with none | `400` with the grammar's message, such as `Unknown operation: bogus`; the renderer is not called |
| an unknown id | `404 {"error":"File not found"}` |
| the renderer answers `4xx` or `504` | the same status and message, such as `400 Unsupported input format` |
| the renderer is unreachable or answers anything else | `502 {"error":"Renderer unavailable"}`; standard error names the URL |
| the renderer does not answer within 30 seconds | `504 {"error":"Render request timed out"}` |
| started with `--no-renderer` | `502`, with a message naming `--no-renderer` |

With `--renderer-url`, `dev` asks the renderer's `GET /health` once at start-up and warns on standard error if
it does not answer; it starts either way. The renderer is unauthenticated, so run it on your own machine only.

**How close a local render is to production.** A local render matches production on dimensions, `Content-Type`
and status, but not on bytes: the renderer's `entropy` and `attention` crops, for one, can pick windows that
differ by a few hundred pixels. Do not use it for pixel-exact comparison.

### The data directory

Files live in `.dynjandi/` in the directory you start `dev` from (or in `--data-dir`):

```
.dynjandi/.gitignore                  holds `*`, so git ignores the directory and the file itself
.dynjandi/files/<id>/original         the uploaded bytes
.dynjandi/files/<id>/record.json      the record `GET /files/{id}` returns
```

`dev` writes the `.gitignore` the first time it uses the directory, and leaves one that is already there
alone. If git already tracks files in the directory, it warns on standard error. A file is written under a
temporary name and renamed, and its record is written last, so a record always means a whole file; temporary
leftovers from a crash are removed at start and nothing else is ever deleted. To start again, remove the
directory.

### In CI, and with Docker Compose

**GitHub Actions: run `dev` on the runner.** A GitHub-hosted Ubuntu runner has Docker: the Ubuntu 24.04 runner
image's software list names Docker Client and Docker Server 28.0.4
([`actions/runner-images`, Ubuntu2404-Readme.md](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md),
read 2026-11-12). So `dev` starts the renderer itself, with the image it pins, and nobody copies a digest. While
the image is private, sign in first with a token that can read it (`GHCR_READ_TOKEN` is a secret you create;
nothing in this repository holds one), and drop that step once the image is public.

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: echo "$GHCR_READ_TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
        env:
          GHCR_READ_TOKEN: ${{ secrets.GHCR_READ_TOKEN }}
      # ... set up Node and your package manager, install your dependencies, then:
      - run: npx @dynjandi/cli@0.1 dev -- pnpm test
```

`dev -- <tests>` waits for the renderer, runs your tests against `DYNJANDI_ORIGIN`, and stops the server and
the container on the way out, so there is no background process or wait loop.

**GitHub Actions: a service container, when you would rather not have `dev` start the renderer.** The job can
run the renderer as a service container, which a step reaches at `localhost:<port>`, and name it with
`--renderer-url`. Service containers need a Linux runner, and `options` takes `docker create` options except
`--network`, so `--read-only --tmpfs /tmp` goes there. This and the compose recipe below are the only places a
digest is copied: pin the same tag and digest `dev` uses (`RENDERER_IMAGE` in
`packages/cli/src/dev/renderer-image.ts`) and update it when the CLI's pin moves. While the image is private, the
service needs `credentials` that can read it; once it is public, drop them.

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      renderer:
        image: ghcr.io/dynjandi-dev/renderer:0.2.0@sha256:0231fbce1d35499bfeafb1b238951b164aafd6d3c61a491f0b27ee7d10e5b7d6
        ports:
          - 8080:8080
        options: --read-only --tmpfs /tmp
        credentials:
          username: ${{ github.actor }}
          password: ${{ secrets.GHCR_READ_TOKEN }}
    steps:
      - uses: actions/checkout@v4
      # ... set up Node and your package manager, install your dependencies, then:
      - run: npx @dynjandi/cli@0.1 dev --renderer-url http://localhost:8080 -- pnpm test
```

If the runner has no Docker at all, use `--no-renderer`: every variant URL
answers `502`, and the rest of the server works.

**Docker Compose.** Also for a setup where `dev` does not start the renderer: run it in your project's compose
file and start `dev` on the host against it. Like the service container above, this copies the digest, and
nothing outside these two recipes asks you to. Publish the port on `127.0.0.1` only: the renderer is
unauthenticated.

```yaml
services:
  renderer:
    image: ghcr.io/dynjandi-dev/renderer:0.2.0@sha256:0231fbce1d35499bfeafb1b238951b164aafd6d3c61a491f0b27ee7d10e5b7d6
    ports:
      - "127.0.0.1:8080:8080"
    read_only: true
    tmpfs:
      - /tmp
```

```sh
docker compose up -d renderer
dynjandi dev --renderer-url http://127.0.0.1:8080 -- pnpm test
```

### From an app in a container

This is the recipe for an app that runs in a container (in your own compose file) and uses `dynjandi dev` on
your machine. The app needs two origins, because the container and your browser reach `dev` by different names:
`createClient`'s `origin` and `apiOrigin` (see the SDK README).

| | What it is | Who uses it | Set by `dev` as |
|---|---|---|---|
| `origin` | `http://127.0.0.1:<port>` | your browser, which loads the image URLs the SDK hands out | `DYNJANDI_ORIGIN` |
| `apiOrigin` | `http://host.docker.internal:<port>`, or `http://<gateway>:<port>` on Linux Engine | the container, for `upload` and `getFile` | `DYNJANDI_CONTAINER_ORIGIN` |

`dev` runs on the host, not as a compose service: there is no published CLI image, and `dev` starts the
renderer with the Docker CLI. Start it with `--containers` and run compose under it (`--`), so compose reads
the origins and the key from the environment `dev` gives it, and nobody copies a port or a key:

```sh
dynjandi dev --containers -- docker compose up --no-log-prefix
```

Two files in a fresh directory, plus any image named `photo.png`. `apiOrigin` is in `@dynjandi/sdk` from 0.2.1.
Your own app installs `@dynjandi/sdk` in its image as usual, and its service only needs the `environment:` block.

`compose.yaml`:

```yaml
services:
  app:
    image: node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5
    init: true
    working_dir: /app
    volumes:
      - ./:/app
    command: sh -c "npm install --no-audit --no-fund @dynjandi/sdk@^0.2.1 && exec node app.mjs"
    environment:
      DYNJANDI_PROJECT_KEY: ${DYNJANDI_PROJECT_KEY:?run this under dynjandi dev --containers}
      DYNJANDI_ORIGIN: ${DYNJANDI_ORIGIN:?run this under dynjandi dev --containers}
      DYNJANDI_API_ORIGIN: ${DYNJANDI_CONTAINER_ORIGIN:?run this under dynjandi dev --containers}
```

`app.mjs`:

```js
import { readFile } from "node:fs/promises";
import { createClient } from "@dynjandi/sdk";

const client = createClient({
  projectKey: process.env.DYNJANDI_PROJECT_KEY,
  origin: process.env.DYNJANDI_ORIGIN, // what a browser loads
  apiOrigin: process.env.DYNJANDI_API_ORIGIN, // what this container calls
});

const photo = new File([await readFile("photo.png")], "photo.png", { type: "image/png" });
const { id } = await client.upload(photo);
console.log(client.url(id, { width: 200, format: "png" })); // open this in a browser on your machine
setInterval(() => {}, 1 << 30); // keep the server up while you look; Ctrl-C stops everything
```

Run the `dev` command above. The URL it prints starts with `http://127.0.0.1:` and loads in your browser.
Ctrl-C stops the app, the server and the renderer; `docker compose down` then removes the stopped container
and the network (it needs the same variables, so run it under `dev` too, or give it any value for each).
`init: true` and `exec` let the stop signal reach Node. Compose
interpolates `${...}` from the shell first, then from `--env-file`, then from `.env` (Docker, *Interpolation*),
and `${VAR:?message}` stops with the message when the variable is unset. So running `docker compose` without
`dev` fails at once, and an `.env` file holding another key cannot replace the one `dev` gives it.

**Alternatives.**

- Write the origin yourself: `http://host.docker.internal:<port>` for `apiOrigin`, with `dev --containers --port
  4600` so the port is fixed. Use this when compose is not run under `dev`.
- On Linux Engine, a container does not have the name `host.docker.internal` unless you add it:
  `extra_hosts: ["host.docker.internal:host-gateway"]`. The recipe above does not need it, because on Linux
  `DYNJANDI_CONTAINER_ORIGIN` is the bridge gateway's address. On Docker Desktop for Mac the same line did
  not break the clients tried, but it is not free: it adds an IPv6 address to the name (see *Where it was run*),
  so one compose file can serve both systems only if your clients cope with that.
- `network_mode: host` on the service lets one origin, `http://127.0.0.1:<port>`, serve both halves, and
  `apiOrigin` is not needed. Compose refuses `network_mode: host` together with `ports` or `networks`, and Docker
  Desktop needs version 4.34 or newer, a sign-in and a setting for it (Docker, *Host network driver*).

**Linux.** `--containers` makes `dev` listen on the bridge gateway too (see *From containers*), and a host
firewall that drops traffic from containers to the host shows as a timeout in the container. With ufw, this
allows the default bridge's subnet to reach the port (use a fixed `--port`; a compose network has its own subnet,
which `docker network inspect <name>` prints):

```sh
sudo ufw allow from 172.17.0.0/16 to any port 4600 proto tcp
```

That rule has not been run: nothing here was run on Linux.

**Next.js and other server-side image fetches.** Next.js's default image optimiser fetches `src` from the
server, and `src` is on `origin`, which from inside the container is the container itself. Either use the SDK's
`createDynjandiLoader` (it builds URLs and makes no server request), or make `origin` resolve in the container too.
`apiOrigin` is only used by `upload` and `getFile`.

**Where it was run.** The recipe above and the end-to-end test (`test:e2e`, `tests/e2e/containers.e2e.test.ts`)
were run on macOS with Docker Desktop (engine 29.9.2, Compose v5.6.1). The `host-gateway` entry was
checked separately, with `docker run` on the default bridge and the pinned `node:24.22.3-alpine` image. Without
it, `host.docker.internal` resolved to Desktop's IPv4 address (`192.168.65.254`). With `--add-host
host.docker.internal:host-gateway` (the same entry `extra_hosts` writes), `/etc/hosts` gained an IPv6 address
(`fdc4:f303:9324::254`) beside it, and `getent hosts host.docker.internal` printed only the IPv6 one, which the
default bridge cannot reach. Node `fetch`, `http.get` with family 4 and busybox `wget` still reached `dev`;
`http.get` with family 6 failed with `ENETUNREACH`. An earlier `extra_hosts` run left the name reachable, with
`/etc/hosts` listing the name once with Desktop's IPv4 address and once with an IPv6 one; which one `getent`
returns on a compose network, and whether the IPv6 one is reachable there, was not checked. From this, a client
that takes only the first address the name gives could fail, so leave the line out of a compose file used on
Docker Desktop unless you need it. No other system was run: Linux Engine,
Docker Desktop on Windows, OrbStack, Colima, Rancher Desktop, Podman, rootless Docker and a remote `DOCKER_HOST`
are untried, and on those `host.docker.internal` may not resolve in the container.

### The end-to-end test

`pnpm --filter @dynjandi/cli run test:e2e` starts the built `dynjandi dev` with the real renderer image and
drives it with the real SDK, and a second case does the same from a Node container with `--containers`. It also
runs the built `dynjandi setup` on the paths that stop before any request: `--help`, no key, `--api-key`, `--file`
for a new file, `--env-file`, and a tracked env file. A fourth file runs the built `dynjandi import uploadcare` against
the built `dynjandi dev --no-renderer` and a stub of Uploadcare, with no Docker. It is not part of `pnpm test`; `context/verify.md` lists its
preconditions.

### Run a command against the server

```sh
dynjandi dev -- pnpm test
```

Everything after the first `--` is a command and its arguments. Once the server (and the renderer) is ready,
`dev` runs the command, without a shell and with its standard input, output and error inherited, and with these
variables added to its environment:

| Variable | Value |
|---|---|
| `DYNJANDI_ORIGIN` | the server's origin, `http://127.0.0.1:<port>`; pass it to the SDK as `origin` |
| `DYNJANDI_PROJECT_KEY` | the key the server accepts: `dynjandi-local`, or your `--project-key` value |
| `DYNJANDI_CONTAINER_ORIGIN` | only with `--containers`: the origin a container uses to reach the server (see *From containers*) |

When the command exits, `dev` stops the server and the container and exits with the command's code, or with
`128 + n` if signal `n` ended it (`137` for `SIGKILL`, `143` for `SIGTERM`). `SIGTERM` sent to `dev` is
forwarded to the command, and so is `SIGINT` when `dev` is not in a terminal. A Ctrl-C in a terminal already
reaches the command, as it reaches every process in the job, so `dev` does not send it a second one (many test
runners read a second `SIGINT` as "force quit" and skip their teardown); it waits for the command instead.
Either way, `dev` then exits with whatever the command exits with. Because the server
and the container are stopped on the way out, there is nothing to wait for or tear down, which suits a script,
a CI step or an agent.

Under `--` three defaults change:

- `--port` defaults to `0`, a free port, so parallel checkouts and agents do not collide. The command learns
  it from `DYNJANDI_ORIGIN`.
- The ready line goes to standard error, so standard output carries only the command's output.
- The per-request lines are off. Failures and warnings still print on standard error.

`--` with no command is a usage error (exit `2`). A `--project-key` value reaches the command in
`DYNJANDI_PROJECT_KEY` and is printed nowhere.

**Env loaders and the inherited variable.** An app that also loads a `.env` file keeps the value `dev` gives it,
because these loaders do not override a variable that is already set in the environment:

| Loader | Keeps an inherited `DYNJANDI_PROJECT_KEY`? | Documentation |
|---|---|---|
| dotenv | Yes. `override` defaults to `false`: "Override any environment variables that have already been set on your machine with values from your .env file(s)", so without it the existing value stays. | dotenv README, *config* options, `override` |
| Next.js | Yes. "Environment variables are looked up in the following places, in order, stopping once the variable is found", and `process.env` is first, before every `.env*` file. | Next.js, *Environment Variables*, *Environment Variable Load Order* |
| Vite | Yes. "Environment variables that already exist when Vite is executed have the highest priority and will not be overwritten by `.env` files." | Vite, *Env Variables and Modes*, *.env Files* |

Vite exposes only variables that start with `VITE_` (the default `envPrefix`) to client code through
`import.meta.env`, and Next.js only those that start with `NEXT_PUBLIC_`. `DYNJANDI_ORIGIN` and
`DYNJANDI_PROJECT_KEY` have neither prefix, so they are available to server-side and config code and are not
put in a browser bundle; to use one in the browser, read it in a config file and pass it on deliberately.
Checked against the documentation on 2026-11-12.

### Point the SDK at the server

```ts
import { createClient } from "@dynjandi/sdk";

const dynjandi = createClient({
  projectKey: process.env.DYNJANDI_PROJECT_KEY ?? "dynjandi-local",
  origin: process.env.DYNJANDI_ORIGIN ?? "http://127.0.0.1:4600",
});
const { id, url } = await dynjandi.upload(file);
```

Run under `dynjandi dev -- <command>`, the two variables are set. Started on its own, the defaults match
`dev`'s; use the port from the ready line if you passed `--port 0`.

### Output and exit codes

Without `--`, standard output holds one line when the server is ready: the origin, the project key (only when
it is the default; a `--project-key` value is never printed), the data directory and the renderer. With
`--containers`, `containers: <origin>` comes first in the parentheses. Everything
else goes to standard error, one line per request with its method, path and status. Under `--`, the ready line
goes to standard error and the request lines are off (see *Run a command against the server*).

`--json` prints that line as one JSON object, for a script or an agent that started `dev` in the background:

```json
{"origin":"http://127.0.0.1:55415","projectKey":"dynjandi-local","dataDir":"/work/app/.dynjandi","renderer":{"kind":"none"}}
```

`renderer` is `{"kind":"docker","image":"<tag>"}`, `{"kind":"url","url":"<url>"}` or `{"kind":"none"}`.
`projectKey` is present only when it is the default. `containerOrigin` is present only with `--containers`. Errors stay one line on standard error.

| Exit code | When |
|---|---|
| `0` | stopped by `SIGINT` or `SIGTERM`, or `--help`; under `--`, the command exited `0` |
| `1` | a failure at run time, such as a port already in use, a renderer that Docker cannot start, or a command that cannot be started |
| `2` | a usage error: an unknown option, a value out of range, a bad URL, `--` with no command; the message is on standard error and standard output stays empty |
| the command's code | under `--`, once the command has run |
| `128 + n` | under `--`, when signal `n` ended the command |

Under `--`, `0`, `1` and `2` can also be the command's own code. They are `dev`'s own when a failure comes
before the command starts (`1` or `2`), when a stop signal arrives during start-up (`0`, and the command is not
run), and when stopping the server after the command fails (`1`, replacing the command's code).
