import React, { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import ContentBox from "@/components/ContentBox";
import CustomerTable from "@/features/Customer/CustomerTable";
import CustomerAddForm from "@/features/Customer/CustomerAddForm";
import CustomerUpdateForm from "@/features/Customer/CustomerUpdateForm";
import { ICustomerGet } from "@/interfaces/ICustomer";
import { AxiosError } from "axios";
import { deleteCustomer } from "@/services/Customer";
import {
  showErrorMessage,
  showQuestionMessage,
  showSuccessToastMessage,
} from "@/lib/Messages";

// Sección de configuración de clientes con diseño dashboard moderno.
const CustomerSection: React.FC = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState<ICustomerGet | null>(null);
  const [openAddForm, setOpenAddForm] = useState(false);

  const handleEdit = (customer: ICustomerGet) => {
    setEditing(customer);
  };

  const handleDelete = (customer: ICustomerGet) => {
    showQuestionMessage({
      title: `¿Eliminar a ${customer.fullName}?<br><small>Esta acción desactivará al cliente.</small>`,
    }).then((result) => {
      if (!result.isConfirmed) return;

      deleteCustomer(customer.id)
        .then(() => {
          showSuccessToastMessage("Cliente eliminado");
          setRefreshKey((k) => k + 1);
        })
        .catch((err: AxiosError<{ message?: string }>) => {
          const msg =
            err.response?.data?.message ??
            err.message ??
            "No se pudo eliminar el cliente";
          showErrorMessage({ title: msg });
        });
    });
  };

  return (
    <ContentBox sxProps={{ p: { xs: 2, sm: 3 }, borderRadius: 2 }}>
      {/* Encabezado Dashboard */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={800}
            color="text.primary"
            sx={{ letterSpacing: "-0.5px" }}
          >
            Clientes
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Directorio y gestión de clientes, historial de consumo y datos de facturación.
          </Typography>
        </Box>

        <Button
          variant="contained"
          color="primary"
          startIcon={<PersonAddAlt1Icon />}
          onClick={() => setOpenAddForm(true)}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 700,
            px: 2.5,
            py: 1,
            boxShadow: "0 4px 14px rgba(24, 144, 255, 0.25)",
            "&:hover": {
              boxShadow: "0 6px 18px rgba(24, 144, 255, 0.35)",
            },
          }}
        >
          Agregar Cliente
        </Button>
      </Box>

      {/* Tabla de Clientes con Toolbar y Renderers Modernos */}
      <CustomerTable
        refreshKey={refreshKey}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <CustomerAddForm
        open={openAddForm}
        closeDialog={() => setOpenAddForm(false)}
        onCustomerCreated={() => setRefreshKey((k) => k + 1)}
      />

      {editing && (
        <CustomerUpdateForm
          open={true}
          customerId={editing.id}
          closeDialog={() => setEditing(null)}
          onCustomerUpdated={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </ContentBox>
  );
};

export default CustomerSection;