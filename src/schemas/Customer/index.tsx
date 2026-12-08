import Yup from "@/schemas/Config";
import { ICustomerPrincipal } from "@/interfaces";

// Schema de creación de un cliente.
// Coincide con el backend (Schemas/CustomerSchema.cs).
// Valida fullName + datos de contacto opcionales + direcciones opcionales.
export const customerCreateSchema: Yup.ObjectSchema<ICustomerPrincipal> =
  Yup.object({
    fullName: Yup.string()
      .trim()
      .min(3, "El nombre completo debe tener al menos 3 caracteres")
      .max(100, "El nombre completo no puede exceder 100 caracteres")
      .required("El nombre completo es requerido"),
    document: Yup.string()
      .max(20, "El documento no puede exceder 20 caracteres")
      .nullable()
      .optional()
      // Igual que el backend: si hay tipo de documento, el número es obligatorio
      .when("documentTypeId", {
        is: (typeId: number | null | undefined) => typeId != null,
        then: (schema) =>
          schema.required("Ingresa el número del documento seleccionado"),
      }),
    documentTypeId: Yup.number().nullable().optional(),
    phone: Yup.string()
      .max(20, "El teléfono no puede exceder 20 caracteres")
      .nullable()
      .optional(),
    email: Yup.string()
      .max(150, "El email no puede exceder 150 caracteres")
      .nullable()
      .optional()
      .test("is-valid-email", "El formato del email no es válido", (val) => {
        if (!val || val.trim() === "") return true;
        return /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(val.trim());
      }),
    addresses: Yup.array()
      .of(
        Yup.object({
          address: Yup.string()
            .trim()
            .min(5, "La dirección debe tener al menos 5 caracteres")
            .max(250, "La dirección no puede exceder 250 caracteres")
            .required("La dirección es requerida"),
          isPrimary: Yup.boolean().required(),
        })
      )
      .optional()
      .default([])
      .test("no-duplicated-addresses", "Hay direcciones repetidas", (list) => {
        const keys = (list || [])
          .map((a) =>
            (a?.address || "")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/\s+/g, " ")
              .trim()
              .toLowerCase()
          )
          .filter((k) => k.length > 0);
        return new Set(keys).size === keys.length;
      }),

    // Legacy fields: opcionales, no se validan en formularios nuevos.
    // Mantenidos por back-compat con código existente.
    firstName: Yup.string().nullable().optional(),
    lastName: Yup.string().nullable().optional(),
    dni: Yup.string().nullable().optional(),
  });

// Schema de actualización: mismo shape que create. Alias por claridad.
export const customerUpdateSchema = customerCreateSchema;

// Default export para compatibilidad con imports existentes
// (ej. CustomerAddForm usa `import customerCreateSchema from "@/schemas/Customer"`).
export default customerCreateSchema;