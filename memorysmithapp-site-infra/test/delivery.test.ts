import { Match } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { synth } from './stacks.js';

describe('the role that delivers the website', () => {
  const { delivery } = synth();

  it('is assumed only by this repository, in its GitHub environment production', () => {
    delivery.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'memorysmith-site-github',
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                'token.actions.githubusercontent.com:sub':
                  'repo:memorysmithapp@311768902/memorysmithapp-site@1465855023:environment:production',
              },
            },
          }),
        ],
      },
    });
  });

  it("declares the account's GitHub OIDC provider, natively, and trusts it (#34)", () => {
    delivery.resourceCountIs('AWS::IAM::OIDCProvider', 1);
    delivery.resourceCountIs('Custom::AWSCDKOpenIdConnectProvider', 0);
    delivery.hasResourceProperties('AWS::IAM::OIDCProvider', {
      Url: 'https://token.actions.githubusercontent.com',
      ClientIdList: ['sts.amazonaws.com'],
    });
    delivery.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Principal: { Federated: { Ref: Match.stringLikeRegexp('^GithubProvider') } },
          }),
        ],
      },
    });
  });

  it('may only assume the roles cdk bootstrap created', () => {
    const policies = Object.values(delivery.findResources('AWS::IAM::Policy'));
    expect(policies).toHaveLength(1);
    expect(policies[0]?.['Properties']?.['PolicyDocument']?.['Statement']).toEqual([
      {
        Effect: 'Allow',
        Action: 'sts:AssumeRole',
        Resource: 'arn:aws:iam::063154399596:role/cdk-hnb659fds-*',
      },
    ]);
  });
});
