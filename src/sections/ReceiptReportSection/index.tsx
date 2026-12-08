import { useState } from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import { GridPaginationModel } from "@mui/x-data-grid";
import { IReceiptListPage } from "@/interfaces/IReceiptReport";
import ContentBox from "@/components/ContentBox";
import ReceiptReportTable from "@/features/ReceiptReport/ReceiptReportTable";
import { getObject } from "@/services/HttpRequests";
import Title from "@/components/Title";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

// Rango por defecto: mes actual (del día 1 a hoy).
const monthStart = () => dayjs().startOf("month").format("YYYY-MM-DD");
const today = () => dayjs().format("YYYY-MM-DD");

const ReceiptReportSection = () => {
  // Inputs del filtro y filtro aplicado (la tabla usa solo el aplicado).
  const [fromInput, setFromInput] = useState(monthStart);
  const [toInput, setToInput] = useState(today);
  const [range, setRange] = useState({ from: monthStart(), to: today() });
  const [pagination, setPagination] = useState<GridPaginationModel>({ page: 0, pageSize: 10 });

  const key = `api/receipt/paged?from=${range.from}&to=${range.to}&page=${pagination.page + 1}&pageSize=${pagination.pageSize}`;
  const { data, error, isLoading } = useSWR(key, () => getObject<IReceiptListPage>(key), {
    keepPreviousData: true,
    revalidateOnFocus: false,
  });

  const rangeInvalid = Boolean(fromInput && toInput && fromInput > toInput);

  const applyFilter = () => {
    if (rangeInvalid) return;
    setRange({ from: fromInput, to: toInput });
    setPagination((prev) => ({ ...prev, page: 0 }));
  };

  return (
    <ContentBox>
      <Box sx={{ marginTop: 2, marginX: 2 }}>
        <Title variant="h2">Reporte de Comprobantes de Pago</Title>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          alignItems={{ xs: "stretch", sm: "flex-start" }}
          sx={{ mt: 2 }}
          role="search"
          aria-label="Filtrar comprobantes por fecha"
        >
          <TextField
            label="Desde"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
          />
          <TextField
            label="Hasta"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
            error={rangeInvalid}
            helperText={rangeInvalid ? "Debe ser igual o posterior a 'Desde'" : undefined}
          />
          <Button
            variant="contained"
            startIcon={<FilterAltIcon />}
            onClick={applyFilter}
            disabled={rangeInvalid}
            sx={{ textTransform: "none", height: 40 }}
          >
            Filtrar
          </Button>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            No se pudieron cargar los comprobantes. Intentá de nuevo.
          </Alert>
        )}
      </Box>

      <ReceiptReportTable
        data={data?.items ?? []}
        rowCount={data?.total ?? 0}
        paginationModel={pagination}
        onPaginationModelChange={setPagination}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        loading={isLoading}
      />
    </ContentBox>
  );
};

export default ReceiptReportSection;
