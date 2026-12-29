//import { TempJson } from "@/constants/TempJson";

import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useGlobalSearchParams } from "expo-router";
import { Colors } from "@/constants/Colors";
import { JsonFinale } from "@/types/jsonFinale";
import { isNotificationConsentApproved, pushExistentDataToServer } from "@/utils/notifications";
import { useNetInfo } from '@react-native-community/netinfo';
import Toast from 'react-native-toast-message';

const Index = () => {
  const [isLoading, setIsLoading]  = useState<boolean>(true);
  const [isJsonMustBeDownloaded, setIsJsonMustBeDownloaded] = useState<boolean>(false);
  const router = useRouter();

  const parametri = useGlobalSearchParams<{ 
    mode?: string; 
  }>();

  const { isInternetReachable } = useNetInfo();

  useEffect(() => {
    const checkLoginStatus = async (): Promise<void> => {
      //await AsyncStorage.removeItem("@user_login_status");
      const loginStatus: string | null = await AsyncStorage.getItem("@user_login_status");
      if (!(loginStatus === "studente" || loginStatus === "docente")) {
        //accesso non effettuato
        router.replace(`/(auth)?mode=${parametri.mode}`);
      } else {
        //accesso già effettuato come studente o come docente
        router.replace(`/(tabs)?mode=${parametri.mode}`);
      }
    };
    
    if (isInternetReachable) {
      const setSettingsOnline = async () => {
        try {
          const consent = await isNotificationConsentApproved();
          if (consent) {
            const selectedTeacher = await AsyncStorage.getItem("@selected_teacher");
            const selectedClass = await AsyncStorage.getItem("@selected_class");
            const loginStatus = await AsyncStorage.getItem("@user_login_status");
            const nca = await AsyncStorage.getItem("@is_NCA_enable") ?? false;
            if (loginStatus === "docente") {
              await pushExistentDataToServer(nca === "true", undefined, selectedTeacher!);
            } else if (loginStatus === "studente") {
              await pushExistentDataToServer(nca === "true", selectedClass!, undefined);
            }
          }
        } catch (error: any) {
          console.error("[setSettingsOnline]", error.message);
        }
      };

      const getJSON = async (): Promise<string> => {
        try {
          const tempRes = await fetch("/api/orari/get.php");
          if (!tempRes.ok) throw new Error(`[HTTP] Response error: ${tempRes.status} ${tempRes.statusText}`);
          const response = await tempRes.json();
          const jsonOrario: JsonFinale = response;
          return JSON.stringify(jsonOrario).replaceAll("*", "");
        } catch (error) {
          console.error("[getJSON] ->", error);
          throw error;
        }
      };

      const saveJSON = async (): Promise<void> => {
        try {
          const jsonOrario = await getJSON();
          //const jsonOrario = JSON.stringify(TempJson);
          await AsyncStorage.setItem("@json_orario", jsonOrario);
          Toast.show({
            type: "success",
            text1: "Orario riscaricato correttamente"
          });
        } catch (error) {
          console.error("[saveJSON] ->", error);
          Toast.show({
            type: "error",
            text1: "Errore 1200: Orario non scaricato correttamente"
          });
        }
      }

      const getOrarioSalvato = async (): Promise<void> => {
        setSettingsOnline();
        setIsLoading(true);
        try {
          const orarioSalvato = await AsyncStorage.getItem("@json_orario");

          if (!orarioSalvato) {
            await saveJSON();
            await checkLoginStatus();
            setIsLoading(false);
            return;
          }

          const jsonOrario = JSON.parse(orarioSalvato);
          const [g, m, a] = jsonOrario?.data?.settimana.split("-")[0].split("/").map(Number);
          const startDate = new Date(a, m - 1, g);
          startDate.setDate(startDate.getDate() - 2);
          const start = startDate.getTime();
          const endDate = new Date(start);
          endDate.setDate(endDate.getDate() + 7);
          const end = endDate.getTime();
          const now = Date.now();

          const isValido = now >= start && now < end;

          const vSaved = jsonOrario?.v;
          const tempRes = await fetch("/api/orari/getVersion.php");
          if (!tempRes.ok) throw new Error(`[HTTP] Response error: ${tempRes.status} ${tempRes.statusText}`);
          const response = await tempRes.json();
          const vOnline = response.v;

          if (!isValido || vOnline !== vSaved) await saveJSON();
        } catch (error: any) {
          console.error("[getOrarioSalvato]", error.message);
        }
        await checkLoginStatus();
        setIsLoading(false);
      };

      getOrarioSalvato();
    } else if (isInternetReachable === false) {
      const getOrarioSalvato = async (): Promise<void> => {
        setIsLoading(true);
        try {
          const orarioSalvato = await AsyncStorage.getItem("@json_orario");

          if (!orarioSalvato) {
            setIsJsonMustBeDownloaded(true);
            setIsLoading(false);
            return;
          }

          const jsonOrario = JSON.parse(orarioSalvato);
          const [g, m, a] = jsonOrario?.data?.settimana.split("-")[0].split("/").map(Number);
          const startDate = new Date(a, m - 1, g);
          startDate.setDate(startDate.getDate() - 2);
          const start = startDate.getTime();
          const endDate = new Date(start);
          endDate.setDate(endDate.getDate() + 7);
          const end = endDate.getTime();
          const now = Date.now();

          const isValido = now >= start && now < end;

          if (!isValido) setIsJsonMustBeDownloaded(true);
          else await checkLoginStatus();
        } catch (error: any) {
          console.error("[getOrarioSalvato]", error.message);
        }
        setIsLoading(false);
      };

      getOrarioSalvato();
    }
  }, [isInternetReachable]);

  if (isLoading) return (
    <View style={{ flex: 1, alignItems : "center", justifyContent: "center", backgroundColor: Colors.background }}>
      <ActivityIndicator size="large" color="black" />
    </View>
  );
  else if (isJsonMustBeDownloaded) return (
    <View style={{ flex: 1, alignItems : "center", justifyContent: "center", backgroundColor: Colors.background }}>
      <Text style={{fontWeight: "bold", fontSize: 30, textAlign: "center", width: "90%"}}>Se sei qui sei offline e hai scaricato l'orario precedente: per utilizzare l'app devi tornare online, altrimenti useresti un vecchio orario!</Text>
    </View>
  );
};

export default Index;