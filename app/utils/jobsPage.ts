export type JobsPage = { order: 'desc' | 'asc'; cursor: string | null };

export const newestJobsPage = (): JobsPage => ({ order: 'desc', cursor: null });

export const jobsPageQuery = (page: JobsPage) =>
  `&order=${page.order}${page.cursor ? `&cursor=${page.cursor}` : ''}`;
