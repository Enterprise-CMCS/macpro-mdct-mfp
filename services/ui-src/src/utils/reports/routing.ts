import { useParams } from "react-router";
import { ReportPageProgress, ReportRoute, ReportType } from "types";

/**
 * WARNING: You probably want ReportContext.isReportPage instead.
 * This function is called from outside the ReportContext,
 * so it can only make a best guess.
 */
export const isApparentReportPage = (pathname: string): boolean => {
  const yes = Object.values(ReportType).some((reportType) => {
    const prefix = `/${reportType.toLowerCase()}/`;
    /*
     * Report pages look like "/wp/some-path", or "/sar/some-other-path"
     * Two exceptions are the Get Started page, and the root (Dashboard) page for that report type.
     */
    return (
      pathname.startsWith(prefix) &&
      !pathname.startsWith(`/${prefix}/get-started`) &&
      pathname.length > prefix.length
    );
  });
  return yes;
};

export const useFindRoute = (
  flatRouteArray: ReportRoute[] | undefined,
  fallbackRoute: string = "/"
) => {
  const { reportType, reportId, pageId, sectionId } = useParams();
  const pathname = [reportType, pageId, sectionId].filter(Boolean).join("/");

  let calculatedRoutes = {
    previousRoute: fallbackRoute,
    nextRoute: fallbackRoute,
  };
  if (flatRouteArray) {
    // find current route and position in array
    const currentRouteObject = flatRouteArray.find((route: ReportRoute) =>
      route.path.includes(pathname)
    );
    if (currentRouteObject) {
      const currentPosition = flatRouteArray.indexOf(currentRouteObject);
      // set previousRoute to previous path or fallback route
      const previousRoute =
        flatRouteArray[currentPosition - 1]?.path || fallbackRoute;
      calculatedRoutes.previousRoute = previousRoute
        .split("/")
        .toSpliced(2, 0, reportId!)
        .join("/");
      // set nextRoute to next path or fallback route
      const nextRoute =
        flatRouteArray[currentPosition + 1]?.path || fallbackRoute;
      calculatedRoutes.nextRoute = nextRoute
        .split("/")
        .toSpliced(2, 0, reportId!)
        .join("/");
    }
  }
  return calculatedRoutes;
};

const hasPath = (path: string) => (route: { path: string }) =>
  route.path.includes(path);

const isPath = (path: string) => (route: { path: string }) =>
  route.path === path;

export const routeChecker: RouteChecker = {
  // Work Plan
  isWorkPlanGeneralInformationPage: isPath("/wp/general-information"),
  isWorkPlanInitiativesPage: isPath(
    "/wp/state-or-territory-specific-initiatives"
  ),
  isWorkPlanInitiativesDashboardPage: isPath(
    "/wp/state-or-territory-specific-initiatives/initiatives"
  ),
  // SAR
  isSarInitiativesPage: isPath("/sar/state-or-territory-specific-initiatives"),
  isSarRetParticipantsPage: isPath(
    "/sar/recruitment-enrollment-transitions/number-of-hcbs-participants-admitted-to-facility-from-community"
  ),
  // Financial Reporting Form
  isFinancialReportingFormPage: hasPath("financial-report"),
  isFrfFmapPercentagesPage: isPath("/financial-report/fmap-percentages"),
  isFrfGeneralInformationPage: isPath("/financial-report/general-information"),
};

interface RouteChecker {
  [key: string]: (route: ReportPageProgress | ReportRoute) => boolean;
}
