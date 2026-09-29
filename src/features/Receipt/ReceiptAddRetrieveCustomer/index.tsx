import React, { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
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
}

const ReceiptAddRetrieveCustomer: React.FC<ReceiptAddRetrieveCustomerProps> = ({
  receiptDetails,
  setReceiptDetails,
  loadingSubmit,
}) => {
  const [openCustomerForm, setOpenCustomerForm] = useState(false);
  const customer = receiptDetails.customer;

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