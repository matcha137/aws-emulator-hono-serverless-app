# Hono Serverless Todo API

Hono + TypeScript のサーバーレス API を LocalStack で実行します。

日本語のタスク管理画面「こつこつ」を `/` で配信します。タスクの追加・完了切り替え・削除、状態による絞り込み、検索、達成率の表示に対応しています。PC・スマートフォンで使えます。

## 動作環境

### 必要なツールと設定

- **Node.js 22 以上と npm**: 開発、ビルド、テスト、CDK の実行に使用します。依存パッケージは `npm ci` でインストールしてください。
- **Docker Engine と Docker Compose v2**: `docker compose` が実行でき、Docker デーモンに接続できることが必要です。LocalStack が Lambda の実行用コンテナを起動するため、`/var/run/docker.sock` をマウントします。このプロジェクトの Docker 用スクリプトも同じソケットを使用します。
- **Bash、zip、curl**: シェルスクリプト、Lambda 配布ファイルの作成、README の API 確認手順に使用します。
- **ブラウザ**: JavaScript が有効なブラウザで画面を利用できます。UI の自動テストには Chromium を使用し、既定の実行パスは `/usr/bin/chromium` です。変更する場合は `CHROMIUM_PATH` を指定してください。
- **ポート**: `3000`（プレビューまたは開発サーバー）と `4566`（LocalStack）を使用します。プレビューと開発サーバーは同じポートを使うため、どちらか一方を起動してください。

ローカル実行ではリージョン `us-east-1` とダミーの AWS 認証情報を使用します。実 AWS へのデプロイ時は、対象アカウントの認証情報とリソース作成権限が必要です。

初回セットアップでは npm レジストリとコンテナレジストリへの通信が必要です。LocalStack のイメージに加え、Lambda 用の `public.ecr.aws/lambda/nodejs:22` を使用します。Docker の容量制限への対応は、末尾の「この Cloud 環境での Docker」を参照してください。

### 動作確認した構成

以下は 2026年11月23日にこの Cloud 環境で確認したバージョンです。OS は Linux / amd64 で検証しており、macOS・Windows での動作は未確認です。

| 項目 | 確認したバージョン・構成 |
| --- | --- |
| OS / アーキテクチャ | Debian GNU/Linux 13 (trixie) / x86_64 |
| Node.js（開発環境） / npm | 24.22.3 / 11.19.1 |
| Docker Engine / Docker Compose | 29.9.2 / 2.40.3 |
| Docker ストレージドライバー | `vfs`（この Cloud 環境固有） |
| LocalStack | 4.14.0 |
| Lambda ランタイム / アーキテクチャ | `nodejs22.x` / `x86_64` |
| Hono / TypeScript | 4.13.20 / 5.9.3 |
| AWS CDK CLI / aws-cdk-lib | 2.1149.0 / 2.278.0 |
| aws-cdk-local | 3.1.0 |
| Playwright / Chromium | 1.65.1 / 156.0.8078.79 |
| zip | Info-ZIP 3.0 |

アプリは LocalStack 上の API とブラウザでの操作を検証済みです。CDK は構成テストと LocalStack 用・AWS 用のテンプレート生成までを確認し、CDK による bootstrap・デプロイと実 AWS 上の動作は未検証です。

## 画面を開く

デプロイ後に次のコマンドを実行し、Cloud 環境内のブラウザで `http://localhost:3000/` を開いてください。

```bash
npm run preview
```

このプレビューは画面も API も API Gateway → Lambda に転送します。デプロイ先 URL に直接アクセスしても同じ画面を利用できます。開発中に変更をすぐ反映したい場合は、プレビューを停止して `npm run dev` を使ってください。

```text
HTTP → API Gateway (REST API) → Lambda (Node.js 22 / Hono) → DynamoDB
```

## 起動とデプロイ

事前に「動作環境」のツールを用意してください。

```bash
cd /workspace/hono-serverless
npm ci
npm run local:up
npm run deploy:local
npm run test:integration
```

`deploy:local` はローカルの `http://127.0.0.1:4566` に固定し、ダミー認証情報を使います。実際の AWS へのデプロイは行いません。テーブルと Lambda 実行ロール、API Gateway を作成し、再実行すると Lambda のコード・設定と API を更新します。既存のタスクはそのまま使えます。

デプロイ先 URL は `.local/deployment.json` とデプロイ時の標準出力に表示されます。

## AWS CDK

CDK v2 / TypeScript で同じ API Gateway → Lambda → DynamoDB の構成を定義しています。画面も同じ Lambda から配信します。

- `infra/app.ts`: CDK のエントリーポイント。`target=local`（既定）または `target=aws` を選択
- `infra/hono-stack.ts`: DynamoDB、Node.js 22 Lambda、IAM 権限、ログ、REST API の定義
- `cdk.json`: CDK CLI の実行設定

テンプレートの生成と構成テストは、LocalStack や実 AWS への接続なしで実行できます。

```bash
npm run cdk:synth
npm run cdk:synth:aws
npm run test:infra
```

CloudFormation テンプレートは `cdk.out/` に生成されます。`TABLE_NAME` は作成したテーブルを参照し、Lambda にはアプリが使う DynamoDB の 5 操作だけを許可します。

### CDK で LocalStack にデプロイ

```bash
npm run local:up
npm run cdk:bootstrap:local
npm run cdk:diff:local
npm run cdk:deploy:local
npm run test:integration
npm run test:ui
npm run preview
```

初回のみ `cdk:bootstrap:local` で CDK のアセット保存用 S3 バケットなどを用意します。LocalStack のコンテナを削除・作り直した場合も再実行してください。Compose には CDK に必要な CloudFormation・S3・SSM を追加しています。

