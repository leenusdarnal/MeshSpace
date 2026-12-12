# Contributing

## Setup

Use Node.js 22.17 or newer.

```bash
npm install
npm run dev
```

Commit the generated `package-lock.json` after installing dependencies for the first time. Once it is committed, use `npm ci` for reproducible clean installs.

## Quality checks

```bash
npm run check
npm run build
npm run verify
```

For substantial changes, add targeted tests and update the relevant documentation. Review the complete diff before committing.

## Engineering standard

Follow the repository instructions in [AGENTS.md](AGENTS.md) and the ForgeKit [Make No Mistakes Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/MAKE-NO-MISTAKES.md). A generated file or successful compile is not proof that the feature behaves correctly.
