# Guía de configuración rápida: Firebase + AI Logic + Hosting (5 minutos)

Sigue esta secuencia paso a paso si deseas activar **Gemini 2.5 Flash en vivo**, persistencia remota en **Cloud Firestore** y despliegue público en **Firebase Hosting**.

> **Nota:** OBRA ZERO funciona de forma inmediata sin variables de entorno gracias a su motor determinista local (`PDF.js`, parser OOXML `.xlsx`, motor normativo MVCS/RNE y RAG grounded). Configurar Firebase habilita adicionalmente la extracción asistida por Gemini, síntesis RAG aumentada y análisis visual en vivo para **Obra Shield**.

---

## Paso 1: Crear proyecto en Firebase Console
1. Abre [https://console.firebase.google.com/](https://console.firebase.google.com/) y crea un proyecto (por ejemplo, `obra-zero-2026`).
2. Registra una **App Web (`</>`)** y copia las 6 credenciales (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
3. Copia `.env.example` a `.env` en la raíz del proyecto y completa esos valores:
   ```bash
   cp .env.example .env
   ```

## Paso 2: Habilitar Authentication (acceso directo sin fricción)
1. En Firebase Console → **Build → Authentication → Sign-in method**.
2. Habilita el proveedor **Anónimo (Anonymous)**.
   - Esto permite que cualquier evaluador o usuario entre directamente a la aplicación sin formulario de registro, manteniendo un `ownerUid` aislado en Firestore.

## Paso 3: Habilitar Cloud Firestore y reglas RBAC
1. En Firebase Console → **Build → Firestore Database → Create database** (modo Producción, región recomendada `southamerica-east1` o `us-central1`).
2. Despliega las reglas de seguridad e índices incluidos en `firestore.rules` y `firestore.indexes.json` (aislamiento por `ownerUid` / `organizationId` y roles RBAC):
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add
   npx firebase-tools deploy --only firestore:rules,firestore:indexes
   ```

## Paso 4: Activar Firebase AI Logic (Gemini 2.5 Flash)
1. En Firebase Console → **AI → Firebase AI Logic → Get started**.
2. Elige el proveedor **Gemini Developer API** (compatible con el plan gratuito **Spark** sujeto a cuotas RPM/RPD, o Blaze pay-as-you-go).
3. Verifica que `VITE_GEMINI_MODEL=gemini-2.5-flash` esté definido en `.env`.
4. **Ventaja de seguridad:** Firebase AI Logic evita exponer claves privadas de Gemini en el navegador o en el repositorio de GitHub.

## Paso 5: App Check (opcional recomendado)
1. En Firebase Console → **Build → App Check**, registra tu app web con **reCAPTCHA v3**.
2. Coloca la Site Key en `VITE_FIREBASE_APPCHECK_SITE_KEY` dentro de `.env`.
3. Verifica el sitio en una ventana incógnito antes de activar Enforcement estricto.

## Paso 6: Verificar y desplegar en Firebase Hosting
```bash
npm run typecheck
npm test
npm run build
npx firebase-tools deploy --only hosting
```

Comprueba el enlace público (`https://<tu-proyecto>.web.app`) en escritorio y móvil verificando:
- Acceso directo desde la portada a **Auditoría Zero** (sin muro de login).
- Botón **«Cargar caso real: Ate Vitarte (PDF)»** y ejecución de la auditoría (`S/ 4,030.23` de sobrecosto detectado y evaluación normativa MVCS/RNE).
- Panel **Consultor Técnico RAG** con fuentes oficiales `gob.pe` / `SPIJ` y prueba anti-inyección.
- Módulo **Obra Shield** con casos visuales y riesgos documentales.
