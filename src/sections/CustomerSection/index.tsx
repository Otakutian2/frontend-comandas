import React, { useState } from "react";
import Box from "@mui/material/Box";
import ContentBox from "@/components/ContentBox";
import Title from "@/components/Title";
import ButtonAdd from "@/components/ButtonAdd";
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

// Sección de configuración de clientes.
//
// Compone `CustomerTable` con los formularios de alta/edición en modo
// controlado y maneja el refresh via `refreshKey` para que la tabla recargue
// después de cada mutación (add / update / soft-delete).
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
    <ContentBox>
      <Box sx={{ marginTop: 2, marginX: 2 }}>
        <Title variant="h2">Clientes</Title>

        <ButtonAdd
          text="Agregar Cliente"
          openDialog={() => setOpenAddForm(true)}
        />
      </Box>

      <Box sx={{ marginX: 2, marginBottom: 2 }}>
        <CustomerTable
          refreshKey={refreshKey}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </Box>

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