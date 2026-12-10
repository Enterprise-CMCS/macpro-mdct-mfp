import { Construct } from "constructs";
import {
  aws_apigateway as apigateway,
  aws_ec2 as ec2,
  aws_logs as logs,
  aws_s3 as s3,
  aws_s3_notifications as s3notifications,
  aws_wafv2 as wafv2,
  CfnOutput,
  Duration,
  RemovalPolicy,
} from "aws-cdk-lib";
import { Lambda } from "../constructs/lambda.ts";
import { WafConstruct } from "../constructs/waf.ts";
import { LambdaDynamoEventSource } from "../constructs/lambda-dynamo-event.ts";
import { isLocalStack } from "../local/util.ts";
import { DynamoDBTable } from "../constructs/dynamodb-table.ts";

// TODO: does this need to point to the tsconfig.json file in services/app-api?

interface CreateApiComponentsProps {
  scope: Construct;
  stage: string;
  project: string;
  isDev: boolean;
  vpc: ec2.IVpc;
  kafkaAuthorizedSubnets: ec2.ISubnet[];
  tables: DynamoDBTable[];
  brokerString: string;
  wpFormBucket: s3.IBucket;
  sarFormBucket: s3.IBucket;
  financialReportFormBucket: s3.IBucket;
  launchDarklyServer: string;
  launchDarklyLocalFlags?: string;
}

