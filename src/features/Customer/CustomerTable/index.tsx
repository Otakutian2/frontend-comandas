import React, { useEffect, useState, useCallback } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import Stack from "@mui/material/Stack";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import PersonSearchIcon from "@mui/icons-material/PersonSearch";
import {
  DataGrid,
  GridColDef,
  GridRenderCellParams,
  esES as dataGridEsES,
} from "@mui/x-data-grid";
import { ICustomerGet } from "@/interfaces";
import { ICustomerSearchResult } from "@/interfaces/ICustomerSearchResult";
import { searchCustomers } from "@/services/Customer";
import CustomerPurchaseHistoryDialog from "../CustomerPurchaseHistoryDialog";

// Generador de color determinista para los avatares según el nombre
const stringToColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const palette = [
    "#2563EB", // Blue
    "#7C3AED", // Violet
    "#059669", // Emerald
    "#D97706", // Amber
    "#DC2626", // Red
    "#0891B2", // Cyan
    "#4F46E5", // Indigo
    "#DB2777", // Pink
  ];
  return palette[Math.abs(hash) % palette.length];
};

interface ICustomerTableProps {
  refreshKey?: number;
  onEdit?: (customer: ICustomerGet) => void;
  onDelete?: (customer: ICustomerGet) => void;
  height?: number | string;
}

