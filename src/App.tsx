import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FieldAppProvider, useFieldApp } from './context/FieldAppContext';
import { LoginScreen } from './screens/LoginScreen';
import { HomeScreen } from './screens/HomeScreen';
import { TaskDetailScreen, TasksListScreen } from './screens/TasksScreen';
import { MapScreen } from './screens/MapScreen';
import { AssetVerificationScreen } from './screens/AssetVerificationScreen';
import { CaptureAssetScreen } from './screens/CaptureAssetScreen';
import { SurveyScreen } from './screens/SurveyScreen';
import { AsBuiltScreen } from './screens/AsBuiltScreen';
import { EvidenceCaptureScreen } from './screens/EvidenceCaptureScreen';
import { SyncCentreScreen } from './screens/SyncCentreScreen';
import { MoreScreen } from './screens/MoreScreen';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, session } = useFieldApp();
  if (!ready) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#161C30] text-white">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#009CA6] border-t-transparent" />
          <p className="mt-3 text-sm font-semibold">Loading AWASR Field GIS...</p>
        </div>
      </div>
    );
  }
  if (!session?.authenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  const { session, ready } = useFieldApp();

  if (!ready) return null;

  return (
    <Routes>
      <Route path="/login" element={<LoginScreen />} />
      <Route
        path="/home"
        element={
          <ProtectedRoute>
            <HomeScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks"
        element={
          <ProtectedRoute>
            <TasksListScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tasks/:workOrderId"
        element={
          <ProtectedRoute>
            <TaskDetailScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/map"
        element={
          <ProtectedRoute>
            <MapScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assets/:id"
        element={
          <ProtectedRoute>
            <AssetVerificationScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/capture/asset"
        element={
          <ProtectedRoute>
            <CaptureAssetScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys/:id"
        element={
          <ProtectedRoute>
            <SurveyScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/capture/as-built"
        element={
          <ProtectedRoute>
            <AsBuiltScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/capture/evidence"
        element={
          <ProtectedRoute>
            <EvidenceCaptureScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sync"
        element={
          <ProtectedRoute>
            <SyncCentreScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/more"
        element={
          <ProtectedRoute>
            <MoreScreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="*"
        element={<Navigate to={session?.authenticated ? '/home' : '/login'} replace />}
      />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <FieldAppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </FieldAppProvider>
  );
};

export default App;
