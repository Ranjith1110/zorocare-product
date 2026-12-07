import { useState } from 'react';

/** Client-side text search over a list of sample records. */
export const useSearch = <T,>(rows: T[], toText: (row: T) => string) => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q ? rows.filter((row) => toText(row).toLowerCase().includes(q)) : rows;
  return { query, setQuery, filtered };
};

/** Client-side exact-match filter (for a status select). `'All'` shows everything. */
export const useStatusFilter = <T,>(rows: T[], getStatus: (row: T) => string) => {
  const [status, setStatus] = useState('All');
  const filtered = status === 'All' ? rows : rows.filter((row) => getStatus(row) === status);
  const options = ['All', ...Array.from(new Set(rows.map(getStatus)))];
  return { status, setStatus, filtered, options };
};
