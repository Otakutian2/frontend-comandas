# AGENTS.md - Coding standards for this project

These rules document the conventions already established in this codebase. The AI code reviewer (`gga`) uses them to validate staged changes.

## Language & runtime
- TypeScript (`5.0.2`)
- Next.js 13 (pages router, NOT app router)
- React 18
- Node 18

## Framework & libraries
- **UI**: MUI v5 (`@mui/material`, `@mui/icons-material`, `@mui/x-data-grid`, `@mui/x-date-pickers`)
- **State**: Zustand (client state) + SWR (server state)
- **Forms**: Formik + Yup
- **HTTP**: Axios
- **Toasts / dialogs**: SweetAlert2 (`Swal`)
- **Charts**: Chart.js + react-chartjs-2
- **File upload**: react-dropzone
- **Date utilities**: dayjs
- **Excel export**: xlsx-js-style

## File & folder structure
- `src/pages/` — Next.js pages router (file-based routing). Each `.tsx` page exports a default React component and may export `getLayout` for shared chrome.
- `src/features/<Entity>/` — feature modules. Sub-folders per action: `FooAddForm`, `FooUpdateForm`, `FooTable`, etc.
- `src/sections/<Entity>Section/` — section containers that compose features. Pages import sections via `next/dynamic`.
- `src/interfaces/<IEntity>/` — TypeScript types: `IEntityPrincipal` (POST/PUT body), `IEntityGet` (extends with `id`), barrel `index.tsx`.
- `src/schemas/<Entity>/` — Yup validation schemas (one per entity).
- `src/services/<Entity>/` — API service modules. One file per entity exporting CRUD functions. Follow `HttpRequests/index.tsx` patterns (`handleResponse` helper, `getObject`, `createObject`, `updateObject`, `deleteObject`).
- `src/utils/` — shared helpers (`onlyNumber`, `onlyDecimal`, date formatting, etc.).
- `src/store/` — Zustand stores.
- `src/hooks/` — custom React hooks.
- `src/lib/` — app-wide libs (`Messages`, `Routes`, etc.).
- `src/components/` — generic presentational components (e.g., `ImageDropzone`, `DrawerItem`, `ContentCenter`).
- `src/enum/` — enums.
- `src/css/` — global styles.

## Naming conventions
- React components, classes, types, interfaces: **PascalCase** (`EstablishmentUpdateForm`, `IEstablishmentGet`)
- Component props interfaces: prefix with `I` (`IEstablishmentUpdateFormProps`)
- Variables, functions, hooks: **camelCase** (`formik`, `mutate`, `qrFile`)
- Constants (magic strings/keys): **UPPER_SNAKE_CASE** (`PROMO_QR_KEY`)
- File names match the default export (`EstablishmentUpdateForm/index.tsx` → `EstablishmentUpdateForm`)
- Folders for features: PascalCase singular (`Establishment`, `Cash`, `Dish`)
- One component per folder when there's a clear single export (`EstablishmentUpdateForm/index.tsx`)

## Comments & user-facing strings
- **Code comments in Spanish** (matches existing codebase style: `// Se valida que el correo no exista`)
- **UI labels and error messages in Spanish** (`"Nombre del Establecimiento"`, `"Cargando..."`)
- **Identifiers stay in English** (`name`, `phone`, `address`, `promoQrImagePath`)
- **Error messages via SweetAlert2** with Spanish titles and descriptions

## Forms
- Use Formik's `useFormik<IFormValues>(...)` with explicit `initialValues`, `validationSchema`, `onSubmit`.
- Set `validateOnChange: false` when you only want submit-time validation (matches existing forms).
- Use Yup for schema validation. Schemas live in `src/schemas/<Entity>/`.
- For file inputs (not native Formik), keep `File | null` in local `useState` OUTSIDE Formik state — Formik doesn't play nice with File objects.

## SWR
- Cache key format: `"api/<resource>"` or `"api/<resource>/<id>"`.
- Mutate via `const { mutate } = useSWRConfig()` from `useSWRConfig`, NOT from the same `useSWR` call.
- For 404 handling: pass `{ shouldRetryOnError: (err) => err?.response?.status !== 404 }` and treat the error in render as "not found" state.
- Wrap the fetcher: `() => getObject<T>("api/foo")`.

## Next.js image handling
- Use `<Image>` from `next/image` for known static assets.
- For remote images on dev with HTTPS self-signed backends, pass `unoptimized={src.startsWith("http")}` to bypass `/_next/image` (Node rejects self-signed certs at fetch time).
- Add remote hosts to `next.config.js > images.remotePatterns` (not `domains` — `remotePatterns` is the modern format).

## Forbidden practices
- No Co-Authored-By or AI attribution in commits
- No `any` type unless absolutely necessary (and explain why)
- No hardcoded API URLs — use the Axios baseURL configured in `src/services/Axios/`
- No new top-level dependencies without explicit user approval
- Don't mix Spanish UI copy with English variable names in the same artifact unless the project already does so