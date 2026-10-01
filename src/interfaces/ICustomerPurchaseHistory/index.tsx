export interface ICustomerPurchaseStats {
  totalPurchases: number;
  totalSpent: number;
  averageTicket: number;
  favoriteDishName: string | null;
  favoriteDishCount: number;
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
  paymentMethods: string[];
  dishes: ICustomerPurchaseDishItem[];
}

export interface ICustomerPurchaseHistory {
  customerId: number;
  customerFullName: string;
  stats: ICustomerPurchaseStats;
  purchases: ICustomerPurchaseItem[];
}

export interface ICustomerPurchaseHistoryFilters {
  startDate?: string;
  endDate?: string;
  receiptTypeId?: number;
}
