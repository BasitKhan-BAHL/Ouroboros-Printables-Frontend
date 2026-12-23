import { createContext, useContext, useState, useEffect } from "react";
import { getSettings } from "../catalog";

const SettingsContext = createContext();

const DEFAULTS = {
  currency: "€",
  delivery_methods: { email: true, directDownload: true },
};

/** `initial`: the settings that came with the page, if any. */
export function SettingsProvider({ initial, children }) {
  const [settings, setSettings] = useState(initial || DEFAULTS);
  const [loading, setLoading] = useState(!initial);

  const fetchSettings = async () => {
    try {
      const data = await getSettings();
      if (data && data.currency) {
        setSettings(data);
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateLocalSettings = (newSettings) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  return (
    <SettingsContext.Provider 
      value={{ 
        settings, 
        currency: settings.currency || "€", 
        deliveryMethods: settings.delivery_methods || { email: true, directDownload: true },
        loading, 
        refreshSettings: fetchSettings,
        updateLocalSettings
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
