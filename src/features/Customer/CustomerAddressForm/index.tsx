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
}

const CustomerAddressForm: React.FC<ICustomerAddressFormProps> = ({
  addresses,
  onChange,
  disabled = false,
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

  // Agrega una dirección nueva vacía. Si era la primera, queda como principal
  // por defecto para mantener la invariante.
  const add = () => {
    const next = [
      ...addresses.map((a) => ({ ...a, isPrimary: false })),
      { address: "", isPrimary: addresses.length === 0 },
    ];
    onChange(next);
  };

  return (
    <Box>
      <Typography variant="subtitle1" gutterBottom>
        Direcciones
      </Typography>

      {addresses.map((addr, idx) => (
        <Box
          key={idx}
          sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}
        >
          <TextField
            fullWidth
            size="small"
            label="Dirección"
            value={addr.address}
            onChange={(e) => update(idx, { address: e.target.value })}
            disabled={disabled}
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
          />
          <IconButton
            onClick={() => remove(idx)}
            size="small"
            disabled={disabled}
            aria-label="Eliminar dirección"
          >
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}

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