export function createApiComponents(props: CreateApiComponentsProps) {
  const {
    scope,
    stage,
    project,
    isDev,
    vpc,
    kafkaAuthorizedSubnets,
    tables,
    brokerString,
    wpFormBucket,
    sarFormBucket,
    financialReportFormBucket,
    launchDarklyServer,
    launchDarklyLocalFlags = '{"local": false, "flags": {}}',
  } = props;

  const isProduction = stage === "production";

  const service = "app-api";

  const kafkaSecurityGroup = new ec2.SecurityGroup(
    scope,
    "KafkaSecurityGroup",
    {
      vpc,
      description:
        "Security Group for streaming functions. Egress all is set by default.",
      allowAllOutbound: true,
    }
  );

  const logGroup = new logs.LogGroup(scope, "ApiAccessLogs", {
    removalPolicy: isDev ? RemovalPolicy.DESTROY : RemovalPolicy.RETAIN,
  });

  const api = new apigateway.RestApi(scope, "ApiGatewayRestApi", {
    restApiName: `${stage}-app-api`,
    deploy: true,
    cloudWatchRole: false,
    deployOptions: {
      stageName: stage,
      tracingEnabled: true,
      loggingLevel: isDev
        ? apigateway.MethodLoggingLevel.OFF
        : apigateway.MethodLoggingLevel.INFO,
      dataTraceEnabled: !isProduction,
      accessLogDestination: new apigateway.LogGroupLogDestination(logGroup),
    },
    defaultCorsPreflightOptions: {
      allowOrigins: apigateway.Cors.ALL_ORIGINS,
      allowMethods: apigateway.Cors.ALL_METHODS,
    },
  });

  api.addGatewayResponse("Default4XXResponse", {
    type: apigateway.ResponseType.DEFAULT_4XX,
    responseHeaders: {
      "Access-Control-Allow-Origin": "'*'",
      "Access-Control-Allow-Headers": "'*'",
    },
  });

  api.addGatewayResponse("Default5XXResponse", {
    type: apigateway.ResponseType.DEFAULT_5XX,
    responseHeaders: {
      "Access-Control-Allow-Origin": "'*'",
      "Access-Control-Allow-Headers": "'*'",
    },
  });

  api.addGatewayResponse("InvalidSignatureResponse", {
    type: apigateway.ResponseType.INVALID_SIGNATURE,
    responseHeaders: {
      "Access-Control-Allow-Origin": "'*'",
      "Access-Control-Allow-Headers": "'*'",
    },
    // API Gateway's default bodies for this say more than a caller needs
    templates: { "application/json": '{"message":"Forbidden"}' },
  });

  api.addGatewayResponse("AccessDeniedResponse", {
    type: apigateway.ResponseType.ACCESS_DENIED,
    responseHeaders: {
      "Access-Control-Allow-Origin": "'*'",
      "Access-Control-Allow-Headers": "'*'",
    },
    // API Gateway's default bodies for this say more than a caller needs
    templates: { "application/json": '{"message":"Forbidden"}' },
  });

  const environment = {
    NODE_OPTIONS: "--enable-source-maps",
    brokerString,
    STAGE: stage,
    launchDarklyServer,
    launchDarklyLocalFlags,
    WP_FORM_BUCKET: wpFormBucket.bucketName,
    SAR_FORM_BUCKET: sarFormBucket.bucketName,
    FINANCIAL_REPORT_FORM_BUCKET: financialReportFormBucket.bucketName,
    ...Object.fromEntries(
      tables.map((table) => [`${table.node.id}Table`, table.table.tableName])
    ),
    ...(isLocalStack && {
      // Deployed stages get these from setCognitoEnvironment; locally, use .env
      COGNITO_USER_POOL_ID: process.env.COGNITO_USER_POOL_ID,
      COGNITO_USER_POOL_CLIENT_ID: process.env.COGNITO_USER_POOL_CLIENT_ID,
    }),
  };

  const commonProps = {
    stackName: `${service}-${stage}`,
    api,
    environment,
    tables,
    buckets: [wpFormBucket, sarFormBucket, financialReportFormBucket],
    isDev,
  };

  const apiLambdas = [
    new Lambda(scope, "createBanner", {
      entry: "services/app-api/handlers/banners/create.ts",
      handler: "createBanner",
      path: "/banners",
      method: "POST",
      ...commonProps,
    }),

    new Lambda(scope, "deleteBanner", {
      entry: "services/app-api/handlers/banners/delete.ts",
      handler: "deleteBanner",
      path: "/banners/{bannerId}",
      method: "DELETE",
      ...commonProps,
    }),

    new Lambda(scope, "fetchBanner", {
      entry: "services/app-api/handlers/banners/fetch.ts",
      handler: "fetchBanner",
      path: "/banners",
      method: "GET",
      ...commonProps,
    }),

    new Lambda(scope, "archiveReport", {
      entry: "services/app-api/handlers/reports/archive.ts",
      handler: "archiveReport",
      path: "/reports/archive/{reportType}/{state}/{id}",
      method: "PUT",
      ...commonProps,
    }),

    new Lambda(scope, "createReport", {
      entry: "services/app-api/handlers/reports/create.ts",
      handler: "createReport",
      path: "/reports/{reportType}/{state}",
      method: "POST",
      ...commonProps,
    }),

    new Lambda(scope, "fetchReport", {
      entry: "services/app-api/handlers/reports/fetch.ts",
      handler: "fetchReport",
      path: "/reports/{reportType}/{state}/{id}",
      method: "GET",
      ...commonProps,
    }),

    new Lambda(scope, "fetchReportsByState", {
      entry: "services/app-api/handlers/reports/fetch.ts",
      handler: "fetchReportsByState",
      path: "/reports/{reportType}/{state}",
      method: "GET",
      ...commonProps,
    }),

    new Lambda(scope, "releaseReport", {
      entry: "services/app-api/handlers/reports/release.ts",
      handler: "releaseReport",
      path: "/reports/release/{reportType}/{state}/{id}",
      method: "PUT",
      ...commonProps,
    }),

    new Lambda(scope, "submitReport", {
      entry: "services/app-api/handlers/reports/submit.ts",
      handler: "submitReport",
      path: "/reports/submit/{reportType}/{state}/{id}",
      method: "POST",
      memorySize: 2048,
      timeout: Duration.seconds(30),
      ...commonProps,
    }),

    new Lambda(scope, "updateReport", {
      entry: "services/app-api/handlers/reports/update.ts",
      handler: "updateReport",
      path: "/reports/{reportType}/{state}/{id}",
      method: "PUT",
      memorySize: 2048,
      timeout: Duration.seconds(30),
      ...commonProps,
    }),

    new Lambda(scope, "approveReport", {
      entry: "services/app-api/handlers/reports/approve.ts",
      handler: "approveReport",
      path: "/reports/approve/{reportType}/{state}/{id}",
      method: "PUT",
      memorySize: 2048,
      timeout: Duration.seconds(30),
      ...commonProps,
    }),

    new LambdaDynamoEventSource(scope, "postKafkaData", {
      entry: "services/app-api/handlers/kafka/postKafkaData.ts",
      handler: "handler",
      timeout: Duration.seconds(120),
      memorySize: 2048,
      retryAttempts: 2,
      vpc,
      vpcSubnets: { subnets: kafkaAuthorizedSubnets },
      securityGroups: [kafkaSecurityGroup],
      ...commonProps,
      environment: {
        ...commonProps.environment,
        topicNamespace: isDev ? `--${project}--${stage}--` : "",
      },
      tables: tables.filter((table) =>
        ["SarReports", "WpReports", "FinancialReports"].includes(table.node.id)
      ),
    }),
  ];

  //paths made only for dev tool, not to be used on real data
  if (!isProduction) {
    apiLambdas.push(
      new Lambda(scope, "approveReportDev", {
        entry: "services/app-api/handlers/reports/approve.ts",
        handler: "approveReportDev",
        path: "/reports/approve/{reportType}/{state}/{id}/dev",
        method: "PUT",
        memorySize: 2048,
        timeout: Duration.seconds(30),
        ...commonProps,
      }),

      new Lambda(scope, "deleteReport", {
        entry: "services/app-api/handlers/reports/delete.ts",
        handler: "deleteReport",
        path: "/reports/{reportType}/{state}/{id}",
        method: "DELETE",
        ...commonProps,
      }),

      new Lambda(scope, "deleteReportsForState", {
        entry: "services/app-api/handlers/reports/delete.ts",
        handler: "deleteReportsForState",
        path: "/reports/{reportType}/{state}",
        method: "DELETE",
        ...commonProps,
      })
    );
  }

  const setCognitoEnvironment = (
    userPoolId: string,
    userPoolClientId: string
  ) => {
    for (const { lambda } of apiLambdas) {
      lambda.addEnvironment("COGNITO_USER_POOL_ID", userPoolId);
      lambda.addEnvironment("COGNITO_USER_POOL_CLIENT_ID", userPoolClientId);
    }
  };

  const bucketLambdaProps = {
    timeout: Duration.seconds(120),
    memorySize: 2048,
    vpc,
    vpcSubnets: { subnets: kafkaAuthorizedSubnets },
    securityGroups: [kafkaSecurityGroup],
    ...commonProps,
    environment: {
      ...commonProps.environment,
      topicNamespace: isDev ? `--${project}--${stage}--` : "",
    },
  };

  const postWpBucketData = new Lambda(scope, "postWpBucketData", {
    entry: "services/app-api/handlers/kafka/postKafkaData.ts",
    handler: "handler",
    ...bucketLambdaProps,
  });

  wpFormBucket.addEventNotification(
    s3.EventType.OBJECT_CREATED,
    new s3notifications.LambdaDestination(postWpBucketData.lambda),
    {
      suffix: ".json",
    }
  );

  wpFormBucket.addEventNotification(
    s3.EventType.OBJECT_TAGGING_PUT,
    new s3notifications.LambdaDestination(postWpBucketData.lambda),
    {
      suffix: ".json",
    }
  );

  const postSarBucketData = new Lambda(scope, "postSarBucketData", {
    entry: "services/app-api/handlers/kafka/postKafkaData.ts",
    handler: "handler",
    ...bucketLambdaProps,
  });

  sarFormBucket.addEventNotification(
    s3.EventType.OBJECT_CREATED,
    new s3notifications.LambdaDestination(postSarBucketData.lambda),
    {
      suffix: ".json",
    }
  );

  sarFormBucket.addEventNotification(
    s3.EventType.OBJECT_TAGGING_PUT,
    new s3notifications.LambdaDestination(postSarBucketData.lambda),
    {
      suffix: ".json",
    }
  );

  const postFinancialBucketData = new Lambda(scope, "postFinancialBucketData", {
    entry: "services/app-api/handlers/kafka/postKafkaData.ts",
    handler: "handler",
    ...bucketLambdaProps,
  });

  financialReportFormBucket.addEventNotification(
    s3.EventType.OBJECT_CREATED,
    new s3notifications.LambdaDestination(postFinancialBucketData.lambda),
    {
      suffix: ".json",
    }
  );

  financialReportFormBucket.addEventNotification(
    s3.EventType.OBJECT_TAGGING_PUT,
    new s3notifications.LambdaDestination(postFinancialBucketData.lambda),
    {
      suffix: ".json",
    }
  );

  if (!isLocalStack) {
    const waf = new WafConstruct(
      scope,
      "ApiWafConstruct",
      {
        name: `${project}-${service}-${stage}-webacl-waf`,
        blockRequestBodyOver8KB: false,
      },
      "REGIONAL"
    );

    new wafv2.CfnWebACLAssociation(scope, "WebACLAssociation", {
      resourceArn: api.deploymentStage.stageArn,
      webAclArn: waf.webAcl.attrArn,
    });
  }

  const apiGatewayRestApiUrl = api.url.slice(0, -1);

  new CfnOutput(scope, "ApiUrl", {
    value: apiGatewayRestApiUrl,
  });

  return {
    restApiId: api.restApiId,
    apiGatewayRestApiUrl,
    setCognitoEnvironment,
  };
}
