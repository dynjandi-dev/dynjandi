---
"@dynjandi/cli": patch
---

Adds `dynjandi import uploadcare`, which copies a team's stored Uploadcare files into a Dynjandi project from their own machine, with credentials read from the environment. Imported files get new ids; the JSON Lines report it writes maps each Uploadcare UUID to its new id.
