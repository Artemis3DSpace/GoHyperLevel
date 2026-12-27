# Third-Party Notices

This repository includes verbatim MIT-licensed source files from Open Mercato under
`web/src/om-v090/vendor/`, copied from https://github.com/open-mercato/open-mercato at tag
`v0.9.0` (commit `f451ce4c390087f90d5314e002e9d009d5339e08`). The design tokens in
`web/src/om-v090/om-tailwind.css` come from the same release (`apps/mercato/src/app/globals.css`),
with only scoping selectors changed. The English strings come from the v0.9.0 module dictionaries.
No code or packages from `@open-mercato/enterprise` or any commercial Enterprise package are included.

Files under `web/src/om-v090/vendor/` that are reached only through type-only imports carry one added
first line, `// @ts-nocheck`, so the GoHyperLevel typecheck can skip server-only modules. They are erased
at build time and are not part of the browser bundle. All runtime UI files are byte-identical to v0.9.0.

---

## Open Mercato

MIT License

Copyright (c) 2025-2026 Open Mercato contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

