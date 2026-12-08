import React, { useEffect, useState } from "react";
import ComboBox from "@/components/ComboBox";
import { getCustomerDocumentTypes } from "@/services/Customer";
import { ICustomerDocumentTypeGet } from "@/interfaces";

// ComboBox que carga los tipos de documento del backend una sola vez.
// La lista se cachea en estado local (es de lectura casi-estática).
interface ICustomerDocumentTypeSelectProps {
  value: number | null;
  // El segundo parámetro expone el tipo completo (code) para quien lo necesite.
  onChange: (id: number | null, type?: ICustomerDocumentTypeGet | null) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  size?: "medium" | "small";
}

const CustomerDocumentTypeSelect: React.FC<ICustomerDocumentTypeSelectProps> = ({
  value,
  onChange,
  label = "Tipo de documento",
  required = false,
  disabled = false,
  size,
}) => {
  const [types, setTypes] = useState<ICustomerDocumentTypeGet[]>([]);
  const [loading, setLoading] = useState(false);

  // Carga inicial: si la lista está vacía, fetch desde el backend.
  useEffect(() => {
    if (types.length === 0) {
      setLoading(true);
      getCustomerDocumentTypes()
        .then(setTypes)
        .catch(() => setTypes([]))
        .finally(() => setLoading(false));
    }
  }, [types.length]);

  // Busca el tipo correspondiente al id recibido.
  const selected = types.find((t) => t.id === value) ?? null;

  return (
    <ComboBox<ICustomerDocumentTypeGet>
      id="id"
      label="name"
      values={types}
      value={selected}
      loading={loading}
      disabled={disabled}
      size={size}
      handleChange={(t: ICustomerDocumentTypeGet | null) =>
        onChange(t?.id ?? null, t)
      }
      textFieldProps={{
        label,
        required,
        // Marca error visual solo si es requerido y no hay valor.
        error: required && value == null,
      }}
    />
  );
};

export default CustomerDocumentTypeSelect;