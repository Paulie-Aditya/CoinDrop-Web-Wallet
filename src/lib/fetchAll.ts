interface Page<T> {
  rows: T[];
  nextCursor: string | null;
}

/** Every row of a newest-first, cursor-paged list. `isPast` stops at the first page that
 *  reaches beyond the wanted range. Cursors are offsets, so a row that arrives meanwhile
 *  pushes one onto the next page again: ids are kept unique. */
export async function fetchAll<T extends { id: string | number }>(
  fetchPage: (cursor: string | null) => Promise<Page<T>>,
  { isPast, onProgress }: { isPast?: (row: T) => boolean; onProgress?: (count: number) => void } = {},
): Promise<T[]> {
  const rows = new Map<T["id"], T>();
  let cursor: string | null = null;
  do {
    const page: Page<T> = await fetchPage(cursor);
    for (const row of page.rows) if (!rows.has(row.id)) rows.set(row.id, row);
    onProgress?.(rows.size);
    cursor = page.rows.some((row) => isPast?.(row)) ? null : page.nextCursor;
  } while (cursor !== null);
  return [...rows.values()];
}
