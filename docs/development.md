# Ganana Web 開発ガイド

> Ganana Web フロントエンドの開発詳細ガイド

このドキュメントには、技術スタック、コーディング規約、Git規約、テスト戦略など、開発に必要な詳細情報を集約しています。

## 目次

- [開発原則](#開発原則)
- [技術スタック](#技術スタック)
- [プロジェクト構成](#プロジェクト構成)
- [コーディング規約](#コーディング規約)
- [テスト戦略](#テスト戦略)
- [Git規約](#git規約)
- [開発コマンド](#開発コマンド)
- [環境情報](#環境情報)

---

## 開発原則

**[Constitution](./constitution.md)** を参照してください。

---

## 技術スタック

| カテゴリ | 技術 | バージョン | 備考 |
|----------|------|-----------|------|
| フレームワーク | Next.js | 16.0.8 | App Router, React Compiler |
| UI Library | React | 19.2.1 | |
| 言語 | TypeScript | 5.9.3 | strict mode |
| スタイリング | Tailwind CSS | 4.x | |
| UIコンポーネント | shadcn/ui | - | Radix UIベース |
| テスト | Vitest | 4.0.16 | + Testing Library |
| バリデーション | Zod | 4.3.4 | |
| 認証 | Supabase Auth（`@supabase/ssr`） | 0.12.x | サーバー側のみで利用 |
| アイコン | lucide-react | - | |
| デプロイ | Vercel | - | |

### 開発ツール

| カテゴリ | 技術 | バージョン | 備考 |
|----------|------|-----------|------|
| パッケージマネージャー | Bun | 1.1.40 | 高速・TypeScript対応 |
| Linter/Formatter | Biome | 2.3.11 | 高速・一元化 |

---

## プロジェクト構成

### ディレクトリ構造

```
ganana-web/
├── src/
│   ├── app/                 # App Router
│   │   └── api/             # Route Handlers
│   ├── components/          # UIコンポーネント
│   │   ├── ui/              # shadcn/ui コンポーネント
│   │   ├── navigation/      # ナビゲーション
│   │   └── common/          # 共通コンポーネント
│   ├── content/             # Markdownコンテンツ
│   ├── hooks/               # カスタムフック
│   ├── lib/                 # ユーティリティ
│   │   ├── utils/           # 汎用関数
│   │   └── schemas/         # Zodスキーマ
│   └── stores/              # 状態管理
├── public/                  # 静的アセット
│
├── supabase/                # Supabase の設定（config.toml）と migration
│
├── docs/                    # ドキュメント
│   ├── constitution.md      # 開発原則
│   ├── development.md       # 開発ガイド（本ファイル）
│   ├── architecture.md      # アーキテクチャ設計
│   └── adr/                 # アーキテクチャ決定記録（ADR）
│
├── specs/                   # 機能仕様書（speckit）
├── .specify/                # speckit設定
├── .claude/                 # Claude Code設定
│
├── README.md                # プロジェクト概要
├── CLAUDE.md                # AI開発ガイド
└── package.json
```

---

## コーディング規約

### TypeScript

#### 基本方針

- **全レイヤーでTypeScriptを使用**
- **型安全性を最大限活用**
- **`any`型の使用は原則禁止**（どうしても必要な場合はコメントで理由を説明）
- **strict mode有効**

#### 型定義

```typescript
// ✅ Good: 明示的な型定義
interface UserProps {
  id: string;
  name: string;
}

// ❌ Bad: any型の使用
function getData(params: any) { ... }

// ✅ Good: 適切な型定義
function getData(params: { id: string; filter?: string }) { ... }
```

### 命名規則

| 対象 | 規則 | 例 |
|------|------|-----|
| コンポーネント | PascalCase | `UserCard.tsx` |
| 関数 | camelCase | `getUserList()` |
| 定数 | UPPER_SNAKE_CASE | `MAX_ITEM_COUNT` |
| 型・インターフェース | PascalCase | `UserType`, `UserData` |
| ファイル名（コンポーネント） | PascalCase | `UserCard.tsx` |
| ファイル名（その他） | kebab-case | `use-user.ts` |

### コンポーネント設計

#### Server Component優先

- **デフォルトはServer Component**
- クライアント機能（useState、useEffectなど）が必要な場合のみ`'use client'`を使用

```typescript
// ✅ Good: Server Component（デフォルト）
export default function UserList() {
  const users = await getUserList();
  return <div>...</div>;
}

// ✅ Good: Client Componentが必要な場合のみ
'use client';
export default function InteractiveUserCard() {
  const [selected, setSelected] = useState(false);
  return <div onClick={() => setSelected(!selected)}>...</div>;
}
```

#### Props型定義

- すべてのPropsに型を明示

```typescript
interface UserCardProps {
  user: User;
  onSelect?: (id: string) => void;
}

export function UserCard({ user, onSelect }: UserCardProps) {
  return <div>...</div>;
}
```

#### コンポーネント分割

- **Single Responsibility Principle（単一責任の原則）**
- 200行を超えるコンポーネントは分割を検討
- 再利用可能な部分は独立したコンポーネントに

### ファイル構成

```typescript
import { ... } from '...'   // 外部ライブラリ
import { ... } from '@/...' // プロジェクト内

// 型定義
interface Props { ... }

// コンポーネント
export function Component({ ... }: Props) {
  // hooks
  // handlers
  // render
}

// ヘルパー関数（コンポーネント外）
function helperFunction() { ... }
```

---

## テスト戦略

### TDD（Test-Driven Development）- 必須

本プロジェクトでは**TDDが必須**です。詳細は [Constitution](./constitution.md) を参照してください。

#### Red-Green-Refactorサイクル

1. **Red**: テストを先に書く（失敗する）
2. **Green**: テストが通る最小限の実装
3. **Refactor**: コードをリファクタリング

### テストの種類

| テスト種類 | ツール | 目的 |
|----------|--------|------|
| Unit Test | Vitest + Testing Library | 個別関数・コンポーネントのテスト |
| Integration Test | Vitest + Testing Library | 複数コンポーネントの統合テスト |
| E2E Test | 今後導入予定 | エンドツーエンドのテスト |

### テストファイル配置

- **テストファイルは実装ファイルと同階層に配置**
- **命名規則**: `*.test.ts` or `*.test.tsx`

```
src/
├── components/
│   ├── UserCard.tsx
│   └── UserCard.test.tsx        # ← 同階層に配置
├── lib/
│   ├── utils/
│   │   ├── user.ts
│   │   └── user.test.ts         # ← 同階層に配置
```

### テストの書き方

#### コンポーネントのテスト

```typescript
// UserCard.test.tsx
import { render, screen } from '@testing-library/react';
import { UserCard } from './UserCard';

describe('UserCard', () => {
  it('should render user name', () => {
    const user = { id: '1', name: 'Alice' };
    render(<UserCard user={user} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });
});
```

#### 関数のテスト

```typescript
// user.test.ts
import { describe, it, expect } from 'vitest';
import { filterActiveUsers } from './user';

describe('filterActiveUsers', () => {
  it('should filter active users', () => {
    const users = [
      { id: '1', name: 'Alice', active: true },
      { id: '2', name: 'Bob', active: false },
    ];
    const result = filterActiveUsers(users);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Alice');
  });
});
```

---

## Git規約

### コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/)に準拠し、**日本語で記述**します。

#### フォーマット

```
<type>[optional scope]: <説明>

[optional body]
```

**重要**: Claudeが書いた旨のフッター（Co-Authored-Byなど）は含めないこと

#### Type一覧

| Type | 説明 | 例 |
|------|------|-----|
| `feat` | 新機能の追加 | `feat(auth): ログインページを追加` |
| `fix` | バグ修正 | `fix(form): バリデーションのバグを修正` |
| `docs` | ドキュメントのみの変更 | `docs: READMEにセットアップ手順を追加` |
| `style` | コードの意味に影響しない変更 | `style: インデントを修正` |
| `refactor` | バグ修正や機能追加を伴わないコード変更 | `refactor: ルーティングを整理` |
| `perf` | パフォーマンス改善 | `perf: 画像の遅延読み込みを実装` |
| `test` | テストの追加・修正 | `test(auth): ログイン処理のテストを追加` |
| `chore` | ビルドプロセスや補助ツールの変更 | `chore: 依存関係を更新` |
| `ci` | CI設定の変更 | `ci: GitHub Actionsを追加` |

#### Breaking Changes

破壊的変更がある場合は`!`を付与、またはフッターに`BREAKING CHANGE:`を記載：

```
feat(api)!: レスポンス形式を変更

BREAKING CHANGE: APIレスポンスがネスト構造で返却されるようになりました
```

### ブランチ戦略

| ブランチ | 用途 |
|---------|------|
| `main` | 本番環境 |
| `feature/*` | 機能開発（例: `feature/user-profile`） |
| `fix/*` | バグ修正（例: `fix/login-error`） |

---

## 開発コマンド

```bash
# 依存関係のインストール
bun install

# 開発サーバー起動（ポート3030）
bun dev

# ビルド
bun run build

# テスト実行
bun run test
bun run test:watch

# コード品質（Biome） — 書き換え（自動修正）
bun format        # フォーマット書き換え
bun lint          # Lint 書き換え
bun fix           # フォーマット + Lint を一括書き換え

# コード品質（Biome） — チェックのみ（読み取り専用 / CI 用）
bun format:check  # フォーマットチェック
bun lint:check    # Lint チェック
bun check         # フォーマット + Lint を一括チェック（CI で実行）
```

命名規約:

- **無印** = 書き換え（`--write` 相当）
- **`:check`** = 読み取り専用チェック
- 一括は `fix`（書き換え） / `check`（チェック）

---

## 環境情報

### 開発環境

| アプリ | URL | ポート |
|--------|-----|--------|
| Web | http://localhost:3030 | 3030 |

### デプロイ環境

| 環境 | Web | 用途 |
|------|-----|------|
| Development | localhost:3030 | ローカル開発 |
| Staging | TBD | テスト環境 |
| Production | Vercel | 本番 |

### 環境変数

`.env.local.example` を `.env.local` にコピーして値を設定します。本番は Vercel の Project Settings > Environment Variables に設定します。

| 変数 | 必須 | 説明 |
| --- | :---: | --- |
| `SUPABASE_URL` | ✓ | Supabase プロジェクトの URL（例: `https://xxxx.supabase.co`） |
| `SUPABASE_ANON_KEY` | ✓ | Supabase の publishable（anon）キー |

サーバー側でのみ使うため `NEXT_PUBLIC_` は付けません。未設定の場合はリクエスト時にエラーになります。

ログインを試すには、Supabase の Redirect URL 許可リストに `<オリジン>/auth/callback` が登録されている必要があります（`supabase/config.toml` の `additional_redirect_urls` で管理）。

### Supabase の設定・migration の反映

`supabase/` 配下の migration と設定（`config.toml`）は GitHub Actions（`.github/workflows/supabase.yml`）で本番プロジェクトへ自動反映します。

| タイミング | 動作 |
| --- | --- |
| `main` 向け PR | `supabase db push --dry-run` で適用予定の migration を、`supabase config diff` で設定の差分を表示する（本番は変更しない） |
| `main` へのマージ | `supabase db push` で migration を適用し、`supabase config push` で設定を反映する |

いずれも `supabase/` 配下またはワークフロー自体に変更がある場合のみ実行されます。

- Auth の Redirect URL などの設定は、ダッシュボードではなく `config.toml` を編集して PR で変更する
- `config.toml` に書いていない項目（Google のクライアントシークレットなど）は反映時も本番の値が保たれる
- ダッシュボードで直接変更した場合は `supabase config pull` で `config.toml` に取り込む（取り込まないと次回の反映で上書きされる）
- migration の追加は `supabase migration new <名前>` で行う
- DB のテストは pgTAP で `supabase/tests/database/*.test.sql` に書き、`supabase start` の後に `supabase test db` で実行する（CI ではまだ実行していない）

### ローカルの Supabase で動かす

Docker があれば、本番に触れずに画面を動かせます。

```bash
# DB・Auth・API だけを起動する（初回はイメージの取得に時間がかかる）
bunx supabase@3.2.0 start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,realtime,storage-api,postgres-meta,mailpit

# 表示された API_URL と ANON_KEY を .env.local の SUPABASE_URL / SUPABASE_ANON_KEY に設定して起動する
bun run dev
```

- Google ログインはローカルでは使えないため、確かめるときは Auth の管理 API（`/auth/v1/admin/users`）でメールとパスワードのユーザーを作り、`signInWithPassword` で得たセッションのクッキーをブラウザに渡す
- migration を変えたら、DB の型（`src/lib/supabase/database.types.ts`）を作り直す: `bunx supabase@3.2.0 gen types typescript --local --schema public > src/lib/supabase/database.types.ts && bunx biome format --write src/lib/supabase/database.types.ts`

リポジトリの Settings > Secrets and variables > Actions に以下を登録します。

| 種別 | 名前 | 内容 |
| --- | --- | --- |
| Secret | `SUPABASE_ACCESS_TOKEN` | Supabase の Personal Access Token（対象プロジェクトに Read-write 権限） |
| Secret | `SUPABASE_DB_PASSWORD` | 本番プロジェクトの DB パスワード |
| Variable | `SUPABASE_PROJECT_ID` | 本番プロジェクトの Project ref（`uhitgoiltoqygdwdskll`） |

---

## 関連ドキュメント

- [README.md](../README.md) - プロジェクト概要
- [アーキテクチャ設計](./architecture.md) - システム設計
- [Constitution](./constitution.md) - 開発原則
- [AI開発ガイド](../CLAUDE.md) - Claude Code用

---

**Last Updated**: 2026-11-30
