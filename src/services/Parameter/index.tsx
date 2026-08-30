import { AxiosResponse } from "axios";
import AxiosServices from "@/services/Axios";
import { IParameterGet, IParameterCreate } from "@/interfaces/IParameter";

const handleResponse = async <T,>(
  promise: Promise<AxiosResponse<T>>
): Promise<T> => {
  try {
    const response = await promise;
    return response.data;
  } catch (error) {
    return Promise.reject(error);
  }
};

const getByKey = async (
  key: string,
  establishmentId: number
): Promise<IParameterGet> => {
  return handleResponse<IParameterGet>(
    AxiosServices.get<IParameterGet>(`api/parameter/${key}`, {
      params: { establishmentId },
    })
  );
};

const getAll = async (establishmentId: number): Promise<IParameterGet[]> => {
  return handleResponse<IParameterGet[]>(
    AxiosServices.get<IParameterGet[]>(`api/parameter`, {
      params: { establishmentId },
    })
  );
};

const upsert = async (dto: IParameterCreate): Promise<IParameterGet> => {
  return handleResponse<IParameterGet>(
    AxiosServices.put<IParameterGet>(`api/parameter`, dto)
  );
};

const deactivate = async (
  key: string,
  establishmentId: number
): Promise<void> => {
  await AxiosServices.delete(`api/parameter/${key}`, {
    params: { establishmentId },
  });
};

export { getByKey, getAll, upsert, deactivate };