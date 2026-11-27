import React from "react";
import TableCell from "@mui/material/TableCell";
import TableSortLabel from "@mui/material/TableSortLabel";

const SortableTableCell = ({
  label,
  sortKey,
  sortBy,
  sortDirection = "asc",
  onSort,
  align,
  ...cellProps
}) => {
  const isActive = Boolean(sortKey) && sortBy === sortKey;

  return (
    <TableCell
      align={align}
      sortDirection={isActive ? sortDirection : false}
      {...cellProps}
    >
      <TableSortLabel
        active={isActive}
        direction={isActive ? sortDirection : "asc"}
        onClick={() => onSort?.(sortKey)}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );
};

export default SortableTableCell;
