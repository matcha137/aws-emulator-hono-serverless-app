import { test } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { HonoStack } from '../../infra/hono-stack.js';

function template(target: 'local' | 'aws') {
  return Template.fromStack(new HonoStack(new App(), 'TestStack', {
    target,
    env: { account: target === 'local' ? '000000000000' : '123456789012', region: 'us-east-1' },
  }));
}

test('local stack connects API Gateway proxy to Node.js Lambda and the local DynamoDB table', () => {
  const stack = template('local');
  stack.resourceCountIs('AWS::DynamoDB::Table', 1);
  stack.hasResourceProperties('AWS::DynamoDB::Table', {
    TableName: 'hono-todos-cdk-local', BillingMode: 'PAY_PER_REQUEST',
    KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
  });
  stack.resourceCountIs('AWS::Lambda::Function', 1);
  stack.hasResourceProperties('AWS::Lambda::Function', {
    Runtime: 'nodejs22.x', Handler: 'index.handler', Timeout: 30, MemorySize: 256,
    Environment: { Variables: { TABLE_NAME: Match.anyValue(), DYNAMODB_ENDPOINT: 'http://localstack:4566' } },
  });
  stack.resourceCountIs('AWS::ApiGateway::RestApi', 1);
  stack.resourcePropertiesCountIs('AWS::ApiGateway::Method', { HttpMethod: 'ANY', Integration: Match.objectLike({ Type: 'AWS_PROXY' }) }, 2);
  stack.hasResourceProperties('AWS::ApiGateway::Stage', { StageName: 'local' });
  stack.hasOutput('LocalApiUrl', { Value: Match.anyValue() });
});

test('Lambda DynamoDB permissions allow only the CRUD operations used by this app', () => {
  const stack = template('local');
  const statements = Object.values(stack.findResources('AWS::IAM::Policy'))
    .flatMap((policy) => policy.Properties.PolicyDocument.Statement);
  const statement = statements.find((item) => Array.isArray(item.Action) && item.Action.includes('dynamodb:Scan'));
  assert.ok(statement, 'DynamoDB permission statement must exist');
  assert.deepEqual([...statement.Action].sort(), [
    'dynamodb:DeleteItem', 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:Scan', 'dynamodb:UpdateItem',
  ]);
  const [tableId] = Object.keys(stack.findResources('AWS::DynamoDB::Table'));
  assert.deepEqual(statement.Resource, { 'Fn::GetAtt': [tableId, 'Arn'] });
});

test('AWS target retains data and has no LocalStack endpoint or fixed local names', () => {
  const stack = template('aws');
  stack.hasResource('AWS::DynamoDB::Table', {
    DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain',
    Properties: Match.objectLike({
      TableName: Match.absent(),
      PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true },
    }),
  });
  stack.hasResourceProperties('AWS::Lambda::Function', {
    FunctionName: Match.absent(),
    Environment: { Variables: { TABLE_NAME: Match.anyValue(), DYNAMODB_ENDPOINT: Match.absent() } },
  });
  stack.hasResourceProperties('AWS::ApiGateway::Stage', { StageName: 'prod' });
  stack.hasResource('AWS::Logs::LogGroup', { DeletionPolicy: 'Retain', Properties: { RetentionInDays: 7 } });
  assert.equal(Object.hasOwn(stack.toJSON().Outputs, 'LocalApiUrl'), false);
});
