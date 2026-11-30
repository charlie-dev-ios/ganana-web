# アーキテクチャ

## 概要

Ganana Web は Next.js による Web フロントエンドアプリケーションです。
Next.js のサーバー側（Route Handler / Server Component / Proxy）が BFF（Backend For Frontend）を兼ね、認証とセッション管理を担います。
経緯は ganana-bff の [ADR 0003](https://github.com/charlie-dev-ios/ganana-bff/blob/main/docs/adr/0003-bff-in-nextjs.md) を参照してください。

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

本リポジトリは Web フロントエンド単体構成です。詳細なディレクトリ構造は [開発ガイド](./development.md#プロジェクト構成) を参照してください。

**主要構成：**
- `src/app/` - Next.js App Router
- `src/components/` - UI コンポーネント
- `src/lib/` - ユーティリティ・スキーマ
- `specs/` - 機能仕様書（speckit）
- `.specify/` - speckit 設定・開発原則

## アーキテクチャ上の設計決定

### フロントエンド単独リポジトリ

- **理由**: Web の開発サイクルを API・モバイルから独立させる
- **メリット**: デプロイ・依存管理がシンプル、リードタイム短縮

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
