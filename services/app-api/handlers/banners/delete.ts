import handler from "../handler-lib";
// utils
import { canWriteBanner } from "../../utils/auth/authorization";
import { error } from "../../utils/constants/constants";
import { deleteBanner as deleteBannerById } from "../../storage/banners";
// types
import { badRequest, forbidden, ok } from "../../utils/responses/response-lib";

export const deleteBanner = handler(async (event, user, _context) => {
  if (!canWriteBanner(user)) {
    return forbidden(error.UNAUTHORIZED);
  }
  if (!event?.pathParameters?.bannerId!) {
    return badRequest(error.NO_KEY);
  }
  const bannerId = event?.pathParameters?.bannerId!;
  await deleteBannerById(bannerId);
  return ok();
});
