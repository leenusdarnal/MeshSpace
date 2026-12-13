# Dependency audit policy

MeshSpace separates the dependency checks into two signals so low-severity advisories in development tooling do not block every pull request while production dependency risks remain gated.

## Required pull-request and main verification

The required `Verify MeshSpace` workflow runs:

```bash
npm audit --omit=dev --audit-level=moderate
```

This checks the dependency tree included by npm when development dependencies are omitted and fails on moderate or higher advisories.

## Scheduled full dependency review

The separate `Scheduled dependency audit` workflow runs every Monday and can also be started manually. It runs:

```bash
npm audit --audit-level=low
```

This includes development dependencies and fails on low, moderate, high or critical advisories. It is intentionally a separate security signal rather than a required pull-request check; review its findings and address applicable exposure rather than lowering its threshold to make the workflow green.

## Important boundaries

- `--omit=dev` is not a claim that build tooling is risk-free. MeshSpace is a static application and several build-time packages are declared as development dependencies; the scheduled full-tree scan covers those packages too.
- The CI-only Meshopt fixture encoder is installed at an exact version for fixture generation without saving it to the application manifest or lockfile. It is not included in the shipped application.
- Do not run `npm audit fix` automatically in a CI job. Review each advisory, the affected dependency path and the available fixed version, then update and validate the lockfile in a focused change.
