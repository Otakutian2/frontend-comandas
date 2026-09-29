import React, { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import SearchIcon from "@mui/icons-material/Search";
import {
  DataGrid,
  GridActionsCellItem,
  GridColDef,
  GridRowParams,
  GridValueGetterParams,
} from "@mui/x-data-grid";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { ICustomerGet } from "@/interfaces";
import { ICustomerSearchResult } from "@/interfaces/ICustomerSearchResult";
import { searchCustomers } from "@/services/Customer";

// Tabla de clientes con paginación server-side y búsqueda por nombre.
//
// El consumidor (settings page) controla el flujo de edición/eliminación vía
// `onEdit`/`onDelete`. Para refrescar la tabla después de una mutación, basta
// con incrementar `refreshKey`.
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
  height = 600,
}) => {
  const [rows, setRows] = useState<ICustomerGet[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const result: ICustomerSearchResult<ICustomerGet> =
        await searchCustomers({
          fullName: search || undefined,
          page: page + 1, // MUI DataGrid es 0-based; backend es 1-based.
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
  };

  // Recarga cuando cambian paginación, búsqueda o refreshKey externo.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    load();
  }, [page, pageSize, search, refreshKey]);

  const columns: GridColDef<ICustomerGet>[] = [
    { field: "id", headerName: "ID", width: 70 },
    {
      field: "fullName",
      headerName: "Nombre completo",
      minWidth: 250,
      flex: 2,
    },
    {
      field: "document",
      headerName: "Documento",
      minWidth: 150,
      flex: 1,
      valueGetter: (params: GridValueGetterParams<ICustomerGet>) =>
        params.row.document ?? "",
    },
    {
      field: "phone",
      headerName: "Teléfono",
      minWidth: 130,
      flex: 1,
      valueGetter: (params: GridValueGetterParams<ICustomerGet>) =>
        params.row.phone ?? "",
    },
    {
      field: "email",
      headerName: "Email",
      minWidth: 200,
      flex: 2,
      valueGetter: (params: GridValueGetterParams<ICustomerGet>) =>
        params.row.email ?? "",
    },
    {
      field: "isFinalConsumer",
      headerName: "Consumidor final",
      type: "boolean",
      width: 160,
    },
    {
      field: "isActive",
      headerName: "Activo",
      type: "boolean",
      width: 100,
    },
    {
      field: "actions",
      type: "actions",
      headerName: "Acciones",
      minWidth: 100,
      flex: 1,
      getActions: (params: GridRowParams<ICustomerGet>) => {
        const customer = params.row;
        const actions = [];

        if (onEdit) {
          actions.push(
            <GridActionsCellItem
              key={`edit-${customer.id}`}
              icon={<EditIcon />}
              label="Editar"
              color="warning"
              onClick={() => onEdit(customer)}
            />
          );
        }
        if (onDelete) {
          actions.push(
            <GridActionsCellItem
              key={`delete-${customer.id}`}
              icon={<DeleteIcon />}
              label="Eliminar"
              color="error"
              // El "Consumidor Final" no se puede eliminar (es un seed del sistema).
              disabled={customer.isFinalConsumer}
              onClick={() => onDelete(customer)}
            />
          );
        }
        return actions;
      },
    },
  ];

  return (
    <Box>
      <TextField
        size="small"
        placeholder="Buscar por nombre..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(0);
        }}
        sx={{ mb: 2, width: 300 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color="primary" />
            </InputAdornment>
          ),
        }}
      />
      <Box sx={{ height, width: "100%" }}>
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
          disableRowSelectionOnClick
        />
      </Box>
    </Box>
  );
};

export default CustomerTable;