/**
 * Prints all column IDs / titles / types for the configured Monday board.
 * Use this to find MONDAY_DECORATION_PO_COL and any other column IDs.
 *
 *   npm run monday:list-columns
 */
import { fetchBoardColumns } from "../src/lib/monday/client";

async function main() {
  const cols = await fetchBoardColumns();
  const pad = (s: string, n: number) => s.padEnd(n);
  console.log(pad("ID", 30), pad("TITLE", 40), "TYPE");
  console.log("-".repeat(90));
  for (const c of cols) {
    console.log(pad(c.id, 30), pad(c.title, 40), c.type);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
