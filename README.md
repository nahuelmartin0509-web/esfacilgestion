# EsFácil Gestión · Panel Operativo, Ventas y Finanzas (`esfacil.online`)

Aplicación web interna construida en **React (Vite) + Tailwind CSS + Lucide React + Recharts** conectada a **Firebase Authentication y Cloud Firestore** (100% compatible con plan gratuito **Spark**, sin Firebase Storage).

## 1. Configurar variables de entorno (`.env.local`)

El archivo `.env.local` (ignorado en `.gitignore`) ya fue creado en la raíz del proyecto. Reemplazá los valores `...` con las credenciales de tu proyecto Firebase:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## 2. Habilitar usuario Administrador en Firestore

1. En **Firebase Console → Authentication**, activá el proveedor **Correo electrónico y contraseña** y creá tu usuario administrador.
2. Copiá el **UID** del usuario y en **Firestore Database** creá el documento:
   - Colección: `users`
   - ID del documento: `<UID del usuario>`
   - Campos:
     - `role`: `"admin"` (string)
     - `name`: `"Dirección EsFácil"` (opcional)
3. Reglas recomendadas en **Firestore → Reglas**:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    match /users/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if false;
    }

    match /{collection}/{docId} {
      allow read, write: if isAdmin() &&
        collection in ['clients', 'tasks', 'projects', 'sales', 'leads', 'ideas', 'sellers'];
    }
  }
}
```

## 3. Ejecutar localmente

```bash
npm install
npm run dev
```

Abrir en el navegador: `http://localhost:5173`

## Arquitectura sin Firebase Storage (100% Spark)

- **Contratos (Ventas y Finanzas):** Se guarda el enlace externo (Google Drive, Dropbox, PDF) y un nombre/etiqueta opcional, con botón para abrir en nueva pestaña.
- **Logos de negocios (Seguimiento de Cierres):** Al subir una imagen desde la PC o celular, se redimensiona y comprime en el navegador con Canvas (máx. 200×200px, WebP/JPEG calidad 0.7) y se guarda en Base64 dentro de Firestore (`logoDataUrl`), más un campo opcional de URL directa (`logoUrl`).
