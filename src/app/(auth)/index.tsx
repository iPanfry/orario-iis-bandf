import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import Toast from 'react-native-toast-message';
import { useState, useEffect } from "react";
import { useRouter, useGlobalSearchParams } from "expo-router";
import { Colors } from "@/constants/Colors";
import useGetOrario from "@/hooks/useGetOrario";
import AsyncStorage from '@react-native-async-storage/async-storage';

const Login = () => {
  const router = useRouter();
  const {orario, isLoadingOrario} = useGetOrario();
  const [passwordInserita, setPasswordInserita] = useState<string>("");
  const [pwds, setPwds] = useState<string[]>([]);

  const parametri = useGlobalSearchParams<{ 
    mode?: string; 
  }>();

  useEffect(() => {
    setPwds([orario?.data?.passwordStudente ?? "", orario?.data?.passwordDocente ?? ""]);
  }, [isLoadingOrario]);

  const setLoginStatus = async (): Promise<void> => {
    if (passwordInserita === "67") {
      window.location.href = "/aregabuongiorno";
      return;
    }
    if (pwds.includes(passwordInserita.toUpperCase())) {
      try {
        await AsyncStorage.setItem("@user_login_status", passwordInserita.toUpperCase() === pwds[0] ? "studente" : "docente");
        Toast.show({
          type: "success",
          text1: "Accesso eseguito con successo"
        });
        setTimeout(() => {
          router.navigate(`/(tabs)?mode=${parametri.mode}`);
        }, 1500);
      } catch (e) {
        console.error("Errore nel salvataggio dello stato del login ->", e);
      }
    } else {
      Toast.show({
        type: "error",
        text1: "Errore: la password non è corretta"
      });
    }
  };

  return (
    <View style={styles.mainView}>
      <Text style={styles.testoInserimentoPassword}>Inserisci il codice ricevuto dall'istituto</Text>
      <TextInput placeholder="Inserisci il codice..." onChangeText={setPasswordInserita} style={styles.inserimentoPassword} />
      <Pressable onPress={setLoginStatus} style={styles.pulsanteInserimentoPassword}><Text style={styles.testoPulsanteInserimentoPassword}>ENTRA</Text></Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  mainView: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 25,
    backgroundColor: Colors.background
  },
  inserimentoPassword: {
    borderWidth: 1,
    fontSize: 22,
    textAlign: "center",
    padding: 10,
    borderRadius: 15,
    textTransform: "uppercase"
  },
  testoInserimentoPassword: {
    fontWeight: "bold",
    fontSize: 20,
    textAlign: "center",
  },
  testoPulsanteInserimentoPassword: {
    fontWeight: "bold",
    fontSize: 18,
    color: "white",
  },
  pulsanteInserimentoPassword: {
    borderRadius: 15,
    backgroundColor: "black",
    width: 90,
    height: 50,
    alignItems: "center",
    justifyContent: "center"
  }
});

export default Login;