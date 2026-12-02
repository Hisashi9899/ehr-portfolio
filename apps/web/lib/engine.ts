// エンジン（FastAPI）へのクライアント。失敗時は null を返す（画面側でフォールバック）。

const ENGINE_URL = process.env.ENGINE_URL ?? "http://localhost:8000";

export async function callEngine<T = unknown>(path: string, ctx: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${ENGINE_URL}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(ctx),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
