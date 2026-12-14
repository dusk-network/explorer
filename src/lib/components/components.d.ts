type PrimaryNames = Map<string, { name: string; url: string } | null>;
type LoadState = { error: Error | null; loading: boolean; retry?: () => void };
type SearchMiss = { query: string; res: Error; suggestion?: string };
type Children = import("svelte").Snippet;
