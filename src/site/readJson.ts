export async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw Error(response.statusText);
  return response.json();
}
