export type SearchParams = Record<string, string | string[] | undefined>;

export function queryValue(params: SearchParams, key: string) {
  const raw = params[key];
  return (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
}

export function queryChoice<const T extends readonly string[]>(
  params: SearchParams,
  key: string,
  choices: T,
  fallback: T[number],
): T[number] {
  const value = queryValue(params, key);
  return choices.includes(value as T[number]) ? (value as T[number]) : fallback;
}

export function queryPage(params: SearchParams) {
  const parsed = Number(queryValue(params, "page"));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}
