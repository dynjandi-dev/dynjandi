#!/bin/sh
# https://github.com/baldurpan/ai-workflow/blob/main/DESIGN-RECORD.md#59-a-comment-carries-a-url-and-gate-2-checks-the-diff
#
# Usage: sh context/comment-check.sh [<base>]
#
# Prints every comment the change added that carries no http(s):// URL, as <path>:<line>: <text>, and
# exits 1 if there is one, 0 if there is none, 2 if it cannot run. The change is the working tree,
# untracked files included, against the merge base of <base> and HEAD; <base> defaults to HEAD.

ref=${1:-HEAD}

top=$(git rev-parse --show-toplevel 2>/dev/null) || {
  echo "comment-check: not inside a git repository" >&2
  exit 2
}
cd "$top" || exit 2

base=$(git merge-base "$ref" HEAD 2>/dev/null) || {
  echo "comment-check: no merge base between $ref and HEAD" >&2
  exit 2
}

owned=context/.state/manifest.json

{
  git -c core.quotePath=false diff -U0 -M --no-color --no-ext-diff --src-prefix=a/ --dst-prefix=b/ "$base"
  git -c core.quotePath=false ls-files --others --exclude-standard | sed 's/^/UNTRACKED /'
} | LC_ALL=C awk -v q="'" -v owned="$owned" '
function unquote(p,    out, i, c, n) {
  sub(/\t$/, "", p)
  if (p !~ /^".*"$/) return p
  p = substr(p, 2, length(p) - 2)
  out = ""
  for (i = 1; i <= length(p); i++) {
    c = substr(p, i, 1)
    if (c != "\\") { out = out c; continue }
    c = substr(p, ++i, 1)
    if (c == "t") out = out "\t"
    else if (c == "n") out = out "\n"
    else if (c ~ /[0-7]/) { n = (c * 64) + (substr(p, i + 1, 1) * 8) + substr(p, i + 2, 1); i += 2; out = out sprintf("%c", n) }
    else out = out c
  }
  return out
}

