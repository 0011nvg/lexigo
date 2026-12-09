# Слова в деле

A distinct `context` mode is available in the lesson launcher, game switcher and whole-book practice for grades 2–11. The first bank contains 100 editorially reviewed prompts (ten targeted at each grade), each with three fixed choices and a single intended answer. Lower-grade examples may also be reused when the identical vocabulary entry appears in a later grade. This initial bank does not cover every dictionary word.

Only words with prepared examples enter the round. Words retain their existing IDs and use recognition scoring, retry rules, cloud session submission, history and rewards. Rounds contain up to five words. A lesson without eligible words offers an explicit separate class practice; it never silently awards progress on unrelated lesson words. All-class practice uses the same class's existing dictionary entries.

Question audio reads the incomplete phrase without revealing the missing word. Feedback supplies the completed sentence and its Russian translation. The mode is not included in the mixed final test or assignable teacher modes; those retain their existing validated rules. Existing session storage accepts the new mode without schema changes.

Validation: `node tests/context.mjs`, `node tests/context-play.mjs`, repository integrity checks and the existing Pages test suite.
