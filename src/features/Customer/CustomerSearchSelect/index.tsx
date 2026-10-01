import React, { useEffect, useRef, useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import TextField from "@mui/material/TextField";
import { searchCustomers } from "@/services/Customer";
import { ICustomerGet } from "@/interfaces";
import { ICustomerSearchResult } from "@/interfaces/ICustomerSearchResult";

import { SxProps, Theme } from "@mui/material/styles";

// ComboBox con búsqueda server-side y debounce.
// Diseñado para flujos donde el usuario tipea el nombre del cliente y la
// lista de opciones se obtiene del backend a medida (ej. CommandAddForm).
interface ICustomerSearchSelectProps {
  value: ICustomerGet | null;
  onChange: (customer: ICustomerGet | null) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  fullWidth?: boolean;
  size?: "small" | "medium";
  sx?: SxProps<Theme>;
}

const DEBOUNCE_MS = 300;
const PAGE_SIZE = 20;
const MIN_CHARS = 2;

const CustomerSearchSelect: React.FC<ICustomerSearchSelectProps> = ({
  value,
  onChange,
  label = "Buscar cliente",
  placeholder,
  required = false,
  disabled = false,
  error = false,
  helperText,
  fullWidth = true,
  size = "medium",
  sx,
}) => {
  const [input, setInput] = useState("");
  const [options, setOptions] = useState<ICustomerGet[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Dispara búsqueda con debounce cada vez que cambia el input.
  // Cancela requests en vuelo si el usuario sigue tipeando.
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    if (input.length < MIN_CHARS) {
      setOptions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const result: ICustomerSearchResult<ICustomerGet> =
          await searchCustomers({
            fullName: input,
            page: 1,
            pageSize: PAGE_SIZE,
          });
        setOptions(result.items);
      } catch {
        setOptions([]);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [input]);

  return (
    <Autocomplete<ICustomerGet>
      value={value}
      onChange={(_e, newValue) => onChange(newValue)}
      inputValue={input}
      onInputChange={(_e, newInput) => setInput(newInput)}
      options={options}
      fullWidth={fullWidth}
      size={size}
      sx={sx}
      getOptionLabel={(opt) =>
        typeof opt === "string" ? opt : opt.fullName ?? ""
      }
      isOptionEqualToValue={(opt, val) => opt.id === val.id}
      loading={loading}
      disabled={disabled}
      renderOption={(props, opt) => (
        <Box component="li" {...props} key={opt.id}>
          <Box>
            <div>{opt.fullName}</div>
            {opt.document && (
              <div style={{ fontSize: 12, color: "#888" }}>
                {opt.document}
              </div>
            )}
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          required={required}
          error={error}
          helperText={helperText}
          fullWidth={fullWidth}
          size={size}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? (
                  <CircularProgress color="inherit" size={20} />
                ) : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
};

export default CustomerSearchSelect;