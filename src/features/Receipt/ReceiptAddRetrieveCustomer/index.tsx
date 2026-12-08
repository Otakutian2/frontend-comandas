import React, { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import LockIcon from "@mui/icons-material/Lock";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import PersonIcon from "@mui/icons-material/Person";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import CustomerSearchSelect from "@/features/Customer/CustomerSearchSelect";
import CustomerAddForm from "@/features/Customer/CustomerAddForm";
import { ICustomerGet } from "@/interfaces";
import { IReceiptInfo } from "@/interfaces/IReceipt";
import { showSuccessToastMessage } from "@/lib/Messages";

interface ReceiptAddRetrieveCustomerProps {
  receiptDetails: IReceiptInfo;
  setReceiptDetails: React.Dispatch<React.SetStateAction<IReceiptInfo>>;
  // Se conserva por compat con ReceiptSection, que la pasa al consumir este
  // componente. Se reenvía como `disabled` a los controles hijos.
  loadingSubmit: boolean;
  // Cliente registrado ya asignado en la comanda: se muestra bloqueado,
  // sin buscador ni "Crear nuevo cliente".
  lockedCustomer?: ICustomerGet | null;
}

const ReceiptAddRetrieveCustomer: React.FC<ReceiptAddRetrieveCustomerProps> = ({
  receiptDetails,
  setReceiptDetails,
  loadingSubmit,
  lockedCustomer = null,
}) => {
  const [openCustomerForm, setOpenCustomerForm] = useState(false);
  const customer = receiptDetails.customer;

  if (lockedCustomer) {
    return (
      <Box sx={{ mt: 2 }}>
        <Typography variant="subtitle1" gutterBottom>
          Cliente
        </Typography>
        <Paper
          variant="outlined"
          sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 1.5, borderRadius: 1.5, bgcolor: "action.hover" }}
        >
          <PersonIcon color="primary" />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" fontWeight={700} noWrap title={lockedCustomer.fullName}>
              {lockedCustomer.fullName}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {lockedCustomer.document
                ? `${lockedCustomer.documentType?.name ?? "Documento"}: ${lockedCustomer.document}`
                : "Sin documento"}
            </Typography>
          </Box>
          <Chip icon={<LockIcon />} label="Asignado en la comanda" size="small" variant="outlined" />
        </Paper>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
          Para facturar a otro cliente, cambialo en la comanda y guardala.
        </Typography>
      </Box>
    );
  }

  const handleSelectCustomer = (c: ICustomerGet | null) => {
    setReceiptDetails((prev) => ({ ...prev, customer: c }));
  };

  const handleClear = () => {
    setReceiptDetails((prev) => ({ ...prev, customer: null }));
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle1" gutterBottom>
        Cliente
      </Typography>

      {customer ? (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <Chip
            icon={<PersonIcon />}
            label={`${customer.fullName}${
              customer.document ? ` — ${customer.document}` : ""
            }`}
            color="primary"
            variant="outlined"
          />
          <IconButton
            onClick={handleClear}
            size="small"
            aria-label="quitar cliente"
            disabled={loadingSubmit}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      ) : (
        <CustomerSearchSelect
          value={null}
          onChange={handleSelectCustomer}
          label="Buscar cliente"
          disabled={loadingSubmit}
        />
      )}

      <Button
        startIcon={<PersonAddIcon />}
        onClick={() => setOpenCustomerForm(true)}
        size="small"
        disabled={loadingSubmit}
      >
        Crear nuevo cliente
      </Button>

      <CustomerAddForm
        open={openCustomerForm}
        closeDialog={() => setOpenCustomerForm(false)}
        setReceiptDetails={setReceiptDetails}
        onCustomerCreated={() => {
          showSuccessToastMessage("Cliente creado y asociado al comprobante");
        }}
      />
    </Box>
  );
};

export default ReceiptAddRetrieveCustomer;