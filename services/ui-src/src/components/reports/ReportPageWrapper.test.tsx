import { MockedFunction } from "vitest";
import { act, render, screen } from "@testing-library/react";
// components
import { ReportContext, ReportPageWrapper } from "components";
// utils
import {
  mockDrawerReportPageJson,
  mockDynamicModalOverlayReportPageJson,
  mockModalDrawerReportPageJson,
  mockModalOverlayReportPageJson,
  mockReportJson,
  mockStandardReportPageJson,
  mockUseEntityStore,
  mockWpReportContext,
  RouterWrappedComponent,
} from "utils/testing/setupTest";
import { useStore } from "utils/state/useStore";
import { testA11yAct } from "utils/testing/commonTests";
import userEvent from "@testing-library/user-event";

const mockUseNavigate = vi.fn();
const mockUseLocation = vi.fn();
const mockUseParams = vi.fn();
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockUseNavigate,
  useLocation: () => mockUseLocation(),
  useParams: () => mockUseParams(),
}));

vi.mock("utils/state/useStore");
const mockedUseStore = useStore as MockedFunction<typeof useStore>;
mockedUseStore.mockReturnValue(mockUseEntityStore);

const mockLocations = {
  standard: { pathname: mockReportJson.flatRoutes[0].path },
  drawer: { pathname: mockReportJson.flatRoutes[1].path },
  modalDrawer: { pathname: mockReportJson.flatRoutes[2].path },
  modalOverlay: { pathname: mockReportJson.flatRoutes[4].path },
  modalOverlayEntitySteps: { pathname: mockReportJson.flatRoutes[5].path },
  dynamicModalOverlay: { pathname: mockReportJson.flatRoutes[6].path },
  dynamicModalOverlayEntitySteps: {
    pathname: mockReportJson.flatRoutes[7].path,
  },
  reviewSubmit: { pathname: mockReportJson.flatRoutes[8].path },
};

const ReportPageWrapperComponent = (
  <RouterWrappedComponent>
    <ReportContext.Provider value={mockWpReportContext}>
      <ReportPageWrapper />
    </ReportContext.Provider>
  </RouterWrappedComponent>
);

const runMocks = (location: { pathname: string }) => {
  vi.clearAllMocks();

  const pageId = location.pathname.split("/").at(-1);
  mockUseLocation.mockReturnValue(mockLocations.standard);
  mockUseParams.mockReturnValue({
    reportType: "",
    reportId: "mock",
    pageId: pageId,
  });
};

