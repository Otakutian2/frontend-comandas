import React, { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Chip from "@mui/material/Chip";
import Avatar from "@mui/material/Avatar";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableFooter from "@mui/material/TableFooter";
import TablePagination from "@mui/material/TablePagination";
import Tooltip from "@mui/material/Tooltip";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import CloseIcon from "@mui/icons-material/Close";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SubdirectoryArrowRightIcon from "@mui/icons-material/SubdirectoryArrowRight";
import LocalAtmIcon from "@mui/icons-material/LocalAtm";
import dayjs from "dayjs";
import { getCustomerPurchaseHistory } from "@/services/Customer";
import { fetchAll } from "@/services/HttpRequests";
import {
  ICustomerPurchaseHistory,
  ICustomerPurchaseHistoryFilters,
  ICustomerPurchaseItem,
  ICustomerGet,
  IReceiptTypeGet,
} from "@/interfaces";

interface ICustomerPurchaseHistoryDialogProps {
  open: boolean;
  onClose: () => void;
  customer: ICustomerGet | null;
}

// Modal secundario sobre el principal para ver el ticket detallado de una comanda
const ReceiptDetailModal: React.FC<{
  open: boolean;
  onClose: () => void;
  receipt: ICustomerPurchaseItem | null;
  customerName: string;
}> = ({ open, onClose, receipt, customerName }) => {
  if (!receipt) return null;

  const totalDishesCount = receipt.dishes.reduce((acc, d) => acc + d.quantity, 0);
  const totalExtrasCount = receipt.dishes.reduce(
    (acc, d) => acc + (d.extras ? d.extras.reduce((eAcc, e) => eAcc + e.quantity, 0) : 0),
    0
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 12px 48px rgba(0,0,0,0.25)",
        },
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2.5,
          bgcolor: "#FFFFFF",
          borderBottom: "1px solid #E2E8F0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar sx={{ bgcolor: "primary.main", width: 40, height: 40, boxShadow: 1 }}>
            <ReceiptLongIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight={800} color="text.primary">
              Comanda #{receipt.commandId}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Recibo #{receipt.receiptId} • {receipt.receiptTypeName}
            </Typography>
          </Box>
        </Box>

        <IconButton
          size="small"
          onClick={onClose}
          sx={{
            color: "text.secondary",
            bgcolor: "action.hover",
            "&:hover": { bgcolor: "action.selected" },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        sx={{
          p: 2.5,
          bgcolor: "#F8FAFC",
          overflowY: "auto",
          flex: 1,
        }}
      >
        {/* Ficha de Información de la Orden */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 2,
            bgcolor: "#FFFFFF",
            border: "1px solid #E2E8F0",
          }}
        >
          <Grid container spacing={1.5}>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                CLIENTE
              </Typography>
              <Typography variant="body2" fontWeight={700} color="text.primary">
                {customerName}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                FECHA Y HORA
              </Typography>
              <Typography variant="body2" fontWeight={600} color="text.primary">
                {dayjs(receipt.createdAt).format("DD/MM/YYYY hh:mm A")}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                COMPROBANTE
              </Typography>
              <Chip
                label={receipt.receiptTypeName}
                size="small"
                color={receipt.receiptTypeName.toLowerCase().includes("factura") ? "secondary" : "primary"}
                sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
              />
            </Grid>
            {receipt.isTakeaway && (
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                  ENTREGA
                </Typography>
                <Typography variant="body2" fontWeight={600} color="text.primary" sx={{ wordBreak: "break-word" }}>
                  {receipt.deliveryAddress || "Recojo en local"}
                </Typography>
              </Grid>
            )}
            <Grid item xs={6}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                TOTAL ÍTEMS
              </Typography>
              <Typography variant="body2" fontWeight={700} color="text.primary">
                {totalDishesCount} platos {totalExtrasCount > 0 ? `(+${totalExtrasCount} extras)` : ""}
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Tabla Itemizada de Platos y Extras con Scroll Propio */}
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            borderRadius: 2,
            border: "1px solid #E2E8F0",
            maxHeight: 320,
            overflowY: "auto",
            bgcolor: "#FFFFFF",
            mb: 2,
          }}
        >
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: "#F1F5F9", "& th": { fontWeight: 800, color: "text.secondary", fontSize: "0.75rem" } }}>
                <TableCell>Ítem / Descripción</TableCell>
                <TableCell align="center" sx={{ width: 70 }}>Cant.</TableCell>
                <TableCell align="right" sx={{ width: 100 }}>Precio</TableCell>
                <TableCell align="right" sx={{ width: 100 }}>Subtotal</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {receipt.dishes.map((dish, i) => (
                <React.Fragment key={i}>
                  {/* Fila del plato */}
                  <TableRow sx={{ "& td": { borderBottom: dish.extras && dish.extras.length > 0 ? "none" : "1px solid #F1F5F9" } }}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="text.primary">
                        {dish.dishName}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={`x${dish.quantity}`} size="small" sx={{ height: 20, fontSize: "0.72rem", fontWeight: 700 }} />
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" color="text.secondary">
                        S/. {dish.price.toFixed(2)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700} color="text.primary">
                        S/. {dish.subtotal.toFixed(2)}
                      </Typography>
                    </TableCell>
                  </TableRow>

                  {/* Filas de extras indentados */}
                  {dish.extras &&
                    dish.extras.map((extra, j) => (
                      <TableRow key={`extra-${j}`} sx={{ bgcolor: "rgba(248, 250, 252, 0.7)", "& td": { py: 0.5, borderBottom: "1px solid #F1F5F9" } }}>
                        <TableCell sx={{ pl: 3 }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                            <SubdirectoryArrowRightIcon sx={{ fontSize: 16, color: "secondary.main" }} />
                            <Typography variant="caption" fontWeight={600} color="text.secondary">
                              Extra: {extra.extraName}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            x{extra.quantity}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="caption" color="text.secondary">
                            +S/. {extra.price.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="caption" fontWeight={700} color="secondary.main">
                            +S/. {extra.subtotal.toFixed(2)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Resumen Final de Pago */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: "#FFFFFF",
            border: "1px solid #E2E8F0",
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <LocalAtmIcon fontSize="small" color="action" />
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Método(s) de pago:
              </Typography>
            </Box>
            <Stack direction="row" spacing={0.5}>
              {receipt.paymentMethods.map((pm, k) => (
                <Chip key={k} label={pm} size="small" color="success" variant="outlined" sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }} />
              ))}
            </Stack>
          </Box>

          {receipt.discount > 0 && (
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1, pt: 1, borderTop: "1px dashed #E2E8F0" }}>
              <Typography variant="body2" color="error.main" fontWeight={600}>
                Descuento aplicado:
              </Typography>
              <Typography variant="body2" color="error.main" fontWeight={700}>
                -S/. {receipt.discount.toFixed(2)}
              </Typography>
            </Box>
          )}

          <Divider sx={{ my: 1 }} />

          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="subtitle1" fontWeight={800} color="text.primary">
              Total Pagado:
            </Typography>
            <Typography variant="h5" fontWeight={800} color="primary.main">
              S/. {receipt.totalPrice.toFixed(2)}
            </Typography>
          </Box>
        </Paper>
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: "#FFFFFF", borderTop: "1px solid #E2E8F0", flexShrink: 0 }}>
        <Button
          onClick={onClose}
          variant="contained"
          color="primary"
          fullWidth
          sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700, py: 1 }}
        >
          Cerrar Detalle
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const formatMoney = (value: number) =>
  `S/. ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const percentOf = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

const captionSx = { letterSpacing: "0.5px", textTransform: "uppercase" as const };

// Fila del panel lateral "Todo el historial"
const LifetimeRow: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  color?: string;
  small?: boolean;
  last?: boolean;
}> = ({ label, value, hint, color = "text.primary", small, last }) => (
  <Box sx={{ pb: last ? 0 : 1.5, mb: last ? 0 : 1.5, borderBottom: last ? 0 : "1px solid #E2E8F0" }}>
    <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
      {label}
    </Typography>
    <Typography
      variant={small ? "subtitle1" : "h6"}
      fontWeight={800}
      color={color}
      sx={{ fontVariantNumeric: "tabular-nums", lineHeight: 1.3, wordBreak: "break-word" }}
    >
      {value}
    </Typography>
    {hint && (
      <Typography variant="caption" color="text.secondary" display="block">
        {hint}
      </Typography>
    )}
  </Box>
);

// Celda de la franja de KPIs del período filtrado
const PeriodStat: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  color?: string;
  small?: boolean;
}> = ({ label, value, hint, color = "text.primary", small }) => (
  <Box sx={{ p: 1.75, minWidth: 0 }}>
    <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" sx={captionSx}>
      {label}
    </Typography>
    <Typography
      variant={small ? "subtitle1" : "h6"}
      fontWeight={800}
      color={color}
      sx={{ fontVariantNumeric: "tabular-nums", mt: 0.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
      title={typeof value === "string" ? value : undefined}
    >
      {value}
    </Typography>
    {hint && (
      <Typography variant="caption" color="text.secondary" display="block">
        {hint}
      </Typography>
    )}
  </Box>
);

const CustomerPurchaseHistoryDialog: React.FC<ICustomerPurchaseHistoryDialogProps> = ({
  open,
  onClose,
  customer,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [historyData, setHistoryData] = useState<ICustomerPurchaseHistory | null>(null);
  const [receiptTypes, setReceiptTypes] = useState<IReceiptTypeGet[]>([]);

  // Detalle de comanda en modal secundario
  const [selectedReceiptForDetail, setSelectedReceiptForDetail] =
    useState<ICustomerPurchaseItem | null>(null);

  // Filtros
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [receiptTypeId, setReceiptTypeId] = useState<number | "">("");

  // Filtros efectivamente aplicados (los usa la paginación, no los inputs sin aplicar)
  const [appliedFilters, setAppliedFilters] = useState<ICustomerPurchaseHistoryFilters>({});

  // Paginación server-side de la tabla
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Carga inicial de tipos de comprobante
  useEffect(() => {
    if (!open) return;
    fetchAll<IReceiptTypeGet>("api/receipttype")
      .then((data) => setReceiptTypes(data || []))
      .catch(() => setReceiptTypes([]));
  }, [open]);

  // Carga de historial cuando se abre o cambia el cliente
  useEffect(() => {
    if (!open || !customer) return;
    // Por defecto se muestra el mes actual (del día 1 a hoy)
    const monthStart = dayjs().startOf("month").format("YYYY-MM-DD");
    const today = dayjs().format("YYYY-MM-DD");
    setStartDate(monthStart);
    setEndDate(today);
    setReceiptTypeId("");
    fetchData({ startDate: monthStart, endDate: today }, 0, rowsPerPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer]);

  const fetchData = async (
    filters: ICustomerPurchaseHistoryFilters,
    pageIndex: number,
    pageSize: number
  ) => {
    if (!customer) return;
    setLoading(true);
    setError("");
    try {
      const res = await getCustomerPurchaseHistory(customer.id, {
        ...filters,
        page: pageIndex + 1,
        pageSize,
      });
      setHistoryData(res);
      setAppliedFilters(filters);
      setPage(pageIndex);
      setRowsPerPage(pageSize);
    } catch {
      setError("No se pudo cargar el historial de compras del cliente.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    fetchData(
      {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        receiptTypeId: receiptTypeId !== "" ? Number(receiptTypeId) : undefined,
      },
      0,
      rowsPerPage
    );
  };

  const handleResetFilter = () => {
    setStartDate("");
    setEndDate("");
    setReceiptTypeId("");
    fetchData({}, 0, rowsPerPage);
  };

  if (!customer) return null;

  const purchases = historyData?.purchases || [];
  const stats = historyData?.stats;

  // El backend ya devuelve solo la página actual
  const paginatedPurchases = purchases;
  const totalCount = historyData?.totalCount ?? 0;

  const customerInitial = customer.fullName.trim().charAt(0).toUpperCase() || "C";

  const lifetime = historyData?.lifetimeStats;

  const formatDate = (value?: string) => (value ? dayjs(value).format("DD/MM/YYYY") : "");
  const periodRange =
    appliedFilters.startDate || appliedFilters.endDate
      ? `${formatDate(appliedFilters.startDate) || "Inicio"} – ${formatDate(appliedFilters.endDate) || "Hoy"}`
      : "Todo el historial";
  const periodReceiptType =
    (appliedFilters.receiptTypeId != null
      ? receiptTypes.find((rt) => String(rt.id) === String(appliedFilters.receiptTypeId))?.name
      : undefined) ?? "Todos los comprobantes";

  const ticketDelta =
    stats && lifetime && lifetime.averageTicket > 0
      ? ((stats.averageTicket - lifetime.averageTicket) / lifetime.averageTicket) * 100
      : null;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="xl"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            height: "92vh",
            maxHeight: "92vh",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          },
        }}
      >
        {/* ================= ENCABEZADO DEL MODAL ================= */}
        <DialogTitle
          sx={{
            m: 0,
            p: 2.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid",
            borderColor: "divider",
            backgroundColor: "#FFFFFF",
            flexShrink: 0,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar
              sx={{
                bgcolor: customer.isFinalConsumer ? "#7C3AED" : "#2563EB",
                width: 48,
                height: 48,
                fontSize: 20,
                fontWeight: 800,
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            >
              {customerInitial}
            </Avatar>
            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                <Typography variant="h5" fontWeight={800} color="text.primary">
                  {customer.fullName}
                </Typography>
                {customer.isFinalConsumer ? (
                  <Chip
                    label="Consumidor Final"
                    size="small"
                    color="secondary"
                    sx={{ fontWeight: 700, fontSize: "0.72rem", height: 22 }}
                  />
                ) : (
                  <Chip
                    label="Cliente Regular"
                    size="small"
                    variant="outlined"
                    sx={{ color: "text.secondary", fontSize: "0.72rem", height: 22 }}
                  />
                )}
              </Box>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 0.5 }}>
                {customer.document && (
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {customer.documentType?.name || "Doc"}: {customer.document}
                  </Typography>
                )}
                {customer.phone && (
                  <Typography variant="caption" color="text.secondary">
                    • Tel: {customer.phone}
                  </Typography>
                )}
                {customer.email && (
                  <Typography variant="caption" color="text.secondary">
                    • Email: {customer.email}
                  </Typography>
                )}
              </Stack>
            </Box>
          </Box>

          <IconButton
            aria-label="close"
            onClick={onClose}
            sx={{
              color: "text.secondary",
              bgcolor: "action.hover",
              "&:hover": { bgcolor: "action.selected", color: "text.primary" },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent
          sx={{
            p: { xs: 2, md: 3 },
            backgroundColor: "#F8FAFC",
            overflowY: "auto",
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              alignItems: { xs: "stretch", md: "flex-start" },
              gap: 2.5,
              flex: 1,
              minHeight: 0,
            }}
          >
          {/* ================= PANEL LATERAL: TODO EL HISTORIAL ================= */}
          <Paper
            component="aside"
            aria-label="Resumen histórico"
            elevation={0}
            sx={{
              width: { xs: "auto", md: 260 },
              flexShrink: 0,
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #E2E8F0",
              backgroundColor: "#FFFFFF",
            }}
          >
            <Typography variant="caption" fontWeight={800} color="text.secondary" display="block" sx={{ ...captionSx, mb: 1.5 }}>
              Todo el historial
            </Typography>
            {lifetime ? (
              <>
                <LifetimeRow label="Compras totales" value={lifetime.totalPurchases.toLocaleString()} />
                <LifetimeRow label="Total gastado" value={formatMoney(lifetime.totalSpent)} color="#059669" />
                <LifetimeRow label="Ticket promedio" value={formatMoney(lifetime.averageTicket)} />
                <LifetimeRow
                  label="Descuentos recibidos"
                  value={lifetime.totalDiscount > 0 ? `-${formatMoney(lifetime.totalDiscount)}` : "—"}
                  color={lifetime.totalDiscount > 0 ? "error.main" : "text.disabled"}
                />
                <LifetimeRow
                  label="Plato favorito"
                  value={lifetime.favoriteDishName || "Sin pedidos"}
                  hint={lifetime.favoriteDishCount > 0 ? `${lifetime.favoriteDishCount} unidades` : undefined}
                  small
                />
                <LifetimeRow
                  label="Cliente desde"
                  value={lifetime.firstPurchaseDate ? dayjs(lifetime.firstPurchaseDate).format("DD/MM/YYYY") : "Sin compras"}
                  hint={
                    lifetime.lastPurchaseDate
                      ? `Última compra ${dayjs(lifetime.lastPurchaseDate).format("DD/MM/YYYY, hh:mm A")}`
                      : undefined
                  }
                  small
                  last
                />
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">
                {loading ? "Cargando..." : "Sin datos"}
              </Typography>
            )}
          </Paper>

          <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2, minHeight: 0 }}>
          {/* ================= PERÍODO: FILTROS + KPIS ================= */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: 2.5,
              border: "1px solid rgba(37, 99, 235, 0.25)",
              backgroundColor: "#FFFFFF",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            <Box role="search" aria-label="Filtros del historial" sx={{ p: 2, pb: 1, backgroundColor: "#F7FAFF" }}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center" }}>
                <TextField
                  label="Fecha Desde"
                  type="date"
                  size="small"
                  InputLabelProps={{ shrink: true }}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  sx={{ minWidth: 170, flex: "1 1 170px", "& .MuiOutlinedInput-root": { borderRadius: 2, bgcolor: "#FFFFFF" } }}
                />
                <TextField
                  label="Fecha Hasta"
                  type="date"
                  size="small"
                  InputLabelProps={{ shrink: true }}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  sx={{ minWidth: 170, flex: "1 1 170px", "& .MuiOutlinedInput-root": { borderRadius: 2, bgcolor: "#FFFFFF" } }}
                />
                <TextField
                  label="Tipo de Comprobante"
                  select
                  size="small"
                  value={receiptTypeId}
                  onChange={(e) => setReceiptTypeId(e.target.value === "" ? "" : Number(e.target.value))}
                  sx={{ minWidth: 200, flex: "1 1 200px", "& .MuiOutlinedInput-root": { borderRadius: 2, bgcolor: "#FFFFFF" } }}
                >
                  <MenuItem value="">Todos los comprobantes</MenuItem>
                  {receiptTypes.map((rt) => (
                    <MenuItem key={rt.id} value={rt.id}>
                      {rt.name}
                    </MenuItem>
                  ))}
                </TextField>
                <Box sx={{ display: "flex", gap: 1 }}>
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<FilterAltIcon />}
                    onClick={handleApplyFilter}
                    disabled={loading}
                    sx={{
                      borderRadius: 2,
                      textTransform: "none",
                      fontWeight: 700,
                      minWidth: 120,
                      boxShadow: "0 3px 10px rgba(37, 99, 235, 0.25)",
                    }}
                  >
                    Filtrar
                  </Button>
                  <Button
                    variant="outlined"
                    color="inherit"
                    startIcon={<RestartAltIcon />}
                    onClick={handleResetFilter}
                    disabled={loading}
                    sx={{ borderRadius: 2, textTransform: "none", borderColor: "divider" }}
                  >
                    Limpiar
                  </Button>
                </Box>
              </Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                Período:{" "}
                <Box component="span" sx={{ color: "text.primary", fontWeight: 700 }}>
                  {periodRange}
                </Box>{" "}
                ·{" "}
                <Box component="span" sx={{ color: "text.primary", fontWeight: 700 }}>
                  {periodReceiptType}
                </Box>
              </Typography>
            </Box>

            {stats && (
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(5, minmax(0, 1fr))" },
                  borderTop: "1px solid #D6E3F5",
                  "& > *": { borderRight: "1px solid #E3ECF8", borderBottom: { xs: "1px solid #E3ECF8", md: 0 } },
                  "& > *:last-of-type": { borderRight: 0 },
                }}
              >
                <PeriodStat
                  label="Compras"
                  value={stats.totalPurchases.toLocaleString()}
                  color="#2563EB"
                  hint={lifetime ? `${percentOf(stats.totalPurchases, lifetime.totalPurchases)}% del histórico` : undefined}
                />
                <PeriodStat
                  label="Gastado"
                  value={formatMoney(stats.totalSpent)}
                  color="#059669"
                  hint={lifetime ? `${percentOf(stats.totalSpent, lifetime.totalSpent)}% del histórico` : undefined}
                />
                <PeriodStat
                  label="Ticket prom."
                  value={formatMoney(stats.averageTicket)}
                  color="#0891B2"
                  hint={
                    ticketDelta !== null && stats.totalPurchases > 0
                      ? `${ticketDelta >= 0 ? "+" : ""}${ticketDelta.toFixed(1)}% vs. histórico`
                      : undefined
                  }
                />
                <PeriodStat
                  label="Descuentos"
                  value={stats.totalDiscount > 0 ? `-${formatMoney(stats.totalDiscount)}` : "—"}
                  color={stats.totalDiscount > 0 ? "error.main" : "text.disabled"}
                  hint={`${stats.discountedPurchases} ${stats.discountedPurchases === 1 ? "compra" : "compras"} con descuento`}
                />
                <PeriodStat
                  label="Plato favorito"
                  value={stats.favoriteDishName || "Sin pedidos"}
                  hint={stats.favoriteDishCount > 0 ? `${stats.favoriteDishCount} unidades` : undefined}
                  small
                />
              </Box>
            )}
          </Paper>

          {/* ================= TABLA DE COMPRAS LIMPIA Y COMPACTA ================= */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: 2.5,
              overflow: "hidden",
              border: "1px solid #E2E8F0",
              backgroundColor: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minHeight: 320,
            }}
          >
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 8, flex: 1 }}>
                <CircularProgress size={36} />
              </Box>
            ) : purchases.length === 0 ? (
              <Box sx={{ p: 6, textAlign: "center", color: "text.secondary", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                <ReceiptLongIcon sx={{ fontSize: 56, color: "text.disabled", mb: 1.5 }} />
                <Typography variant="h6" fontWeight={700} color="text.primary">
                  No se encontraron compras
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Este cliente no registra órdenes con los filtros seleccionados.
                </Typography>
              </Box>
            ) : (
              <>
                <TableContainer sx={{ flex: 1, overflowY: "auto" }}>
                  <Table stickyHeader size="small">
                    <TableHead>
                      <TableRow sx={{ "& th": { fontWeight: 800, bgcolor: "#F8FAFC", borderBottom: "1px solid #E2E8F0", fontSize: "0.8rem", color: "text.secondary", py: 1.25 } }}>
                        <TableCell># Recibo</TableCell>
                        <TableCell>Fecha y Hora</TableCell>
                        <TableCell>Comprobante</TableCell>
                        <TableCell>Resumen del Pedido</TableCell>
                        <TableCell>Método de Pago</TableCell>
                        <TableCell align="right">Descuento</TableCell>
                        <TableCell align="right">Total Pagado</TableCell>
                        <TableCell align="center" sx={{ width: 110 }}>Acción</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paginatedPurchases.map((row) => {
                        const dishesCount = row.dishes.reduce((acc, d) => acc + d.quantity, 0);
                        const extrasCount = row.dishes.reduce(
                          (acc, d) => acc + (d.extras ? d.extras.reduce((eAcc, e) => eAcc + e.quantity, 0) : 0),
                          0
                        );

                        return (
                          <TableRow key={row.receiptId} hover sx={{ "& td": { py: 1.25 } }}>
                            <TableCell>
                              <Typography variant="body2" fontWeight={700} color="text.primary">
                                #{row.receiptId}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Comanda #{row.commandId}
                              </Typography>
                            </TableCell>

                            <TableCell>
                              <Typography variant="body2" fontWeight={600} color="text.primary">
                                {dayjs(row.createdAt).format("DD/MM/YYYY")}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {dayjs(row.createdAt).format("hh:mm A")}
                              </Typography>
                            </TableCell>

                            <TableCell>
                              <Chip
                                label={row.receiptTypeName}
                                size="small"
                                color={row.receiptTypeName.toLowerCase().includes("factura") ? "secondary" : "primary"}
                                variant="outlined"
                                sx={{ fontWeight: 700, fontSize: "0.72rem", height: 24 }}
                              />
                            </TableCell>

                            {/* Resumen Limpio con Vista Rápida */}
                            <TableCell sx={{ maxWidth: 320 }}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap", mb: 0.25 }}>
                                <Chip
                                  icon={<RestaurantMenuIcon sx={{ fontSize: "14px !important" }} />}
                                  label={`${dishesCount} ${dishesCount === 1 ? "plato" : "platos"}`}
                                  size="small"
                                  sx={{ fontWeight: 700, fontSize: "0.72rem", height: 22, bgcolor: "action.hover" }}
                                />
                                {extrasCount > 0 && (
                                  <Chip
                                    label={`+${extrasCount} extras`}
                                    size="small"
                                    color="secondary"
                                    variant="outlined"
                                    sx={{ fontWeight: 700, fontSize: "0.68rem", height: 20 }}
                                  />
                                )}
                              </Box>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                  display: "block",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  fontSize: "0.73rem",
                                }}
                                title={row.dishes.map((d) => `${d.quantity}x ${d.dishName}`).join(", ")}
                              >
                                {row.dishes.map((d) => `${d.quantity}x ${d.dishName}`).join(", ")}
                              </Typography>
                            </TableCell>

                            <TableCell>
                              <Stack direction="row" spacing={0.5} flexWrap="wrap">
                                {row.paymentMethods.map((pm, i) => (
                                  <Chip
                                    key={i}
                                    label={pm}
                                    size="small"
                                    color="success"
                                    variant="outlined"
                                    sx={{ fontSize: "0.7rem", fontWeight: 600, height: 22 }}
                                  />
                                ))}
                              </Stack>
                            </TableCell>

                            <TableCell align="right">
                              {row.discount > 0 ? (
                                <Typography variant="body2" color="error.main" fontWeight={700}>
                                  -S/. {row.discount.toFixed(2)}
                                </Typography>
                              ) : (
                                <Typography variant="body2" color="text.disabled">
                                  —
                                </Typography>
                              )}
                            </TableCell>

                            <TableCell align="right">
                              <Typography variant="body2" fontWeight={800} color="primary.main" sx={{ fontSize: "0.95rem" }}>
                                S/. {row.totalPrice.toFixed(2)}
                              </Typography>
                            </TableCell>

                            {/* Botón para Abrir Detalle en Modal Secundario */}
                            <TableCell align="center">
                              <Button
                                size="small"
                                variant="outlined"
                                color="primary"
                                startIcon={<VisibilityOutlinedIcon />}
                                onClick={() => setSelectedReceiptForDetail(row)}
                                sx={{
                                  textTransform: "none",
                                  fontWeight: 700,
                                  fontSize: "0.72rem",
                                  py: 0.5,
                                  px: 1.25,
                                  borderRadius: 1.5,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                Ver pedido
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                    {stats && (
                      <TableFooter>
                        <TableRow
                          sx={{
                            "& td": {
                              position: "sticky",
                              bottom: 0,
                              zIndex: 2,
                              bgcolor: "#F1F6FD",
                              borderTop: "2px solid #BCD3F0",
                              borderBottom: 0,
                              fontWeight: 800,
                              fontSize: "0.85rem",
                              color: "text.primary",
                              whiteSpace: "nowrap",
                              py: 1.25,
                            },
                          }}
                        >
                          <TableCell colSpan={5}>
                            Totales del rango filtrado · {stats.totalPurchases.toLocaleString()}{" "}
                            {stats.totalPurchases === 1 ? "compra" : "compras"}
                          </TableCell>
                          <TableCell align="right">
                            <Typography
                              component="span"
                              variant="body2"
                              fontWeight={800}
                              color={stats.totalDiscount > 0 ? "error.main" : "text.disabled"}
                              sx={{ whiteSpace: "nowrap" }}
                            >
                              {stats.totalDiscount > 0 ? `-${formatMoney(stats.totalDiscount)}` : "—"}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography
                              component="span"
                              variant="body2"
                              fontWeight={800}
                              color="primary.main"
                              sx={{ fontSize: "0.95rem", whiteSpace: "nowrap" }}
                            >
                              {formatMoney(stats.totalSpent)}
                            </Typography>
                          </TableCell>
                          <TableCell />
                        </TableRow>
                      </TableFooter>
                    )}
                  </Table>
                </TableContainer>

                {/* Paginación Siempre Fija y Visible */}
                <Box sx={{ borderTop: "1px solid #E2E8F0", bgcolor: "#FFFFFF", flexShrink: 0 }}>
                  <TablePagination
                    rowsPerPageOptions={[10, 25, 50]}
                    component="div"
                    count={totalCount}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={(_, newPage) => fetchData(appliedFilters, newPage, rowsPerPage)}
                    onRowsPerPageChange={(e) =>
                      fetchData(appliedFilters, 0, parseInt(e.target.value, 10))
                    }
                    labelRowsPerPage="Filas por página:"
                    labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
                  />
                </Box>
              </>
            )}
          </Paper>
          </Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider", bgcolor: "#FFFFFF", flexShrink: 0 }}>
          <Button
            onClick={onClose}
            variant="outlined"
            color="inherit"
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700, px: 3 }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Modal Secundario con el Ticket Detallado */}
      <ReceiptDetailModal
        open={Boolean(selectedReceiptForDetail)}
        onClose={() => setSelectedReceiptForDetail(null)}
        receipt={selectedReceiptForDetail}
        customerName={customer.fullName}
      />
    </>
  );
};

export default CustomerPurchaseHistoryDialog;
