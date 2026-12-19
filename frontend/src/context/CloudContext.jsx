import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { loadCloudConfig, saveCloudConfig, clearCloudConfig } from '../lib/cloudConfig';
import { resetDemoData } from '../lib/demoStore';

const CloudContext = createContext(null);

export function CloudProvider({ children }) {
  const [config, setConfig] = useState(loadCloudConfig);
  const [wizardOpen, setWizardOpen] = useState(() => !loadCloudConfig());

  // If the live backend suddenly stops answering, bring the wizard back.
  useEffect(() => {
    const onUnreachable = () => setWizardOpen(true);
    window.addEventListener('amity:api-unreachable', onUnreachable);
    return () => window.removeEventListener('amity:api-unreachable', onUnreachable);
  }, []);

  const save = useCallback((cfg) => {
    saveCloudConfig(cfg);
    setConfig(cfg);
    setWizardOpen(false);
  }, []);

  const openWizard = useCallback(() => setWizardOpen(true), []);

  const closeWizard = useCallback(() => {
    // The wizard can only be dismissed once a mode has been chosen.
    if (loadCloudConfig()) setWizardOpen(false);
  }, []);

  const reset = useCallback(() => {
    clearCloudConfig();
    setConfig(null);
    setWizardOpen(true);
  }, []);

  return (
    <CloudContext.Provider
      value={{ config, wizardOpen, openWizard, closeWizard, save, reset, resetDemoData }}
    >
      {children}
    </CloudContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCloud() {
  return useContext(CloudContext);
}
