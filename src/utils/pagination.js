const { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } = require('./constants');

/**
 * Converts a 1-based page number and a page size into SQL `LIMIT`/`OFFSET`
 * values. A missing or non-numeric page falls back to 1, and pages below 1
 * are raised to 1. A missing, non-numeric or zero page size falls back to
 * `DEFAULT_PAGE_SIZE`, and page sizes above `MAX_PAGE_SIZE` are capped to it.
 *
 * @param {number|string} [page] - 1-based page number, typically from the query string.
 * @param {number|string} [pageSize] - Number of rows per page, typically from the query string.
 * @returns {{ limit: number, offset: number }} The row limit and the number of rows to skip.
 */
function paginate(page, pageSize) {
  const p = Math.max(1, parseInt(page) || 1);
  const ps = Math.min(MAX_PAGE_SIZE, parseInt(pageSize) || DEFAULT_PAGE_SIZE);
  return { limit: ps, offset: (p - 1) * ps };
}

module.exports = { paginate };
