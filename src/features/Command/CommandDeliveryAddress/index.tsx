import React, { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddLocationAltIcon from "@mui/icons-material/AddLocationAlt";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { AxiosError } from "axios";
import { ICustomerAddressGet, ICustomerGet } from "@/interfaces";
import { addCustomerAddress, getCustomerAddresses } from "@/services/Customer";
import { showErrorMessage } from "@/lib/Messages";

// Valor del radio para "Recojo en local" (sin dirección).
const PICKUP = "pickup";

interface CommandDeliveryAddressProps {
  /** Cliente registrado seleccionado; null = cliente anónimo. */
  customer: ICustomerGet | null;
  customerAddressId: number | null;
  deliveryAddress: string;
  onAddressChange: (customerAddressId: number | null) => void;
  onDeliveryTextChange: (text: string) => void;
  /** true justo después de elegir un cliente: preselecciona su dirección principal. */
  autoSelectPrimary?: boolean;
  onAutoSelectDone?: () => void;
  disabled?: boolean;
}

// Dirección de entrega de un pedido para llevar:
// - cliente registrado: elige una de sus direcciones activas, "Recojo en local",
//   o registra una nueva que queda guardada en el cliente;
// - cliente anónimo: texto libre opcional.
const CommandDeliveryAddress: React.FC<CommandDeliveryAddressProps> = ({
  customer,
  customerAddressId,
  deliveryAddress,
  onAddressChange,
  onDeliveryTextChange,
  autoSelectPrimary,
  onAutoSelectDone,
  disabled,
}) => {
  const [addresses, setAddresses] = useState<ICustomerAddressGet[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newAddress, setNewAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const customerId = customer?.id ?? null;

  useEffect(() => {
    setAdding(false);
    setNewAddress("");
    if (customerId == null) {
      setAddresses([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getCustomerAddresses(customerId)
      .then((data) => {
        if (cancelled) return;
        const active = (data || []).filter((a) => a.isActive);
        setAddresses(active);
        if (autoSelectPrimary) {
          onAddressChange(active.find((a) => a.isPrimary)?.id ?? null);
          onAutoSelectDone?.();
        }
      })
      .catch(() => {
        if (!cancelled) setAddresses([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Solo recarga al cambiar de cliente; autoSelectPrimary se lee en ese momento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  const handleSaveNewAddress = async () => {
    const text = newAddress.trim();
    if (!customerId || text.length < 5) return;
    setSaving(true);
    try {
      const created = await addCustomerAddress(customerId, {
        address: text,
        isPrimary: addresses.length === 0,
      });
      setAddresses((prev) => [...prev, created]);
      onAddressChange(created.id);
      setAdding(false);
      setNewAddress("");
    } catch (err) {
      const error = err as AxiosError;
      showErrorMessage({
        title: (error.response?.data as string) || "No se pudo guardar la dirección",
      });
    } finally {
      setSaving(false);
    }
  };

  const title = (
    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: "flex", alignItems: "center", gap: 0.75 }}>
      <LocationOnIcon fontSize="small" color="primary" />
      Dirección de entrega
    </Typography>
  );

  // Cliente anónimo: texto libre
  if (!customer) {
    return (
      <Box>
        {title}
        <TextField
          label="Dirección (opcional)"
          placeholder="Ej. Av. Los Próceres 245, Dpto. 302"
          value={deliveryAddress}
          onChange={(e) => onDeliveryTextChange(e.target.value)}
          inputProps={{ maxLength: 250 }}
          InputLabelProps={{ shrink: true }}
          helperText="Vacío = recojo en local"
          disabled={disabled}
          fullWidth
          size="small"
        />
      </Box>
    );
  }

  const selected = customerAddressId != null ? String(customerAddressId) : PICKUP;
  // Dirección guardada en la comanda que ya no está activa en el cliente (editada o dada de baja).
  const missingSaved =
    customerAddressId != null && !loading && !addresses.some((a) => a.id === customerAddressId);

  return (
    <Box>
      {title}
      {loading ? (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, py: 1 }}>
          <CircularProgress size={18} />
          <Typography variant="body2" color="text.secondary">
            Cargando direcciones...
          </Typography>
        </Box>
      ) : (
        <RadioGroup
          value={selected}
          onChange={(e) => onAddressChange(e.target.value === PICKUP ? null : Number(e.target.value))}
        >
          <FormControlLabel
            value={PICKUP}
            disabled={disabled}
            control={<Radio size="small" />}
            label={
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <StorefrontIcon fontSize="small" color="action" />
                <Typography variant="body2">Recojo en local</Typography>
              </Box>
            }
          />
          {addresses.map((a) => (
            <FormControlLabel
              key={a.id}
              value={String(a.id)}
              disabled={disabled}
              control={<Radio size="small" />}
              label={
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap" }}>
                  <Typography variant="body2">{a.address}</Typography>
                  {a.isPrimary && (
                    <Chip label="Principal" size="small" color="primary" variant="outlined" sx={{ height: 20, fontSize: "0.7rem" }} />
                  )}
                </Box>
              }
            />
          ))}
          {missingSaved && (
            <FormControlLabel
              value={String(customerAddressId)}
              disabled={disabled}
              control={<Radio size="small" />}
              label={
                <Typography variant="body2" color="text.secondary">
                  {deliveryAddress || "Dirección guardada"} (ya no está activa en el cliente)
                </Typography>
              }
            />
          )}
        </RadioGroup>
      )}

      {addresses.length === 0 && !loading && (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
          El cliente no tiene direcciones registradas.
        </Typography>
      )}

      {adding ? (
        <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start", mt: 1, flexWrap: "wrap" }}>
          <TextField
            autoFocus
            label="Nueva dirección"
            placeholder="Ej. Jr. Las Begonias 118, Miraflores"
            value={newAddress}
            onChange={(e) => setNewAddress(e.target.value)}
            inputProps={{ maxLength: 250 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LocationOnIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            helperText="Se guarda en el cliente y queda seleccionada"
            size="small"
            sx={{ flex: "1 1 260px" }}
            disabled={saving}
          />
          <Button
            variant="contained"
            onClick={handleSaveNewAddress}
            disabled={saving || newAddress.trim().length < 5}
            sx={{ textTransform: "none", fontWeight: 600, height: 40 }}
          >
            {saving ? "Guardando..." : "Guardar"}
          </Button>
          <Button
            variant="text"
            color="inherit"
            onClick={() => {
              setAdding(false);
              setNewAddress("");
            }}
            disabled={saving}
            sx={{ textTransform: "none", height: 40 }}
          >
            Cancelar
          </Button>
        </Box>
      ) : (
        <Button
          size="small"
          variant="outlined"
          startIcon={<AddLocationAltIcon fontSize="small" />}
          onClick={() => setAdding(true)}
          disabled={disabled || loading}
          sx={{ mt: 0.5, textTransform: "none", fontWeight: 600, borderRadius: 1.5 }}
        >
          Nueva dirección
        </Button>
      )}
    </Box>
  );
};

export default CommandDeliveryAddress;
