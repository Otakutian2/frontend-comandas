interface IParameterGet {
  id: number;
  establishmentId: number;
  key: string;
  value: string;
  isActive: boolean;
  createdAt: string;
}

interface IParameterCreate {
  establishmentId: number;
  key: string;
  value: string;
  isActive?: boolean;
}

export type { IParameterGet, IParameterCreate };