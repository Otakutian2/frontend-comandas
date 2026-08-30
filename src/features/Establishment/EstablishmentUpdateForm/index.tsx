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
  uploadLogo,
} from "@/utils";
import { showErrorMessage, showSuccessToastMessage } from "@/lib/Messages";
import ImageDropzone from "@/components/ImageDropzone";
import { AxiosError } from "axios";
import { useEffect, useState } from "react";

const PROMO_QR_KEY = "promo_qr_image_path";
const PROMO_LOGO_KEY = "establishment_logo_path";
const PROMO_MESSAGE_KEY = "promo_qr_message";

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

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [userWantsToRemoveLogo, setUserWantsToRemoveLogo] = useState(false);

  const logoParameterCacheKey = `api/parameter/${PROMO_LOGO_KEY}?establishmentId=${establishment.id}`;

  const {
    data: logoParam,
    error: logoError,
    isLoading: isLoadingLogo,
  } = useSWR<IParameterGet, AxiosError>(
    logoParameterCacheKey,
    () => getByKey(PROMO_LOGO_KEY, establishment.id),
    {
      shouldRetryOnError: (err) => err?.response?.status !== 404,
    }
  );

  const isLogoNotFound = logoError?.response?.status === 404;
  const currentLogoPath =
    !isLogoNotFound && logoParam && logoParam.isActive ? logoParam.value : "";

  const previewLogoUrl = userWantsToRemoveLogo ? "" : buildBackendImageUrl(currentLogoPath);
  const isLogoCurrentlySet = Boolean(currentLogoPath) && !userWantsToRemoveLogo;

  const messageParameterCacheKey = `api/parameter/${PROMO_MESSAGE_KEY}?establishmentId=${establishment.id}`;

  const {
    data: messageParam,
    error: messageError,
  } = useSWR<IParameterGet, AxiosError>(
    messageParameterCacheKey,
    () => getByKey(PROMO_MESSAGE_KEY, establishment.id),
    {
      shouldRetryOnError: (err) => err?.response?.status !== 404,
    }
  );

  const isMessageNotFound = messageError?.response?.status === 404;
  const currentMessageText =
    !isMessageNotFound && messageParam && messageParam.isActive ? messageParam.value : "";

  const formik = useFormik<IEstablishmentPrincipal>({
    initialValues: {
      name: establishment.name,
      address: establishment.address,
      phone: establishment.phone,
      ruc: establishment.ruc,
      promoMessage: "",
    },
    validationSchema: establishmentSchema,
    onSubmit: async (establishmentUpdateValues) => {
      try {
        let qrPath = currentQrPath;
        let logoPath = currentLogoPath;
        let trimmedMessage = (formik.values.promoMessage ?? "").trim();
        const previousMessage = (currentMessageText ?? "").trim();

        if (qrFile) {
          qrPath = await uploadQr(qrFile, establishment.id);
        } else if (userWantsToRemoveQr) {
          qrPath = "";
        }

        if (logoFile) {
          logoPath = await uploadLogo(logoFile, establishment.id);
        } else if (userWantsToRemoveLogo) {
          logoPath = "";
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

        if (logoPath !== currentLogoPath) {
          if (logoPath === "") {
            await deactivate(PROMO_LOGO_KEY, establishment.id);
          } else {
            await upsert({
              establishmentId: establishment.id,
              key: PROMO_LOGO_KEY,
              value: logoPath,
              isActive: true,
            });
          }
        }

        if (trimmedMessage !== previousMessage) {
          if (trimmedMessage === "") {
            await deactivate(PROMO_MESSAGE_KEY, establishment.id);
          } else {
            await upsert({
              establishmentId: establishment.id,
              key: PROMO_MESSAGE_KEY,
              value: trimmedMessage,
              isActive: true,
            });
          }
        }

        mutate("api/establishment/first");
        mutate(parameterCacheKey);

        setQrFile(null);
        setUserWantsToRemoveQr(false);

        mutate(logoParameterCacheKey);
        mutate(messageParameterCacheKey);
        setLogoFile(null);
        setUserWantsToRemoveLogo(false);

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

  useEffect(() => {
    if (!isMessageNotFound && messageParam?.isActive && messageParam.value) {
      formik.setFieldValue("promoMessage", messageParam.value, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMessageText]);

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
                Logo del Establecimiento (opcional)
              </Typography>
            </Divider>
          </Grid>

          <Grid item xs={12} sx={{ textAlign: "center" }}>
            {isLoadingLogo ? (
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
                key={previewLogoUrl || "empty"}
                imageUrl={previewLogoUrl}
                size={120}
                isSubmitting={formik.isSubmitting}
                onDrop={(file) => {
                  setLogoFile(file);
                  setUserWantsToRemoveLogo(false);
                }}
              />
            )}

            {isLogoCurrentlySet && (
              <Box sx={{ marginTop: 1 }}>
                <Button
                  size="small"
                  color="error"
                  variant="text"
                  disabled={formik.isSubmitting}
                  onClick={() => {
                    setLogoFile(null);
                    setUserWantsToRemoveLogo(true);
                  }}
                >
                  Quitar Logo
                </Button>
              </Box>
            )}

            {userWantsToRemoveLogo && (
              <Typography
                variant="caption"
                color="error"
                sx={{ display: "block", marginTop: 1 }}
              >
                El logo actual se eliminará al guardar los cambios.
              </Typography>
            )}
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

          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Mensaje promocional (opcional)"
              placeholder='Ej: "LLÉVATE UNA BURGER GRATIS — PARTICIPA DE LA ENCUESTA"'
              helperText={
                (formik.touched.promoMessage && formik.errors.promoMessage) ||
                "Máx. 500 caracteres. Si lo dejas vacío no se mostrará junto al QR."
              }
              error={Boolean(formik.touched.promoMessage && formik.errors.promoMessage)}
              disabled={formik.isSubmitting}
              {...formik.getFieldProps("promoMessage")}
              inputProps={{ maxLength: 500 }}
            />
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