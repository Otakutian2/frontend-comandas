export interface ICustomerPurchaseStats {
  totalPurchases: number;
  totalSpent: number;
  averageTicket: number;
  favoriteDishName: string | null;
  favoriteDishCount: number;
  totalDiscount: number;
  discountedPurchases: number;
  firstPurchaseDate: string | null;
  lastPurchaseDate: string | null;
}

export interface ICustomerPurchaseExtraItem {
  extraName: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface ICustomerPurchaseDishItem {
  dishName: string;
  quantity: number;
  price: number;
  subtotal: number;
  extras?: ICustomerPurchaseExtraItem[];
}

export interface ICustomerPurchaseItem {
  receiptId: number;
  commandId: number;
  receiptTypeName: string;
  createdAt: string;
  totalPrice: number;
  discount: number;
  /** Comanda sin mesa (para llevar) y su dirección de entrega (null = recojo en local). */
  isTakeaway: boolean;
  deliveryAddress: string | null;
  paymentMethods: string[];
  dishes: ICustomerPurchaseDishItem[];
}

export interface ICustomerPurchaseHistory {
  customerId: number;
  customerFullName: string;
  stats: ICustomerPurchaseStats;
  /** KPIs de todo el historial del cliente (sin filtros). */
  lifetimeStats: ICustomerPurchaseStats;
  purchases: ICustomerPurchaseItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ICustomerPurchaseHistoryFilters {
  startDate?: string;
  endDate?: string;
  receiptTypeId?: number;
  page?: number;
  pageSize?: number;
}
