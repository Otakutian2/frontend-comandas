import { ICustomerGet } from "@/interfaces/ICustomer";
import { IReceiptTypeGet } from "@/interfaces/IReceiptType";
import { ICashGet } from "@/interfaces/ICash";
import { ICommandGet } from "../ICommand";

interface IReceiptReportGet {
  id: number;
  createdAt: Date;
  totalPrice: number;
  customer: ICustomerGet;
  receiptType: IReceiptTypeGet;
  command: ICommandGet;
  cash: ICashGet;
}

export interface IAccumulatedPayment {
  paymentMethodId: number;
  paymentMethodName: string;
  totalAmount: number;
}

export interface IDishPaymentMethodTotal {
  paymentMethodId: number;
  paymentMethodName: string;
  amount: number;
}

export interface IDishSoldData {
  dishId: string;
  dishCategoryId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  
  paymentMethodTotals: IDishPaymentMethodTotal[];
}

export interface IExtraSoldData {
  extraId: string;
  extraCategoryId: string;
  extraName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paymentMethodTotals: IDishPaymentMethodTotal[];
}

interface ISalesDataPerDate {
  createdAt: Date;
  accumulatedSales: number;
  totalDiscount: number;
  numberOfGeneratedReceipts: number;
  quantityOfDishSales: number;
  quantityOfExtrasSold: number;
  bestSellingDish: string;
  accumulatedPaymentsByDays: IAccumulatedPayment[];
  soldDishes: IDishSoldData[];
  soldExtras: IExtraSoldData[];
}

// Fila liviana del listado paginado (GET api/receipt/paged).
interface IReceiptListItem {
  id: number;
  commandId: number;
  createdAt: string;
  totalPrice: number;
  customerFullName: string;
  waiterFullName: string;
  receiptTypeName: string;
  cashId: number;
}

interface IReceiptListPage {
  items: IReceiptListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export type { IReceiptReportGet, ISalesDataPerDate, IReceiptListItem, IReceiptListPage };
