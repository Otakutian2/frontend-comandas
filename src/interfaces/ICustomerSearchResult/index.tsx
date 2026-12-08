// Wrapper genérico para respuestas paginadas de búsqueda de clientes.
// Permite reutilizar el shape en cualquier endpoint paginado.
interface ICustomerSearchResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type { ICustomerSearchResult };