const CustomerTable: React.FC<ICustomerTableProps> = ({
  refreshKey = 0,
  onEdit,
  onDelete,
  height = 620,
}) => {
  const [rows, setRows] = useState<ICustomerGet[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedHistoryCustomer, setSelectedHistoryCustomer] =
    useState<ICustomerGet | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result: ICustomerSearchResult<ICustomerGet> =
        await searchCustomers({
          fullName: search.trim() || undefined,
          page: page + 1,
          pageSize,
        });
      setRows(result.items);
      setTotal(result.total);
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const columns: GridColDef<ICustomerGet>[] = [
    {
      field: "id",
      headerName: "ID",
      width: 75,
      align: "center",
      headerAlign: "center",
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => (
        <Typography
          variant="caption"
          sx={{
            fontFamily: "monospace",
            color: "text.secondary",
            fontWeight: 700,
            bgcolor: "action.hover",
            px: 1,
            py: 0.5,
            borderRadius: 1,
          }}
        >
          #{params.row.id}
        </Typography>
      ),
    },
    {
      field: "fullName",
      headerName: "Cliente",
      minWidth: 260,
      flex: 2,
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        const name = params.row.fullName || "Sin nombre";
        const initial = name.trim().charAt(0).toUpperCase() || "?";
        const avatarColor = params.row.isFinalConsumer
          ? "#7C3AED"
          : stringToColor(name);

        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 0.5, minWidth: 0 }}>
            <Avatar
              sx={{
                width: 36,
                height: 36,
                fontSize: 14,
                fontWeight: 700,
                bgcolor: avatarColor,
                color: "#FFFFFF",
                boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
              }}
            >
              {initial}
            </Avatar>
            <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              <Typography
                variant="body2"
                fontWeight={700}
                sx={{
                  color: "text.primary",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
                title={name}
              >
                {name}
              </Typography>
              {params.row.isFinalConsumer ? (
                <Typography
                  variant="caption"
                  sx={{ color: "secondary.main", fontWeight: 700, fontSize: "0.68rem" }}
                >
                  Consumidor Final (Predeterminado)
                </Typography>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  ID: #{params.row.id}
                </Typography>
              )}
            </Box>
          </Box>
        );
      },
    },
    {
      field: "document",
      headerName: "Documento",
      minWidth: 150,
      flex: 1,
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        const doc = params.row.document;
        const docTypeName = params.row.documentType?.name;

        if (!doc) {
          return (
            <Typography variant="body2" color="text.disabled" sx={{ fontStyle: "italic" }}>
              —
            </Typography>
          );
        }

        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <BadgeOutlinedIcon sx={{ fontSize: 16, color: "primary.main" }} />
            <Box>
              <Typography
                variant="body2"
                fontWeight={600}
                sx={{ fontFamily: "monospace", letterSpacing: "0.3px" }}
              >
                {doc}
              </Typography>
              {docTypeName && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", fontSize: "0.68rem", lineHeight: 1 }}
                >
                  {docTypeName}
                </Typography>
              )}
            </Box>
          </Box>
        );
      },
    },
    {
      field: "phone",
      headerName: "Teléfono",
      minWidth: 140,
      flex: 1,
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        const phone = params.row.phone;
        if (!phone) {
          return (
            <Typography variant="body2" color="text.disabled" sx={{ fontStyle: "italic" }}>
              —
            </Typography>
          );
        }
        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <PhoneOutlinedIcon sx={{ fontSize: 15, color: "text.secondary" }} />
            <Typography variant="body2" fontWeight={500}>
              {phone}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "email",
      headerName: "Email",
      minWidth: 180,
      flex: 1.5,
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        const email = params.row.email;
        if (!email) {
          return (
            <Typography variant="body2" color="text.disabled" sx={{ fontStyle: "italic" }}>
              —
            </Typography>
          );
        }
        return (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
            <EmailOutlinedIcon sx={{ fontSize: 15, color: "text.secondary", flexShrink: 0 }} />
            <Typography
              variant="body2"
              sx={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
              title={email}
            >
              {email}
            </Typography>
          </Box>
        );
      },
    },
    {
      field: "primaryAddress",
      headerName: "Dirección",
      minWidth: 200,
      flex: 1.6,
      sortable: false,
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        const address = params.row.primaryAddress;
        if (!address) {
          return (
            <Typography variant="body2" color="text.disabled" sx={{ fontStyle: "italic" }}>
              —
            </Typography>
          );
        }
        return (
          <Tooltip title={address} arrow>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
              <PlaceOutlinedIcon sx={{ fontSize: 15, color: "text.secondary", flexShrink: 0 }} />
              <Typography
                variant="body2"
                sx={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {address}
              </Typography>
            </Box>
          </Tooltip>
        );
      },
    },
    {
      field: "isFinalConsumer",
      headerName: "Clasificación",
      width: 155,
      align: "center",
      headerAlign: "center",
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        if (params.row.isFinalConsumer) {
          return (
            <Chip
              label="Consumidor Final"
              size="small"
              color="secondary"
              sx={{ fontWeight: 700, fontSize: "0.72rem", height: 24 }}
            />
          );
        }
        return (
          <Chip
            label="Cliente Regular"
            size="small"
            variant="outlined"
            sx={{
              color: "text.secondary",
              borderColor: "divider",
              fontSize: "0.72rem",
              height: 24,
            }}
          />
        );
      },
    },
    {
      field: "isActive",
      headerName: "Estado",
      width: 105,
      align: "center",
      headerAlign: "center",
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        if (params.row.isActive) {
          return (
            <Chip
              label="Activo"
              size="small"
              color="success"
              sx={{ fontWeight: 700, fontSize: "0.72rem", height: 22 }}
            />
          );
        }
        return (
          <Chip
            label="Inactivo"
            size="small"
            color="default"
            sx={{ fontSize: "0.72rem", height: 22 }}
          />
        );
      },
    },
    {
      field: "actions",
      headerName: "Acciones",
      width: 150,
      minWidth: 150,
      align: "center",
      headerAlign: "center",
      sortable: false,
      filterable: false,
      renderCell: (params: GridRenderCellParams<any, ICustomerGet>) => {
        const customer = params.row;
        return (
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Tooltip title="Historial de compras y métricas" arrow>
              <IconButton
                size="small"
                color="primary"
                onClick={() => setSelectedHistoryCustomer(customer)}
                sx={{
                  bgcolor: "action.hover",
                  border: "1px solid",
                  borderColor: "divider",
                  "&:hover": {
                    bgcolor: "primary.main",
                    color: "#FFFFFF",
                    borderColor: "primary.main",
                  },
                  width: 32,
                  height: 32,
                }}
              >
                <ReceiptLongIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>

            {onEdit && (
              <Tooltip title="Editar datos del cliente" arrow>
                <IconButton
                  size="small"
                  color="warning"
                  onClick={() => onEdit(customer)}
                  sx={{
                    bgcolor: "action.hover",
                    border: "1px solid",
                    borderColor: "divider",
                    "&:hover": {
                      bgcolor: "warning.main",
                      color: "#FFFFFF",
                      borderColor: "warning.main",
                    },
                    width: 32,
                    height: 32,
                  }}
                >
                  <EditOutlinedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            )}

            {onDelete && (
              <Tooltip
                title={
                  customer.isFinalConsumer
                    ? "El Consumidor Final no puede eliminarse"
                    : "Desactivar cliente"
                }
                arrow
              >
                <span>
                  <IconButton
                    size="small"
                    color="error"
                    disabled={customer.isFinalConsumer}
                    onClick={() => onDelete(customer)}
                    sx={{
                      bgcolor: "action.hover",
                      border: "1px solid",
                      borderColor: "divider",
                      "&:hover": {
                        bgcolor: "error.main",
                        color: "#FFFFFF",
                        borderColor: "error.main",
                      },
                      width: 32,
                      height: 32,
                    }}
                  >
                    <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </Stack>
        );
      },
    },
  ];

  return (
    <Box>
      {/* Barra de Filtros y Búsqueda Superior */}
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flex: 1, minWidth: { xs: "100%", sm: 300 }, maxWidth: 420 }}>
          <TextField
            size="small"
            placeholder="Buscar por nombre..."
            fullWidth
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="primary" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearch("")}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
                backgroundColor: "background.paper",
              },
            }}
          />
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Chip
            icon={<PeopleAltOutlinedIcon fontSize="small" />}
            label={`${total} ${total === 1 ? "cliente" : "clientes"}`}
            variant="outlined"
            sx={{
              fontWeight: 700,
              fontSize: "0.8rem",
              borderRadius: 1.5,
              borderColor: "divider",
              px: 0.5,
            }}
          />

          <Tooltip title="Actualizar lista">
            <IconButton
              onClick={load}
              disabled={loading}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
              }}
            >
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Tabla DataGrid Estilizada */}
      <Box
        sx={{
          height,
          width: "100%",
          "& .MuiDataGrid-root": {
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            overflow: "hidden",
            backgroundColor: "background.paper",
          },
          "& .MuiDataGrid-columnHeaders": {
            backgroundColor: "action.hover",
            borderBottom: "1px solid",
            borderColor: "divider",
            fontWeight: 800,
            fontSize: "0.85rem",
            color: "text.primary",
          },
          "& .MuiDataGrid-columnHeaderTitle": {
            fontWeight: 700,
          },
          "& .MuiDataGrid-row": {
            transition: "background-color 0.15s ease",
            "&:hover": {
              backgroundColor: "action.hover",
            },
          },
          "& .MuiDataGrid-cell": {
            borderBottom: "1px solid",
            borderColor: "divider",
          },
          "& .MuiDataGrid-footerContainer": {
            borderTop: "1px solid",
            borderColor: "divider",
            backgroundColor: "action.hover",
          },
        }}
      >
        <DataGrid<ICustomerGet>
          rows={rows}
          columns={columns}
          getRowId={(row: ICustomerGet) => row.id}
          loading={loading}
          paginationMode="server"
          rowCount={total}
          paginationModel={{ page, pageSize }}
          onPaginationModelChange={(model: { page: number; pageSize: number }) => {
            setPage(model.page);
            setPageSize(model.pageSize);
          }}
          pageSizeOptions={[10, 20, 50]}
          rowHeight={64}
          disableRowSelectionOnClick
          localeText={dataGridEsES.components.MuiDataGrid.defaultProps.localeText}
          slots={{
            noRowsOverlay: () => (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  gap: 1,
                  p: 3,
                  color: "text.secondary",
                }}
              >
                <PersonSearchIcon sx={{ fontSize: 50, color: "text.disabled" }} />
                <Typography variant="subtitle1" fontWeight={700}>
                  No se encontraron clientes
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {search
                    ? `No hay resultados para "${search}".`
                    : "Aún no hay clientes registrados en el sistema."}
                </Typography>
              </Box>
            ),
          }}
        />
      </Box>

      {/* Modal de Historial de Compras y KPIs */}
      <CustomerPurchaseHistoryDialog
        open={Boolean(selectedHistoryCustomer)}
        onClose={() => setSelectedHistoryCustomer(null)}
        customer={selectedHistoryCustomer}
      />
    </Box>
  );
};

export default CustomerTable;