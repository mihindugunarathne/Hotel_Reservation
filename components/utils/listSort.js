export const nextSortState = (current, sortKey) => {
  if (!sortKey) return current || { sortBy: "", sortDirection: "asc" };
  return {
    sortBy: sortKey,
    sortDirection: current?.sortBy === sortKey && current?.sortDirection === "asc" ? "desc" : "asc",
  };
};

export const appendSortQuery = (url, sortState) => {
  if (!sortState?.sortBy) return url;
  const direction = sortState.sortDirection === "desc" ? "desc" : "asc";
  const joiner = String(url).includes("?") ? "&" : "?";
  return `${url}${joiner}Sorting=${encodeURIComponent(sortState.sortBy)}&SortDirection=${direction}`;
};

const compareValues = (left, right) => {
  if (left == null && right == null) return 0;
  if (left == null) return -1;
  if (right == null) return 1;
  if (typeof left === "number" && typeof right === "number") return left - right;
  if (typeof left === "boolean" && typeof right === "boolean") return Number(left) - Number(right);
  return String(left).localeCompare(String(right), undefined, { sensitivity: "base", numeric: true });
};

export const sortRows = (rows, sortState, getters) => {
  if (!Array.isArray(rows) || !sortState?.sortBy || !getters?.[sortState.sortBy]) return rows;
  const direction = sortState.sortDirection === "desc" ? -1 : 1;
  const read = getters[sortState.sortBy];
  return [...rows].sort((a, b) => compareValues(read(a), read(b)) * direction);
};
