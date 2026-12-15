import { vi } from "vitest";

/** テスト用: PostgREST の応答 */
export interface MockResponse {
  data?: unknown;
  error?: { code?: string; message: string } | null;
}

/**
 * supabase-js のクライアントを模したもの。
 * `from(table)` のメソッドチェーンを記録し、await したときに `respond` の結果を返す。
 */
export function createSupabaseMock(
  respond: (call: {
    table: string;
    ops: [string, unknown[]][];
  }) => MockResponse,
) {
  const calls: { table: string; ops: [string, unknown[]][] }[] = [];

  function builder(table: string) {
    const call = { table, ops: [] as [string, unknown[]][] };
    calls.push(call);
    const proxy: Record<string, unknown> = new Proxy(
      {},
      {
        get(_target, prop: string) {
          if (prop === "then") {
            const result = respond(call);
            return (resolve: (v: unknown) => void) =>
              resolve({
                data: result.data ?? null,
                error: result.error ?? null,
              });
          }
          return (...args: unknown[]) => {
            call.ops.push([prop, args]);
            return proxy;
          };
        },
      },
    );
    return proxy;
  }

  const rpc = vi.fn();
  const client = { from: vi.fn(builder), rpc };
  return { client, calls, rpc };
}

/** 記録した呼び出しから、最初に呼ばれた操作の引数を取り出す */
export function argsOf(
  call: { ops: [string, unknown[]][] },
  op: string,
): unknown[] | undefined {
  return call.ops.find(([name]) => name === op)?.[1];
}
