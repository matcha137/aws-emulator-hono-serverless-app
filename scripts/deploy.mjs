import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { DynamoDBClient, CreateTableCommand, waitUntilTableExists } from '@aws-sdk/client-dynamodb';
import { IAMClient, CreateRoleCommand, PutRolePolicyCommand } from '@aws-sdk/client-iam';
import { LambdaClient, CreateFunctionCommand, UpdateFunctionCodeCommand, UpdateFunctionConfigurationCommand, AddPermissionCommand, waitUntilFunctionActiveV2, waitUntilFunctionUpdatedV2 } from '@aws-sdk/client-lambda';
import { APIGatewayClient, GetRestApisCommand, CreateRestApiCommand, GetResourcesCommand, CreateResourceCommand, PutMethodCommand, PutIntegrationCommand, CreateDeploymentCommand } from '@aws-sdk/client-api-gateway';
import { config, endpoint, region, tableName, functionName } from './local-config.mjs';

const health = await fetch(`${endpoint}/_localstack/health`).catch(() => null);
if (!health?.ok) throw new Error('LocalStack is not running. Run npm run local:up first.');
const dynamo = new DynamoDBClient(config);
const iam = new IAMClient(config);
const lambda = new LambdaClient(config);
const gateway = new APIGatewayClient(config);
const wait = { minDelay: 1, maxDelay: 3, maxWaitTime: 120 };
async function allowExisting(action) {
  try { return await action(); }
  catch (error) {
    if (!['ResourceInUseException', 'EntityAlreadyExists', 'EntityAlreadyExistsException', 'ResourceConflictException'].includes(error.name)) throw error;
  }
}
await allowExisting(() => dynamo.send(new CreateTableCommand({
  TableName: tableName, BillingMode: 'PAY_PER_REQUEST',
  KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
  AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
})));
await waitUntilTableExists({ client: dynamo, ...wait }, { TableName: tableName });
const roleName = 'hono-todos-lambda-role';
const roleArn = `arn:aws:iam::000000000000:role/${roleName}`;
await allowExisting(() => iam.send(new CreateRoleCommand({ RoleName: roleName, AssumeRolePolicyDocument: JSON.stringify({
  Version: '2012-10-17', Statement: [{ Effect: 'Allow', Principal: { Service: 'lambda.amazonaws.com' }, Action: 'sts:AssumeRole' }],
}) })));
await iam.send(new PutRolePolicyCommand({ RoleName: roleName, PolicyName: 'todos-table-and-logs', PolicyDocument: JSON.stringify({
  Version: '2012-10-17', Statement: [
    { Effect: 'Allow', Action: ['dynamodb:Scan', 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'], Resource: `arn:aws:dynamodb:${region}:000000000000:table/${tableName}` },
    { Effect: 'Allow', Action: ['logs:CreateLogGroup', 'logs:CreateLogStream', 'logs:PutLogEvents'], Resource: `arn:aws:logs:${region}:000000000000:*` },
  ],
}) }));
const ZipFile = await readFile('dist/function.zip');
const settings = {
  FunctionName: functionName, Runtime: 'nodejs22.x', Handler: 'index.handler', Role: roleArn,
  Timeout: 30, MemorySize: 256,
  Environment: { Variables: { TABLE_NAME: tableName, DYNAMODB_ENDPOINT: 'http://localstack:4566' } },
};
try {
  await lambda.send(new CreateFunctionCommand({ ...settings, Code: { ZipFile } }));
} catch (error) {
  if (error.name !== 'ResourceConflictException') throw error;
  await lambda.send(new UpdateFunctionCodeCommand({ FunctionName: functionName, ZipFile }));
  await waitUntilFunctionUpdatedV2({ client: lambda, ...wait }, { FunctionName: functionName });
  await lambda.send(new UpdateFunctionConfigurationCommand(settings));
  await waitUntilFunctionUpdatedV2({ client: lambda, ...wait }, { FunctionName: functionName });
}
await waitUntilFunctionActiveV2({ client: lambda, ...wait }, { FunctionName: functionName });
const apis = await gateway.send(new GetRestApisCommand({ limit: 500 }));
let api = apis.items?.find((item) => item.name === functionName);
api ??= await gateway.send(new CreateRestApiCommand({ name: functionName, endpointConfiguration: { types: ['REGIONAL'] } }));
const restApiId = api.id;
const resources = await gateway.send(new GetResourcesCommand({ restApiId, limit: 500 }));
const root = resources.items.find((item) => item.path === '/');
let proxy = resources.items.find((item) => item.path === '/{proxy+}');
proxy ??= await gateway.send(new CreateResourceCommand({ restApiId, parentId: root.id, pathPart: '{proxy+}' }));
for (const resource of [root, proxy]) {
  await gateway.send(new PutMethodCommand({ restApiId, resourceId: resource.id, httpMethod: 'ANY', authorizationType: 'NONE' }));
  await gateway.send(new PutIntegrationCommand({
    restApiId, resourceId: resource.id, httpMethod: 'ANY', type: 'AWS_PROXY', integrationHttpMethod: 'POST',
    uri: `arn:aws:apigateway:${region}:lambda:path/2015-03-31/functions/arn:aws:lambda:${region}:000000000000:function:${functionName}/invocations`,
  }));
}
await allowExisting(() => lambda.send(new AddPermissionCommand({
  FunctionName: functionName, StatementId: 'api-gateway', Action: 'lambda:InvokeFunction',
  Principal: 'apigateway.amazonaws.com', SourceArn: `arn:aws:execute-api:${region}:000000000000:${restApiId}/*/*/*`,
})));
await gateway.send(new CreateDeploymentCommand({ restApiId, stageName: 'local' }));
const url = `${endpoint}/_aws/execute-api/${restApiId}/local`;
await mkdir('.local', { recursive: true });
await writeFile('.local/deployment.json', JSON.stringify({ url, restApiId, functionName, tableName }, null, 2) + '\n');
console.log(`Deployed to LocalStack: ${url}\nTry: curl ${url}/health`);
