import React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import { ICustomerAddressPrincipal } from "@/interfaces";

// Sub-form controlado para gestionar la lista de direcciones de un cliente.
// Permite agregar, editar y eliminar direcciones. Solo una puede ser principal
// (isPrimary=true): al marcar una, las demás se desmarcan automáticamente.
interface ICustomerAddressFormProps {
  addresses: ICustomerAddressPrincipal[];
  onChange: (addresses: ICustomerAddressPrincipal[]) => void;
  disabled?: boolean;
  // Errores de Formik/Yup por índice (errors.addresses); se muestran bajo cada campo.
  errors?: unknown;
  // Permite al contenedor renderizar su propio título de sección.
  showTitle?: boolean;
}

// Extrae el mensaje de error de la dirección `idx` desde la estructura de Formik.
const getAddressError = (errors: unknown, idx: number): string | undefined => {
  if (!Array.isArray(errors)) return undefined;
  const item = errors[idx];
  if (typeof item === "string") return item;
  if (item && typeof item === "object" && "address" in item) {
    return String((item as { address?: string }).address ?? "") || undefined;
  }
  return undefined;
};

const CustomerAddressForm: React.FC<ICustomerAddressFormProps> = ({
  addresses,
  onChange,
  disabled = false,
  errors,
  showTitle = true,
}) => {
  // Actualiza un campo de la dirección en el índice `idx`.
  // Si el patch marca isPrimary=true, desmarca cualquier otra que estuviera
  // marcada como principal para mantener la invariante "una sola principal".
  const update = (
    idx: number,
    patch: Partial<ICustomerAddressPrincipal>
  ) => {
    const next = addresses.map((a, i) => {
      if (i !== idx) {
        // Las demás direcciones pierden isPrimary si la nueva lo está tomando.
        return patch.isPrimary ? { ...a, isPrimary: false } : a;
      }
      return { ...a, ...patch };
    });
    onChange(next);
  };

  const remove = (idx: number) => {
    onChange(addresses.filter((_, i) => i !== idx));
  };

  // Agrega una dirección nueva vacía. Queda como principal solo si todavía no
  // hay ninguna principal; las existentes conservan su marca.
  const add = () => {
    const hasPrimary = addresses.some((a) => a.isPrimary);
    const next = [...addresses, { address: "", isPrimary: !hasPrimary }];
    onChange(next);
  };

  return (
    <Box>
      {showTitle && (
        <Typography variant="subtitle1" gutterBottom>
          Direcciones
        </Typography>
      )}

      {typeof errors === "string" && (
        <Typography variant="body2" color="error" sx={{ mb: 1 }} role="alert">
          {errors}
        </Typography>
      )}

      {addresses.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Sin direcciones registradas. La primera que agregues queda como principal.
        </Typography>
      )}

      {addresses.map((addr, idx) => {
        const addressError = getAddressError(errors, idx);
        return (
        <Box
          key={idx}
          sx={{ display: "flex", alignItems: "flex-start", gap: 1, mb: 1.5 }}
        >
          <TextField
            fullWidth
            size="small"
            label={`Dirección ${idx + 1}`}
            value={addr.address}
            onChange={(e) => update(idx, { address: e.target.value })}
            disabled={disabled}
            autoFocus={idx === addresses.length - 1 && addr.address === ""}
            error={Boolean(addressError)}
            helperText={addressError || "Mínimo 5 caracteres"}
            inputProps={{ maxLength: 250 }}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={addr.isPrimary}
                onChange={(e) =>
                  update(idx, { isPrimary: e.target.checked })
                }
                disabled={disabled}
              />
            }
            label="Principal"
            sx={{ mr: 0, mt: 0.5, whiteSpace: "nowrap" }}
          />
          <IconButton
            onClick={() => remove(idx)}
            size="small"
            disabled={disabled}
            aria-label="Eliminar dirección"
            sx={{ mt: 0.75 }}
          >
            <DeleteIcon />
          </IconButton>
        </Box>
        );
      })}

      <Button
        startIcon={<AddIcon />}
        onClick={add}
        size="small"
        disabled={disabled}
      >
        Agregar dirección
      </Button>
    </Box>
  );
};

export default CustomerAddressForm;