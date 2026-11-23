# Hono サーバーレスアプリのローカル動作確認

AWS 公式の **AWS Emulator** を使い、Hono + TypeScript のアプリから DynamoDB API を呼び出す動作を確認するプロジェクトです。Lambda の実行には AWS SAM CLI を使用します。

```text
ローカル検証: HTTP → SAM CLI → Node.js 22 Lambda / Hono → AWS Emulator の DynamoDB API
実 AWS 向け CDK 定義: API Gateway → Lambda / Hono → DynamoDB
```

[AWS Emulator 公式ドキュメント](https://docs.aws.amazon.com/emulator/latest/userguide/)

## 動作環境

- Node.js 22 以上と npm
- Docker Engine と Docker Compose v2。スクリプトは `unix:///var/run/docker.sock` に接続します。
- AWS SAM CLI。プロジェクト内に置く場合は `.local/bin/sam`、それ以外は `PATH` 上の `sam` を使用します。
- Bash、curl、zip、dpkg-deb。SAM CLI の ZIP を展開する場合は unzip も使用します。
- Chromium（ブラウザテスト用）。既定のパスは `/usr/bin/chromium`、変更時は `CHROMIUM_PATH` で指定します。

| 項目 | 確認したバージョン・構成 |
| --- | --- |
| OS / アーキテクチャ | Debian GNU/Linux 13 (trixie) / x86_64 |
| Node.js（開発環境） / npm | 24.22.3 / 11.19.1 |
| Docker Engine / Compose | 29.9.2 / 2.40.3 |
| AWS Emulator | 1.0.580 |
| AWS SAM CLI | 1.174.0 |
| Lambda ランタイム / アーキテクチャ | `nodejs22.x` / `x86_64` |
| Hono / TypeScript | 4.13.20 / 5.9.3 |
| AWS CDK CLI / aws-cdk-lib | 2.1149.0 / 2.278.0 |
| Playwright / Chromium | 1.65.1 / 156.0.8078.79 |

## ローカルでの確認手順

[AWS SAM CLI をインストール](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)した環境で実行します。

```bash
npm ci
npm run emulator:install
npm run local:up
npm run sam:validate
npm run local:start
```

`emulator:install` は AWS 配布の Debian パッケージを `.local/aws-emulator/` に展開します。`local:up` はパッケージ内の実行ファイルを Amazon Linux コンテナで起動し、テーブル `hono-todos-local` を作成します。AWS Emulator の HTTPS API は `127.0.0.1:9297`、SAM の HTTP エンドポイントは `127.0.0.1:3000` で待ち受けます。ローカルではエミュレーターが発行した認証情報と TLS 証明書を使用します。

SAM が起動してから別の端末で確認します。

```bash
curl http://127.0.0.1:3000/health
npm run test:integration
npm run test:ui
```

停止するときは SAM の端末で `Ctrl+C` を押し、`npm run local:down` を実行します。エミュレーターのデータはメモリ上にあり、停止すると消えます。

## 検証範囲

- SAM から Hono を呼び出し、AWS Emulator の DynamoDB API でタスクの作成・一覧・取得・更新・削除を確認しました。
- AWS Emulator 1.0.580 の Lambda API に同じアプリを登録すると、呼び出し時に `Runtime.ImportModuleError: Cannot find module 'node:process'` が発生しました。上記の手順では SAM CLI の Node.js 22 ランタイムで実行しています。エミュレーター内での API Gateway 経由のアプリ実行は検証範囲外です。
- CDK は構成テストとテンプレート生成を確認しました。実 AWS へのデプロイは未実施です。

```bash
npm run typecheck
npm test
npm run test:infra
npm run cdk:synth
```

## 実 AWS 向けの CDK 定義

`infra/hono-stack.ts` に API Gateway、Node.js 22 Lambda、DynamoDB、実行ロール、ログを定義しています。実 AWS へのデプロイは、対象アカウントの認証情報とリージョンを設定した環境で実行します。

```bash
npm run cdk:bootstrap:aws
npm run cdk:deploy:aws
```
