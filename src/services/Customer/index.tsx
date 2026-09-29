import { HttpRequests } from "../HttpRequests";
import {
  ICustomerCreate,
  ICustomerGet,
  ICustomerUpdate,
} from "@/interfaces/ICustomer";
import { ICustomerAddressGet } from "@/interfaces/ICustomerAddress";
import { ICustomerDocumentTypeGet } from "@/interfaces/ICustomerDocumentType";
import { ICustomerSearchResult } from "@/interfaces/ICustomerSearchResult";

// Base path para el módulo de clientes (prefijo `api/` se omite porque
// AxiosServices ya lo resuelve contra el baseURL del backend).
const BASE = "api/customer";

// Lista todos los clientes activos.
export const getAllCustomers = async (): Promise<ICustomerGet[]> => {
  return HttpRequests.getObject<ICustomerGet[]>(BASE);
};

// Obtiene un cliente por id. Devuelve `null` si el backend responde 404
// (cliente no encontrado). Lanza cualquier otro error.
export const getCustomerById = async (
  id: number
): Promise<ICustomerGet | null> => {
  try {
    return await HttpRequests.getObject<ICustomerGet>(`${BASE}/${id}/details`);
  } catch {
    return null;
  }
};

// Devuelve el "Consumidor Final" del sistema.
// Es un cliente especial creado por seed; no se puede eliminar.
export const getFinalConsumer = async (): Promise<ICustomerGet> => {
  return HttpRequests.getObject<ICustomerGet>(`${BASE}/final-consumer`);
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
  return HttpRequests.getObject<ICustomerSearchResult<ICustomerGet>>(
    `${BASE}/search?${query.toString()}`
  );
};

// Crea un cliente desde el DTO plano (no desde la entidad legacy).
export const createCustomer = async (
  dto: ICustomerCreate
): Promise<ICustomerGet> => {
  return HttpRequests.createObject<ICustomerGet, ICustomerCreate>(
    `${BASE}/from-dto`,
    dto
  );
};

// Actualiza un cliente existente. Mismo DTO que create.
export const updateCustomer = async (
  id: number,
  dto: ICustomerUpdate
): Promise<ICustomerGet> => {
  return HttpRequests.updateObject<ICustomerGet, ICustomerUpdate>(
    `${BASE}/${id}`,
    dto
  );
};

// Soft-delete (borrado lógico): marca isActive=false.
export const deleteCustomer = async (id: number): Promise<void> => {
  return HttpRequests.deleteObject<void>(`${BASE}/${id}`);
};

// Lista los tipos de documento disponibles (DNI, Pasaporte, etc.).
export const getCustomerDocumentTypes = async (): Promise<
  ICustomerDocumentTypeGet[]
> => {
  return HttpRequests.getObject<ICustomerDocumentTypeGet[]>(
    "api/customer-document-type"
  );
};

// Agrega una dirección a un cliente existente.
export const addCustomerAddress = async (
  customerId: number,
  dto: { address: string; isPrimary: boolean }
): Promise<ICustomerAddressGet> => {
  return HttpRequests.createObject<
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
  return HttpRequests.updateObject<void, null>(
    `${BASE}/${customerId}/addresses/${addressId}/primary`,
    null as any
  );
};