# Contributing

Thanks for checking out Spiral Calendar.

## Development

```bash
npm install
npm run dev
```

## Checks

Run these before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
```

## Guidelines

- Keep `src/components/curlRenderer.ts` framework-agnostic and dependency-free.
- Preserve keyboard navigation, focus states, and `prefers-reduced-motion` support.
- Avoid adding runtime dependencies unless they clearly earn their weight.