LocalStack 用コマンドは `cdklocal`、ローカルの固定エンドポイント、ダミー認証情報を使います。CDK スタック名は `HonoTodosLocal`、テーブルは `hono-todos-cdk-local`、Lambda は `hono-todos-cdk-local-api` です。既存の SDK 版とは別のリソースを作るため、SDK 版のタスクデータは自動移行しません。

`cdklocal` は現在、上流で非推奨となり `lstk cdk` への移行が案内されています。このプロジェクトでは既存の LocalStack 4.14 構成向けに `cdklocal` を採用し、テンプレート生成を確認しています。

デプロイ結果は `.local/cdk-outputs.json` に保存し、既存のプレビュー・結合テスト・開発サーバーで使う `.local/deployment.json` も更新します。SDK 版の `npm run deploy:local` を実行すると、そちらのデプロイ先に切り替わります。

### 実 AWS 用

実 AWS 用は LocalStack のエンドポイントを設定せず、AWS SDK の通常の接続先を使用します。DynamoDB のポイントインタイムリカバリを有効にし、テーブルとログはスタック削除時も保持します。API のステージ名は `prod` です。認証はアプリの現状と同じく設定していません。

AWS アカウントの認証情報とリージョンを設定した環境で実行します。

```bash
npm run cdk:bootstrap:aws
npm run cdk:deploy:aws
```

AWS 用では CDK が生成するリソース名を使います。デプロイ時に表示される `ApiUrl` から画面を開けます。実 AWS へのデプロイと課金対象リソースの作成は、この作業では実行していません。

今回の確認範囲は型チェック、アプリ・CDK 構成テスト、両ターゲットの synth です。CDK による bootstrap・デプロイはまだ実行していません。LocalStack とプレビューは停止状態を維持しています。

```bash
API_URL=$(node -p 'JSON.parse(require("fs").readFileSync(".local/deployment.json", "utf8")).url')
curl "$API_URL/health"
curl -X POST "$API_URL/todos" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Hono でサーバーレスアプリを作る"}'
curl "$API_URL/todos"
```

## API

| メソッド | パス | 動作 |
| --- | --- | --- |
| GET | `/` | タスク管理画面 |
| GET | `/api` | API の案内 |
| GET | `/health` | Lambda / Hono の稼働確認 |
| GET | `/todos` | タスク一覧 `{ "items": [...] }` |
| POST | `/todos` | `{ "title": "タスク名" }` で作成、201 |
| GET | `/todos/:id` | 1 件取得 |
| PATCH | `/todos/:id` | `{ "completed": true }` で完了状態更新 |
| DELETE | `/todos/:id` | 削除、204 |

`title` は前後の空白を除いて 1〜200 文字。存在しない ID は 404、不正な JSON や値は 400 です。認証のないローカル開発用 API です。

## 開発と検証

```bash
npm run typecheck
npm test
npm run build
npm run test:integration
npm run test:ui
npm run dev
```

`dev` はポート 3000 で Hono を直接起動し、LocalStack の DynamoDB を使います。先にローカルデプロイでテーブルを作成してください。サーバーレス経路の検証には `test:integration` を使います。検証用のタスクはテスト終了時に削除します。

主なファイル:

- `src/app.ts`: Hono のルーティングと入力検証
- `src/store.ts`: DynamoDB の CRUD
- `src/lambda.ts`: Lambda ハンドラー
- `src/dev.ts`: 開発用 Node.js サーバー
- `src/ui.ts`: レスポンシブなタスク管理画面
- `scripts/preview.mjs`: サーバーレス経路を使うプレビュー
- `scripts/deploy.mjs`: LocalStack へのデプロイ
- `compose.yaml`: LocalStack の起動設定

`test:ui` は Chromium で追加・検索・状態の切り替え・再読み込み後の保存・削除、モバイル表示、通信エラーからの復帰を検証します。この環境では `/usr/bin/chromium` を使用します。別の環境では `CHROMIUM_PATH` に Chromium の実行パスを指定してください。

## 停止

```bash
npm run local:down
```

この構成はデータを永続化しません。コンテナを削除するとテーブルとデプロイ済みリソースも失われるため、次回起動後は `npm run deploy:local` を実行してください。

## この Cloud 環境での Docker

Docker のソケットを使う処理や npm インストール、通信・プロセス起動が必要なコマンドは、実行サンドボックスの外での実行が必要になる場合があります。`scripts/docker.sh` はこの環境の管理ソケット `unix:///var/run/docker.sock` を明示します。

この環境の Docker は `vfs` ドライバーを使い、通常の pull では LocalStack の各レイヤーのコピーによって容量制限に当たりました。そのため今回のインストールでは、公式イメージを `crane export` で単一レイヤーにして取り込み、`.local/docker.env` で `hono-localstack:4.14.0` を選択しています。Compose 側で公式イメージのエントリーポイントと作業ディレクトリを指定しています。

同じ制限がある環境での再インストール手順:

```bash
mkdir -p .local/bin
# crane v0.22.1 を導入（Linux x86_64）
curl -fL https://github.com/google/go-containerregistry/releases/download/v0.22.1/go-containerregistry_Linux_x86_64.tar.gz -o /tmp/crane.tar.gz
tar -xzf /tmp/crane.tar.gz -C .local/bin crane
node scripts/import-image.mjs localstack/localstack:4.14.0 hono-localstack:4.14.0
node scripts/import-image.mjs public.ecr.aws/lambda/nodejs:22
printf '%s\n' 'LOCALSTACK_IMAGE=hono-localstack:4.14.0' > .local/docker.env
npm run local:up
npm run deploy:local
```

通常の Docker 環境ではこの回避策は不要です。`.local/docker.env` がなければ公式の `localstack/localstack:4.14.0` を直接利用します。LocalStack は再現性のためにバージョンを固定しています。
