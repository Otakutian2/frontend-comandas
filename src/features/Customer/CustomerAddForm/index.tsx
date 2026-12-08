import React, { useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { Formik, Form, FormikHelpers, FormikProps } from "formik";
import { AxiosError } from "axios";
import customerCreateSchema from "@/schemas/Customer";
import { checkCustomerDuplicates, createCustomer } from "@/services/Customer";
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

// Largo fijo y solo dígitos para los documentos peruanos con formato conocido.
const NUMERIC_DOCUMENT_LENGTH: Record<string, number> = {
  DNI: 8,
  RUC: 11,
};

// Campos del formulario que pueden recibir un error del backend.
const FORM_FIELDS = ["fullName", "document", "documentTypeId", "phone", "email", "addresses"] as const;

// Convierte la clave de error del backend ("FullName", "Addresses[0].Address", "$.email")
// al campo de Formik correspondiente.
const toFormField = (key: string): string | null => {
  const head = key.replace(/^\$\./, "").split(/[.[]/)[0];
  const camel = head.charAt(0).toLowerCase() + head.slice(1);
  return (FORM_FIELDS as readonly string[]).includes(camel) ? camel : null;
};

type ApiErrorBody = {
  message?: string;
  title?: string;
  errors?: Record<string, string | string[]>;
  existingCustomerId?: number | null;
};

const describeCustomer = (c: ICustomerGet) =>
  [c.document ? `${c.documentType?.name ?? "Doc"}: ${c.document}` : null, c.phone ? `Tel: ${c.phone}` : null, c.email]
    .filter(Boolean)
    .join(" • ") || "Sin documento ni contacto";

// Bloque de campos con título propio dentro del formulario.
const FormSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <Box component="section">
    <Typography
      variant="subtitle2"
      component="h3"
      fontWeight={700}
      color="text.primary"
      sx={{ mb: 1.5 }}
    >
      {title}
    </Typography>
    {children}
  </Box>
);

const CustomerAddForm: React.FC<ICustomerAddFormProps> = ({
  open,
  closeDialog,
  setReceiptDetails,
  setDni,
  onCustomerCreated,
}) => {
  const formikRef = useRef<FormikProps<ICustomerPrincipal>>(null);
  const [messageError, setMessageError] = useState<string>("");
  const [documentTypeCode, setDocumentTypeCode] = useState<string | null>(null);
  // Cliente existente que bloquea el alta (mismo documento, teléfono o email).
  const [blockingCustomer, setBlockingCustomer] = useState<ICustomerGet | null>(null);
  // Coincidencias por nombre pendientes de decisión (usar existente o crear igual).
  const [nameMatches, setNameMatches] = useState<ICustomerGet[]>([]);

  const numericDocumentLength = documentTypeCode
    ? NUMERIC_DOCUMENT_LENGTH[documentTypeCode.toUpperCase()]
    : undefined;

  const resetState = () => {
    setMessageError("");
    setDocumentTypeCode(null);
    setBlockingCustomer(null);
    setNameMatches([]);
  };

  const handleClose = () => {
    resetState();
    formikRef.current?.resetForm();
    closeDialog();
  };

  // Entrega el cliente (nuevo o existente) a quien abrió el formulario.
  const deliverCustomer = (customer: ICustomerGet) => {
    if (setReceiptDetails) {
      setReceiptDetails((prev) => ({ ...prev, customer }));
    }
    if (setDni) {
      setDni(customer.document ?? customer.dni ?? "");
    }
    if (onCustomerCreated) {
      onCustomerCreated(customer);
    }
  };

  const selectExistingCustomer = (customer: ICustomerGet) => {
    deliverCustomer(customer);
    handleClose();
    showSuccessToastMessage(`Se seleccionó el cliente existente: ${customer.fullName}`);
  };

  // Muestra los errores del backend junto a cada campo y el motivo general arriba.
  const showApiError = (err: unknown, helpers: FormikHelpers<ICustomerPrincipal>) => {
    const error = err as AxiosError<ApiErrorBody>;
    if (!error.response) {
      setMessageError("No se pudo conectar con el servidor. Revisá la conexión e intentá de nuevo.");
      return;
    }
    const data = error.response.data;
    const fieldMessages: string[] = [];
    if (data && typeof data === "object" && data.errors) {
      Object.entries(data.errors).forEach(([key, value]) => {
        const text = Array.isArray(value) ? value.join(" ") : String(value);
        fieldMessages.push(text);
        const field = toFormField(key);
        if (field) {
          helpers.setFieldTouched(field, true, false);
          helpers.setFieldError(field, text);
        }
      });
    }
    const message =
      (typeof data === "string" && data) ||
      data?.message ||
      (fieldMessages.length > 0 ? fieldMessages.join(" ") : null) ||
      `No se pudo registrar el cliente (error ${error.response.status}).`;
    setMessageError(message);
  };

  const create = async (values: ICustomerPrincipal, helpers: FormikHelpers<ICustomerPrincipal>) => {
    helpers.setSubmitting(true);
    try {
      const customer = await createCustomer(values);
      deliverCustomer(customer);
      handleClose();
      showSuccessToastMessage("El cliente se ha registrado correctamente");
    } catch (err) {
      showApiError(err, helpers);
    } finally {
      helpers.setSubmitting(false);
    }
  };

  // Guardar: primero verifica coincidencias en el servidor (siempre, con los datos actuales).
  const handleSubmit = async (values: ICustomerPrincipal, helpers: FormikHelpers<ICustomerPrincipal>) => {
    setMessageError("");
    setBlockingCustomer(null);
    setNameMatches([]);

    let check;
    try {
      check = await checkCustomerDuplicates({
        fullName: values.fullName,
        document: values.document,
        phone: values.phone,
        email: values.email,
      });
    } catch (err) {
      const error = err as AxiosError<ApiErrorBody>;
      setMessageError(
        error.response
          ? `No se pudo verificar si el cliente ya existe (error ${error.response.status}). Intentá de nuevo.`
          : "No se pudo verificar si el cliente ya existe: sin conexión con el servidor."
      );
      helpers.setSubmitting(false);
      return;
    }

    // Duplicados que bloquean: se marcan en su campo con el cliente que ya los tiene.
    const blocking: Array<[keyof ICustomerPrincipal, ICustomerGet | null, string]> = [
      ["document", check.documentMatch, "El documento ya está registrado para"],
      ["phone", check.phoneMatch, "El teléfono ya está registrado para"],
      ["email", check.emailMatch, "El email ya está registrado para"],
    ];
    const found = blocking.filter(([, match]) => match != null) as Array<
      [keyof ICustomerPrincipal, ICustomerGet, string]
    >;
    if (found.length > 0) {
      found.forEach(([field, match, text]) => {
        const suffix = match.isActive ? "" : " (dado de baja)";
        helpers.setFieldTouched(field, true, false);
        helpers.setFieldError(field, `${text} "${match.fullName}"${suffix}.`);
      });
      setBlockingCustomer(found[0][1].isActive ? found[0][1] : null);
      setMessageError("No se puede crear: ya existe un cliente con estos datos. Corregí los campos marcados o usá el cliente existente.");
      helpers.setSubmitting(false);
      return;
    }

    // Mismo nombre (sin mayúsculas, espacios de más ni tildes): el usuario decide.
    if (check.nameMatches.length > 0) {
      setNameMatches(check.nameMatches);
      helpers.setSubmitting(false);
      return;
    }

    await create(values, helpers);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="customer-add-title"
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle
        id="customer-add-title"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          p: 2.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar sx={{ bgcolor: "primary.main", width: 40, height: 40 }}>
            <PersonAddAlt1OutlinedIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" component="span" fontWeight={700} display="block">
              Nuevo cliente
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Solo el nombre es obligatorio; el resto puedes completarlo después.
            </Typography>
          </Box>
        </Box>
        <IconButton
          size="small"
          aria-label="Cerrar"
          onClick={handleClose}
          sx={{ color: "text.secondary" }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <Formik<ICustomerPrincipal>
        innerRef={formikRef}
        initialValues={initialValues}
        validateOnBlur
        validateOnChange={false}
        validationSchema={customerCreateSchema}
        onSubmit={handleSubmit}
      >
        {(formik) => {
          const {
            values,
            errors,
            touched,
            handleChange,
            handleBlur,
            isSubmitting,
            submitCount,
            setFieldValue,
            setFieldError,
          } = formik;
          // Un error se muestra en cuanto el campo se tocó o tras intentar guardar.
          const fieldError = (field: keyof ICustomerPrincipal) =>
            (touched[field] || submitCount > 0) && errors[field] ? String(errors[field]) : undefined;
          // Al editar un campo con error del servidor, se limpia ese error.
          const changeAndClear = (e: React.ChangeEvent<HTMLInputElement>) => {
            handleChange(e);
            if (errors[e.target.name as keyof ICustomerPrincipal]) setFieldError(e.target.name, undefined);
          };

          return (
            <Form id="form-add-customer" noValidate>
              <DialogContent dividers sx={{ px: 3, py: 2.5 }}>
                <Stack spacing={3}>
                  {messageError && (
                    <Alert
                      severity="error"
                      role="alert"
                      action={
                        blockingCustomer ? (
                          <Button
                            color="inherit"
                            size="small"
                            onClick={() => selectExistingCustomer(blockingCustomer)}
                            sx={{ whiteSpace: "nowrap" }}
                          >
                            Usar existente
                          </Button>
                        ) : undefined
                      }
                    >
                      <AlertTitle sx={{ mb: 0.25 }}>No se creó el cliente</AlertTitle>
                      {messageError}
                    </Alert>
                  )}

                  <FormSection title="Datos del cliente">
                    <TextField
                      id="fullName"
                      name="fullName"
                      type="text"
                      label="Nombre completo"
                      size="small"
                      fullWidth
                      required
                      autoFocus
                      autoComplete="off"
                      value={values.fullName}
                      onChange={changeAndClear}
                      onBlur={handleBlur}
                      inputProps={{ maxLength: 100 }}
                      error={Boolean(fieldError("fullName"))}
                      helperText={
                        fieldError("fullName") ||
                        "Nombres y apellidos, o razón social si es empresa."
                      }
                      disabled={isSubmitting}
                    />
                  </FormSection>

                  <FormSection title="Documento">
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={5}>
                        <CustomerDocumentTypeSelect
                          size="small"
                          value={values.documentTypeId ?? null}
                          onChange={(id, type) => {
                            setFieldValue("documentTypeId", id);
                            setDocumentTypeCode(type?.code ?? null);
                          }}
                          disabled={isSubmitting}
                        />
                      </Grid>
                      <Grid item xs={12} sm={7}>
                        <TextField
                          id="document"
                          name="document"
                          type="text"
                          label="Número de documento"
                          size="small"
                          fullWidth
                          autoComplete="off"
                          value={values.document ?? ""}
                          onChange={(e) => {
                            // DNI y RUC solo aceptan dígitos
                            const raw = e.target.value;
                            const next = numericDocumentLength
                              ? raw.replace(/\D/g, "").slice(0, numericDocumentLength)
                              : raw;
                            setFieldValue("document", next);
                            if (errors.document) setFieldError("document", undefined);
                          }}
                          onBlur={handleBlur}
                          inputProps={{
                            maxLength: numericDocumentLength ?? 20,
                            inputMode: numericDocumentLength ? "numeric" : "text",
                          }}
                          error={Boolean(fieldError("document"))}
                          helperText={
                            fieldError("document") ||
                            (numericDocumentLength
                              ? `${numericDocumentLength} dígitos`
                              : "Opcional")
                          }
                          disabled={isSubmitting}
                        />
                      </Grid>
                    </Grid>
                  </FormSection>

                  <FormSection title="Contacto">
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={5}>
                        <TextField
                          id="phone"
                          name="phone"
                          type="tel"
                          label="Teléfono"
                          size="small"
                          fullWidth
                          autoComplete="off"
                          inputProps={{ inputMode: "tel", maxLength: 20 }}
                          value={values.phone ?? ""}
                          onChange={changeAndClear}
                          onBlur={handleBlur}
                          error={Boolean(fieldError("phone"))}
                          helperText={fieldError("phone") || "Opcional"}
                          disabled={isSubmitting}
                        />
                      </Grid>
                      <Grid item xs={12} sm={7}>
                        <TextField
                          id="email"
                          name="email"
                          type="email"
                          label="Email"
                          size="small"
                          fullWidth
                          autoComplete="off"
                          inputProps={{ maxLength: 150 }}
                          value={values.email ?? ""}
                          onChange={changeAndClear}
                          onBlur={handleBlur}
                          error={Boolean(fieldError("email"))}
                          helperText={fieldError("email") || "Opcional"}
                          disabled={isSubmitting}
                        />
                      </Grid>
                    </Grid>
                  </FormSection>

                  <FormSection title="Direcciones">
                    <CustomerAddressForm
                      showTitle={false}
                      addresses={values.addresses ?? []}
                      onChange={(addrs) => {
                        setFieldValue("addresses", addrs);
                        if (errors.addresses) setFieldError("addresses", undefined);
                      }}
                      errors={submitCount > 0 ? errors.addresses : undefined}
                      disabled={isSubmitting}
                    />
                  </FormSection>

                  {submitCount > 0 && Object.keys(errors).length > 0 && !messageError && (
                    <Alert severity="warning" role="alert">
                      Revisá los campos marcados en rojo antes de guardar.
                    </Alert>
                  )}
                </Stack>
              </DialogContent>

              <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                <Button
                  variant="outlined"
                  color="inherit"
                  disabled={isSubmitting}
                  onClick={handleClose}
                >
                  Cancelar
                </Button>
                <Button
                  variant="contained"
                  type="submit"
                  disableElevation
                  disabled={isSubmitting}
                  startIcon={
                    isSubmitting ? <CircularProgress size={16} color="inherit" /> : undefined
                  }
                >
                  {isSubmitting ? "Verificando..." : "Guardar cliente"}
                </Button>
              </DialogActions>

              {/* Coincidencias por nombre: decidir antes de crear */}
              <Dialog
                open={nameMatches.length > 0}
                onClose={() => setNameMatches([])}
                maxWidth="xs"
                fullWidth
                aria-labelledby="customer-matches-title"
              >
                <DialogTitle id="customer-matches-title" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <WarningAmberIcon color="warning" />
                  Hay clientes con un nombre igual o parecido
                </DialogTitle>
                <DialogContent dividers>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Se compararon los nombres sin distinguir mayúsculas, espacios de más ni tildes,
                    incluyendo nombres incompletos o con un error de tipeo. Si es la misma persona,
                    usá el cliente existente.
                  </Typography>
                  <List dense disablePadding>
                    {nameMatches.map((match) => (
                      <ListItem
                        key={match.id}
                        disableGutters
                        secondaryAction={
                          <Button size="small" variant="outlined" onClick={() => selectExistingCustomer(match)}>
                            Usar este
                          </Button>
                        }
                        sx={{ pr: 12 }}
                      >
                        <ListItemText
                          primary={match.fullName}
                          secondary={describeCustomer(match)}
                          primaryTypographyProps={{ fontWeight: 600 }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 1.5 }}>
                  <Button color="inherit" onClick={() => setNameMatches([])}>
                    Volver a revisar
                  </Button>
                  <Button
                    variant="contained"
                    color="warning"
                    disableElevation
                    onClick={() => {
                      setNameMatches([]);
                      create(values, formik);
                    }}
                  >
                    Crear de todas formas
                  </Button>
                </DialogActions>
              </Dialog>
            </Form>
          );
        }}
      </Formik>
    </Dialog>
  );
};

export default CustomerAddForm;
