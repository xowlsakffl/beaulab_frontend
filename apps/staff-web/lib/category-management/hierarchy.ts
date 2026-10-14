type CategoryNode = { id: number; parent_id: number | null };

export function categoryAncestors<T extends CategoryNode>(row: T, byId: Map<number, T>): T[] {
  const result: T[] = [];
  const visited = new Set([row.id]);
  let parent = row.parent_id === null ? undefined : byId.get(row.parent_id);
  while (parent && !visited.has(parent.id)) {
    result.push(parent);
    visited.add(parent.id);
    parent = parent.parent_id === null ? undefined : byId.get(parent.parent_id);
  }
  return result;
}

export function includedCategoryIds<T extends CategoryNode>(rows: T[], selectedIds: number[]): Set<number> {
  const selected = new Set(selectedIds);
  const byId = new Map(rows.map((row) => [row.id, row]));
  return new Set(
    rows
      .filter((row) => selected.has(row.id) || categoryAncestors(row, byId).some((parent) => selected.has(parent.id)))
      .map((row) => row.id),
  );
}