function read_owned(    line, key) {
  while ((getline line < owned) > 0) {
    if (line ~ /^  "managedFiles": \{/) { inside = 1; continue }
    if (!inside) continue
    if (line ~ /^  \}/) break
    if (line !~ /^    "/) continue
    key = line
    sub(/^    "/, "", key)
    sub(/": ".*$/, "", key)
    gsub(/\\"/, "\"", key)
    gsub(/\\\\/, "\\", key)
    tool[key] = 1
  }
  close(owned)
}

BEGIN { read_owned() }

function family(path,    base, ext, n, parts) {
  n = split(path, parts, "/")
  base = parts[n]
  if (base ~ /^(Makefile|GNUmakefile|Dockerfile|Containerfile|Gemfile|Rakefile|Podfile|Brewfile|Vagrantfile|Justfile|justfile|Procfile)$/) return "hash"
  if (base ~ /^Dockerfile\./) return "hash"
  if (base !~ /\./) return ""
  ext = base
  sub(/^.*\./, "", ext)
  ext = tolower(ext)
  if (ext ~ /^(c|h|cc|cpp|cxx|hpp|hh|hxx|m|mm|cs|java|kt|kts|scala|groovy|gradle|go|swift|dart|js|jsx|mjs|cjs|ts|tsx|mts|cts|proto|sol|jsonc|json5|scss|less|sass|zig)$/) return "c"
  if (ext == "rs") return "rust"
  if (ext == "php") return "php"
  if (ext == "css") return "css"
  if (ext ~ /^(py|pyi)$/) return "python"
  if (ext ~ /^(rb|sh|bash|zsh|fish|ps1|psm1|pl|pm|r|yml|yaml|toml|tf|tfvars|hcl|nix|ex|exs|cr|jl|cmake|coffee|mk|conf|cfg|properties)$/) return "hash"
  if (ext ~ /^(sql|lua|hs|elm)$/) return "dash"
  if (ext ~ /^(html|htm|xml|svg|xhtml)$/) return "markup"
  if (ext ~ /^(vue|svelte|astro)$/) return "component"
  return ""
}

function directive(text) {
  sub(/^[ \t\n\/*!-]+/, "", text)
  if (text ~ /^@(ts-|phpstan-|psalm-)/) return 1
  if (text ~ /^@(license|preserve|jsx|jsxImportSource|jsxRuntime|jsxFrag|flow|noflow|vite-ignore|refresh|vitest-environment|jest-environment|format|noformat|generated|type|typedef|param|arg|argument|returns|return|template|callback|property|prop|enum|satisfies|import|overload|this|extends|augments|implements|deprecated|internal|var|throws|codeCoverageIgnore)([^A-Za-z0-9_-]|$)/) return 1
  if (text ~ /^(eslint|global |globals |biome-ignore|prettier-ignore|deno-lint-ignore|deno-fmt-ignore|dprint-ignore|oxlint-|tslint:|jshint|stylelint-|markdownlint|cspell:|spell-checker:|svelte-ignore|webpack[A-Z]|#__PURE__|#__NO_SIDE_EFFECTS__|# sourceMappingURL=|<reference |<amd-)/) return 1
  if (text ~ /^(istanbul|c8|v8) ignore/) return 1
  if (text ~ /^(noqa|nosec|NOLINT|nolint|lint:ignore|go:|\+build|shellcheck |hadolint |tflint-ignore|checkov:|yamllint |rubocop:|frozen_string_literal:|swiftlint:|phpcs:|noinspection|clang-format )/) return 1
  if (text ~ /^(type|pylint|pyright|mypy|ruff|fmt|isort|pragma|flake8|coverage|encoding|coding):/) return 1
  if (text ~ /^(SPDX-License-Identifier|Copyright|\([cC]\) |©)/ || text ~ /Licensed under/) return 1
  return 0
}

function emit(start, stop, text, own, kind) {
  if (kind == "doc" || directive(text)) { last_own_stop = -1; return }
  if (own && kind == "line" && last_own_stop == start - 1 && ncomments > 0) {
    cstop[ncomments] = stop
    ctext[ncomments] = ctext[ncomments] "\n" text
    last_own_stop = stop
    return
  }
  ncomments++
  cstart[ncomments] = start
  cstop[ncomments] = stop
  ctext[ncomments] = text
  last_own_stop = (own && kind == "line") ? stop : -1
}

function scan(path, fam,    line, n, i, len, c, two, three, state, delim, endmark, bstart, btext, bown, bkind, own, rest, k) {
  ncomments = 0
  last_own_stop = -1
  state = "code"
  n = 0
  while ((getline line < path) > 0) {
    n++
    sub(/\r$/, "", line)
    if (n == 1 && line ~ /^#!/) continue
    len = length(line)
    i = 1
    if (state == "str") state = "code"
    if (state == "block") btext = btext "\n"
    own = 1
    while (i <= len) {
      c = substr(line, i, 1)
      two = substr(line, i, 2)
      three = substr(line, i, 3)
      if (state == "block") {
        if (substr(line, i, length(endmark)) == endmark) {
          emit(bstart, n, btext, bown, bkind)
          state = "code"
          i += length(endmark)
          own = 0
          continue
        }
        btext = btext c
        i++
        continue
      }
      if (state == "str" || state == "multi") {
        if (c == "\\") { i += 2; continue }
        if (substr(line, i, length(delim)) == delim) { state = "code"; i += length(delim); continue }
        i++
        continue
      }
      if (c == "\\") { i += 2; own = 0; continue }
      if (fam == "python" && (three == "\"\"\"" || three == q q q)) { state = "multi"; delim = three; i += 3; own = 0; continue }
      if ((fam == "c" || fam == "rust" || fam == "php" || fam == "css" || fam == "dash" || fam == "component") && two == "/*") {
        bkind = (substr(line, i + 2, 1) == "!" || (substr(line, i + 2, 1) == "*" && substr(line, i + 3, 1) != "/" && substr(line, i + 3, 1) != "*")) ? "doc" : "block"
        state = "block"; endmark = "*/"; bstart = n; btext = ""; bown = own; i += 2; continue
      }
      if ((fam == "markup" || fam == "component") && substr(line, i, 4) == "<!--") {
        state = "block"; endmark = "-->"; bstart = n; btext = ""; bown = own; bkind = "block"; i += 4; continue
      }
      if ((fam == "c" || fam == "rust" || fam == "php" || fam == "component") && two == "//" && (i == 1 || substr(line, i - 1, 1) != ":")) {
        three = substr(line, i + 2, 1)
        emit(n, n, substr(line, i + 2), own, (three == "!" || (three == "/" && substr(line, i + 3, 1) != "/")) ? "doc" : "line"); i = len + 1; continue
      }
      if ((fam == "hash" || fam == "python" || fam == "php") && c == "#" && (i == 1 || substr(line, i - 1, 1) ~ /[ \t;]/)) {
        if (!(fam == "php" && substr(line, i + 1, 1) == "[")) { emit(n, n, substr(line, i + 1), own, "line"); i = len + 1; continue }
      }
      if (fam == "dash" && two == "--") { emit(n, n, substr(line, i + 2), own, "line"); i = len + 1; continue }
      if (c == "\"" || c == "`" || (c == q && fam != "rust")) {
        delim = c
        state = (c == "`") ? "multi" : "str"
        i++
        own = 0
        continue
      }
      if (c !~ /[ \t]/) own = 0
      i++
    }
  }
  close(path)
  if (state == "block") emit(bstart, n, btext, bown, bkind)
}

/^\+\+\+ / && prev ~ /^--- / {
  prev = $0
  file = unquote(substr($0, 5))
  if (file == "/dev/null") { file = ""; next }
  sub(/^b\//, "", file)
  if (!(file in seen)) { seen[file] = 1; files[++nfiles] = file }
  next
}
{ prev = $0 }
/^@@ / {
  if (file == "") next
  spec = $3
  sub(/^\+/, "", spec)
  count = 1
  if (index(spec, ",")) { count = substr(spec, index(spec, ",") + 1) + 0; spec = substr(spec, 1, index(spec, ",") - 1) }
  for (k = 0; k < count; k++) added[file, spec + k] = 1
  next
}
/^UNTRACKED / {
  file = unquote(substr($0, 11))
  if (!(file in seen)) { seen[file] = 1; files[++nfiles] = file }
  whole[file] = 1
  file = ""
  next
}
/^diff --git / { file = ""; next }

END {
  found = 0
  for (f = 1; f <= nfiles; f++) {
    path = files[f]
    if (path in tool) continue
    fam = family(path)
    if (fam == "") continue
    scan(path, fam)
    for (j = 1; j <= ncomments; j++) {
      if (ctext[j] ~ /https?:\/\/[^ \t\n]/) continue
      hit = (path in whole)
      for (k = cstart[j]; !hit && k <= cstop[j]; k++) if ((path, k) in added) hit = 1
      if (!hit) continue
      first = ctext[j]
      gsub(/\n[ \t\/*!#-]*\n/, "\n", first)
      sub(/^[ \t\n\/*!#-]+/, "", first)
      sub(/\n.*/, "", first)
      sub(/[ \t]+$/, "", first)
      if (length(first) > 100) first = substr(first, 1, 97) "..."
      print path ":" cstart[j] ": " first
      found = 1
    }
  }
  exit found
}
'
