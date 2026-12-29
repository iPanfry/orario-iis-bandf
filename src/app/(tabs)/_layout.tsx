import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useState, useEffect } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useGlobalSearchParams } from "expo-router";

export default function Layout() {
  const router = useRouter();

  const parametri = useGlobalSearchParams<{ 
    mode?: string; 
  }>();
  
  const [login, setLogin] = useState<string | undefined | null>(undefined);
  useEffect(() => {
    const getLogin = async (): Promise<void> => {
      try {
        const loginStatus: string | null = await AsyncStorage.getItem("@user_login_status");
        setLogin(loginStatus);
        if (loginStatus === "docente") {
          router.navigate(`/(tabs)/docenti?mode=${parametri.mode}`);
        }
      } catch (error) {
        console.error("[getLogin] ->", error);
      }
    };
    getLogin();
  }, []);
  
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Classi</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="docenti" hidden={login === "studente"}>
        <NativeTabs.Trigger.Label>Docente</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="aule" hidden={login === "studente"}>
        <NativeTabs.Trigger.Label>Aule</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Impostazioni</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}