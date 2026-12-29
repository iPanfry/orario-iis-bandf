import { Text, View, Pressable, ScrollView, Switch, ActivityIndicator, Image, StyleSheet } from "react-native";
import { Colors } from "@/constants/Colors";
import { useState, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { isNotificationConsentApproved, askNotificationConsent, pushExistentDataToServer } from '@/utils/notifications';
import { Picker } from '@expo/ui/community/picker';
import useGetOrario from "@/hooks/useGetOrario";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter, useGlobalSearchParams } from "expo-router";
import Toast from 'react-native-toast-message';

export default function Settings() {  
  const [isNotificationConsentEnabled, setIsNotificationConsentEnabled] = useState<boolean | undefined>(undefined);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [selectedTeacher, setSelectedTeacher] = useState<string>("");
  const [loginStatus, setLoginStatus] = useState<string>("");
  const [isNCAEnable, setIsNCAEnable] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<[boolean, number]>([false, 0]);
  const [mode, setMode] = useState<string>("list");
  const {orario, isLoadingOrario} = useGetOrario();
  const object = loginStatus === "studente" ? orario?.data?.orario?.classe ?? {} : orario?.data?.orario?.docente ?? {};
  const list = loginStatus === "studente" ? Object.keys(object).toReversed() : Object.keys(object);

  const parametri = useGlobalSearchParams<{ 
    mode?: string; 
  }>();
  
  const router = useRouter();

  useEffect(() => {
    const getMode = async (): Promise<void> => {
      try {
        const tempMode: string | null = await AsyncStorage.getItem("@mode");
        if (tempMode === "grid") setMode(tempMode);
      } catch (error) {
        console.log("[getMode] ->", error);
      }
    };

    getMode();
    
    const lookConsent = async () => {
      const stato = await isNotificationConsentApproved();
      setIsNotificationConsentEnabled(stato);
    };

    lookConsent();

    const richiedi = async (): Promise<void> => {
      const response = await fetch('/api/controllo-pwa/set.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          password: "PIZZA-MORTADELLA-IIS-BANDF",
          data: {
            controlloPWA: false
          }
        })
      });
      const data = await response.json();
    }

    //richiedi();

    const getLoginStatus = async (): Promise<void> => {
      const tempLoginStatus: string = await AsyncStorage.getItem("@user_login_status") ?? "";
      setLoginStatus(tempLoginStatus);
    };

    getLoginStatus();

    const getNCAStatus = async (): Promise<void> => {
      try {
        const status = await AsyncStorage.getItem("@is_NCA_enable");
        setIsNCAEnable(status ? (status === "true" ? true : false) : false);
      } catch (error) {
        console.log("[getNCAStatus] ->", error);
      }
    };

    getNCAStatus();
  }, []);

  useEffect(() => {
    const getClass = async (): Promise<void> => {
      const el: string | null = await AsyncStorage.getItem("@selected_class");
      if (el) setSelectedClass(el);
      else {
        if (orario) {
          setSelectedClass(Object.keys(orario?.data?.orario?.classe ?? {}).toReversed()[0]);
          await AsyncStorage.setItem("@selected_class", Object.keys(orario?.data?.orario?.classe ?? {}).toReversed()[0]);
        }
      }
    };
    
    getClass();

    const getTeacher = async (): Promise<void> => {
      const el: string | null = await AsyncStorage.getItem("@selected_teacher");
      if (el) setSelectedTeacher(el);
      else {
        if (orario) {
          setSelectedTeacher(Object.keys(orario?.data?.orario?.docente ?? {})[0]);
          await AsyncStorage.setItem("@selected_teacher", Object.keys(orario?.data?.orario?.docente ?? {})[0]);
        }
      }
    };

    getTeacher();
  }, [isLoadingOrario]);

  const enableNotifications = async () => {
    setIsLoading([true, 0]);
    try {
      const result = await askNotificationConsent(isNCAEnable, loginStatus === "studente" ? selectedClass : undefined, loginStatus === "docente" ? selectedTeacher : undefined);
      if (!result) {
        throw new Error();
      }
      const stato = await isNotificationConsentApproved();
      setIsNotificationConsentEnabled(stato);
    }
    catch (error) {
      Toast.show({
        type: "error",
        text1: "Errore: il tuo dipositivo non supporta le notifiche"
      });
    } finally {
      setIsLoading([false, 0]);
    }
  };

  const setClass = async (el: string) => {
    setIsLoading([true, 2]);
    setSelectedClass(el);
    try {
      await pushExistentDataToServer(isNCAEnable, el, undefined);
      await AsyncStorage.setItem("@selected_class", el);
    } catch (error) {
      console.error("[saveClass] Errore nel salvataggio della classe ->", error);
    } finally {
      setIsLoading([false, 2]);
      window.location.href = `./?mode=${parametri.mode}`;
    }
  };

  const setTeacher = async (el: string) => {
    setIsLoading([true, 3]);
    setSelectedTeacher(el);
    try {
      await pushExistentDataToServer(isNCAEnable, undefined, el);
      await AsyncStorage.setItem("@selected_teacher", el);
    } catch (error) {
      console.error("[saveTeacher] Errore nel salvataggio della classe ->", error);
    } finally {
      setIsLoading([false, 3]);
      window.location.href = `./?mode=${parametri.mode}`;
    }
  };

  const logout = async (): Promise<void> => {
    setIsLoading([true, 5]);
    await AsyncStorage.removeItem("@user_login_status");
    setIsLoading([false, 5]);
    router.replace(`/(auth)?mode=${parametri.mode}`);
  };

  const enableNCA = async (): Promise<void> => {
    try {
      setIsLoading([true, 1]);
      if (!isNCAEnable) {
        await AsyncStorage.setItem("@is_NCA_enable", "true");
        setIsNCAEnable(true);
        await pushExistentDataToServer(true, loginStatus === "studente" ? selectedClass : undefined, loginStatus === "docente" ? selectedTeacher : undefined);
      } else {
        await AsyncStorage.setItem("@is_NCA_enable", "false");
        setIsNCAEnable(false);
        await pushExistentDataToServer(false, loginStatus === "studente" ? selectedClass : undefined, loginStatus === "docente" ? selectedTeacher : undefined);
      }
    } catch (error) {
      console.error("[enableNCA] ->", error);
    } finally {
      setIsLoading([false, 1]);
    }
  };

  const updateMode = async (m: string) => {
    try {
      setIsLoading([true, 6]);
      await AsyncStorage.setItem("@mode", m);
      setMode(m);
    } catch (error) {
      console.log("[setMode] ->", error);
    } finally {
      setTimeout(() => {
        setIsLoading([false, 6]);
        window.location.href = `./?mode=${parametri.mode}`;
      }, 100);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView} contentContainerStyle={styles.contentContainerStyle}>
        <View style={{width: "80%"}}><Text style={{color: "grey", textAlign: "justify"}}>Abilitando le notifiche, acconsenti al salvataggio sul server dell'identificativo tecnico del dispositivo (token di sottoscrizione) e della tua preferenza selezionata (classe per gli studenti, nominativo per i docenti), al solo scopo di recapitarti gli avvisi pertinenti sulle variazioni del tuo orario scolastico. I dati non vengono ceduti a terzi né utilizzati a fini di profilazione o tracciamento. Puoi revocare il consenso e disattivare le notifiche in qualsiasi momento dalle impostazioni dell'app o del dispositivo.</Text></View>
        {
          !isNotificationConsentEnabled ? (
            <View style={styles.setting}>
              <View style={styles.half}>
                <Text style={styles.settingText}>Abilita notifiche</Text>
              </View>
              <View style={styles.half}>
                {(isLoading[0] && isLoading[1] === 0) ? <ActivityIndicator size="large" color="black" /> : <Pressable style={styles.notificationButton} onPress={enableNotifications}>
                  <Text style={{fontWeight: "bold", textAlign: "center", fontSize: 17}}>Clicca per abilitarle</Text>
                </Pressable>}
              </View>
            </View>
          ) : (
            <View style={[styles.setting, {height: 120}]}>
              <View style={styles.half}><Text style={styles.settingText}>Notifiche abilitate</Text></View>
              <View style={styles.half}><Text style={styles.hintText}>Per modificare il consenso vai nelle impostazioni del dispositivo o del browser</Text></View>
            </View>
          )
        }
        {isNotificationConsentEnabled && <View style={styles.setting}>
          <View style={styles.half}><Text style={styles.settingText}>Abilita modalità NCA*</Text></View>
          <View style={styles.half}>{(isLoading[0] && isLoading[1] === 1) ? <ActivityIndicator size="large" color="black" /> : <Switch onValueChange={enableNCA} value={isNCAEnable} />}</View>
        </View>}
        {isNotificationConsentEnabled && <View style={{width: "80%"}}><Text style={{color: "grey", textAlign: "justify"}}>*NCA (Notifica Comune Automatica): la modalità NCA permette di ricevere una notifica alle ore 07:45 nei giorni scolastici riguardante materia e aula della prima ora di quel giorno specifico. Per utilizzarla è necessario inserire una classe o un docente nel selettore in basso (in base alla propria condizione, studente o docente).</Text></View>}
        <View style={styles.setting}>
          <View style={styles.half}><Text style={styles.settingText}>Imposta la modalità preferita</Text></View>
          <View style={styles.half}>
            {(isLoading[0] && isLoading[1] === 6) ? <ActivityIndicator size="large" color="black" /> : <View style={styles.changer}>
              <Pressable onPress={mode === "grid" ? () => updateMode("list") : null} style={StyleSheet.flatten([styles.schedaChanger, {borderTopLeftRadius: 15, borderBottomLeftRadius: 15, borderRightWidth: 1}, mode === "list" && {backgroundColor: "rgba(255, 255, 255, 0.8)"}])}><Image source={require("@/assets/images/list.png")} style={styles.img} /></Pressable>
              <Pressable onPress={mode === "list" ? () => updateMode("grid") : null} style={StyleSheet.flatten([styles.schedaChanger, {borderLeftWidth: 1, borderTopRightRadius: 15, borderBottomRightRadius: 15}, mode === "grid" && {backgroundColor: "rgba(255, 255, 255, 0.8)"}])}><Image source={require("@/assets/images/grid.png")} style={styles.img} /></Pressable>
            </View>}
          </View>
        </View>
        {loginStatus === "studente" && <View style={styles.setting}>
          <View style={styles.half}><Text style={styles.settingText}>Scegli la tua classe</Text></View>
          <View style={styles.half}>
            {(isLoading[0] && isLoading[1] === 2) ? <ActivityIndicator size="large" color="black" /> : <Picker style={styles.picker} selectedValue={selectedClass} onValueChange={setClass}>
              {list.map((element) => (
                <Picker.Item key={element} label={element} value={element} />
              ))}
            </Picker>}
          </View>
        </View>}
        {loginStatus === "docente" && <View style={styles.setting}>
          <View style={styles.half}><Text style={styles.settingText}>Chi sei</Text></View>
          <View style={styles.half}>
            {(isLoading[0] && isLoading[1] === 3) ? <ActivityIndicator size="large" color="black" /> : <Picker style={styles.picker} selectedValue={selectedTeacher} onValueChange={setTeacher}>
              {list.map((element) => (
                <Picker.Item key={element} label={element} value={element} />
              ))}
            </Picker>}
          </View>
        </View>}
        <View style={styles.setting}>
          {(isLoading[0] && isLoading[1] === 5) ? <ActivityIndicator size="large" color="black" /> : <Pressable style={styles.logoutButton} onPress={logout}><Text style={[styles.settingText, {color: "white"}]}>Logout</Text></Pressable>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background
  },
  setting: {
    borderWidth: 2,
    borderColor: "#f58a42",
    borderRadius: 15,
    width: "90%",
    minHeight: 80,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    padding: 15
  },
  settingText: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center"
  },
  notificationButton: {
    backgroundColor: "lightblue",
    width: 150,
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  picker: {
    width: "100%",
    height: 50,
    borderRadius: 15,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "bold",
    backgroundColor: "#272727",
    color: "white",
    cursor: "pointer"
  },
  hintText: {
    color: "grey",
    textAlign: "center"
  },
  scrollView: {
    width: "100%",
    flex: 1,
    marginTop: 70
  },
  contentContainerStyle: {
    marginTop: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 20
  },
  half: {
    flex: 1,
    alignItems: "center"
  },
  logoutButton: {
    backgroundColor: "red",
    width: 150,
    height: 50,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center"
  },
  changer: {
    flex: 1,
    flexDirection: "row",
    width: 90,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: 15
  },
  schedaChanger: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 41
  },
  img: {
    width: 25,
    height: 25
  }
});