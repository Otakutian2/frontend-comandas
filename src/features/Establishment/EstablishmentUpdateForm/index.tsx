import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import establishmentSchema from "@/schemas/Establishment";
import {
  IEstablishmentPrincipal,
  IEstablishmentGet,
} from "@/interfaces/IEstablishment";
import { IParameterGet } from "@/interfaces/IParameter";
import { updateObject } from "@/services/HttpRequests";
import {
  deactivate,
  getByKey,
  upsert,
} from "@/services/Parameter";
import { useFormik } from "formik";
import useSWR, { useSWRConfig } from "swr";
import {
  buildBackendImageUrl,
  onlyNumber,
  uploadQr,
} from "@/utils";
import { showErrorMessage, showSuccessToastMessage } from "@/lib/Messages";
import ImageDropzone from "@/components/ImageDropzone";
import { AxiosError } from "axios";
import { useState } from "react";

const PROMO_QR_KEY = "promo_qr_image_path";

interface IEstablishmentUpdateFormProps {
  establishment: IEstablishmentGet;
}

const EstablishmentUpdateForm = ({
  establishment,
}: IEstablishmentUpdateFormProps) => {
  const { mutate } = useSWRConfig();
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [userWantsToRemoveQr, setUserWantsToRemoveQr] = useState(false);

  const parameterCacheKey = `api/parameter/${PROMO_QR_KEY}?establishmentId=${establishment.id}`;

  const {
    data: qrParam,
    error: qrError,
    isLoading: isLoadingQr,
  } = useSWR<IParameterGet, AxiosError>(
    parameterCacheKey,
    () => getByKey(PROMO_QR_KEY, establishment.id),
    {
      shouldRetryOnError: (err) => err?.response?.status !== 404,
    }
  );

  const isQrNotFound = qrError?.response?.status === 404;
  const currentQrPath =
    !isQrNotFound && qrParam && qrParam.isActive ? qrParam.value : "";

  const previewQrUrl = userWantsToRemoveQr ? "" : buildBackendImageUrl(currentQrPath);
  const isQrCurrentlySet = Boolean(currentQrPath) && !userWantsToRemoveQr;

  const formik = useFormik<IEstablishmentPrincipal>({
    initialValues: {
      name: establishment.name,
      address: establishment.address,
      phone: establishment.phone,
      ruc: establishment.ruc,
    },
    validationSchema: establishmentSchema,
    onSubmit: async (establishmentUpdateValues) => {
      try {
        let qrPath = currentQrPath;

        if (qrFile) {
          qrPath = await uploadQr(qrFile, establishment.id);
        } else if (userWantsToRemoveQr) {
          qrPath = "";
        }

        await updateObject<IEstablishmentGet, IEstablishmentPrincipal>(
          `api/establishment/${establishment.id}`,
          establishmentUpdateValues
        );

        if (qrPath !== currentQrPath) {
          if (qrPath === "") {
            await deactivate(PROMO_QR_KEY, establishment.id);
          } else {
            await upsert({
              establishmentId: establishment.id,
              key: PROMO_QR_KEY,
              value: qrPath,
              isActive: true,
            });
          }
        }

        mutate("api/establishment/first");
        mutate(parameterCacheKey);

        setQrFile(null);
        setUserWantsToRemoveQr(false);

        showSuccessToastMessage(
          "El establecimiento se ha actualizado correctamente"
        );
      } catch (err) {
        const error = err as AxiosError;

        showErrorMessage({
          title:
            (error.response?.data as string) ||
            "Ocurrió un error al actualizar el establecimiento",
        });
      }
    },
    validateOnChange: false,
  });

  return (
    <Box sx={{ paddingY: 1 }}>
      <form onSubmit={formik.handleSubmit}>
        <Grid
          container
          spacing={2}
          sx={{ justifyContent: { sx: "start", sm: "end" } }}
        >
          <Grid item xs={12} sm={6}>
            <TextField
              id="name"
              type="text"
              label="Nombre del Establecimiento"
              error={Boolean(formik.errors.name)}
              value={formik.values.name}
              onChange={formik.handleChange}
              helperText={formik.errors.name}
              disabled={formik.isSubmitting}
              fullWidth
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              id="address"
              type="text"
              label="Dirección"
              error={Boolean(formik.errors.address)}
              value={formik.values.address}
              onChange={formik.handleChange}
              helperText={formik.errors.address}
              disabled={formik.isSubmitting}
              fullWidth
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              id="phone"
              type="text"
              label="Teléfono"
              error={Boolean(formik.errors.phone)}
              value={formik.values.phone}
              onChange={formik.handleChange}
              onKeyDown={onlyNumber}
              helperText={formik.errors.phone}
              disabled={formik.isSubmitting}
              fullWidth
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              id="ruc"
              type="text"
              label="RUC"
              error={Boolean(formik.errors.ruc)}
              value={formik.values.ruc}
              onChange={formik.handleChange}
              onKeyDown={onlyNumber}
              helperText={formik.errors.ruc}
              disabled={formik.isSubmitting}
              fullWidth
            />
          </Grid>

          <Grid item xs={12}>
            <Divider sx={{ marginY: 1 }}>
              <Typography variant="caption" color="text.secondary">
                QR Promocional (opcional)
              </Typography>
            </Divider>
          </Grid>

          <Grid item xs={12} sx={{ textAlign: "center" }}>
            {isLoadingQr ? (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 120,
                  height: 120,
                  margin: "auto",
                  backgroundColor: "#f4f6f8",
                  border: "1px dashed rgba(0, 0, 0, 0.12)",
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  Cargando...
                </Typography>
              </Box>
            ) : (
              <ImageDropzone
                key={previewQrUrl || "empty"}
                imageUrl={previewQrUrl}
                size={120}
                isSubmitting={formik.isSubmitting}
                onDrop={(file) => {
                  setQrFile(file);
                  setUserWantsToRemoveQr(false);
                }}
              />
            )}

            {isQrCurrentlySet && (
              <Box sx={{ marginTop: 1 }}>
                <Button
                  size="small"
                  color="error"
                  variant="text"
                  disabled={formik.isSubmitting}
                  onClick={() => {
                    setQrFile(null);
                    setUserWantsToRemoveQr(true);
                  }}
                >
                  Quitar QR
                </Button>
              </Box>
            )}

            {userWantsToRemoveQr && (
              <Typography
                variant="caption"
                color="error"
                sx={{ display: "block", marginTop: 1 }}
              >
                El QR actual se eliminará al guardar los cambios.
              </Typography>
            )}
          </Grid>

          <Grid item container xs={12} sm={"auto"}>
            <Button
              variant="contained"
              size="large"
              color="primary"
              disabled={formik.isSubmitting}
              onClick={() => formik.handleSubmit()}
              fullWidth
            >
              Actualizar
            </Button>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};

export default EstablishmentUpdateForm;