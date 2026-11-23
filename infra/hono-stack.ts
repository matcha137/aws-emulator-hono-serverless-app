import { fileURLToPath } from 'node:url';
import { CfnOutput, CfnParameter, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import type { Construct } from 'constructs';

export class HonoStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps & { emulator?: boolean } = {}) {
    super(scope, id, props);
    const removalPolicy = RemovalPolicy.RETAIN;
    const stage = props.emulator ? 'local' : 'prod';
    const code = props.emulator
      ? lambda.Code.fromCfnParameters({
        bucketNameParam: new CfnParameter(this, 'AssetBucket'),
        objectKeyParam: new CfnParameter(this, 'AssetKey'),
      })
      : lambda.Code.fromAsset(fileURLToPath(new URL('../dist', import.meta.url)), { exclude: ['function.zip'] });
    const table = new dynamodb.Table(this, 'Todos', {
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
    });
    const logGroup = new logs.LogGroup(this, 'ApiLogs', {
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy,
    });
    const handler = new lambda.Function(this, 'Handler', {
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.X86_64,
      handler: 'index.handler',
      code,
      memorySize: 256,
      timeout: Duration.seconds(30),
      logGroup,
      environment: {
        TABLE_NAME: table.tableName,
      },
    });
    handler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['dynamodb:Scan', 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'],
      resources: [table.tableArn],
    }));
    const api = new apigateway.LambdaRestApi(this, 'Api', {
      handler,
      proxy: true,
      cloudWatchRole: false,
      endpointTypes: [apigateway.EndpointType.REGIONAL],
      deployOptions: { stageName: stage },
    });
    new CfnOutput(this, 'ApiUrl', { value: api.url });
    new CfnOutput(this, 'RestApiId', { value: api.restApiId });
    new CfnOutput(this, 'TableName', { value: table.tableName });
    new CfnOutput(this, 'FunctionName', { value: handler.functionName });
  }
}
