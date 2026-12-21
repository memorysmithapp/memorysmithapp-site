import { Match } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { PAGE_REWRITE } from '../stacks/site-hosting.stack.js';
import { synth } from './stacks.js';

describe('the hosting of the website', () => {
  const { hosting } = synth();

  it('keeps the bucket private, encrypted and reachable only over TLS', () => {
    hosting.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [
          { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } },
        ],
      },
    });
    hosting.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Deny',
            Condition: { Bool: { 'aws:SecureTransport': 'false' } },
          }),
        ]),
      },
    });
  });

  it('lets only the distribution read the bucket, through Origin Access Control', () => {
    hosting.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
    hosting.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Allow',
            Principal: { Service: 'cloudfront.amazonaws.com' },
            Action: 's3:GetObject',
          }),
        ]),
      },
    });
  });

  it('serves over HTTPS only, HTTP/2 and HTTP/3, in price class 100', () => {
    hosting.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: 'index.html',
        HttpVersion: 'http2and3',
        PriceClass: 'PriceClass_100',
        DefaultCacheBehavior: Match.objectLike({
          ViewerProtocolPolicy: 'redirect-to-https',
          Compress: true,
          FunctionAssociations: [Match.objectLike({ EventType: 'viewer-request' })],
        }),
      }),
    });
  });

  it('answers a page with the index.html of its folder, and a file as it is (RN-SITE-002)', () => {
    const handler = new Function(`${PAGE_REWRITE}; return handler;`)() as (event: {
      request: { uri: string };
    }) => { uri: string };
    const served = (uri: string) => handler({ request: { uri } }).uri;
    expect(served('/')).toBe('/index.html');
    expect(served('/pt/privacy')).toBe('/pt/privacy/index.html');
    expect(served('/pt/privacy/')).toBe('/pt/privacy/index.html');
    expect(served('/en/terms')).toBe('/en/terms/index.html');
    expect(served('/config.json')).toBe('/config.json');
    expect(served('/assets/version-abc.js')).toBe('/assets/version-abc.js');
    hosting.hasResourceProperties('AWS::CloudFront::Function', {
      FunctionCode: Match.stringLikeRegexp("/index\\.html'"),
    });
  });

  it('answers an address it does not hold with the home page and a 404', () => {
    const notFound = { ResponseCode: 404, ResponsePagePath: '/index.html', ErrorCachingMinTTL: 60 };
    hosting.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        CustomErrorResponses: [
          { ErrorCode: 403, ...notFound },
          { ErrorCode: 404, ...notFound },
        ],
      }),
    });
  });

  it('answers on www.memorysmith.app, with a certificate of its own validated in its own zone (#4, #34)', () => {
    hosting.hasResourceProperties('AWS::CertificateManager::Certificate', {
      DomainName: 'www.memorysmith.app',
      ValidationMethod: 'DNS',
      DomainValidationOptions: [
        { DomainName: 'www.memorysmith.app', HostedZoneId: 'Z06807423GKK4RUQKRGNW' },
      ],
    });
    hosting.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        Aliases: ['www.memorysmith.app'],
        ViewerCertificate: Match.objectLike({ SslSupportMethod: 'sni-only' }),
      }),
    });
  });

  it('writes its A and AAAA records at the apex of its own zone, and nothing else (#34)', () => {
    for (const type of ['A', 'AAAA']) {
      hosting.hasResourceProperties('AWS::Route53::RecordSet', {
        Name: 'www.memorysmith.app.',
        Type: type,
        HostedZoneId: 'Z06807423GKK4RUQKRGNW',
        AliasTarget: Match.objectLike({
          DNSName: { 'Fn::GetAtt': [Match.stringLikeRegexp('^Distribution'), 'DomainName'] },
        }),
      });
    }
    hosting.resourceCountIs('AWS::Route53::RecordSet', 2);
  });
});
