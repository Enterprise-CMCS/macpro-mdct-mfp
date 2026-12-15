import { ComponentClass, useState } from "react";
import { Helmet as HelmetImport, HelmetProps } from "react-helmet";
// components
import { Box, Heading } from "@chakra-ui/react";
import {
  EntityDetailsOverlayV2,
  EntityProvider,
  EntityRow,
  ReportPageIntro,
  Table,
} from "components";
// types
import {
  DynamicModalOverlayReportPageShape,
  EntityShape,
  ReportShape,
} from "types";
// utils
import { getPageTitle, parseCustomHtml, useBreakpoint, useStore } from "utils";

export const DynamicModalOverlayReportPageV2 = ({
  route,
  setSidebarHidden,
}: Props) => {
  const Helmet = HelmetImport as ComponentClass<HelmetProps>;

  // Route Information
  const { entityInfo, entityType, verbiage } = route;

  // Context Information
  const { isTablet, isMobile } = useBreakpoint();
  const [isEntityDetailsOpen, setIsEntityDetailsOpen] = useState<boolean>();

  // State management
  const { report = {} as ReportShape, setSelectedEntity } = useStore();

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
    setSelectedEntity(entity);
    setIsEntityDetailsOpen(true);
    setSidebarHidden(true);
  };

  // const onSubmit = async (enteredData: AnyObject) => {
  //   if (userIsEndUser) {
  //     setSubmitting(true);
  //     const latestReport = await waitForAutosavesAndGetReport(report);
  //     const reportKeys = {
  //       reportType: latestReport.reportType,
  //       state,
  //       id: latestReport.id,
  //     };
  //     const currentEntities = [...(latestReport.fieldData[entityType] || [])];
  //     const selectedEntityIndex = currentEntities.findIndex(
  //       (entity: EntityShape) => entity.id === selectedEntity?.id
  //     );
  //     const nonTableFields = form.fields
  //       .filter(isFieldElement)
  //       .filter((f) => !isTableField(f));
  //     const filteredFormData = filterFormData(enteredData, nonTableFields);
  //     const entriesToClear = getEntriesToClear(enteredData, nonTableFields);
  //     const newEntity = {
  //       ...currentEntities[selectedEntityIndex],
  //       ...filteredFormData,
  //     };
  //     const newEntities = [...currentEntities];
  //     newEntities[selectedEntityIndex] = newEntity;
  //     newEntities[selectedEntityIndex] = setClearedEntriesToDefaultValue(
  //       newEntities[selectedEntityIndex],
  //       entriesToClear
  //     );
  //     const shouldSave = entityWasUpdated(
  //       currentEntities[selectedEntityIndex],
  //       newEntity
  //     );
  //     if (shouldSave) {
  //       const dataToWrite = {
  //         metadata: {
  //           status: ReportStatus.IN_PROGRESS,
  //           lastAlteredBy: full_name,
  //         },
  //         fieldData: {
  //           [entityType]: newEntities,
  //         },
  //       };
  //       await updateReport(reportKeys, dataToWrite);
  //     }
  //     setSubmitting(false);
  //   }
  //   closeEntityDetailsOverlay();
  //   setSidebarHidden(false);
  // };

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

  const detailsOverlay = () => {
    return (
      <EntityProvider>
        <EntityDetailsOverlayV2 route={route} />
      </EntityProvider>
    );
  };

  return isEntityDetailsOpen ? detailsOverlay() : tablePage();
};

interface Props {
  route: DynamicModalOverlayReportPageShape;
  setSidebarHidden: Function;
  validateOnRender?: boolean;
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
