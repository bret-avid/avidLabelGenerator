/**
 * Monday.com GraphQL wrapper. Server-only — never import in client components.
 * Adapted from avid-production-os.
 */

const MONDAY_API_URL = "https://api.monday.com/v2";

function getToken(): string {
  const token = process.env.MONDAY_API_TOKEN;
  if (!token) throw new Error("MONDAY_API_TOKEN not set");
  return token;
}

export function getBoardId(): string {
  const id = process.env.MONDAY_BOARD_ID;
  if (!id) throw new Error("MONDAY_BOARD_ID not set");
  return id;
}

export interface MondayGraphQLError {
  message: string;
  extensions?: Record<string, unknown>;
}

export class MondayApiError extends Error {
  constructor(public errors: MondayGraphQLError[], public query: string) {
    super(`Monday API error: ${errors.map((e) => e.message).join("; ")}`);
  }
}

export async function mondayQuery<T = unknown>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(MONDAY_API_URL, {
    method: "POST",
    headers: {
      Authorization: getToken(),
      "Content-Type": "application/json",
      "API-Version": "2024-01",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) throw new Error(`Monday HTTP ${res.status}: ${await res.text()}`);
  const body = (await res.json()) as { data?: T; errors?: MondayGraphQLError[] };
  if (body.errors?.length) throw new MondayApiError(body.errors, query);
  if (!body.data) throw new Error("Monday API returned no data");
  return body.data;
}

export interface OrderPrefill {
  itemId: string;
  itemName: string;
  soNumber: string | null;
  cusPo: string | null;
  style: string | null;
  colour: string | null;
}

/**
 * Look up items on the board by DECORATION PO column value.
 * Returns all matching rows (a PO can have multiple lines with different styles/colours).
 */
export async function findByDecorationPo(po: string): Promise<OrderPrefill[]> {
  const boardId = getBoardId();
  const decoPoCol = process.env.MONDAY_DECORATION_PO_COL;
  if (!decoPoCol) throw new Error("MONDAY_DECORATION_PO_COL not set");

  const soCol = process.env.MONDAY_SO_COL || "text15";
  const cusPoCol = process.env.MONDAY_CUS_PO_COL || "text3";
  const styleCol = process.env.MONDAY_STYLE_COL || "text32";
  const colourCol = process.env.MONDAY_COLOUR_COL || "text1";

  const returnedCols = JSON.stringify([soCol, cusPoCol, styleCol, colourCol]);

  const query = `
    query ($board_id: ID!, $col_id: String!, $val: String!) {
      items_page_by_column_values(
        board_id: $board_id,
        columns: [{column_id: $col_id, column_values: [$val]}],
        limit: 50
      ) {
        items {
          id
          name
          column_values(ids: ${returnedCols}) { id text }
        }
      }
    }
  `;

  const data = await mondayQuery<{
    items_page_by_column_values: {
      items: Array<{
        id: string;
        name: string;
        column_values: Array<{ id: string; text: string | null }>;
      }>;
    };
  }>(query, { board_id: boardId, col_id: decoPoCol, val: po });

  return data.items_page_by_column_values.items.map((item) => {
    const byId: Record<string, string | null> = {};
    for (const cv of item.column_values) byId[cv.id] = cv.text;
    return {
      itemId: item.id,
      itemName: item.name,
      soNumber: byId[soCol]?.trim() || null,
      cusPo: byId[cusPoCol]?.trim() || null,
      style: byId[styleCol]?.trim() || null,
      colour: byId[colourCol]?.trim() || null,
    };
  });
}

export async function fetchBoardColumns(): Promise<
  Array<{ id: string; title: string; type: string }>
> {
  const query = `
    query ($board_id: ID!) {
      boards(ids: [$board_id]) { columns { id title type } }
    }
  `;
  const data = await mondayQuery<{
    boards: Array<{ columns: Array<{ id: string; title: string; type: string }> }>;
  }>(query, { board_id: getBoardId() });
  return data.boards[0].columns;
}
