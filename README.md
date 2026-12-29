# Hono サーバーレスアプリのローカル動作確認

AWS 公式の **AWS Emulator** で、Hono + TypeScript のサーバーレス構成を動作確認するプロジェクトです。CDK で構成を定義し、エミュレーター内の CloudFormation と S3 でデプロイします。

```text
HTTP リクエスト → API Gateway → Node.js 22 Lambda / Hono → DynamoDB
```

[AWS Emulator 公式ドキュメント](https://docs.aws.amazon.com/emulator/latest/userguide/)

## 動作環境

- Node.js 22.18 以降の 22.x または 24.11 以上と npm（Stryker の依存パッケージに合わせたバージョン）
- Docker Engine と Docker Compose v2。スクリプトは `unix:///var/run/docker.sock` に接続します。
- Bash、curl、zip、dpkg-deb
- Chromium（ブラウザテスト用）。既定のパスは `/usr/bin/chromium`、変更時は `CHROMIUM_PATH` で指定します。

| 項目 | 確認したバージョン・構成 |
| --- | --- |
| OS / アーキテクチャ | Debian GNU/Linux 13 (trixie) / x86_64 |
| Node.js（開発環境） / npm | 24.22.3 / 11.19.1 |
| Docker Engine / Compose | 29.9.2 / 2.40.3 |
| AWS Emulator | 1.0.580 |
| Lambda ランタイム / アーキテクチャ | `nodejs22.x` / `x86_64` |
| Hono / TypeScript | 4.13.20 / 5.9.3 |
| AWS CDK CLI / aws-cdk-lib | 2.1149.0 / 2.278.0 |
| Playwright / Chromium | 1.65.1 / 156.0.8078.79 |

## ローカルでの確認手順

```bash
npm ci
npm run emulator:install
npm run local:up
npm run test:integration
npm run test:ui
```

`emulator:install` は AWS 配布の Debian パッケージを `.local/aws-emulator/` に展開します。`local:up` は Amazon Linux コンテナで AWS Emulator を起動し、エミュレーター内に CDK スタック `HonoTodosEmulator` をデプロイします。エミュレーター用の Lambda ビルドは、ランタイム内蔵の DynamoDB SDK を利用します。

ローカル API の URL は起動時に表示され、`.local/emulator-runtime/api-url` にも保存されます。エミュレーターは `127.0.0.1:9297` で HTTPS を提供し、デプロイにはその起動時に発行された認証情報と TLS 証明書を使用します。

```bash
api_url=$(cat .local/emulator-runtime/api-url)
curl --cacert .local/emulator-runtime/ca.pem "$api_url/health"
```

アプリを変更したら `npm run local:start` で再デプロイできます。`npm run local:down` で停止します。エミュレーターのリソースとデータはメモリ上にあり、停止すると消えます。

## 検証範囲

- AWS Emulator 内の CloudFormation による CDK スタックの作成と、S3 に置いたコードでの Lambda 起動を確認しました。
- AWS Emulator の API Gateway → Lambda → DynamoDB を通る結合テストとブラウザテストを実行しました。
- 実 AWS 向けには型チェック、単体テスト、CDK 構成テスト、テンプレート生成を確認しました。実 AWS へのデプロイは未実施です。

```bash
npm run typecheck
npm test
npm run test:infra
npm run cdk:synth
```

### 形式検証（有限状態モデル検査）

`npm run verify` で、空のテーブルから到達可能な状態を幅優先で探索します。
`scripts/verify.mjs` の `step` が定める仕様と、実際の Hono ルートとストアを通した結果を比較します。
差異があれば、再現に必要な操作列を `Counterexample` として出力します。

- ID は2種類です。各 ID の状態は未登録、またはタイトル2種類（1文字・200文字）× 作成時刻2種類 × 完了状態2種類の計9通りです。合計81状態を確認します。
- 各状態で作成8通り、単体取得2通り、一覧取得1通り、更新4通り、削除2通り、不正入力19通りの計36通りを検査します。
- 作成時の空白除去と初期値、更新時の他の属性や別タスクの保持、削除、一覧の内容と降順、未登録時の404、不正入力時の400と保存処理の不実行を確認します。ID 衝突時は現行仕様を500とし、既存データの保持を確認します。

AWS SDK の送信部分を、単一テーブルへの逐次的な操作と最新状態を返す1ページの Scan を仮定したモデルに置き換えます。
保存データ以外にリクエストをまたぐ状態がないことを前提とします。任意の入力、並行処理、結果整合性、通信障害、実 AWS の挙動は検証範囲外です。

### ミューテーションテスト

`npm run test:mutation` を実行すると、Stryker が `src/app.ts` と `src/store.ts` に一つずつ変更を加え、単体テストで検出できるか確認します。DynamoDB への送信はモックに置き換えるため、AWS Emulator の起動は不要です。

Node.js 24.22.3 で動作確認しました。結果は `reports/mutation/mutation.html` と `reports/mutation/mutation.json` に出力されます。

## 実 AWS 向けの CDK 定義

`infra/hono-stack.ts` に API Gateway、Node.js 22 Lambda、DynamoDB、実行ロール、ログを定義しています。実 AWS 向けの Lambda ビルドには SDK を含めます。実 AWS へのデプロイは、対象アカウントの認証情報とリージョンを設定した環境で実行します。

```bash
npm run cdk:bootstrap:aws
npm run cdk:deploy:aws
```
