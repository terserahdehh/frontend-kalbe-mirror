export async function saveToDatabase(baseUrl: string, data: any) {
  const endpoint = `${baseUrl}/save-to-database/create/`
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  if (!resp.ok) {
    throw new Error(await resp.text())
  }

  return resp.json()
}