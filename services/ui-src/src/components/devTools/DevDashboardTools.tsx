import { Button, Select, Divider, Text } from "@chakra-ui/react";
import { ChangeEvent, useState } from "react";
import { ReportStatus, ReportType } from "types";
import {
  approveReportDev,
  deleteReport,
  deleteReportsForState,
  useStore,
} from "utils";

interface Props {
  reportType: ReportType;
  reload?: Function;
  state?: string;
}

export const DevDashboardTools = ({ reload, state, reportType }: Props) => {
  const [loading, setLoading] = useState(false);
  const { reportsByState } = useStore();
  const [reportIdForDelete, setReportIdForDelete] = useState<string>("");

  if (!reportsByState || !state) return;

  const onApproveReport = async () => {
    setLoading(true);
    const selectedReport = getLastSubmittedReport();
    if (selectedReport) {
      await approveReportDev(selectedReport);
      if (reload) reload();
    }
    setLoading(false);
  };

  const onDeleteReport = async () => {
    setLoading(true);
    const selectedReport = reportsByState.find(
      (report) => report.id === reportIdForDelete
    );
    if (selectedReport) {
      await deleteReport(selectedReport);
      if (reload) reload();
    }
    setLoading(false);
  };

  const onDeleteAll = async () => {
    setLoading(true);
    if (!state) return;
    await deleteReportsForState(reportType, state);
    if (reload) reload();
    setLoading(false);
  };

  const getLastSubmittedReport = () => {
    return reportsByState.find(
      (report) => report.status === ReportStatus.SUBMITTED
    );
  };

  return (
    <>
      <Text fontWeight="bold">Approve Last Submitted Report</Text>
      <Text>
        {getLastSubmittedReport()?.submissionName ??
          "No report waiting for approval"}
      </Text>
      <Button
        onClick={onApproveReport}
        disabled={!getLastSubmittedReport() || loading}
      >
        Approve Report
      </Button>
      <Divider />
      <Text fontWeight="bold">Delete a Report</Text>
      {reportType === ReportType.SAR && (
        <Text>
          Note: When removing a SAR report, it currently does not reset it's
          attachment to the WP. You will need to delete the WP report and redo
          the process again. Will fix in future iteration.
        </Text>
      )}
      <Select
        placeholder="Select a report to delete"
        onChange={(e: ChangeEvent<HTMLSelectElement>) => {
          setReportIdForDelete(e.target.value);
        }}
        aria-label="select a report to delete"
      >
        {reportsByState.map((report) => (
          <option key={`${report.id}`} value={`${report.id}`}>
            {report.submissionName}
          </option>
        ))}
      </Select>
      <Button onClick={onDeleteReport} disabled={!reportIdForDelete || loading}>
        Delete Report
      </Button>
      <Divider />
      <Text>Delete all the reports for {reportType}</Text>
      <Button onClick={onDeleteAll} disabled={loading}>
        Delete All Reports
      </Button>
    </>
  );
};
