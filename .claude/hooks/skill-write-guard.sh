#!/bin/sh
# Keeps a command's file writes inside one folder of the repository, for as long as that command is the
# last one typed. Claude Code runs it from the hooks in the Claude copy of /feature-plan, /prototype and
# /vision; a host without skill hooks never runs it, and the skill's prose rule is all there is (DESIGN-RECORD §50).
#
#   sh skill-write-guard.sh <command> <folder>
#
#   PreToolUse on Edit|Write|NotebookEdit   refuses a path inside the project and outside <folder>/
#   UserPromptExpansion                     a typed command: <command> arms the guard, any other lifts it
#
# A skill's hooks stay registered until the conversation is cleared, not until the skill is done, so the
# second event is what ends the guard: the command that follows /feature-plan writes where it needs to.
# The lift records the prompt that typed it. In a later prompt the transcript has the last word: a
# resumed conversation keeps its session, so a lift can outlive the hooks that wrote it, and <command>
# typed again since then arms the guard whatever the lift says.
# A path outside the project — a temporary file — is not this guard's business. Tool-owned: `update`
# replaces it.
command=$1
folder=${2%/}
input=$(cat)

field() {
  printf '%s\n' "$input" | sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -n 1
}

session=$(field session_id | tr -cd 'A-Za-z0-9_-')
state="${TMPDIR:-/tmp}/claude-skill-guard"
lifted="$state/${session:-none}.$command"

case $(field hook_event_name) in
  UserPromptExpansion)
    if [ "$(field command_name)" = "$command" ]; then
      rm -f "$lifted"
    else
      mkdir -p "$state" && field prompt_id > "$lifted"
    fi
    exit 0
    ;;
  PreToolUse) ;;
  *) exit 0 ;;
esac

# The last command typed into this conversation, as the transcript records it.
last_typed() {
  grep -F '"role":"user","content":"<command-message>' "$(field transcript_path)" 2>/dev/null |
    sed -n 's/.*<command-name>\([^<]*\)<\/command-name>.*/\1/p' | tail -n 1
}

if [ -e "$lifted" ]; then
  [ "$(cat "$lifted")" = "$(field prompt_id)" ] && exit 0
  [ "$(last_typed)" = "/$command" ] || exit 0
  rm -f "$lifted"
fi

refuse() {
  echo "/$command writes only under $folder/ in this repository: $1. The guard lifts when another command is typed or the conversation is cleared." >&2
  exit 2
}

target=$(field file_path)
[ -n "$target" ] || target=$(field notebook_path)
[ -n "$target" ] || refuse "this call names no path the guard could check"
case $target in
  /*) ;;
  *) target="$(field cwd)/$target" ;;
esac
case "$target/" in
  */../*|*/./*) refuse "$target is not a plain path" ;;
esac

project=${CLAUDE_PROJECT_DIR:-$(field cwd)}
project=${project%/}
case $target in
  "$project/$folder"/*) exit 0 ;;
  "$project" | "$project"/*) refuse "$target is outside it" ;;
esac
exit 0
