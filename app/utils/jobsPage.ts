export type JobsPage = { order: 'desc' | 'asc'; cursor: string | null; offset: number };

// The indexer refuses deeper offsets; past this, pages are reached with cursors.
export const MAX_JOBS_OFFSET = 10_000;

export const newestJobsPage = (): JobsPage => ({ order: 'desc', cursor: null, offset: 0 });

export const jobsPageQuery = (page: JobsPage) =>
  `&order=${page.order}${page.cursor ? `&cursor=${page.cursor}` : page.offset ? `&offset=${page.offset}` : ''}`;
