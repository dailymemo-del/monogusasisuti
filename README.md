# 簡単家計簿 - Simple Kakeibo

予算から支出を引いていく、電卓入力式のシンプルな家計簿アプリです。

## 機能

- **予算管理** … 月の予算を設定し、残高を表示
- **集計期間** … 毎月の集計開始日（1〜28日）を設定可能
- **支出入力** … 電卓風キーパッドで金額入力、カテゴリ・メモ付き
- **履歴** … 週単位でグループ表示、編集・削除対応
- **カテゴリ** … カスタムカテゴリの追加・削除、色分け

データはブラウザのローカルストレージに保存されます（APIキー不要）。

## 必要な環境

- Node.js（推奨: 18以上）

## ローカルで動かす

```bash
npm install
npm run dev
```

ブラウザで http://localhost:3000 を開いてください。

## ビルド

```bash
npm run build
```

`dist/` に静的ファイルが出力されます。任意のWebサーバーで配信できます。

## Vercel にデプロイする

1. **Vercel にプロジェクトを追加**
   - [vercel.com](https://vercel.com) にログイン
   - 「Add New」→「Project」
   - このリポジトリをインポート（Git にプッシュ済みの場合）、または「Import Third-Party Git Repository」でリポジトリを指定

2. **設定（そのままでOK）**
   - Framework Preset: **Vite**（自動検出）
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Root Directory: 空（プロジェクトルート）

3. **Deploy** をクリック

4. **手元のフォルダからデプロイする場合（Git 未使用）**
   - [Vercel CLI](https://vercel.com/docs/cli) をインストール: `npm i -g vercel`
   - プロジェクトフォルダで: `vercel`
   - 指示に従い、デプロイ完了後に表示される URL でアクセス

※ データはブラウザのローカルストレージに保存されるため、環境変数やAPIキーの設定は不要です。

## 技術スタック

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 4
- Motion（アニメーション）
- date-fns（日付処理）
