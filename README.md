# Hono サーバーレスアプリのローカル動作確認

AWS が提供する **AWS SAM CLI** と **DynamoDB Local** を使用して、Hono + TypeScript のローカル動作を確認するプロジェクトです。

- [AWS SAM CLI](https://github.com/aws/aws-sam-cli): Lambda のローカル実行と HTTP エンドポイントの提供
- [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html): DynamoDB のローカル実行
- [AWS CDK](https://docs.aws.amazon.com/cdk/v2/guide/home.html): 実 AWS 向けのインフラ定義と CloudFormation テンプレートの生成

```text
ローカル: HTTP → SAM CLI → Lambda ランタイム / Hono → DynamoDB Local
実 AWS 向けの定義: API Gateway → Lambda / Hono → DynamoDB
```

確認対象はローカルの Lambda 実行と DynamoDB 操作です。実 AWS の API Gateway・IAM・CloudFormation の動作、サービス間の完全な互換性は検証していません。

## 動作環境

### 必要なツール

- Node.js 22 以上と npm
- Docker Engine と Docker Compose v2
- AWS SAM CLI
- Bash、zip、curl。下記の SAM CLI インストール手順では unzip も使用
- Chromium（ブラウザテスト用）。既定のパスは `/usr/bin/chromium`、変更時は `CHROMIUM_PATH` で指定

SAM CLI と `scripts/docker.sh` は、この環境の `unix:///var/run/docker.sock` に接続します。Lambda 実行用コンテナにはビルド成果物を読み取り専用でマウントするため、Docker デーモンからプロジェクトのディレクトリを参照できる必要があります。

使用ポートは `3000`（SAM の HTTP エンドポイント）と `18000`（DynamoDB Local）です。DynamoDB コンテナ内部では `8000` を使用します。`npm run dev` もポート `3000` を使用するため、SAM との同時起動はできません。

ローカル用スクリプトはダミー認証情報とリージョン `us-east-1` を使用します。初回セットアップでは npm レジストリ、AWS 公式リリースの配布元、コンテナレジストリへの通信が必要です。

### 動作確認した構成

2026年11月23日、Linux / amd64 の Cloud 環境で確認しました。macOS・Windows では未確認です。

| 項目 | バージョン・構成 |
| --- | --- |
| OS / アーキテクチャ | Debian GNU/Linux 13 (trixie) / x86_64 |
| Node.js（開発環境） / npm | 24.22.3 / 11.19.1 |
| Docker Engine / Compose | 29.9.2 / 2.40.3 |
| AWS SAM CLI | 1.174.0 |
| DynamoDB Local | `amazon/dynamodb-local:3.1.0` |
| Lambda ランタイム / アーキテクチャ | `nodejs22.x` / `x86_64` |
| Hono / TypeScript | 4.13.20 / 5.9.3 |
| AWS CDK CLI / aws-cdk-lib | 2.1149.0 / 2.278.0 |
| Playwright / Chromium | 1.65.1 / 156.0.8078.79 |

## セットアップ

```bash
cd /workspace/hono-serverless
npm ci
```

AWS SAM CLI は [AWS のインストール手順](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) に従って導入してください。この Linux x86_64 環境では、AWS 公式リリースをプロジェクト内にインストールしました。

```bash
mkdir -p .local/bin .local/sam-installer
curl -fL https://github.com/aws/aws-sam-cli/releases/download/v1.174.0/aws-sam-cli-linux-x86_64.zip -o /tmp/aws-sam-cli.zip
unzip -q /tmp/aws-sam-cli.zip -d .local/sam-installer
.local/sam-installer/install --install-dir "$PWD/.local/aws-sam-cli" --bin-dir "$PWD/.local/bin"
bash scripts/sam.sh --version
```

`scripts/sam.sh` は `.local/bin/sam` があればそれを使用し、なければ PATH 上の `sam` を使用します。

## ローカルでの確認手順

```bash
# DynamoDB Local の起動とテーブル作成
npm run local:up

# SAM テンプレートの基本検証
npm run sam:validate

# ビルドし、SAM で Lambda をローカル実行（この端末を使用）
npm run local:start
```

別の端末から確認します。

```bash
curl http://127.0.0.1:3000/health
npm run test:integration
npm run test:ui
```

`local:start` は `template.local.yaml` を使い、Docker ネットワーク `hono-serverless-local` 上の DynamoDB Local に接続します。テーブル `hono-todos-local` は `scripts/init-local.mjs` で作成します。SAM はローカル実行時に CloudFormation リソースをデプロイしないため、初期化処理を分けています。

`template.local.yaml` はローカル実行専用です。実 AWS へのデプロイには下記の CDK 定義を使用します。

停止時は `local:start` の端末で `Ctrl+C` を押してから、次を実行します。

```bash
npm run local:down
```

DynamoDB Local は `-inMemory -sharedDb` で実行します。停止するとデータは失われ、次回の `local:up` で空のテーブルを作り直します。

## 検証結果と範囲

| 検証 | 結果 |
| --- | --- |
| TypeScript の型チェック | 成功 |
| アプリの単体テスト | 3 件成功 |
| SAM テンプレートの基本検証 | 成功 |
| SAM → Lambda / Hono → DynamoDB Local の結合テスト | 成功（作成・一覧・取得・更新・削除、入力エラー、存在しない ID） |
| SAM のエンドポイント経由のブラウザテスト | 2 件成功 |
| CDK の構成テスト | 3 件成功 |
| 実 AWS 向け CloudFormation テンプレートの生成 | 成功 |
| 実 AWS への bootstrap・デプロイ・実行 | 未実施 |

```bash
npm run typecheck
npm test
npm run test:infra
npm run cdk:synth
```

`npm run dev` は Hono を Node.js 上で直接実行する補助コマンドです。Lambda 経由の確認には `local:start` を使用してください。結合テストとブラウザテストは `http://127.0.0.1:3000` に接続し、作成した検証用データを削除します。

## 実 AWS 向けの CDK 定義

`infra/hono-stack.ts` に API Gateway、Node.js 22 Lambda、DynamoDB、実行ロール、ログを定義しています。Lambda には対象テーブルの CRUD に必要な権限を付与します。DynamoDB のポイントインタイムリカバリを有効にし、テーブルとログはスタック削除時も保持します。

対象 AWS アカウントの認証情報とリージョンを設定した環境で使用します。以下は実行手順のみで、この作業では実施していません。

```bash
npm run cdk:bootstrap:aws
npm run cdk:deploy:aws
```

## この Cloud 環境の Docker

この環境のストレージドライバーは `vfs` です。ディスク容量を抑えるため、DynamoDB Local のイメージは `crane export` でレイヤーを統合して取り込みました。通常の Docker 環境では Compose によるイメージ取得を利用できます。

同じ方法が必要な場合は、イメージ転送用の補助ツール [crane](https://github.com/google/go-containerregistry) を `.local/bin/crane` に導入し、次を実行します。crane は AWS 製品ではありません。

```bash
node scripts/import-image.mjs amazon/dynamodb-local:3.1.0
```

SAM CLI が使用する Lambda ランタイムイメージは AWS の `public.ecr.aws/lambda/nodejs:22` です。初回起動時に SAM がローカル実行用イメージを作成します。
