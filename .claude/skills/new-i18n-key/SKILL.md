---
name: new-i18n-key
description: Add or rename a translated text in colorly-web, in both messages/en.json and messages/es.json. Use whenever a component needs new text.
---

# New translation key

Design: `../colorly-api/docs/frontend/i18n/localization-strategy.md`.

1. Pick the namespace by feature (`explore`, `paints`, `nav`, `common`, ...); reuse an existing key when the text means the same thing.
2. Add the key to **both** `messages/en.json` and `messages/es.json`, at the same path. Spanish is written for Spain, informal "tú". Counts use ICU plurals: `{count, plural, =0 {No paints} one {# paint} other {# paints}}`.
3. Brand and paint names are never translated; a paint shows `nameEs` in Spanish when the API has it (`paintName` in `features/paints/lib/display.ts`).
4. Run `npm test`: `messages/messages.test.ts` fails if a key exists in one language only or is empty.
