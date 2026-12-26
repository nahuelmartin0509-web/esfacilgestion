import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { LoginScreen } from './components/auth/LoginScreen';
import { AccessDeniedScreen } from './components/auth/AccessDeniedScreen';
import { AppLayout } from './components/layout/AppLayout';
import { BrandLogo } from './components/ui/BrandLogo';
import { HoyModule } from './modules/HoyModule';
import { ProyectosModule } from './modules/ProyectosModule';
import { FinanzasModule } from './modules/FinanzasModule';
import { CalendarioModule } from './modules/CalendarioModule';
import { SeguimientoModule } from './modules/SeguimientoModule';
import { IdeasModule } from './modules/IdeasModule';
import { VendedoresModule } from './modules/VendedoresModule';

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4">
      <div className="flex flex-col items-center rounded-3xl border border-[#E2E8F0] bg-white px-10 py-9 text-center shadow-soft">
        <BrandLogo size="lg" showWordmark={false} />
        <div className="mt-5 flex items-center gap-2.5 text-sm font-bold text-[#0F172A]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          Verificando sesión y permisos...
        </div>
        <p className="mt-1 text-xs text-[#64748B]">Conectando con Firebase Authentication y Firestore</p>
      </div>
    </div>
  );
}

function AuthenticatedApp() {
  const { status } = useAuth();
  const [activeModule, setActiveModule] = useState('hoy');

  if (status === 'loading') {
    return <AuthLoadingScreen />;
  }

  if (status === 'unauthenticated') {
    return <LoginScreen />;
  }

  if (status === 'unauthorized') {
    return <AccessDeniedScreen />;
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'hoy':
        return <HoyModule />;
      case 'proyectos':
        return <ProyectosModule />;
      case 'finanzas':
        return <FinanzasModule />;
      case 'calendario':
        return <CalendarioModule />;
      case 'seguimiento':
        return <SeguimientoModule />;
      case 'ideas':
        return <IdeasModule />;
      case 'vendedores':
        return <VendedoresModule />;
      default:
        return <HoyModule />;
    }
  };

  return (
    <AppLayout activeModule={activeModule} onSelectModule={setActiveModule}>
      {renderModule()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <AuthenticatedApp />
      </AppDataProvider>
    </AuthProvider>
  );
}
