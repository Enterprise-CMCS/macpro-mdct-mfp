import {
  Hide,
  Show,
  Table,
  TableCaption,
  Tbody,
  Tfoot,
  Th,
  Thead,
  Td,
  Box,
  Tr,
  VisuallyHidden,
  VStack,
  Flex,
} from "@chakra-ui/react";

const rightAlign = ["Total State / Territory Share", "Total Federal Share"];

const getHeaderWidthByLabel = (label: string) => {
  return label === "Actions" ? "7%" : "";
};

const HorizontalTable = (
  id: string,
  title: string | undefined,
  headers?: string[][],
  rows?: any[],
  foot?: string[][],
  ariaProps?: any
) => {
  return (
    <Table id={id} variant="calculation" {...ariaProps}>
      {title && (
        <TableCaption placement="top">
          <VisuallyHidden>{title}</VisuallyHidden>
        </TableCaption>
      )}
      {headers && (
        <Thead>
          {headers.map((row, rIndex) => (
            <Tr key={`header-tr-${id}`}>
              {row.map((col, cIndex) => (
                <Th
                  key={`${id}-thead-row-${rIndex}-cell-${cIndex}`}
                  id={`${id}-thead-row-${rIndex}-cell-${cIndex}`}
                  textAlign={rightAlign.includes(col) ? "right" : "left"}
                  width={getHeaderWidthByLabel(col)}
                >
                  {col}
                </Th>
              ))}
            </Tr>
          ))}
        </Thead>
      )}
      {rows && (
        <Tbody>
          {rows.map((row: any[], rIndex) => (
            <Tr key={`body-tr-${rIndex}`}>
              {"length" in row ? (
                row.map((col, cIndex) => (
                  <Td
                    key={`${id}-tbody-row-${rIndex}-cell-${cIndex}`}
                    id={`${id}-tbody-row-${rIndex}-cell-${cIndex}`}
                  >
                    {col}
                  </Td>
                ))
              ) : (
                <Td colSpan={headers?.[0].length}>{row}</Td>
              )}
            </Tr>
          ))}
        </Tbody>
      )}
      {foot && (
        <Tfoot>
          {foot.map((row, rIndex) => (
            <Tr key={`foot-tr-${rIndex}`}>
              {row.map((col, cIndex) => (
                <Td key={`foot-td-${cIndex}`}>{col}</Td>
              ))}
            </Tr>
          ))}
        </Tfoot>
      )}
    </Table>
  );
};

const buildColumns = (
  id: string,
  label: string,
  value: string,
  rIndex: number,
  cIndex: number,
  style: {}
) => {
  if (cIndex == 0) {
    return (
      <>
        <p
          hidden
          key={`${id}-thead-row-${rIndex}-cell-${cIndex}`}
          id={`${id}-thead-row-${rIndex}-cell-${cIndex}`}
        >
          {label}
        </p>
        <Box
          sx={style}
          width="100%"
          padding=".75rem"
          key={`${id}-tbody-row-${rIndex}-cell-${cIndex}`}
          id={`${id}-tbody-row-${rIndex}-cell-${cIndex}`}
        >
          {value}
        </Box>
      </>
    );
  }

  //special cases for action columns
  if (label === "Actions" && !value) return;

  return (
    <Flex
      width="100%"
      justifyContent="space-evenly"
      padding=".75rem"
      flexFlow={{ base: "column", sm: "row" }}
      textAlign="left"
    >
      <Box
        flex="1 1 50%"
        alignSelf={{ base: "start", sm: "center" }}
        key={`${id}-thead-row-${rIndex}-cell-${cIndex}`}
        id={`${id}-thead-row-${rIndex}-cell-${cIndex}`}
      >
        {label ?? ""}
      </Box>
      <Box alignSelf={{ base: "start", sm: "center" }}>{value}</Box>
    </Flex>
  );
};

const VerticalTable = (
  id: string,
  header: string[][],
  rows: any[],
  foot: string[][]
) => {
  return (
    <VStack sx={sx.mobile}>
      {rows.map((row, rIndex) =>
        "length" in row
          ? row.map((col: any, index: number) => {
              return buildColumns(
                id,
                header?.[0]?.[index],
                col,
                rIndex,
                index,
                sx.mobile.cellHeader
              );
            })
          : row
      )}
      {foot.map((row, rIndex) =>
        header[0].map((col: string, index: number) => {
          return buildColumns(
            id,
            col,
            row[index],
            rIndex,
            index,
            sx.mobile.cellDefault
          );
        })
      )}
    </VStack>
  );
};

export const ResponsiveTable = (data: {
  id: string;
  title?: string;
  headers?: any[];
  rows?: any[];
  dynamicRows?: any[];
  foot?: any[];
  ariaProps?: any;
}) => {
  const { id, title, headers, rows, dynamicRows, foot, ariaProps } = data;
  const mergedRows = [...(rows ?? []), ...(dynamicRows ?? [])];

  return (
    <>
      <Hide below="lg" key="table">
        {HorizontalTable(id, title, headers, mergedRows, foot, ariaProps)}
      </Hide>
      <Show below="lg" key="table-mobile">
        {VerticalTable(id, headers ?? [], mergedRows, foot ?? [])}
      </Show>
    </>
  );
};

export const sx = {
  mobile: {
    textAlign: "left",
    width: "100%",
    maxWidth: "580px",

    label: {
      margin: 0,
    },
    ".no-label": {
      width: "100%",
      paddingLeft: "0.25rem",
    },
    cellHeader: {
      background: "primary_darkest",
      color: "white",
      fontWeight: "bold",
      ".ds-c-inline-error": {
        color: "error_lighter",
      },
      ".ds-c-field--error": {
        borderColor: "error_lighter",
      },
    },
    cellDefault: {
      background: "gray_lighter",
      color: "base",
    },
  },
};
