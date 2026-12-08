import {
  createObject,
  deleteObject,
  getObject,
  updateObject,
} from "../HttpRequests";
import {
  ICustomerCreate,
  ICustomerGet,
  ICustomerUpdate,
} from "@/interfaces/ICustomer";
import { ICustomerAddressGet } from "@/interfaces/ICustomerAddress";
import { ICustomerDocumentTypeGet } from "@/interfaces/ICustomerDocumentType";
import { ICustomerSearchResult } from "@/interfaces/ICustomerSearchResult";
import {
  ICustomerPurchaseHistory,
  ICustomerPurchaseHistoryFilters,
} from "@/interfaces/ICustomerPurchaseHistory";

// Base path para el módulo de clientes (prefijo `api/` se omite porque
// AxiosServices ya lo resuelve contra el baseURL del backend).
const BASE = "api/customer";

// Lista todos los clientes activos.
export const getAllCustomers = async (): Promise<ICustomerGet[]> => {
  return getObject<ICustomerGet[]>(BASE);
};

// Obtiene un cliente por id. Devuelve `null` si el backend responde 404
// (cliente no encontrado). Lanza cualquier otro error.
export const getCustomerById = async (
  id: number
): Promise<ICustomerGet | null> => {
  try {
    return await getObject<ICustomerGet>(`${BASE}/${id}/details`);
  } catch {
    return null;
  }
};

// Devuelve el "Consumidor Final" del sistema.
// Es un cliente especial creado por seed; no se puede eliminar.
export const getFinalConsumer = async (): Promise<ICustomerGet> => {
  return getObject<ICustomerGet>(`${BASE}/final-consumer`);
};

// Búsqueda paginada con filtros opcionales (fullName, document, phone, documentTypeId).
export const searchCustomers = async (params: {
  fullName?: string;
  document?: string;
  phone?: string;
  documentTypeId?: number;
  page?: number;
  pageSize?: number;
}): Promise<ICustomerSearchResult<ICustomerGet>> => {
  const query = new URLSearchParams();
  if (params.fullName) query.set("fullName", params.fullName);
  if (params.document) query.set("document", params.document);
  if (params.phone) query.set("phone", params.phone);
  if (params.documentTypeId) {
    query.set("documentTypeId", String(params.documentTypeId));
  }
  query.set("page", String(params.page ?? 1));
  query.set("pageSize", String(params.pageSize ?? 20));
  return getObject<ICustomerSearchResult<ICustomerGet>>(
    `${BASE}/search?${query.toString()}`
  );
};

// Sanitiza campos opcionales: convierte strings vacías o solo espacios a null
// para que validaciones del backend como [EmailAddress] no fallen con "".
const sanitizeCustomerDto = <T extends ICustomerCreate | ICustomerUpdate>(
  dto: T
): T => {
  return {
    ...dto,
    fullName: dto.fullName?.trim() || "",
    document: dto.document?.trim() ? dto.document.trim() : null,
    phone: dto.phone?.trim() ? dto.phone.trim() : null,
    email: dto.email?.trim() ? dto.email.trim() : null,
    documentTypeId: dto.documentTypeId ? dto.documentTypeId : null,
  };
};

// Crea un cliente desde el DTO plano (no desde la entidad legacy).
export const createCustomer = async (
  dto: ICustomerCreate
): Promise<ICustomerGet> => {
  return createObject<ICustomerGet, ICustomerCreate>(
    `${BASE}/from-dto`,
    sanitizeCustomerDto(dto)
  );
};

// Resultado de la verificación previa al alta: nameMatches solo avisa;
// documentMatch / phoneMatch / emailMatch bloquean la creación.
export interface ICustomerDuplicateCheckResult {
  nameMatches: ICustomerGet[];
  documentMatch: ICustomerGet | null;
  phoneMatch: ICustomerGet | null;
  emailMatch: ICustomerGet | null;
  hasBlockingDuplicates: boolean;
}

// Busca coincidencias (sin mayúsculas/minúsculas, espacios de más ni tildes) antes de crear.
export const checkCustomerDuplicates = async (dto: {
  fullName?: string | null;
  document?: string | null;
  phone?: string | null;
  email?: string | null;
}): Promise<ICustomerDuplicateCheckResult> => {
  return createObject<ICustomerDuplicateCheckResult, typeof dto>(
    `${BASE}/check-duplicates`,
    dto
  );
};

// Actualiza un cliente existente. Mismo DTO que create.
export const updateCustomer = async (
  id: number,
  dto: ICustomerUpdate
): Promise<ICustomerGet> => {
  return updateObject<ICustomerGet, ICustomerUpdate>(
    `${BASE}/${id}`,
    sanitizeCustomerDto(dto)
  );
};

// Soft-delete (borrado lógico): marca isActive=false.
export const deleteCustomer = async (id: number): Promise<void> => {
  return deleteObject(`${BASE}/${id}`);
};

// Lista los tipos de documento disponibles (DNI, Pasaporte, etc.).
export const getCustomerDocumentTypes = async (): Promise<
  ICustomerDocumentTypeGet[]
> => {
  return getObject<ICustomerDocumentTypeGet[]>(
    "api/customer-document-type"
  );
};

// Lista las direcciones de un cliente.
export const getCustomerAddresses = async (
  customerId: number
): Promise<ICustomerAddressGet[]> => {
  return getObject<ICustomerAddressGet[]>(`${BASE}/${customerId}/addresses`);
};

// Agrega una dirección a un cliente existente.
export const addCustomerAddress = async (
  customerId: number,
  dto: { address: string; isPrimary: boolean }
): Promise<ICustomerAddressGet> => {
  return createObject<
    ICustomerAddressGet,
    { address: string; isPrimary: boolean }
  >(`${BASE}/${customerId}/addresses`, dto);
};

// Marca una dirección como principal (PUT con body null: el backend
// no requiere payload, solo la ruta indica la acción).
export const setCustomerAddressPrimary = async (
  customerId: number,
  addressId: number
): Promise<void> => {
  return updateObject<void, null>(
    `${BASE}/${customerId}/addresses/${addressId}/primary`,
    null as any
  );
};

// Obtiene el historial de compras y métricas (KPIs) del cliente.
export const getCustomerPurchaseHistory = async (
  customerId: number,
  filters?: ICustomerPurchaseHistoryFilters
): Promise<ICustomerPurchaseHistory> => {
  const query = new URLSearchParams();
  if (filters?.startDate) query.set("startDate", filters.startDate);
  if (filters?.endDate) query.set("endDate", filters.endDate);
  if (filters?.receiptTypeId) {
    query.set("receiptTypeId", String(filters.receiptTypeId));
  }
  if (filters?.page) query.set("page", String(filters.page));
  if (filters?.pageSize) query.set("pageSize", String(filters.pageSize));
  const queryString = query.toString();
  const url = `${BASE}/${customerId}/purchase-history${
    queryString ? `?${queryString}` : ""
  }`;
  return getObject<ICustomerPurchaseHistory>(url);
};