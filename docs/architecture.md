# アーキテクチャ

## 概要

Ganana Web は Next.js による Web フロントエンドアプリケーションです。
Next.js のサーバー側（Route Handler / Server Component / Proxy）が BFF（Backend For Frontend）を兼ね、認証とセッション管理を担います。
経緯は [ADR 0003](./adr/0003-bff-in-nextjs.md) を参照してください。

## システム構成

```
┌──────────────────────────────┐
│ Web (Next.js) on Vercel      │
│ - 画面（Server Component）   │
│ - 認証（Route Handler/Proxy）│
└──────────────┬───────────────┘
               │ HTTPS（サーバー間）
               ▼
┌──────────────────────────────┐
│ Supabase（Auth / DB）        │
└──────────────────────────────┘
```

## リポジトリ構成

本リポジトリは Web アプリケーション（画面と BFF）と、Supabase の設定・migration（`supabase/`）を管理します。詳細なディレクトリ構造は [開発ガイド](./development.md#プロジェクト構成) を参照してください。

**主要構成：**
- `src/app/` - Next.js App Router
- `src/components/` - UI コンポーネント
- `src/lib/` - ユーティリティ・スキーマ
- `supabase/` - Supabase の設定（`config.toml`）と migration
- `docs/adr/` - アーキテクチャ決定記録（ADR）
- `specs/` - 機能仕様書（speckit）
- `.specify/` - speckit 設定・開発原則

## アーキテクチャ上の設計決定

### Web と Supabase の設定を同一リポジトリで管理

- **理由**: Supabase を使うのは本リポジトリの Next.js のみであり、画面・認証・DB の変更を 1 つの PR で扱える
- **経緯**: 以前は ganana-bff（Go の BFF）で管理していたが、BFF の保留に伴い移した（[ADR 0003](./adr/0003-bff-in-nextjs.md)）

### Next.js が BFF を兼ねる

- **理由**: 別サービスの BFF を持つと、デプロイ基盤の構築と、クッキーを同一ドメインに揃えるための独自ドメインが必要になる
- **メリット**: デプロイは Vercel のみ。画面と認証が同一オリジンになり、セッションクッキーをそのまま扱える
- **方針**: 重いドメインロジックや iOS 向けの集約 API が必要になった時点で、別途 API サーバーを検討する

### Edge-First 戦略

- **デプロイ先**: Vercel（Next.js App Router）
- **メリット**: 低レイテンシ、グローバルな配信、CDN との統合

### Server Component 優先

- **理由**: バンドルサイズの削減、初期表示の高速化
- **方針**: クライアント機能が必要な箇所のみ `'use client'` を付与

## データモデル

記録項目・記録のテーブル、権限、書き込み用の関数は [データモデル](./data-model.md) を参照してください。

## 画面構成

画面の一覧と遷移は [画面構成](./screens.md) を参照してください。

## 認証

Supabase Auth（Google ログイン）を `@supabase/ssr` で利用します。Supabase クライアントは**サーバー側でのみ**使います。

```
ブラウザ ─▶ /auth/login ─▶ Supabase /authorize ─▶ Google
                                                    │
ブラウザ ◀─ セッションクッキー ◀─ /auth/callback ◀─ 認可コード
```

| パス | 役割 |
| --- | --- |
| `GET /auth/login` | Google ログインを開始する（PKCE） |
| `GET /auth/callback` | 認可コードをセッションに交換し、クッキーを発行する |
| `POST /auth/logout` | Supabase 側のセッションを失効させ、クッキーを削除する |
| `src/proxy.ts` | リクエストごとにセッションを検証し、期限が近ければ更新する |

- セッションクッキーは `HttpOnly` / `Secure`（本番）/ `SameSite=Lax`。ブラウザの JavaScript からトークンを読めない
- 画面と認証が同一オリジンのため、CORS や独自ドメインは不要
- ログイン状態の判定には `supabase.auth.getUser()`（Supabase Auth に問い合わせて検証）を使う
- 実装は `src/lib/supabase/`（クライアント生成・設定）と `src/app/auth/`（Route Handler）

## 通信フロー

```
[Browser]
    │
    │ HTTPS（セッションクッキー）
    ▼
[Vercel - Next.js]
    │
    │ Proxy: セッションの検証・更新
    │ Server Component / Route Handler
    │ - リクエストバリデーション (Zod)
    │ - Supabase クライアント（サーバー側のみ）
    ▼
[Supabase]
```

## ADR

- [ADR 0001](./adr/0001-authentication-provider.md) — 認証基盤に Supabase Auth を採用する
- [ADR 0002](./adr/0002-session-strategy.md) — BFF セッションを封緘クッキー方式とし、web / iOS を同一 BFF で扱う（ADR 0003 で置き換え）
- [ADR 0003](./adr/0003-bff-in-nextjs.md) — BFF の役割を ganana-web（Next.js）に移し、Go の BFF を保留する
- [ADR 0004](./adr/0004-record-data-model.md) — 記録項目をフィールドの組み合わせとし、記録を追記のみで保存する
