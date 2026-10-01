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
import TablePagination from "@mui/material/TablePagination";
import CloseIcon from "@mui/icons-material/Close";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import BarChartIcon from "@mui/icons-material/BarChart";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import dayjs from "dayjs";
import { getCustomerPurchaseHistory } from "@/services/Customer";
import { fetchAll } from "@/services/HttpRequests";
import {
  ICustomerPurchaseHistory,
  ICustomerPurchaseHistoryFilters,
  ICustomerGet,
  IReceiptTypeGet,
} from "@/interfaces";

interface ICustomerPurchaseHistoryDialogProps {
  open: boolean;
  onClose: () => void;
  customer: ICustomerGet | null;
}

const CustomerPurchaseHistoryDialog: React.FC<ICustomerPurchaseHistoryDialogProps> = ({
  open,
  onClose,
  customer,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [historyData, setHistoryData] = useState<ICustomerPurchaseHistory | null>(
    null
  );
  const [receiptTypes, setReceiptTypes] = useState<IReceiptTypeGet[]>([]);

  // Filtros
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [receiptTypeId, setReceiptTypeId] = useState<number | "">("");

  // Paginación de la tabla
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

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
    setStartDate("");
    setEndDate("");
    setReceiptTypeId("");
    setPage(0);
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customer]);

  const fetchData = async (customFilters?: ICustomerPurchaseHistoryFilters) => {
    if (!customer) return;
    setLoading(true);
    setError("");
    try {
      const filters: ICustomerPurchaseHistoryFilters = customFilters || {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        receiptTypeId: receiptTypeId !== "" ? Number(receiptTypeId) : undefined,
      };
      const res = await getCustomerPurchaseHistory(customer.id, filters);
      setHistoryData(res);
      setPage(0);
    } catch {
      setError("No se pudo cargar el historial de compras del cliente.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    fetchData({
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      receiptTypeId: receiptTypeId !== "" ? Number(receiptTypeId) : undefined,
    });
  };

  const handleResetFilter = () => {
    setStartDate("");
    setEndDate("");
    setReceiptTypeId("");
    fetchData({});
  };

  if (!customer) return null;

  const purchases = historyData?.purchases || [];
  const stats = historyData?.stats;

  const paginatedPurchases = purchases.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle
        sx={{
          m: 0,
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar
            sx={{
              bgcolor: "primary.main",
              width: 44,
              height: 44,
              boxShadow: 1,
            }}
          >
            <ReceiptLongIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Historial de Compras y Métricas
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Cliente: <strong>{customer.fullName}</strong>
              {customer.document
                ? ` • ${customer.documentType?.name || "Doc"}: ${customer.document}`
                : ""}
              {customer.phone ? ` • Tel: ${customer.phone}` : ""}
            </Typography>
          </Box>
        </Box>
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ color: (theme) => theme.palette.grey[500] }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2.5, backgroundColor: "background.default" }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* ================= SECCIÓN DE KPIS ================= */}
        {stats && (
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {/* KPI 1: Total Compras */}
            <Grid item xs={12} sm={6} md={2.4}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  borderColor: "divider",
                  transition: "transform 0.2s",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    TOTAL COMPRAS
                  </Typography>
                  <Avatar
                    sx={{
                      bgcolor: "primary.light",
                      color: "primary.main",
                      width: 32,
                      height: 32,
                    }}
                  >
                    <ShoppingBagIcon fontSize="small" />
                  </Avatar>
                </Box>
                <Typography variant="h5" fontWeight={700} color="primary.main">
                  {stats.totalPurchases}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  pedidos concretados
                </Typography>
              </Paper>
            </Grid>

            {/* KPI 2: Total Gastado */}
            <Grid item xs={12} sm={6} md={2.4}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  borderColor: "divider",
                  transition: "transform 0.2s",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    TOTAL GASTADO
                  </Typography>
                  <Avatar
                    sx={{
                      bgcolor: "success.light",
                      color: "success.main",
                      width: 32,
                      height: 32,
                    }}
                  >
                    <MonetizationOnIcon fontSize="small" />
                  </Avatar>
                </Box>
                <Typography variant="h5" fontWeight={700} color="success.main">
                  S/. {stats.totalSpent.toFixed(2)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  acumulado histórico
                </Typography>
              </Paper>
            </Grid>

            {/* KPI 3: Ticket Promedio */}
            <Grid item xs={12} sm={6} md={2.4}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  borderColor: "divider",
                  transition: "transform 0.2s",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    TICKET PROMEDIO
                  </Typography>
                  <Avatar
                    sx={{
                      bgcolor: "info.light",
                      color: "info.main",
                      width: 32,
                      height: 32,
                    }}
                  >
                    <BarChartIcon fontSize="small" />
                  </Avatar>
                </Box>
                <Typography variant="h5" fontWeight={700} color="info.main">
                  S/. {stats.averageTicket.toFixed(2)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  por pedido
                </Typography>
              </Paper>
            </Grid>

            {/* KPI 4: Plato Más Pedido */}
            <Grid item xs={12} sm={6} md={2.4}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  borderColor: "divider",
                  transition: "transform 0.2s",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    PLATO FAVORITO
                  </Typography>
                  <Avatar
                    sx={{
                      bgcolor: "warning.light",
                      color: "warning.main",
                      width: 32,
                      height: 32,
                    }}
                  >
                    <RestaurantMenuIcon fontSize="small" />
                  </Avatar>
                </Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  color="text.primary"
                  sx={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={stats.favoriteDishName || "Sin pedidos"}
                >
                  {stats.favoriteDishName || "Ninguno"}
                </Typography>
                <Typography variant="caption" color="warning.dark" fontWeight={600}>
                  {stats.favoriteDishCount > 0
                    ? `${stats.favoriteDishCount} unidades pedidas`
                    : "Aún sin consumo"}
                </Typography>
              </Paper>
            </Grid>

            {/* KPI 5: Última Compra */}
            <Grid item xs={12} sm={6} md={2.4}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 2,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  borderColor: "divider",
                  transition: "transform 0.2s",
                  "&:hover": { transform: "translateY(-2px)" },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 1,
                  }}
                >
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    ÚLTIMA COMPRA
                  </Typography>
                  <Avatar
                    sx={{
                      bgcolor: "secondary.light",
                      color: "secondary.main",
                      width: 32,
                      height: 32,
                    }}
                  >
                    <CalendarMonthIcon fontSize="small" />
                  </Avatar>
                </Box>
                <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                  {stats.lastPurchaseDate
                    ? dayjs(stats.lastPurchaseDate).format("DD/MM/YYYY")
                    : "Sin registros"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {stats.lastPurchaseDate
                    ? dayjs(stats.lastPurchaseDate).format("hh:mm A")
                    : "—"}
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        )}

        {/* ================= BARRA DE FILTROS ================= */}
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            mb: 2.5,
            borderRadius: 2,
            backgroundColor: "background.paper",
            borderColor: "divider",
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Fecha Desde"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Fecha Hasta"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Tipo de Comprobante"
                select
                fullWidth
                size="small"
                value={receiptTypeId}
                onChange={(e) =>
                  setReceiptTypeId(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
              >
                <MenuItem value="">Todos los comprobantes</MenuItem>
                {receiptTypes.map((rt) => (
                  <MenuItem key={rt.id} value={rt.id}>
                    {rt.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  startIcon={<FilterAltIcon />}
                  onClick={handleApplyFilter}
                  disabled={loading}
                  sx={{ borderRadius: 1.5, textTransform: "none", fontWeight: 600 }}
                >
                  Filtrar
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<RestartAltIcon />}
                  onClick={handleResetFilter}
                  disabled={loading}
                  sx={{ borderRadius: 1.5, textTransform: "none" }}
                >
                  Limpiar
                </Button>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        {/* ================= TABLA DE COMPRAS ================= */}
        <Paper
          variant="outlined"
          sx={{ borderRadius: 2, overflow: "hidden", borderColor: "divider" }}
        >
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
              <CircularProgress />
            </Box>
          ) : purchases.length === 0 ? (
            <Box sx={{ p: 5, textAlign: "center", color: "text.secondary" }}>
              <ReceiptLongIcon sx={{ fontSize: 50, color: "text.disabled", mb: 1 }} />
              <Typography variant="subtitle1" fontWeight={600}>
                No se encontraron compras
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Este cliente no registra compras con los filtros seleccionados.
              </Typography>
            </Box>
          ) : (
            <>
              <TableContainer sx={{ maxHeight: 420 }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}># Recibo</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Fecha y Hora</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Comprobante</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Platos Pedidos</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Métodos de Pago</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Descuento
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        Total Pagado
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedPurchases.map((row) => (
                      <TableRow key={row.receiptId} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            #{row.receiptId}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Comanda #{row.commandId}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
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
                            color={
                              row.receiptTypeName.toLowerCase().includes("factura")
                                ? "secondary"
                                : "primary"
                            }
                            variant="outlined"
                            sx={{ fontWeight: 600 }}
                          />
                        </TableCell>
                        <TableCell sx={{ minWidth: 260, maxWidth: 360 }}>
                          {row.dishes.length > 0 ? (
                            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
                              {row.dishes.map((dish, i) => (
                                <Box
                                  key={i}
                                  sx={{
                                    p: 0.75,
                                    borderRadius: 1,
                                    backgroundColor: "action.hover",
                                    border: "1px solid",
                                    borderColor: "divider",
                                  }}
                                >
                                  <Box
                                    sx={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}
                                  >
                                    <Typography variant="body2" fontWeight={600}>
                                      {dish.quantity}x {dish.dishName}
                                    </Typography>
                                    <Typography
                                      variant="caption"
                                      fontWeight={600}
                                      color="text.secondary"
                                    >
                                      S/. {dish.subtotal.toFixed(2)}
                                    </Typography>
                                  </Box>
                                  {dish.extras && dish.extras.length > 0 && (
                                    <Box
                                      sx={{
                                        mt: 0.5,
                                        pl: 1,
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 0.25,
                                      }}
                                    >
                                      {dish.extras.map((extra, j) => (
                                        <Box
                                          key={j}
                                          sx={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                          }}
                                        >
                                          <Typography
                                            variant="caption"
                                            color="text.secondary"
                                          >
                                            + {extra.quantity}x {extra.extraName}
                                          </Typography>
                                          <Typography
                                            variant="caption"
                                            color="text.secondary"
                                          >
                                            +S/. {extra.subtotal.toFixed(2)}
                                          </Typography>
                                        </Box>
                                      ))}
                                    </Box>
                                  )}
                                </Box>
                              ))}
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              Sin detalle de platos
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                            {row.paymentMethods.map((pm, i) => (
                              <Chip
                                key={i}
                                label={pm}
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ fontSize: 11 }}
                              />
                            ))}
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          {row.discount > 0 ? (
                            <Typography
                              variant="body2"
                              color="error.main"
                              fontWeight={600}
                            >
                              -S/. {row.discount.toFixed(2)}
                            </Typography>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color="primary.main"
                          >
                            S/. {row.totalPrice.toFixed(2)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                rowsPerPageOptions={[5, 10, 25]}
                component="div"
                count={purchases.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={(_e, newPage) => setPage(newPage)}
                onRowsPerPageChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10));
                  setPage(0);
                }}
                labelRowsPerPage="Filas por página:"
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}-${to} de ${count !== -1 ? count : `más de ${to}`}`
                }
              />
            </>
          )}
        </Paper>
      </DialogContent>

      <DialogActions sx={{ p: 2, borderTop: "1px solid", borderColor: "divider" }}>
        <Button onClick={onClose} variant="contained" color="inherit">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CustomerPurchaseHistoryDialog;
