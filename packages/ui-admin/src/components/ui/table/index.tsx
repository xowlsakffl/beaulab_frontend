"use client";

import React, { ReactNode } from "react";
import { useTableHeaderFollow } from "../../tables/useTableHeaderFollow";

interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  children: ReactNode;
  stickyHeader?: boolean;
  lastRowBorder?: boolean;
}

interface TableHeaderProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: ReactNode;
  topBorder?: boolean;
}

interface TableBodyProps extends React.HTMLAttributes<HTMLTableSectionElement> {
  children: ReactNode;
}

interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  children: ReactNode;
}

interface TableCellProps
  extends React.ThHTMLAttributes<HTMLTableCellElement>, React.TdHTMLAttributes<HTMLTableCellElement> {
  children: ReactNode;
  isHeader?: boolean;
}

const Table: React.FC<TableProps> = ({ children, className, stickyHeader = false, lastRowBorder = true, ...props }) => {
  const ref = React.useRef<HTMLTableElement>(null);
  useTableHeaderFollow(ref, stickyHeader);
  return (
    <table
      ref={ref}
      className={`admin-data-table isolate min-w-full ${lastRowBorder ? "[&>tbody>tr:last-child>td]:border-b [&>tbody>tr:last-child>td]:border-gray-200" : ""} ${className ?? ""}`}
      {...props}
    >
      {children}
    </table>
  );
};

const TableHeader: React.FC<TableHeaderProps> = ({ children, className, topBorder = false, ...props }) => {
  return (
    <thead
      {...props}
      className={`relative z-20 border-b-0 bg-gray-50 text-xs after:pointer-events-none after:absolute after:inset-x-0 after:content-[''] [&>tr>th]:h-10 [&>tr>th]:py-1 ${topBorder ? "after:inset-y-0 after:border-y after:border-gray-200" : "after:bottom-0 after:h-px after:bg-gray-200"} ${className ?? ""}`}
      style={{ ...props.style, transform: "translateY(var(--table-header-offset, 0px))" }}
    >
      {children}
    </thead>
  );
};

const TableBody: React.FC<TableBodyProps> = ({ children, className, ...props }) => {
  return (
    <tbody className={className} {...props}>
      {children}
    </tbody>
  );
};

const TableRow: React.FC<TableRowProps> = ({ children, className, ...props }) => {
  return (
    <tr className={className} {...props}>
      {children}
    </tr>
  );
};

const TableCell: React.FC<TableCellProps> = ({ children, isHeader = false, className, ...props }) => {
  if (isHeader) {
    return (
      <th className={className ?? ""} {...props}>
        {children}
      </th>
    );
  }

  return (
    <td className={`text-sm ${className ?? ""}`} {...props}>
      {children}
    </td>
  );
};

export { Table, TableHeader, TableBody, TableRow, TableCell };
