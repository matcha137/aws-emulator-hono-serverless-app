import { App, BootstraplessSynthesizer } from 'aws-cdk-lib';
import { HonoStack } from './hono-stack.js';

const app = new App();
if (app.node.tryGetContext('target') === 'emulator') {
  new HonoStack(app, 'HonoTodosEmulator', {
    emulator: true,
    synthesizer: new BootstraplessSynthesizer(),
    env: { account: '000000000000', region: 'us-east-1' },
  });
} else {
  new HonoStack(app, 'HonoTodosAws', {
    env: {
      account: process.env.CDK_DEFAULT_ACCOUNT,
      region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
    },
  });
}
