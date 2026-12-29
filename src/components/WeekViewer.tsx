import { View, Pressable, Text, Modal, ScrollView, StyleSheet } from "react-native";
import { useState, useEffect } from "react";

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
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [caratteristiche, setCaratteristiche] = useState<string[]>([]);
  const [hadSevenHours, setHadSevenHour] = useState<boolean>(true);

  useEffect(() => {    
    if (viewType === "c") {
      let count: number = 0;
      for (let i: number = 0; i < object[selectedElement].length; i++) {
        if (object[selectedElement][i][6].length === 0) count++;
      }
      setHadSevenHour(count === 5 ? false : true)
    }
  }, [selectedElement]);

  const clickHandle = (caratteristiche: string[]): void => {
    setCaratteristiche(caratteristiche);
    setIsVisible(true);
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView} contentContainerStyle={styles.scrollViewContentContainer}>
        <View style={styles.orarioView}>
          <View style={{flex: 0.7}}>
            {["", 1, 2, 3, 4, 5, 6, 7].map((ora, index) => {
              if (!hadSevenHours && ora === 7) return null;
      
              return (
                <Pressable
                  style={[
                    styles.card,
                    {cursor: "auto", borderColor: "grey", borderWidth: 1},
                    (index === 0) && {borderTopLeftRadius: 18},
                    (hadSevenHours ? index === 7 : index === 6) && {borderBottomLeftRadius: 18}
                  ]} key={`${giorni[n_giorno].toLowerCase()}-${index + 1}`}>
                  <Text style={[styles.shortText, {fontWeight: "bold"}, {fontSize: 18}]}>{ora}</Text>
                </Pressable>
              );
            })}
          </View>
          {object[selectedElement].map((giorno, colIndex) => (
            <View style={{flex: 1}} key={colIndex === 0 ? "ore" : giorni[colIndex].toLowerCase()}>
              <View style={[
                styles.card,
                colIndex === 4 && {borderTopRightRadius: 18},
                colIndex === n_giorno ? {borderColor: "black", borderWidth: 2} : {borderColor: "grey", borderWidth: 1}
              ]}>
                <Text style={{fontWeight: "bold", fontSize: 22}}>{giorni[colIndex].toUpperCase().slice(0, 3)}</Text>
              </View>
              {giorno.map((ora, rowIndex) => {
                if (!hadSevenHours && rowIndex === 6) return null;
              
                return (
                  <Pressable
                    onPress={() => ora.length > 0 && clickHandle(ora)}
                    style={[
                      styles.card,
                      ora.length === 0 && {cursor: "auto"},
                      (colIndex === 4 && (hadSevenHours ? rowIndex === 6 : rowIndex === 5)) && {borderBottomRightRadius: 18},
                      colIndex === n_giorno ? {borderColor: "black", borderWidth: 2} : {borderColor: "grey", borderWidth: 1},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "A") && {backgroundColor: "#99ccff"},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "B") && {backgroundColor: "#ff8600"},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "C") && {backgroundColor: "#48b519"},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "D") && {backgroundColor: "#e82d2b"},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "E") && {backgroundColor: "#ffe83d"},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "F") && {backgroundColor: "#9faba7"},
                      (viewType !== "a" && (ora[1]?.[4] === "L" || ora[1]?.[4] === "S") && ora[1]?.[0] === "G") && {backgroundColor: "#e2c6f8"}
                    ]} key={`${giorni[colIndex].toLowerCase()}-${rowIndex + 1}`}>
                    <Text style={[styles.shortText, {fontWeight: "bold"}, {fontSize: 18}]}>{ora[0]?.trim().slice(0, 3) ?? "-"}</Text>
                    <Text style={[styles.shortText, {fontSize: 15}]}>{ora[0]?.trim() !== "D" && ora[1]?.trim()}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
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
    width: "90%",
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  titoloGiorno: {
    fontWeight: "bold",
    fontSize: 30,
    textAlign: "center"
  },
  card: {
    alignItems: "center",
    justifyContent: "center",
    gap: 1.5,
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
    width: "100%",
    backgroundColor: "white",
    borderRadius: 18
  },
  picker: {
    height: 50,
    borderRadius: 15,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "bold",
    backgroundColor: "#272727",
    color: "white",
    cursor: "pointer"
  },
  shortText: {
    width: "80%",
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
  }
});

export default ListViewer;