---
"@dynjandi/cli": patch
---

`dynjandi dev` now reads the project key from `X-Project-Key` only, as the live service does: a request with only `X-Public-Key` is `401 Missing X-Project-Key`, and when both headers are sent `X-Project-Key` decides instead of a `400`.
