import InputAdornment from "@mui/material/InputAdornment";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import TableRestaurantIcon from "@mui/icons-material/TableRestaurant";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import SmartScreenIcon from "@mui/icons-material/SmartScreen";
import PersonIcon from "@mui/icons-material/Person";

import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import PriceChangeIcon from "@mui/icons-material/PriceChange";
import React, { useEffect, useState } from "react";
import { ITableGet } from "@/interfaces/ITable";
import {
  ICommandDetailsGet,
  ICommandGet,
  ICommandPrincipal,
} from "@/interfaces/ICommand";
import { ICurrentUser } from "@/interfaces/IUser";
import { Formik, FormikProps } from "formik";
import { createCommandSchemaDynamic } from "@/schemas/Command";
import { onlyNumber, roundOneDecimal } from "@/utils";
import UserRoles from "@/interfaces/UserRoles";
import { useRouter } from "next/router";
import Button from "@mui/material/Button";
import DiscountIcon from "@mui/icons-material/Discount";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Paper from "@mui/material/Paper";
import CloseIcon from "@mui/icons-material/Close";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import { MenuItem } from "@mui/material";
import DiscountType from "@/enum/DiscountType";
import { ICustomerGet } from "@/interfaces";
import CustomerSearchSelect from "@/features/Customer/CustomerSearchSelect";
import CustomerAddForm from "@/features/Customer/CustomerAddForm";
import CustomerPurchaseHistoryDialog from "@/features/Customer/CustomerPurchaseHistoryDialog";
import CommandDeliveryAddress from "@/features/Command/CommandDeliveryAddress";

interface CommandAddProps {
  table?: ITableGet | null;
  user: ICurrentUser;
  command: ICommandGet | null;
  customRef?: React.RefObject<FormikProps<ICommandPrincipal>>;
  saveCommand: () => void;
  commandDetailsCollection: ICommandDetailsGet[];
  setStateDiscount?: React.Dispatch<
    React.SetStateAction<{ type: string; value: number }>
  >;
}

