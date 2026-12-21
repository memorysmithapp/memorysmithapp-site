/**
 * The website on S3 behind CloudFront with Origin Access Control: the bucket,
 * the distribution, its certificate and its records, and nothing that is
 * published into them, which is the release stack's.
 *
 * The bucket is private: only the distribution reads it. The distribution
 * answers on `www.memorysmith.app`, which the application let go of in its
 * v0.21.0 (#4), with a certificate of its own: CloudFront requires it in
 * us-east-1, where the website already is. Its records are written at the apex
 * of the website's own zone, `www.memorysmith.app`, which the application's
 * zone delegates to (#34), as records of this stack.
 */

import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import {
  AllowedMethods,
  Distribution,
  Function as CloudFrontFunction,
  FunctionCode,
  FunctionEventType,
  HttpVersion,
  PriceClass,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
} from 'aws-cdk-lib/aws-cloudfront';
import { S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { Certificate, CertificateValidation } from 'aws-cdk-lib/aws-certificatemanager';
import { AaaaRecord, ARecord, HostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53';
import { CloudFrontTarget } from 'aws-cdk-lib/aws-route53-targets';
import { BlockPublicAccess, Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import type { Construct } from 'constructs';
import { autoDeleteLogGroup } from '../constructs/log-groups.js';

/**
 * The viewer-request function of the distribution. A path with no extension is
 * a page, answered with the `index.html` of its folder: `/` with the home page,
 * `/pt/privacy` and `/pt/privacy/` with `/pt/privacy/index.html` (RN-SITE-002),
 * without turning the bucket into a website endpoint. A path with an extension
 * is a file, served as it is.
 */
export const PAGE_REWRITE = `
function handler(event) {
  var request = event.request;
  if (request.uri.indexOf('.') === -1) request.uri = request.uri.replace(/\\/+$/, '') + '/index.html';
  return request;
}
`;

export interface SiteHostingStackProps extends StackProps {
  readonly domainName: string;
  readonly hostedZoneName: string;
  readonly hostedZoneId: string;
}

export class SiteHostingStack extends Stack {
  readonly bucket: Bucket;
  readonly distribution: Distribution;

  constructor(scope: Construct, id: string, props: SiteHostingStackProps) {
    super(scope, id, props);

    const zone = HostedZone.fromHostedZoneAttributes(this, 'Zone', {
      zoneName: props.hostedZoneName,
      hostedZoneId: props.hostedZoneId,
    });
    const certificate = new Certificate(this, 'SiteCertificate', {
      domainName: props.domainName,
      validation: CertificateValidation.fromDns(zone),
    });

    const bucket = new Bucket(this, 'SiteBucket', {
      encryption: BucketEncryption.S3_MANAGED,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      // Nothing in it is kept: every release publishes the whole website again.
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
    autoDeleteLogGroup(this, bucket);

    const rewrite = new CloudFrontFunction(this, 'SpaRewrite', {
      code: FunctionCode.fromInline(PAGE_REWRITE),
    });

    /**
     * A page or a file the bucket does not hold: S3 answers 403 to the
     * distribution, since it may not list the bucket, and 404 were it allowed
     * to. Either is answered with the home page and a 404, so a visitor on a
     * wrong address still finds the website, and a crawler learns the address
     * is not a page.
     */
    const notFound = { responseHttpStatus: 404, responsePagePath: '/index.html', ttl: Duration.seconds(60) };

    const distribution = new Distribution(this, 'Distribution', {
      comment: 'The website of MemorySmith',
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
        compress: true,
        responseHeadersPolicy: ResponseHeadersPolicy.SECURITY_HEADERS,
        functionAssociations: [{ function: rewrite, eventType: FunctionEventType.VIEWER_REQUEST }],
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        { httpStatus: 403, ...notFound },
        { httpStatus: 404, ...notFound },
      ],
      domainNames: [props.domainName],
      certificate,
      httpVersion: HttpVersion.HTTP2_AND_3,
      priceClass: PriceClass.PRICE_CLASS_100,
    });

    const target = RecordTarget.fromAlias(new CloudFrontTarget(distribution));
    new ARecord(this, 'SiteRecord', { zone, recordName: props.domainName, target });
    new AaaaRecord(this, 'SiteRecordIpv6', { zone, recordName: props.domainName, target });

    // Where the website answers, read by whoever wants to open it.
    new CfnOutput(this, 'SiteUrl', { value: `https://${props.domainName}` });
    // Its own host, which answers too, for whoever needs to tell the two apart.
    new CfnOutput(this, 'DistributionUrl', {
      value: `https://${distribution.distributionDomainName}`,
    });

    this.bucket = bucket;
    this.distribution = distribution;
  }
}
