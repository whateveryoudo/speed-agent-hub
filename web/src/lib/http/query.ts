export type QueryPrimitive = string | number | boolean | null | undefined;

export type QueryValue = QueryPrimitive | QueryPrimitive[] | null | undefined;

export type QueryParams = Record<string, QueryValue>;

export function appendQueryParams(url: URL, query: QueryParams): URL {
  if (!query) {
    return url;
  }

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        url.searchParams.append(key, String(item));
      }
      continue;
    }

    url.searchParams.set(key, String(value));
  }
  return url;
}
