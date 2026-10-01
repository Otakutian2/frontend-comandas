import React, { useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import PersonIcon from "@mui/icons-material/Person";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { Formik, Form } from "formik";
import { AxiosError } from "axios";
import Swal from "sweetalert2";
import customerCreateSchema from "@/schemas/Customer";
import { createCustomer, searchCustomers } from "@/services/Customer";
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
  const [matchingCustomers, setMatchingCustomers] = useState<ICustomerGet[]>([]);
  const [isSearchingMatches, setIsSearchingMatches] = useState(false);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const checkNameMatches = (name: string) => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    const query = name.trim();
    if (query.length < 2) {
      setMatchingCustomers([]);
      setIsSearchingMatches(false);
      return;
    }
    setIsSearchingMatches(true);
    searchDebounceRef.current = setTimeout(async () => {
      try {
        const res = await searchCustomers({
          fullName: query,
          page: 1,
          pageSize: 5,
        });
        setMatchingCustomers(res.items || []);
      } catch {
        setMatchingCustomers([]);
      } finally {
        setIsSearchingMatches(false);
      }
    }, 350);
  };

  const handleClose = (resetForm?: () => void) => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    setMatchingCustomers([]);
    setMessageError("");
    if (resetForm) resetForm();
    closeDialog();
  };

  return (
    <Dialog open={open} onClose={() => handleClose()} maxWidth="md" fullWidth>
      <DialogTitle>Nuevo Cliente</DialogTitle>
      <Formik<ICustomerPrincipal>
        initialValues={initialValues}
        validateOnChange={false}
        validationSchema={customerCreateSchema}
        onSubmit={async (newCustomer, { setSubmitting }) => {
          // Si hay coincidencias de nombre, alertar antes de guardar que se está agregando duplicado
          const trimmed = newCustomer.fullName.trim().toLowerCase();
          const duplicate =
            matchingCustomers.find(
              (c) => c.fullName.trim().toLowerCase() === trimmed
            ) || (matchingCustomers.length > 0 ? matchingCustomers[0] : null);

          if (duplicate) {
            const confirmResult = await Swal.fire({
              icon: "warning",
              title: "Cliente duplicado",
              html: `Ya existe un cliente registrado con nombre similar o idéntico: <strong>${duplicate.fullName}</strong>${
                duplicate.document ? ` (${duplicate.document})` : ""
              }.<br/><br/>¿Deseas agregarlo de todas formas?`,
              showCancelButton: true,
              confirmButtonText: "Sí, agregar duplicado",
              cancelButtonText: "Cancelar y revisar",
              customClass: {
                actions: "custom-actions",
                confirmButton: "custom-confirm custom-confirm-create",
                cancelButton: "custom-cancel",
              },
              allowOutsideClick: false,
              allowEscapeKey: false,
            });

            if (!confirmResult.isConfirmed) {
              setSubmitting(false);
              return;
            }
          }

          try {
            const customer = await createCustomer(newCustomer);

            setMessageError("");
            setMatchingCustomers([]);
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
            const error = err as AxiosError<{
              message?: string;
              errors?: Record<string, string[]>;
            }>;
            const apiErrors = error.response?.data?.errors;
            let msg = error.response?.data?.message;
            if (!msg && apiErrors) {
              msg = Object.values(apiErrors).flat().join(". ");
            }
            setMessageError(msg ?? "No se pudo registrar el cliente");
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
                    onChange={(e) => {
                      handleChange(e);
                      checkNameMatches(e.target.value);
                    }}
                    error={Boolean(touched.fullName && errors.fullName)}
                    helperText={touched.fullName && errors.fullName}
                    disabled={isSubmitting}
                    InputProps={{
                      endAdornment: isSearchingMatches ? (
                        <InputAdornment position="end">
                          <CircularProgress size={18} />
                        </InputAdornment>
                      ) : null,
                    }}
                  />
                </Grid>

                {matchingCustomers.length > 0 && (
                  <Grid item xs={12}>
                    <Alert
                      severity="warning"
                      icon={<WarningAmberIcon fontSize="inherit" />}
                      sx={{
                        borderRadius: 1.5,
                        backgroundColor: (theme) =>
                          theme.palette.mode === "dark"
                            ? "rgba(237, 108, 2, 0.15)"
                            : "rgba(237, 108, 2, 0.08)",
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                        Coincidencias encontradas ({matchingCustomers.length}):
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ display: "block", mb: 1, color: "text.secondary" }}
                      >
                        Ya existen clientes registrados con nombre similar. Puedes hacer clic en uno para seleccionarlo directamente o continuar registrándolo:
                      </Typography>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                        {matchingCustomers.map((match) => (
                          <Chip
                            key={match.id}
                            icon={<PersonIcon fontSize="small" />}
                            label={`${match.fullName}${
                              match.document ? ` — ${match.document}` : ""
                            }`}
                            size="small"
                            color="warning"
                            variant="outlined"
                            onClick={() => {
                              if (setReceiptDetails) {
                                setReceiptDetails((prev) => ({
                                  ...prev,
                                  customer: match,
                                }));
                              }
                              if (setDni) {
                                setDni(match.document ?? match.dni ?? "");
                              }
                              if (onCustomerCreated) {
                                onCustomerCreated(match);
                              }
                              handleClose(resetForm);
                              showSuccessToastMessage(
                                "Se seleccionó el cliente existente"
                              );
                            }}
                            sx={{ cursor: "pointer", fontWeight: 500 }}
                          />
                        ))}
                      </Box>
                    </Alert>
                  </Grid>
                )}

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
                    handleClose(resetForm);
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