const CommandAddForm: React.FC<CommandAddProps> = ({
  table,
  command,
  user,
  customRef,
  saveCommand,
  commandDetailsCollection,
  setStateDiscount,
}) => {
  const maxSeatCount =
    table?.seatCount || command?.tableRestaurant?.seatCount || 1;
  const role = user?.role.name as UserRoles;
  const canManageCommand = role === "Administrador" || role === "Mesero";
  const employeeName = command?.employee
    ? command.employee.firstName + " " + command.employee.lastName
    : user.firstName + " " + user.lastName;
  const router = useRouter();
  // Mantener el contexto de "takeaway" incluso después de guardar
  // Si no hay mesa en `table` ni en `command.tableRestaurant`, es takeaway
  const isTakeWay =
    router.query?.type === "takeaway" || (!table && !command?.tableRestaurant);
  const tableId = router.query?.tableId as string;
  let verifyCantSeat = !isTakeWay;

  // Estado de UI para el bloque "Cliente". No se envía al backend:
  // solo gobierna qué bloque mostrar (registrado vs. anónimo) y mantiene
  // la referencia del cliente seleccionado para sincronizarlo con Formik.
  const [customerMode, setCustomerMode] = useState<"registered" | "anonymous">(
    command?.customer ? "registered" : "anonymous"
  );
  const [selectedCustomer, setSelectedCustomer] = useState<ICustomerGet | null>(
    command?.customer ?? null
  );
  const [openCustomerForm, setOpenCustomerForm] = useState(false);
  const [openHistoryDialog, setOpenHistoryDialog] = useState(false);

  // Sincroniza cuando la comanda llega asíncronamente
  useEffect(() => {
    if (command?.customer) {
      setSelectedCustomer(command.customer);
      setCustomerMode("registered");
    } else if (command?.customerAnonymous) {
      setCustomerMode("anonymous");
    }
  }, [command]);

  // Sincroniza Formik con el modo y la selección local.
  // Garantiza la regla "nunca ambos, nunca ninguno":
  // - "registered" con cliente → customerId = id, customerAnonymous = null
  // - "registered" sin cliente  → customerId = null, customerAnonymous = null
  // - "anonymous"               → customerId = null, customerAnonymous queda libre
  useEffect(() => {
    const formik = customRef?.current;
    if (!formik) return;

    if (customerMode === "registered") {
      formik.setFieldValue("customerAnonymous", null);
      formik.setFieldValue(
        "customerId",
        selectedCustomer ? selectedCustomer.id : null
      );
    } else {
      formik.setFieldValue("customerId", null);
    }
  }, [customerMode, selectedCustomer, customRef]);

  // Al pasar a "anonymous" se descarta cualquier cliente seleccionado para
  // evitar que quede un customerId residual en Formik.
  const handleCustomerModeChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const newMode = event.target.value as "registered" | "anonymous";
    setCustomerMode(newMode);
    if (newMode === "anonymous") {
      setSelectedCustomer(null);
    }
    customRef?.current?.setFieldValue("customerAddressId", null);
    customRef?.current?.setFieldValue("deliveryAddress", "");
  };

  // Al elegir (o quitar) un cliente registrado se preselecciona su dirección principal.
  const [autoSelectPrimary, setAutoSelectPrimary] = useState(false);
  const handleSelectCustomer = (customer: ICustomerGet | null) => {
    setSelectedCustomer(customer);
    customRef?.current?.setFieldValue("customerAddressId", null);
    setAutoSelectPrimary(customer != null);
  };

  // if (!command) {
  //   if (!isTakeWay && tableId) {
  //     verifyCantSeat = true;
  //   } else {
  //     verifyCantSeat = false;
  //   }
  // } else {
  //   verifyCantSeat =
  //     command?.seatCount !== null && command?.seatCount !== undefined;
  // }

  const getSubtotal = () => {
    let total = 0;
    commandDetailsCollection.forEach((detail) => {
      const totalOrderPrice = detail.dishPrice * detail.dishQuantity;

      total += totalOrderPrice;
      detail.extras.forEach((extra) => {
        let totalExtraPrice = extra.extraDish.price * extra.quantity;
        total += totalExtraPrice;
      });
    });
    return total;
  };

  const calculateDiscountedPrice = (
    originalPrice: number,
    discountValue: number,
    type: DiscountType
  ) => {
    const value = Number(discountValue) || 0;

    if (type === "percentage") {
      return roundOneDecimal(Math.max(0, originalPrice - originalPrice * (value / 100)));
    } else if (type === "amount") {
      return roundOneDecimal(Math.max(0, originalPrice - value));
    }
    return roundOneDecimal(originalPrice);
  };
  const onlyNumber = (event: any) => {
    const key = event.key;
    const value = event.target.value;

    // Permitir controles
    if (
      key === "Backspace" ||
      key === "Tab" ||
      key === "Delete" ||
      key.startsWith("Arrow")
    ) {
      return;
    }

    // Permitir punto y coma como separadores decimales (solo uno)
    if (key === "." || key === ",") {
      if (value.includes(".") || value.includes(",")) {
        event.preventDefault();
      }
      return;
    }

    // Permitir solo números
    if (!/^[0-9]$/.test(key)) {
      event.preventDefault();
    }
  };

  return (
    <Formik<ICommandPrincipal>
      initialValues={{
        seatCount: command?.seatCount || 1,
        customerAnonymous: command?.customerAnonymous || "",
        customerAddressId: command?.customerAddressId ?? null,
        deliveryAddress: command?.deliveryAddress || "",
        discountType: command?.discountType || "none",
        discount: command?.discount || 0,
      }}
      innerRef={customRef}
      validateOnChange={true}
      enableReinitialize={true}
      validationSchema={createCommandSchemaDynamic(maxSeatCount, getSubtotal())}
      onSubmit={() => {
        saveCommand();
      }}
    >
      {({
        values,
        errors,
        handleChange,
        isSubmitting,
        handleSubmit,
        setFieldValue,
        setValues,
      }) => {
        const subtotal = getSubtotal();
        const totalCalculated = calculateDiscountedPrice(
          subtotal,
          values.discount || 0,
          values.discountType!
        );

        return (
          <>
            <form onSubmit={handleSubmit}>
              <Grid container spacing={2}>
                {(table || command?.tableRestaurant) && (
                  <>
                    <Grid item xs={12} sm={12}>
                      <TextField
                        label="Número de Mesa"
                        type="text"
                        defaultValue={table?.id || command?.tableRestaurant.id}
                        InputLabelProps={{ shrink: true }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <TableRestaurantIcon color="primary" />
                            </InputAdornment>
                          ),
                          readOnly: true,
                        }}
                        disabled={isSubmitting}
                        fullWidth={true}
                      />
                    </Grid>

                    <Grid item xs={12} sm={12}>
                      <TextField
                        id="seatCount"
                        type="number"
                        label="Cantidad de Personas"
                        error={Boolean(errors.seatCount)}
                        value={values.seatCount}
                        onChange={handleChange}
                        onKeyDown={onlyNumber}
                        InputLabelProps={{ shrink: true }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <PeopleAltIcon color="primary" />
                            </InputAdornment>
                          ),
                          componentsProps: {
                            input: { min: 1, max: maxSeatCount },
                          },
                          readOnly: !canManageCommand,
                        }}
                        disabled={isSubmitting}
                        helperText={errors.seatCount}
                        fullWidth={true}
                      />
                    </Grid>
                  </>
                )}

                <Grid item xs={12} sm={12}>
                  <TextField
                    label="Estado de la Comanda"
                    value={command?.commandState.name || "Preparando"}
                    InputProps={{
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position="start">
                          <SmartScreenIcon color="primary" />
                        </InputAdornment>
                      ),
                    }}
                    disabled={isSubmitting}
                    fullWidth={true}
                  />
                </Grid>

                <Grid item xs={12} sm={12}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      borderColor: "divider",
                      backgroundColor: (theme) =>
                        theme.palette.mode === "dark"
                          ? "rgba(255, 255, 255, 0.03)"
                          : "rgba(0, 0, 0, 0.015)",
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 1,
                        mb: 1.5,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <PersonIcon color="primary" fontSize="small" />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          Datos del Cliente
                        </Typography>
                      </Box>
                      <RadioGroup
                        row
                        value={customerMode}
                        onChange={handleCustomerModeChange}
                        sx={{ ml: "auto" }}
                      >
                        <FormControlLabel
                          value="registered"
                          control={<Radio size="small" />}
                          label={
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: customerMode === "registered" ? 600 : 400,
                              }}
                            >
                              Registrado
                            </Typography>
                          }
                        />
                        <FormControlLabel
                          value="anonymous"
                          control={<Radio size="small" />}
                          label={
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: customerMode === "anonymous" ? 600 : 400,
                              }}
                            >
                              Anónimo
                            </Typography>
                          }
                        />
                      </RadioGroup>
                    </Box>

                    {customerMode === "registered" ? (
                      selectedCustomer ? (
                        <Paper
                          elevation={0}
                          sx={{
                            p: 1.5,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 1.5,
                            borderRadius: 1.5,
                            border: "1px solid",
                            borderColor: "primary.light",
                            backgroundColor: (theme) =>
                              theme.palette.mode === "dark"
                                ? "rgba(25, 118, 210, 0.12)"
                                : "rgba(25, 118, 210, 0.05)",
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                            <Avatar
                              sx={{
                                bgcolor: "primary.main",
                                width: 40,
                                height: 40,
                                boxShadow: 1,
                              }}
                            >
                              <PersonIcon />
                            </Avatar>
                            <Box>
                              <Typography
                                variant="subtitle2"
                                sx={{ fontWeight: 700, color: "text.primary" }}
                              >
                                {selectedCustomer.fullName}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ color: "text.secondary", display: "block" }}
                              >
                                {selectedCustomer.document
                                  ? `${
                                      selectedCustomer.documentType?.name ||
                                      "Documento"
                                    }: ${selectedCustomer.document}`
                                  : "Sin documento"}
                                {selectedCustomer.phone
                                  ? ` • Tel: ${selectedCustomer.phone}`
                                  : ""}
                              </Typography>
                            </Box>
                          </Box>
                          <Box sx={{ display: "flex", gap: 1 }}>
                            <Button
                              size="small"
                              variant="outlined"
                              color="info"
                              startIcon={<ReceiptLongIcon fontSize="small" />}
                              onClick={() => setOpenHistoryDialog(true)}
                              sx={{
                                borderRadius: 1.5,
                                textTransform: "none",
                                fontWeight: 600,
                              }}
                            >
                              Historial
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<CloseIcon fontSize="small" />}
                              onClick={() => handleSelectCustomer(null)}
                              disabled={!canManageCommand || isSubmitting}
                              sx={{ borderRadius: 1.5, textTransform: "none" }}
                            >
                              Quitar
                            </Button>
                          </Box>
                        </Paper>
                      ) : (
                        <Grid container spacing={1.5} alignItems="center">
                          <Grid item xs={12} sm={8} md={8.5}>
                            <CustomerSearchSelect
                              value={selectedCustomer}
                              onChange={handleSelectCustomer}
                              label="Buscar cliente (nombre o documento)"
                              placeholder="Escribe al menos 2 caracteres..."
                              fullWidth
                              disabled={!canManageCommand || isSubmitting}
                            />
                          </Grid>
                          <Grid item xs={12} sm={4} md={3.5}>
                            <Button
                              variant="contained"
                              color="primary"
                              fullWidth
                              startIcon={<PersonAddIcon />}
                              onClick={() => setOpenCustomerForm(true)}
                              disabled={!canManageCommand || isSubmitting}
                              sx={{
                                height: 53,
                                borderRadius: 1.5,
                                textTransform: "none",
                                fontWeight: 600,
                              }}
                            >
                              Nuevo Cliente
                            </Button>
                          </Grid>
                        </Grid>
                      )
                    ) : (
                      <TextField
                        id="customerAnonymous"
                        label="Nombre del cliente"
                        name="customerAnonymous"
                        placeholder="Ej. Consumidor Final / Cliente Mesa"
                        InputLabelProps={{ shrink: true }}
                        value={values?.customerAnonymous || ""}
                        error={Boolean(errors.customerAnonymous)}
                        onChange={handleChange}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <PersonIcon color="primary" />
                            </InputAdornment>
                          ),
                          readOnly: !canManageCommand,
                        }}
                        disabled={isSubmitting}
                        helperText={
                          errors.customerAnonymous ||
                          "Identificador en texto libre para este pedido"
                        }
                        fullWidth
                        size="medium"
                      />
                    )}

                    {isTakeWay &&
                      (customerMode === "anonymous" || selectedCustomer) && (
                        <Box sx={{ mt: 2, pt: 2, borderTop: "1px dashed", borderColor: "divider" }}>
                          <CommandDeliveryAddress
                            customer={customerMode === "registered" ? selectedCustomer : null}
                            customerAddressId={values?.customerAddressId ?? null}
                            deliveryAddress={values?.deliveryAddress || ""}
                            onAddressChange={(addressId) =>
                              setFieldValue("customerAddressId", addressId)
                            }
                            onDeliveryTextChange={(text) =>
                              setFieldValue("deliveryAddress", text)
                            }
                            autoSelectPrimary={autoSelectPrimary}
                            onAutoSelectDone={() => setAutoSelectPrimary(false)}
                            disabled={!canManageCommand || isSubmitting}
                          />
                        </Box>
                      )}
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={12}>
                  <TextField
                    label="Empleado"
                    defaultValue={employeeName}
                    InputProps={{
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position="start">
                          <AssignmentIndIcon color="primary" />
                        </InputAdornment>
                      ),
                    }}
                    disabled={isSubmitting}
                    fullWidth={true}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    select
                    id="discountType"
                    name="discountType"
                    label="Tipo de Descuento"
                    value={values.discountType}
                    onChange={(e) => {
                      const newType = e.target.value;

                      if (newType === "none") {
                        setValues({
                          ...values,
                          discountType: "none",
                          discount: 0,
                        });
                        if (setStateDiscount) {
                          setStateDiscount({ type: "none", value: 0 });
                        }
                      } else {
                        setFieldValue("discountType", newType);
                        if (setStateDiscount) {
                          setStateDiscount({
                            type: newType,
                            value: values.discount || 0,
                          });
                        }
                      }
                    }}
                    error={Boolean(errors.discountType)}
                    helperText={errors.discountType}
                    InputLabelProps={{ shrink: true }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LocalOfferIcon color="primary" />
                        </InputAdornment>
                      ),
                      readOnly: !canManageCommand,
                    }}
                    disabled={isSubmitting || totalCalculated <= 0}
                    fullWidth
                  >
                    <MenuItem value="none">Ninguno</MenuItem>
                    <MenuItem value="amount"> (S/.)</MenuItem>
                    <MenuItem value="percentage">(%)</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={8}>
                  <TextField
                    id="discount"
                    label="Descuento (valor)"
                    name="discount"
                    type="text"
                    InputLabelProps={{ shrink: true }}
                    value={values.discount}
                    onChange={(e) => {
                      let val = e.target.value;

                      // Mantener solo números y separadores
                      val = val.replace(/[^0-9.,]/g, "");

                      // Convertir coma → punto para convertirlo a número correctamente
                      val = val.replace(",", ".");

                      const numericValue = val === "" ? "" : val;

                      setFieldValue("discount", numericValue);

                      if (setStateDiscount) {
                        setStateDiscount({
                          type: values.discountType!,
                          value: Number(numericValue) || 0,
                        });
                      }
                    }}
                    onKeyDown={onlyNumber}
                    onFocus={(event) => event.target.select()}
                    error={Boolean(errors.discount)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PriceChangeIcon color="secondary" />
                        </InputAdornment>
                      ),
                      readOnly: !canManageCommand,
                    }}
                    disabled={isSubmitting || values.discountType === "none"}
                    helperText={errors.discount}
                    fullWidth={true}
                  />
                </Grid>

                <Grid item xs={12} sm={12}>
                  <TextField
                    label={
                      values.discountType === "none"
                        ? "Total"
                        : "Total con Descuento"
                    }
                    value={totalCalculated.toFixed(2)}
                    InputProps={{
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position="start">
                          <PriceChangeIcon color="primary" />
                        </InputAdornment>
                      ),
                    }}
                    disabled={isSubmitting}
                    fullWidth={true}
                  />
                </Grid>
              </Grid>
            </form>

            {/* Diálogo de alta de cliente. Vive como hermano del <form>
                (no dentro del form DOM gracias al portal de MUI Dialog)
                para no contaminar los valores de Formik mientras se carga
                un cliente nuevo. Al confirmar, el cliente creado se
                selecciona automáticamente y el useEffect superior
                sincroniza Formik. */}
            <CustomerAddForm
              open={openCustomerForm}
              closeDialog={() => setOpenCustomerForm(false)}
              onCustomerCreated={(c) => {
                setSelectedCustomer(c);
                setOpenCustomerForm(false);
              }}
            />

            {/* Modal de Historial de Compras y KPIs del cliente */}
            <CustomerPurchaseHistoryDialog
              open={openHistoryDialog}
              onClose={() => setOpenHistoryDialog(false)}
              customer={selectedCustomer}
            />
          </>
        );
      }}
    </Formik>
  );
};

export default CommandAddForm;
