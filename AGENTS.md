# librus-api

TypeScript library which scrapes Librus Synergia. Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing code: it holds the standards, the test layout and the release process.

- Sources are in `src/`. `lib/` is generated, do not edit it.
- Run `npm run check` before finishing. Run its parts one after another: they rebuild `lib/`.
- Results, errors and requests are public API: do not change them, or snapshots, unintentionally.
- Never contact the real Librus. Tests use `test/fake-librus`.
- When the public API changes, update `README.md` and `skills/librus-api/SKILL.md`. `test/docs.test.ts` checks the README examples against the fake Librus.
