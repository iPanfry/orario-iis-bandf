import "./global.css";
import { Stack } from "expo-router";
import { View, Text, Pressable, Modal, Image, StyleSheet, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import usePWA from "@/hooks/usePWA";
import getWebOs from "@/utils/getWebOs";
import Toast from 'react-native-toast-message';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

NetInfo.configure({
  reachabilityUrl: 'https://iisbandf.altervista.org/api/check-connection/ping.php',
  reachabilityTest: async (response) => response.status === 204 || response.status === 200,
  reachabilityRequestTimeout: 3000,
});

const RootLayout = () => {
  const [controlloPWA, setControlloPWA] = useState<boolean>(false);
  const [installProgress, setInstallProgress] = useState<number>(10);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [popUpNca, setPopUpNca] = useState<boolean>(false);
  const os = getWebOs();

  const { isOpened, isInstalledOnAndroid, triggerInstall, androidHasAccepted } = usePWA();

  //console in-browser per web-app (eruda)
  // if (typeof window !== "undefined") {
  //   const script = document.createElement("script");
  //   script.src = "https://cdn.jsdelivr.net/npm/eruda";
  //   script.onload = () => {
  //     // @ts-ignore
  //     if (window.eruda) window.eruda.init();
  //   };
  //   document.body.appendChild(script);
  // }
  
  useEffect(() => {
    const checkPopUpNca = async () => {
      const tempPopUp = await AsyncStorage.getItem("@tempPopUp");
      if (tempPopUp === null || tempPopUp === "true") {
        setPopUpNca(true);
      }
    };
    checkPopUpNca();

    if (isOpened) {
      setControlloPWA(false);
      return;
    }

    let cancelled = false;
    
    const checkControlloPWA = async (): Promise<void> => {
      const response = await fetch("/api/controllo-pwa/check.php");
      const parsedResponse = await response.json();
      if (!cancelled) setControlloPWA(parsedResponse.data.controlloPWA && (os === "ios" || os === "android"));
    };

    checkControlloPWA();

    return () => {
      cancelled = true
    };
  }, [isOpened]);

  const installPWA = async () => {
    setIsLoading(true);
    await triggerInstall();
  };

  useEffect(() => {
    if (os !== "android") return;
    
    if (isInstalledOnAndroid) {
      setInstallProgress(350);
      return;
    }

    if (androidHasAccepted !== "accepted") {
      setIsLoading(false);
      return;
    }

    let intervallo2: ReturnType<typeof setInterval>;
    let timeout2: ReturnType<typeof setTimeout>;
    
    const intervallo1 = setInterval(() => setInstallProgress((prev) => prev < 200 ? prev + 10 : prev), 300);
    const timeout1 = setTimeout(() => {
      clearInterval(intervallo1);
      intervallo2 = setInterval(() => setInstallProgress((prev) => prev < 300 ? prev + 5 : prev), 300);
      timeout2 = setTimeout(() => clearInterval(intervallo2), 6000);
    }, 10000);
    
    return () => {
      clearInterval(intervallo1);
      clearInterval(intervallo2);
      clearTimeout(timeout1);
      clearTimeout(timeout2);
    };
  }, [androidHasAccepted, isInstalledOnAndroid]);

  const turnOffPopUpNca = async () => {
    await AsyncStorage.setItem("@tempPopUp", "false");
    setPopUpNca(false);
  }

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
      </Stack>
      <Modal
        animationType="slide"
        transparent
        visible={controlloPWA}
      >
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <Text style={[styles.modalText, { fontWeight: "bold" }]}>Devi utilizzare la web-app per smettere di visualizzare questo pop-up</Text>
            <br />
            {os === "ios" ? (
              <>
                <Text style={styles.modalText}><strong>ATTENZIONE: l'app è implementata per Safari e per Chrome: non è garantita la corretta installazione tramite altri browser, mentre il funzionamento è assicurato su tutti i dispositivi</strong><br />Per installare l'app, clicca sul tasto <strong>"Condividi"</strong> <Image source={require("@/assets/images/share-icon.svg")} style={styles.shareIcon} />, poi su <strong>"Aggiungi alla schermata Home"</strong> <Image source={require("@/assets/images/plus-square-icon.svg")} style={styles.plusSquareIcon} /> e infine su <strong>"Aggiungi"</strong></Text>
                <br />
                <Text style={styles.modalText}>Su Safari per iPhone, il tasto condividi si trova all'interno del <strong>Menù Pagina</strong> cliccando sull'apposito tasto, a sinistra della barra di ricerca di Safari</Text>
              </>
            ) : (
              <>
                <br />
                {!isInstalledOnAndroid && <Text style={styles.modalText}><strong>ATTENZIONE: l'app è implementata per Chrome: non è garantita la corretta installazione tramite altri browser, mentre il funzionamento è assicurato su tutti i dispositivi<br /><br />Per procedere all'installazione, utilizza il pulsante qui in basso</strong></Text>}
                <br />
                {!isInstalledOnAndroid ?
                  !isLoading ?
                    <Pressable style={styles.installButton} onPress={installPWA}>
                      <Text style={styles.installText}>Installa la web-app</Text>
                    </Pressable>
                  :
                    androidHasAccepted === "accepted" ?
                      <View style={styles.progressBarContainer}>
                        <View style={[styles.progressBar, {width: installProgress}]} />
                      </View>
                    :
                      <ActivityIndicator size="large" color="black" />
                :
                  <Text style={styles.modalText}><strong>L'app è stata installata sul tuo dispositivo: cercala nel cassetto app o nella schermata home!</strong></Text>
                }
                <br />
                <Text><strong>Problemi?</strong></Text>
                <br />
                <Text style={styles.modalText}>Se stai riscontrando problemi segui il procedimento seguente</Text>
                <br />
                <Text style={styles.modalText}>Sul browser, cerca il tasto <strong>"Installa"</strong> (di solito si trova nel menù con il tasto dei <strong>"tre puntini"</strong>), successivamente procedi all'installazione dell'app; fai attenzione a <strong>non</strong> creare una scorciatoia, ma assicurati di premere il tasto per l'<strong>installazione</strong></Text>
              </>
            )}
            <br />
            <Text style={styles.modalText}>Niente da fare? Ci abbiamo provato, <Pressable style={{outlineStyle: 'none', outlineWidth: 0} as any} focusable={false} accessible={false} onPress={() => setControlloPWA(false)}><u>clicca qui</u></Pressable>...</Text>
          </View>
        </View>
      </Modal>







      <Modal
        animationType="slide"
        transparent
        visible={popUpNca}
      >
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <Text style={[styles.modalText, { fontWeight: "bold", fontSize: 20 }]}>NOVITÀ IN ARRIVO!</Text>
            <br />
            <Text style={styles.modalText}><Text style={{ fontWeight: "bold" }}>È arrivata la modalità NCA</Text>: la trovi nelle impostazioni dell'app, già attivabile dopo aver attivato le notifiche.
              <br /><br />
              Attivando la modalità NCA, potrai ricevere 15 minuti prima dell'orario di entrata (per gli studenti le 07:45, per i docenti variabile),
              una notifica rigurdante l'aula in cui andare, la materia svolta (o insegnata) e il professore (o la classe)</Text>
              <br /><br />
              <Pressable onPress={() => setPopUpNca(false)}><Text style={{textDecorationLine: 'underline'}}>Clicca per chiudere il pop-up</Text></Pressable>
              <br /><br /><br />
              <Pressable onPress={() => turnOffPopUpNca()}><Text style={{textDecorationLine: 'underline', textAlign: 'center'}}>Clicca per chiudere il pop-up<br />e non mostrarlo mai più</Text></Pressable>
          </View>
        </View>
      </Modal>








      <View style={styles.footer}>
        <View style={styles.footerBar} />
        <Text style={styles.footerText}>Sviluppato da Leonardo Del Brusco</Text>
      </View>
      <Toast position="bottom" />
    </View>
  );
};

export default RootLayout;

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
    flex: 1,
    padding: 25,
    backgroundColor: 'white',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    justifyContent: "center"
  },
  modalText: {
    textAlign: 'center'
  },
  shareIcon: {
    width: 30,
    height: 30,
    position: "relative",
    top: 7
  },
  plusSquareIcon: {
    width: 20,
    height: 20,
    position: "relative",
    top: 5
  },
  pageMenuIcon: {
    width: 30,
    height: 30,
    position: "relative",
    top: 7
  },
  installButton: {
    backgroundColor: "papayawhip",
    width: 150,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    shadowColor: "black",
    shadowOffset: {
      width: 2,
      height: 2
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    borderWidth: 1
  },
  installText: {
    fontWeight: "bold"
  },
  footerText: {
    textAlign: "center"
  },
  footer: {
    height: 90,
    justifyContent: "center",
    alignItems: "center",
    gap: 15
  },
  footerBar: {
    height: 1,
    width: "90%",
    backgroundColor: "black"
  },
  progressBarContainer: {
    width: 350,
    height: 10,
    borderRadius: 10,
    backgroundColor: "lightgrey"
  },
  progressBar: {
    height: 10,
    borderRadius: 10,
    backgroundColor: "black"
  }
});