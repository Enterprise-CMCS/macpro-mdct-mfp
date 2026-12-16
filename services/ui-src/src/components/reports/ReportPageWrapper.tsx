import { useContext, useEffect, useState } from "react";
// components
import { Divider, Flex, Stack, Text, Spinner } from "@chakra-ui/react";
import {
  DrawerReportPage,
  DynamicModalOverlayReportPage,
  DynamicModalOverlayReportPageV2,
  EntityDetailsOverlayV2,
  ModalDrawerReportPage,
  ModalOverlayReportPage,
  ModalOverlayReportPageV2,
  PageTemplate,
  PrintButton,
  ReportContext,
  ReportPageFooter,
  ReviewSubmitPage,
  Sidebar,
  StandardReportPage,
} from "components";
import { useNavigate, useParams } from "react-router";
import {
  DrawerReportPageShape,
  ModalDrawerReportPageShape,
  ModalOverlayReportPageShape,
  DynamicModalOverlayReportPageShape,
  PageTypes,
  ReportRoute,
  StandardReportPageShape,
  ReportType,
  ReportShape,
  ReportStatus,
  ReportKeys,
} from "types";
// utils
import {
  hasEntitySteps,
  hasInitiativesWithEntitySteps,
  parseCustomHtml,
  useStore,
} from "utils";
import { DevTools, ToolType } from "components/devTools/DevTools";

export const ReportPageWrapper = () => {
  const { report, setEditable } = useStore();
  const { state, userIsReadOnly, userIsAdmin } = useStore().user ?? {};
  const { reportType, reportId, pageId, sectionId, subsectionId } = useParams();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sidebarHidden, setSidebarHidden] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const { fetchReport } = useContext(ReportContext);
  const [reportTemplate, setReportTemplate] = useState<ReportRoute>();
  const navigate = useNavigate();

  const isReportEditable = (selectedReport: ReportShape) => {
    //the wp is only editable only when the user is a state user and the form has not been submitted or approved, all over users are in view mode
    return (
      !userIsAdmin &&
      !userIsReadOnly &&
      !selectedReport?.locked &&
      selectedReport?.status !== ReportStatus.APPROVED &&
      selectedReport?.status !== ReportStatus.SUBMITTED
    );
  };

  const showSidebar = () => {
    if (sidebarHidden) setSidebarHidden(false);
  };

  const retrieveReports = async () => {
    setIsLoading(true);
    const reportKeys: ReportKeys = {
      reportType: reportType!.toUpperCase(),
      state: state!,
      id: reportId!,
    };
    const selectedReport: ReportShape = await fetchReport(reportKeys);
    setEditable(isReportEditable(selectedReport));
    if (selectedReport?.formTemplate.flatRoutes![0]) {
      setReportTemplate(selectedReport?.formTemplate.flatRoutes![0]);
    }
    navigate(selectedReport?.formTemplate.flatRoutes![0].path);
    setIsLoading(false);
  };

  useEffect(() => {
    retrieveReports();
  }, [reportId]);

  useEffect(() => {
    const path = `/${[reportType, reportId, pageId, sectionId, subsectionId].filter(Boolean).join("/")}`;
    const reportTemplate = report?.formTemplate.flatRoutes!.find(
      (route: ReportRoute) => route.path == path
    );
    showSidebar();
    if (reportTemplate) {
      setReportTemplate(reportTemplate);
    }
  }, [pageId, sectionId, subsectionId]);

  if (isLoading && !reportTemplate) {
    return (
      <Flex sx={sx.spinnerContainer}>
        <Spinner size="md" />
      </Flex>
    );
  }

  // these should be built off the form template, which comes from the report.
  const renderPageSection = (route: ReportRoute) => {
    switch (route.pageType) {
      case PageTypes.DRAWER:
        return <DrawerReportPage route={route as DrawerReportPageShape} />;
      case PageTypes.MODAL_DRAWER:
        showSidebar();
        return (
          <ModalDrawerReportPage route={route as ModalDrawerReportPageShape} />
        );
      case PageTypes.MODAL_OVERLAY:
        if (!hasEntitySteps(route)) {
          if (subsectionId) {
            return (
              <EntityDetailsOverlayV2
                route={route as ModalOverlayReportPageShape}
                setSidebarHidden={setSidebarHidden}
              />
            );
          } else {
            return (
              <ModalOverlayReportPageV2
                route={route as ModalOverlayReportPageShape}
              />
            );
          }
        }

        return (
          <ModalOverlayReportPage
            route={route as ModalOverlayReportPageShape}
            setSidebarHidden={setSidebarHidden}
          />
        );
      case PageTypes.DYNAMIC_MODAL_OVERLAY:
        if (!hasInitiativesWithEntitySteps(route)) {
          if (sectionId) {
            return (
              <EntityDetailsOverlayV2
                route={route as DynamicModalOverlayReportPageShape}
                setSidebarHidden={setSidebarHidden}
              />
            );
          } else {
            return (
              <DynamicModalOverlayReportPageV2
                route={route as DynamicModalOverlayReportPageShape}
              />
            );
          }
        }

        return (
          <DynamicModalOverlayReportPage
            route={route as DynamicModalOverlayReportPageShape}
            setSidebarHidden={setSidebarHidden}
          />
        );
      case PageTypes.REVIEW_SUBMIT:
        return <ReviewSubmitPage />;
      default:
        showSidebar();
        return (
          <StandardReportPage
            route={route as StandardReportPageShape}
            setSubmitting={setSubmitting}
          />
        );
    }
  };

  return (
    <PageTemplate section={false} type="report">
      <Flex sx={sx.pageContainer}>
        <Sidebar isHidden={sidebarHidden} />
        {reportTemplate && (
          <Stack>
            <DevTools
              type={ToolType.REPORT}
              reportType={report?.reportType as ReportType}
            ></DevTools>
            <Flex
              as="main"
              id="report-content"
              sx={sx.reportContainer}
              gap="spacer3"
            >
              {renderPageSection(reportTemplate)}
              {reportTemplate.verbiage?.reviewPdfHint && (
                <Stack gap="spacer3">
                  <Text color="gray">
                    {parseCustomHtml(reportTemplate.verbiage.reviewPdfHint)}
                  </Text>
                  <PrintButton />
                </Stack>
              )}
              {reportTemplate.pageType != PageTypes.REVIEW_SUBMIT &&
                !sidebarHidden && (
                  <>
                    <Divider marginTop="spacer2"></Divider>
                    <ReportPageFooter
                      submitting={submitting}
                      form={(reportTemplate as any).form}
                      praDisclosure={reportTemplate.verbiage?.praDisclosure}
                    />
                  </>
                )}
            </Flex>
          </Stack>
        )}
      </Flex>
    </PageTemplate>
  );
};

const sx = {
  pageContainer: {
    width: "100%",
    height: "100%",
  },
  reportContainer: {
    flexDirection: "column",
    width: "100%",
    maxWidth: "reportPageWidth",
    marginY: "spacer7",
    paddingLeft: "spacer7",
    ".mobile &": {
      marginX: "0rem",
    },
    h3: {
      paddingBottom: "0.75rem",
      fontSize: "heading_lg",
      fontWeight: "heading_lg",
    },
  },
  spinnerContainer: {
    alignItems: "center",
    width: "100%",
    justifyContent: "center",
    padding: "10",

    ".ds-c-spinner": {
      "&:before": {
        borderColor: "black",
      },
      "&:after": {
        borderLeftColor: "black",
      },
    },
  },
};