describe("<ReportPageWrapper />", () => {
  describe("Test ReportPageWrapper view", () => {
    test("ReportPageWrapper StandardFormSection view renders", async () => {
      runMocks(mockLocations.standard);
      await act(async () => render(ReportPageWrapperComponent));
      expect(
        screen.getByText(mockStandardReportPageJson.verbiage.intro.section)
      ).toBeVisible();
    });

    test("ReportPageWrapper DrawerSection view renders", async () => {
      runMocks(mockLocations.drawer);
      await act(async () => render(ReportPageWrapperComponent));
      expect(
        await screen.findByText(
          mockDrawerReportPageJson.verbiage.dashboardTitle
        )
      ).toBeVisible();
    });

    test("ReportPageWrapper ModalDrawerReportPage view renders", async () => {
      runMocks(mockLocations.modalDrawer);
      await act(async () => render(ReportPageWrapperComponent));
      expect(
        screen.getByRole("button", {
          name: mockModalDrawerReportPageJson.verbiage.addEntityButtonText,
        })
      ).toBeVisible();
    });

    test("ReportPageWrapper loads ModalOverlayReportPageV2 for route without entitySteps", async () => {
      runMocks(mockLocations.modalOverlay);
      await act(async () => render(ReportPageWrapperComponent));

      const enterDetailsButton = screen.getByRole("button", {
        name: mockModalDrawerReportPageJson.verbiage
          .enterEntityDetailsButtonText,
      });

      await act(async () => {
        await userEvent.click(enterDetailsButton);
      });

      const backButton = screen.getByRole("button", {
        name: mockModalOverlayReportPageJson.verbiage.backButtonText,
      });
      expect(backButton).toBeVisible();
    });

    test("ReportPageWrapper loads ModalOverlayReportPageV1 for route with entitySteps", async () => {
      runMocks(mockLocations.modalOverlayEntitySteps);
      await act(async () => render(ReportPageWrapperComponent));

      const enterDetailsButton = screen.getByRole("button", {
        name: mockModalDrawerReportPageJson.verbiage
          .enterEntityDetailsButtonText,
      });

      await act(async () => {
        await userEvent.click(enterDetailsButton);
      });

      const backButton = screen.queryByRole("button", {
        name: mockModalOverlayReportPageJson.verbiage.backButtonText,
      });
      expect(backButton).not.toBeInTheDocument();
    });

    test("ReportPageWrapper ModalOverlayReportPage view renders", async () => {
      runMocks(mockLocations.modalOverlay);
      await act(async () => render(ReportPageWrapperComponent));
      expect(
        screen.getByText(mockModalOverlayReportPageJson.verbiage.intro.section)
      ).toBeVisible();
    });

    test("ReportPageWrapper loads DynamicModalOverlayReportPageV2 for route without entitySteps", async () => {
      runMocks(mockLocations.dynamicModalOverlay);
      await act(async () => render(ReportPageWrapperComponent));
      const enterDetailsButton = screen.getByRole("button", {
        name: mockModalDrawerReportPageJson.verbiage
          .enterEntityDetailsButtonText,
      });

      await act(async () => {
        await userEvent.click(enterDetailsButton);
      });

      const backButton = screen.getByRole("button", {
        name: mockModalOverlayReportPageJson.verbiage.backButtonText,
      });
      expect(backButton).toBeVisible();
    });

    test("ReportPageWrapper loads DynamicModalOverlayReportPageV1 for route with entitySteps", async () => {
      runMocks(mockLocations.dynamicModalOverlayEntitySteps);
      await act(async () => render(ReportPageWrapperComponent));

      const enterDetailsButton = screen.getByRole("button", {
        name: mockModalDrawerReportPageJson.verbiage
          .enterEntityDetailsButtonText,
      });

      await act(async () => {
        await userEvent.click(enterDetailsButton);
      });

      const dashboard = screen.getByText(
        `Select "${mockModalDrawerReportPageJson.verbiage.enterEntityDetailsButtonText}" to report data.`
      );
      expect(dashboard).toBeVisible();
    });

    test("ReportPageWrapper DynamicModalOverlayReportPage view renders", async () => {
      runMocks(mockLocations.dynamicModalOverlay);
      await act(async () => render(ReportPageWrapperComponent));
      expect(
        screen.getByText(
          mockDynamicModalOverlayReportPageJson.verbiage.intro.section
        )
      ).toBeVisible();
    });

    test("ReportPageWrapper ReviewSubmitPage view renders", async () => {
      runMocks(mockLocations.reviewSubmit);
      await act(async () => render(ReportPageWrapperComponent));
      expect(screen.getByTestId("review-submit-page")).toBeVisible();
    });
  });

  describe("Test ReportPageWrapper functionality", () => {
    afterEach(() => vi.clearAllMocks());

    test("ReportPageWrapper doesn't display report if no matching report route template", async () => {
      runMocks({ pathname: "" });
      await act(async () => render(ReportPageWrapperComponent));
      expect(
        screen.queryByText(mockStandardReportPageJson.verbiage.intro.section)
      ).toBeNull();
      expect(
        screen.queryByText(mockDrawerReportPageJson.verbiage.dashboardTitle)
      ).toBeNull();
      expect(
        screen.queryByText(
          mockModalDrawerReportPageJson.verbiage.addEntityButtonText
        )
      ).toBeNull();
      expect(
        screen.queryByText(
          mockModalOverlayReportPageJson.verbiage.intro.section
        )
      ).toBeNull();
      expect(screen.queryByTestId("review-submit-page")).toBeNull();
    });
  });

  describe("standard", () => {
    testA11yAct(ReportPageWrapperComponent, () => {
      runMocks(mockLocations.standard);
    });
  });

  describe("drawer", () => {
    testA11yAct(ReportPageWrapperComponent, () => {
      runMocks(mockLocations.drawer);
    });
  });

  describe("modalDrawer", () => {
    testA11yAct(ReportPageWrapperComponent, () => {
      runMocks(mockLocations.modalDrawer);
    });
  });

  describe("modalOverlay", () => {
    testA11yAct(ReportPageWrapperComponent, () => {
      runMocks(mockLocations.modalOverlay);
    });
  });

  describe("dynamicModalOverlay", () => {
    testA11yAct(ReportPageWrapperComponent, () => {
      runMocks(mockLocations.dynamicModalOverlay);
    });
  });

  describe("reviewSubmit", () => {
    testA11yAct(ReportPageWrapperComponent, () => {
      runMocks(mockLocations.reviewSubmit);
    });
  });
});
