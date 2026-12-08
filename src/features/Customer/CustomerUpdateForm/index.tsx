import React, { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import { Formik, Form } from "formik";
import { AxiosError } from "axios";
import customerUpdateSchema from "@/schemas/Customer";
import { getCustomerById, updateCustomer } from "@/services/Customer";
import { showSuccessToastMessage } from "@/lib/Messages";
import {
  ICustomerGet,
  ICustomerPrincipal,
} from "@/interfaces";
import CustomerDocumentTypeSelect from "../CustomerDocumentTypeSelect";
import CustomerAddressForm from "../CustomerAddressForm";

// Props del formulario de edición de cliente.
// Carga el cliente por `customerId`, lo muestra en un formulario prellenado
// y al confirmar llama `updateCustomer`. `onCustomerUpdated` se invoca con
// el cliente actualizado para que el consumidor refresque su lista.
interface ICustomerUpdateFormProps {
  open: boolean;
  customerId: number;
  closeDialog: () => void;
  onCustomerUpdated?: (customer: ICustomerGet) => void;
}

// Mapea un ICustomerGet al shape ICustomerPrincipal esperado por el schema
// y por `updateCustomer`. Convierte `addressList` → `addresses` (sin ids).
const customerToPrincipal = (c: ICustomerGet): ICustomerPrincipal => ({
  fullName: c.fullName,
  document: c.document ?? "",
  documentTypeId: c.documentTypeId ?? null,
  phone: c.phone ?? "",
  email: c.email ?? "",
  addresses: c.addressList.map((a) => ({
    address: a.address,
    isPrimary: a.isPrimary,
  })),
  // Legacy
  firstName: c.firstName,
  lastName: c.lastName,
  dni: c.dni,
});

const CustomerUpdateForm: React.FC<ICustomerUpdateFormProps> = ({
  open,
  customerId,
  closeDialog,
  onCustomerUpdated,
}) => {
  const [initial, setInitial] = useState<ICustomerPrincipal | null>(null);
  const [loading, setLoading] = useState(false);
  const [messageError, setMessageError] = useState<string>("");

  // Carga el cliente cada vez que se abre el diálogo o cambia el id.
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setMessageError("");
    getCustomerById(customerId)
      .then((c) => {
        if (!c) {
          setMessageError("Cliente no encontrado");
          return;
        }
        setInitial(customerToPrincipal(c));
      })
      .catch(() => {
        setMessageError("No se pudo cargar el cliente");
      })
      .finally(() => setLoading(false));
  }, [open, customerId]);

  return (
    <Dialog open={open} onClose={closeDialog} maxWidth="md" fullWidth>
      <DialogTitle>Editar Cliente</DialogTitle>
      <DialogContent>
        {messageError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {messageError}
          </Alert>
        )}

        {loading || !initial ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Formik<ICustomerPrincipal>
            initialValues={initial}
            enableReinitialize
            validateOnChange={false}
            validationSchema={customerUpdateSchema}
            onSubmit={async (values, { setSubmitting }) => {
              try {
                const updated = await updateCustomer(customerId, values);
                showSuccessToastMessage(
                  "El cliente se ha actualizado correctamente"
                );
                if (onCustomerUpdated) {
                  onCustomerUpdated(updated);
                }
                closeDialog();
              } catch (err) {
                const error = err as AxiosError<{
                  message?: string;
                  errors?: Record<string, string[]>;
                }>;
                const apiErrors = error.response?.data?.errors;
                let msg = error.response?.data?.message;
                if (!msg && apiErrors) {
                  msg = Object.values(apiErrors).flat().join(". ");
                }
                setMessageError(msg ?? "No se pudo actualizar el cliente");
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
              <Form id="form-update-customer">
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
                      onChange={(id) =>
                        setFieldValue("documentTypeId", id)
                      }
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
                      onChange={(addrs) =>
                        setFieldValue("addresses", addrs)
                      }
                      disabled={isSubmitting}
                    />
                  </Grid>
                </Grid>

                <DialogActions sx={{ px: 0 }}>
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
                      {isSubmitting ? "Guardando..." : "Guardar"}
                    </Button>
                  </Box>
                </DialogActions>
              </Form>
            )}
          </Formik>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CustomerUpdateForm;