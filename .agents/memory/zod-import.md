---
name: Zod import convention
description: api-server must use "zod" not "zod/v4" — the subpath resolves differently in this workspace.
---

In `artifacts/api-server`, always import Zod as:

```ts
import { z } from "zod";
```

**Never** use `"zod/v4"` — the workspace's version of Zod does not export that subpath correctly in a CJS/ESM mixed build. The generated `@workspace/api-zod` schemas also use `"zod"`.

**Why:** Discovered during initial API server build — `zod/v4` import caused runtime module-not-found errors even though TypeScript accepted it.
