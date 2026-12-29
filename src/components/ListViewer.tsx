import { View, Pressable, Text, Image, Modal, ScrollView, StyleSheet, PanResponder } from "react-native";
import { useState, useRef, useEffect } from "react";

interface Props {
  viewType: "c" | "d" | "a";
  object: Record<string, string[][][]>;
  selectedElement: string;
};

const giorni = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì"];

const oggi = new Date();
let n_giorno = oggi.getDay();
if (n_giorno === 6 || n_giorno === 0) {
  n_giorno = 0;
} else {
  n_giorno--;
}

const ListViewer = ({ viewType, object, selectedElement }: Props) => {
  const [n_giorno_selezionato, set_n_giorno_selezionato] = useState<number>(n_giorno);
  const [maxHour, setMaxHour] = useState<number>(8);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [caratteristiche, setCaratteristiche] = useState<string[]>([]);

  useEffect(() => {    
    const primoFind = object[selectedElement][n_giorno_selezionato].findIndex((ora) => ora.length === 0);
    setMaxHour((primoFind === -1 || viewType !== "c") ? 8 : primoFind);
  }, [n_giorno_selezionato, selectedElement]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (Math.abs(gestureState.dx) > Math.abs(gestureState.dy));
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 40) {
          set_n_giorno_selezionato((prev) => prev > 0 ? prev - 1 : 0);
        }
        if (gestureState.dx < -40) {
          set_n_giorno_selezionato((prev) => prev < 4 ? prev + 1 : 4);
        }
      }
    })
  ).current;

  const clickHandle = (caratteristiche: string[]): void => {
    setCaratteristiche(caratteristiche);
    setIsVisible(true);
  };

  /*
  MODIFICHE AL JSON
  Rimuovere "*" da tutte le aule che lo hanno
  Sistemare doppio spazio tra G2 e (S)
  */
  
  return (
    <View style={styles.container}>
      <View style={styles.controlBar}>
        <Pressable disabled={n_giorno_selezionato <= 0} style={styles.controls} onPress={() => set_n_giorno_selezionato((prev) => prev > 0 ? prev - 1 : 0)} ><Image style={[styles.freccia, {transform: [{ scaleX: -1 }]}, n_giorno_selezionato <= 0 && {opacity: 0.35}]} source={require("@/assets/images/freccia.png")} /></Pressable>
        <Text style={styles.titoloGiorno}>{giorni[n_giorno_selezionato]} {(oggi.getDay() - 1) === n_giorno_selezionato && "(Oggi)"}</Text>
        <Pressable disabled={n_giorno_selezionato >= 4} style={styles.controls} onPress={() => set_n_giorno_selezionato((prev) => prev < 4 ? prev + 1 : 4)} ><Image style={[styles.freccia, n_giorno_selezionato >= 4 && {opacity: 0.35}]} source={require("@/assets/images/freccia.png")} /></Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView} contentContainerStyle={styles.scrollViewContentContainer}>
        <View style={styles.orarioView}>
          <View>
            {[1, 2, 3, 4, 5, 6, 7].map((ora) => (
              ora <= maxHour && (
                <View style={[styles.cardContainer, (ora <= maxHour && ora !== 1) && {borderTopWidth: 1}]} key={`ora-${ora}`}>
                  <Text style={styles.hourText}>{ora}&ordf; ora</Text>
                </View>
              )
            ))}
          </View>
          <View style={{flex: 1}} {...panResponder.panHandlers}>
            {object[selectedElement][n_giorno_selezionato].map((ora, indice) => (
              (indice + 1) <= maxHour && (
                <Pressable onPress={() => ora.length > 0 && clickHandle(ora)} style={[styles.cardContainer, ora.length === 0 && {cursor: "auto"}, ((indice + 1) <= maxHour && indice !== 0) && {borderTopWidth: 1}]} key={`${giorni[n_giorno_selezionato].toLowerCase()}-${indice + 1}`}>
                  <View style={[styles.card]}>
                    <Text style={styles.shortText} numberOfLines={1} ellipsizeMode="tail">{ora[0] ?? "-"}</Text>
                    <Text style={styles.shortText} numberOfLines={1} ellipsizeMode="tail">{ora[1]}</Text>
                    <Text style={styles.shortText} numberOfLines={1} ellipsizeMode="tail">{ora[2]}</Text>
                  </View>
                  {
                    (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[0] !== "D") ? (
                      <View
                        style={[
                          styles.circle,
                          (ora[1]?.[0] === "A") && {backgroundColor: "#99ccff"},
                          (ora[1]?.[0] === "B") && {backgroundColor: "#ff8600"},
                          (ora[1]?.[0] === "C") && {backgroundColor: "#48b519"},
                          (ora[1]?.[0] === "D") && {backgroundColor: "#e82d2b"},
                          (ora[1]?.[0] === "E") && {backgroundColor: "#ffe83d"},
                          (ora[1]?.[0] === "F") && {backgroundColor: "#9faba7"},
                          (ora[1]?.[0] === "G") && {backgroundColor: "#e2c6f8"}
                        ]}
                      />
                    ) : (
                      <View style={{width: 30, height: 30, marginRight: "5%"}} />
                    )
                  }
                </Pressable>
              )
            ))}
          </View>
        </View>
      </ScrollView>

      <Modal
        animationType="slide"
        transparent
        visible={isVisible}
        onRequestClose={() => setIsVisible(false)}>
        <Pressable style={styles.centeredView} onPress={() => setIsVisible(false)}>
          <Pressable style={styles.modalView} onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalText, { fontWeight: "bold" }]}>RIEPILOGO DELL'ORA</Text>
            {{
              c: (
                <>
                  <Text style={styles.textCaratteristica}>MATERIA: {caratteristiche[0]}</Text>
                  <Text style={styles.textCaratteristica}>AULA: {caratteristiche[1]}</Text>
                  <Text style={styles.textCaratteristica}>PROFESSORE/I: {caratteristiche[2]}</Text>
                </>                  
              ),
              d: (
                <>
                  <Text style={styles.textCaratteristica}>MATERIA: {caratteristiche[0]}</Text>
                  <Text style={styles.textCaratteristica}>AULA: {caratteristiche[1]}</Text>
                  <Text style={styles.textCaratteristica}>CLASSE: {caratteristiche[2]}</Text>
                </>   
              ),
              a: (
                <>
                  <Text style={styles.textCaratteristica}>MATERIA: {caratteristiche[0]}</Text>
                  <Text style={styles.textCaratteristica}>CLASSE/I: {caratteristiche[1]}</Text>
                  <Text style={styles.textCaratteristica}>PROFESSORE/I: {caratteristiche[2]}</Text>
                </> 
              )
            }[viewType]}
            <Pressable style={styles.closePressable} onPress={() => setIsVisible(false)}><Text style={styles.closeText}>X</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
    width: "85%",
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  titoloGiorno: {
    fontWeight: "bold",
    fontSize: 28,
    textAlign: "center"
  },
  card: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 1.5,
    width: "100%",
    height: 70
  },
  cardContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: 70
  },
  hourText: {
    fontSize: 20
  },
  scrollView: {
    width: "100%",
    flexGrow: 0,
    flexShrink: 1
  },
  scrollViewContentContainer: {
    alignItems: "center",
    width: "100%"
  },
  orarioView: {
    flexDirection: "row",
    width: "100%"
  },
  shortText: {
    width: "70%",
    textAlign: "center"
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    cursor: "default"
  },
  modalView: {
    width: "95%",
    minHeight: "25%",
    padding: 25,
    backgroundColor: 'white',
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    justifyContent: "center",
    gap: 20,
    cursor: "default"
  },
  modalText: {
    textAlign: 'center'
  },
  closePressable: {
    backgroundColor: "papayawhip",
    width: 35,
    height: 35,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    position: "absolute",
    top: 15,
    right: 15
  },
  closeText: {
    fontWeight: "bold",
    fontSize: 20
  },
  textCaratteristica: {
    textAlign: "center"
  },
  circle: {
    borderRadius: "50%",
    width: 30,
    height: 30,
    marginRight: "5%",
    borderWidth: 2
  },
  controlBar: {
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between"
  },
  controls: {
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  freccia: {
    width: 40,
    height: 30
  }
});

export default ListViewer;