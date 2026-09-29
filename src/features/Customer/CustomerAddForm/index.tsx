import React, { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import { Formik, Form } from "formik";
import { AxiosError } from "axios";
import customerCreateSchema from "@/schemas/Customer";
import { createCustomer } from "@/services/Customer";
import { showSuccessToastMessage } from "@/lib/Messages";
import { ICustomerGet, ICustomerPrincipal } from "@/interfaces";
import { IReceiptInfo } from "@/interfaces/IReceipt";
import CustomerDocumentTypeSelect from "../CustomerDocumentTypeSelect";
import CustomerAddressForm from "../CustomerAddressForm";

// Props del formulario de alta de cliente.
//
// `setReceiptDetails` y `setDni` se mantienen opcionales para preservar la
// back-compat con `ReceiptAddRetrieveCustomer` (WU-11), que los pasa como
// requeridos hoy. TS permite pasar props requeridas a un componente que las
// declara opcionales, así que ningún consumidor existente rompe.
//
// `onCustomerCreated` es el callback opcional para consumidores nuevos
// (ej. página de settings WU-09) que quieran refrescar su lista.
interface ICustomerAddFormProps {
  open: boolean;
  closeDialog: () => void;
  // Compatibilidad con ReceiptAddRetrieveCustomer (existente).
  setReceiptDetails?: React.Dispatch<React.SetStateAction<IReceiptInfo>>;
  setDni?: React.Dispatch<React.SetStateAction<string>>;
  // Callback opcional para otros consumidores (admin/settings).
  onCustomerCreated?: (customer: ICustomerGet) => void;
}

// Valores iniciales alineados con `customerCreateSchema` (Yup.ObjectSchema<ICustomerPrincipal>).
// Los campos legacy `firstName/lastName/dni` se inicializan vacíos para que
// coincidan con el tipo aunque no se editen.
const initialValues: ICustomerPrincipal = {
  fullName: "",
  document: "",
  documentTypeId: null,
  phone: "",
  email: "",
  addresses: [],
  // Legacy
  firstName: "",
  lastName: "",
  dni: "",
};

const CustomerAddForm: React.FC<ICustomerAddFormProps> = ({
  open,
  closeDialog,
  setReceiptDetails,
  setDni,
  onCustomerCreated,
}) => {
  const [messageError, setMessageError] = useState<string>("");

  return (
    <Dialog open={open} onClose={closeDialog} maxWidth="md" fullWidth>
      <DialogTitle>Nuevo Cliente</DialogTitle>
      <Formik<ICustomerPrincipal>
        initialValues={initialValues}
        validateOnChange={false}
        validationSchema={customerCreateSchema}
        onSubmit={async (newCustomer, { setSubmitting }) => {
          try {
            const customer = await createCustomer(newCustomer);

            setMessageError("");
            // Back-compat: si el consumidor pasó estos setters, los invocamos.
            if (setReceiptDetails) {
              setReceiptDetails((prev) => ({ ...prev, customer }));
            }
            if (setDni) {
              setDni(customer.document ?? customer.dni ?? "");
            }
            if (onCustomerCreated) {
              onCustomerCreated(customer);
            }
            closeDialog();
            showSuccessToastMessage(
              "El cliente se ha registrado correctamente"
            );
          } catch (err) {
            const error = err as AxiosError<{ message?: string }>;
            const msg =
              error.response?.data?.message ??
              "No se pudo registrar el cliente";
            setMessageError(msg);
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({
          values,
          errors,
          touched,
          handleChange,
          isSubmitting,
          setFieldValue,
          resetForm,
        }) => (
          <Form id="form-add-customer">
            <DialogContent>
              {messageError && <Alert severity="error">{messageError}</Alert>}
              <Grid container spacing={2} marginY={1}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    id="fullName"
                    name="fullName"
                    type="text"
                    label="Nombre completo"
                    fullWidth
                    required
                    value={values.fullName}
                    onChange={handleChange}
                    error={Boolean(touched.fullName && errors.fullName)}
                    helperText={touched.fullName && errors.fullName}
                    disabled={isSubmitting}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    id="document"
                    name="document"
                    type="text"
                    label="Nro. de documento"
                    fullWidth
                    value={values.document ?? ""}
                    onChange={handleChange}
                    error={Boolean(touched.document && errors.document)}
                    helperText={touched.document && errors.document}
                    disabled={isSubmitting}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <CustomerDocumentTypeSelect
                    value={values.documentTypeId ?? null}
                    onChange={(id) => setFieldValue("documentTypeId", id)}
                    disabled={isSubmitting}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    id="phone"
                    name="phone"
                    type="text"
                    label="Teléfono"
                    fullWidth
                    value={values.phone ?? ""}
                    onChange={handleChange}
                    error={Boolean(touched.phone && errors.phone)}
                    helperText={touched.phone && errors.phone}
                    disabled={isSubmitting}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    id="email"
                    name="email"
                    type="email"
                    label="Email"
                    fullWidth
                    value={values.email ?? ""}
                    onChange={handleChange}
                    error={Boolean(touched.email && errors.email)}
                    helperText={touched.email && errors.email}
                    disabled={isSubmitting}
                  />
                </Grid>

                <Grid item xs={12}>
                  <CustomerAddressForm
                    addresses={values.addresses ?? []}
                    onChange={(addrs) => setFieldValue("addresses", addrs)}
                    disabled={isSubmitting}
                  />
                </Grid>
              </Grid>
            </DialogContent>

            <DialogActions>
              <Box
                sx={{
                  display: "flex",
                  width: "100%",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <Button
                  sx={{ flexGrow: 1 }}
                  variant="contained"
                  color="error"
                  disabled={isSubmitting}
                  onClick={() => {
                    closeDialog();
                    setMessageError("");
                    resetForm();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  sx={{ flexGrow: 1 }}
                  variant="contained"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Guardando..." : "Agregar"}
                </Button>
              </Box>
            </DialogActions>
          </Form>
        )}
      </Formik>
    </Dialog>
  );
};

export default CustomerAddForm;