import { App } from 'aws-cdk-lib';
import { HonoStack } from './hono-stack.js';

const app = new App();
const target: unknown = app.node.tryGetContext('target') ?? 'local';
if (target !== 'local' && target !== 'aws') {
  throw new Error('CDK context target must be local or aws');
}
new HonoStack(app, target === 'local' ? 'HonoTodosLocal' : 'HonoTodosAws', {
  target,
  env: target === 'local'
    ? { account: '000000000000', region: 'us-east-1' }
    : { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1' },
});
