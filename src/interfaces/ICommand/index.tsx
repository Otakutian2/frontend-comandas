import DiscountType from "@/enum/DiscountType";
import { ICustomerGet } from "../ICustomer";
import { ICommandStateGet } from "../ICommandState";
import { IDishGet } from "../IDish";
import { IEmployeeGet } from "../IEmployee";
import { ITableGet } from "../ITable";



interface ICommandPrincipal {
  seatCount?: number;
  customerAnonymous?: string | null;
  customerId?: number | null;
  /** Pedido para llevar: dirección registrada del cliente (null = recojo en local). */
  customerAddressId?: number | null;
  /** Copia guardada de la dirección (respuesta) o texto libre para cliente anónimo (petición). */
  deliveryAddress?: string | null;
  discountType?: DiscountType;
  discount?: number | null;
}

interface ICommandCreate extends ICommandPrincipal {
  tableRestaurantId?: number;
  commandDetailsCollection: ICommandDetailsCreate[];
}

interface ICommandUpdate extends ICommandPrincipal {
  commandDetailsCollection: ICommandDetailsCreate[];
}

interface ICommandGet extends ICommandPrincipal {
  id: number;
  totalOrderPrice: number;
  createdAt: string;
  tableRestaurant: ITableGet;
  commandState: ICommandStateGet;
  employee: IEmployeeGet;
  customer?: ICustomerGet | null;
  commandDetailsCollection: ICommandDetailsGet[];
}

interface ICommandForTable {
  id: number;
  totalOrderPrice: number;
  createdAt: string;
  commandState: ICommandStateGet;
  employee: IEmployeeGet;
  quantityOfDish: number;
  customerAnonymous?: string | null;
  /** Dirección de entrega guardada (null/vacía en pedido para llevar = recojo en local). */
  deliveryAddress?: string | null;
}

interface ICommandDetailsPrincipal {
  id?: number;
  dishQuantity: number;
  observation?: string;
  uniqueId?: string;
  extras:  ICommandDetailsExtrasGet[];
  dishId?: string;
}

interface ICommandDetailsCreate extends ICommandDetailsPrincipal {
  dishId: string;
}

interface ICommandDetailsGet extends ICommandDetailsPrincipal {
  orderPrice: number;
  dishPrice: number;
  dish: IDishGet;
}

interface ICommandDetailsExtrasPrincipal {
  id?: number;
  commandDetailsId?: number;
  quantity: number;
  extraDishId: string;
}
interface ICommandDetailsExtrasGet extends ICommandDetailsExtrasPrincipal {
  extraDish: IDishGet;
}
 

export type {
  ICommandPrincipal,
  ICommandCreate,
  ICommandUpdate,
  ICommandGet,
  ICommandForTable,
  ICommandDetailsPrincipal,
  ICommandDetailsCreate,
  ICommandDetailsGet,
  ICommandDetailsExtrasPrincipal,
  ICommandDetailsExtrasGet,
};


