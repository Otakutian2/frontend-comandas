import Yup from "@/schemas/Config";

// Schema de una dirección de cliente.
// Se usa tanto para agregar como para validar el array de addresses del cliente.
export const customerAddressSchema: Yup.ObjectSchema<{
  address: string;
  isPrimary: boolean;
}> = Yup.object({
  address: Yup.string()
    .min(5, "La dirección debe tener al menos 5 caracteres")
    .max(250, "La dirección no puede exceder 250 caracteres")
    .required("La dirección es requerida"),
  isPrimary: Yup.boolean().required(),
});