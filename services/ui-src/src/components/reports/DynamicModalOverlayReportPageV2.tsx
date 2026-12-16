import { ComponentClass } from "react";
import { Helmet as HelmetImport, HelmetProps } from "react-helmet";
// components
import { Box, Heading } from "@chakra-ui/react";
import { EntityRow, ReportPageIntro, Table } from "components";
// types
import {
  DynamicModalOverlayReportPageShape,
  EntityShape,
  ReportShape,
} from "types";
// utils
import { getPageTitle, parseCustomHtml, useBreakpoint, useStore } from "utils";
import { useNavigate, useParams } from "react-router";

export const DynamicModalOverlayReportPageV2 = ({ route }: Props) => {
  const Helmet = HelmetImport as ComponentClass<HelmetProps>;

  // Route Information
  const { entityInfo, entityType, verbiage } = route;

  // Context Information
  const { isTablet, isMobile } = useBreakpoint();
  const { reportType, reportId, pageId } = useParams();
  const navigate = useNavigate();

  // State management
  const { report = {} as ReportShape } = useStore();

  // Display Variables
  const reportFieldDataEntities = report?.fieldData[entityType] || [];
  const dashTitle = verbiage.dashboardTitle;
  const dashSubTitle = verbiage.dashboardSubtitle;

  const tableHeaders = () => {
    if (isTablet || isMobile) return { headRow: ["", ""] };
    return { headRow: verbiage.tableHeaders };
  };

  // Open/Close overlay action methods
  const openEntityDetailsOverlay = (entity: EntityShape) => {
    window.scrollTo(0, 0);
    navigate(`/${reportType}/${reportId}/${pageId}/${entity.id}`);
  };

  const tablePage = () => {
    return (
      <Box sx={sx.content}>
        {/* page title */}
        <Helmet>
          <title>{report && getPageTitle(report.reportType, route.name)}</title>
        </Helmet>
        <ReportPageIntro accordion={verbiage.accordion} text={verbiage.intro} />
        <Heading as="h3" sx={sx.dashboardTitle}>
          {dashTitle}
        </Heading>
        {dashSubTitle && (
          <Heading as="h2" sx={sx.subsectionHeading}>
            {parseCustomHtml(dashSubTitle)}
          </Heading>
        )}
        <Table content={tableHeaders()}>
          {reportFieldDataEntities.map((entity: EntityShape) => (
            <EntityRow
              entity={entity}
              entityInfo={entityInfo}
              entityType={entityType}
              key={entity.id}
              openOverlayOrDrawer={openEntityDetailsOverlay}
              showEntityCloseoutDetails={true}
              verbiage={verbiage}
            />
          ))}
        </Table>
      </Box>
    );
  };

  return tablePage();
};

interface Props {
  route: DynamicModalOverlayReportPageShape;
}

const sx = {
  backButton: {
    padding: 0,
    fontWeight: "body_sm",
    color: "primary",
    display: "flex",
    position: "relative",
    right: 0,
    ".tablet &": {
      right: "spacer6",
    },
    marginBottom: "spacer4",
    marginTop: "-2rem",
  },
  backIcon: {
    color: "primary",
    height: "1rem",
  },
  content: {
    ".tablet &, .mobile &": {
      width: "100%",
    },
  },
  dashboardTitle: {
    color: "gray",
    fontSize: "heading_md",
    fontWeight: "heading_md",
    marginTop: "spacer2",
    textAlign: "left",
    ".tablet &, .mobile &": {
      paddingBottom: "0",
    },
  },
  subsectionHeading: {
    color: "gray_dark",
    fontSize: "body_md",
    fontWeight: "body_md",
    textAlign: "left",
    ".tablet &, .mobile &": {
      paddingBottom: "0",
    },
    paddingBottom: "spacer2",
  },
};
