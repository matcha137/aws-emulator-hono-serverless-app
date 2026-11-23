import { fileURLToPath } from 'node:url';
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import type { Construct } from 'constructs';

export interface HonoStackProps extends StackProps {
  target: 'local' | 'aws';
}

export class HonoStack extends Stack {
  constructor(scope: Construct, id: string, props: HonoStackProps) {
    super(scope, id, props);
    const local = props.target === 'local';
    const removalPolicy = local ? RemovalPolicy.DESTROY : RemovalPolicy.RETAIN;
    const table = new dynamodb.Table(this, 'Todos', {
      ...(local ? { tableName: 'hono-todos-cdk-local' } : {}),
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy,
      ...(local ? {} : { pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true } }),
    });
    const logGroup = new logs.LogGroup(this, 'ApiLogs', {
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy,
    });
    const handler = new lambda.Function(this, 'Handler', {
      ...(local ? { functionName: 'hono-todos-cdk-local-api' } : {}),
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.X86_64,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(fileURLToPath(new URL('../dist', import.meta.url)), {
        exclude: ['function.zip'],
      }),
      memorySize: 256,
      timeout: Duration.seconds(30),
      logGroup,
      environment: {
        TABLE_NAME: table.tableName,
        ...(local ? { DYNAMODB_ENDPOINT: 'http://localstack:4566' } : {}),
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
      deployOptions: { stageName: local ? 'local' : 'prod' },
    });
    new CfnOutput(this, 'ApiUrl', { value: api.url });
    new CfnOutput(this, 'RestApiId', { value: api.restApiId });
    new CfnOutput(this, 'TableName', { value: table.tableName });
    new CfnOutput(this, 'FunctionName', { value: handler.functionName });
    if (local) {
      new CfnOutput(this, 'LocalApiUrl', {
        value: `http://127.0.0.1:4566/_aws/execute-api/${api.restApiId}/local`,
      });
    }
  }
}
