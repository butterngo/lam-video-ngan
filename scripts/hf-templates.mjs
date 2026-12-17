// Lists the hyperframes templates: id, length range, what data fits. `npm run templates`
import { listTemplates } from "./hf-lib.mjs";
for (const t of listTemplates()) console.log(`${t.id.padEnd(22)} ${String(t.minSec).padStart(4)}-${String(t.maxSec).padEnd(3)}s  ${t.title} - ${t.whenToUse}`);
