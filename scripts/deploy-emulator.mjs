import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import {
  CloudFormationClient, CreateStackCommand, UpdateStackCommand, DescribeStacksCommand,
  DescribeStackEventsCommand, waitUntilStackCreateComplete, waitUntilStackUpdateComplete,
} from '@aws-sdk/client-cloudformation';
import { CreateBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const endpoint = 'https://127.0.0.1:9297';
const config = { endpoint, region: 'us-east-1' };
const StackName = 'HonoTodosEmulator';
const Bucket = 'hono-todos-emulator-assets';
const s3 = new S3Client({ ...config, forcePathStyle: true });
const cfn = new CloudFormationClient(config);

try {
  await s3.send(new CreateBucketCommand({ Bucket }));
} catch (error) {
  if (error.name !== 'BucketAlreadyOwnedByYou') throw error;
}

const bundle = await readFile('.local/emulator-build/index.cjs');
const Key = `hono-${createHash('sha256').update(bundle).digest('hex')}.zip`;
await s3.send(new PutObjectCommand({ Bucket, Key, Body: await readFile('.local/emulator-build/function.zip') }));

const stack = {
  StackName,
  TemplateBody: await readFile('.local/cdk-emulator/HonoTodosEmulator.template.json', 'utf8'),
  Capabilities: ['CAPABILITY_IAM'],
  Parameters: [
    { ParameterKey: 'AssetBucket', ParameterValue: Bucket },
    { ParameterKey: 'AssetKey', ParameterValue: Key },
  ],
};
const describe = async () => (await cfn.send(new DescribeStacksCommand({ StackName }))).Stacks[0];
let existing;
try {
  existing = await describe();
} catch (error) {
  if (error.name !== 'ValidationError' || !/does not exist/i.test(error.message)) throw error;
}

const waiter = { client: cfn, minDelay: 1, maxDelay: 3, maxWaitTime: 90 };
try {
  if (existing) {
    try {
      await cfn.send(new UpdateStackCommand(stack));
      await waitUntilStackUpdateComplete(waiter, { StackName });
    } catch (error) {
      if (error.name !== 'ValidationError' || !/no updates are to be performed/i.test(error.message)) throw error;
    }
  } else {
    await cfn.send(new CreateStackCommand(stack));
    await waitUntilStackCreateComplete(waiter, { StackName });
  }
} catch (error) {
  const events = await cfn.send(new DescribeStackEventsCommand({ StackName })).catch(() => ({}));
  for (const event of events.StackEvents ?? []) {
    if (event.ResourceStatus?.endsWith('_FAILED')) console.error(event.LogicalResourceId, event.ResourceStatusReason);
  }
  throw error;
}

const apiId = (await describe()).Outputs?.find((output) => output.OutputKey === 'RestApiId')?.OutputValue;
if (!apiId || !/^[a-z0-9]+$/.test(apiId)) throw new Error('CloudFormation did not return a valid REST API ID');
const url = `${endpoint}/_aws/execute-api/${apiId}/local`;
await writeFile('.local/emulator-runtime/api-url', `${url}\n`);
console.log(`AWS Emulator API: ${url}/`);
