// Cuerpo de un cliente: fullName, documento, contacto y direcciones.
// Hereda de ICustomerPrincipal (mismos campos) y agrega metadatos.
interface ICustomerPrincipal {
  fullName: string;
  document?: string | null;
  documentTypeId?: number | null;
  phone?: string | null;
  email?: string | null;
  addresses?: ICustomerAddressPrincipal[];

  // Legacy: mantenidos por back-compat con backend (firstName/lastName/dni).
  // En el GET nunca son null (siempre vienen como string vacío del backend).
  firstName?: string | null;
  lastName?: string | null;
  dni?: string | null;
}

interface ICustomerCreate extends ICustomerPrincipal {}

interface ICustomerUpdate extends ICustomerPrincipal {}

interface ICustomerAddressPrincipal {
  address: string;
  isPrimary: boolean;
}

interface ICustomerAddressGet extends ICustomerAddressPrincipal {
  id: number;
  customerId: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

interface ICustomerDocumentTypeGet {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
}

interface ICustomerGet extends ICustomerPrincipal {
  id: number;
  isActive: boolean;
  isFinalConsumer: boolean;
  documentType?: ICustomerDocumentTypeGet | null;
  addressList: ICustomerAddressGet[];
  primaryAddress?: string | null;
  createdAt: string;
  updatedAt?: string | null;

  // Legacy en GET: dni es null cuando el cliente no tiene documento.
  firstName: string;
  lastName: string;
  dni: string | null;
}

export type {
  ICustomerPrincipal,
  ICustomerCreate,
  ICustomerUpdate,
  ICustomerAddressPrincipal,
  ICustomerAddressGet,
  ICustomerDocumentTypeGet,
  ICustomerGet,
};