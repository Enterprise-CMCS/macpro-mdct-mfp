// utils
import { authenticatedUser } from "../utils/auth/authentication";
import { error } from "../utils/constants/constants";
import * as logger from "../utils/debugging/debug-lib";
import {
  HttpResponse,
  internalServerError,
  unauthenticated,
} from "../utils/responses/response-lib";
import { sanitizeObject } from "../utils/sanitize/sanitize";
// types
import { APIGatewayProxyEvent, User } from "../utils/types";

type LambdaFunction = (
  event: APIGatewayProxyEvent,
  context: any,
  user: User
) => Promise<HttpResponse>;

export default function handler(lambda: LambdaFunction) {
  return async function (event: APIGatewayProxyEvent, context: any) {
    // Start debugger
    logger.init();
    logger.debug("API event: %O", {
      body: event.body,
      pathParameters: event.pathParameters,
      queryStringParameters: event.queryStringParameters,
    });
    try {
      const user = await authenticatedUser(event);
      if (!user) {
        return unauthenticated(error.UNAUTHORIZED);
      }

      if (event.body) {
        const newEventBody = sanitizeObject(JSON.parse(event.body));
        event.body = JSON.stringify(newEventBody);
      }
      return await lambda(event, user, context);
    } catch (error: any) {
      logger.error("Error: %O", error);

      const body = { error: error.message };
      return internalServerError(body);
    } finally {
      logger.flush();
    }
  };
}
