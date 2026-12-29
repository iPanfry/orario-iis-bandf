import { View, Pressable, Image, StyleSheet } from "react-native";
import { Picker } from '@expo/ui/community/picker';
import { useState, useEffect } from "react";
import ListViewer from "@/components/ListViewer";
import WeekViewer from "@/components/WeekViewer";
import AsyncStorage from '@react-native-async-storage/async-storage';
import useGetOrario from "@/hooks/useGetOrario";

interface Props {
  viewType: "c" | "d" | "a";
};

const OrarioView = ({ viewType }: Props) => {
  const tipoView: "classe" | "docente" | "aula" = viewType === "c" ? "classe" : (viewType === "d" ? "docente" : "aula");
  
  const {orario, isLoadingOrario} = useGetOrario();
  const object = orario?.data?.orario?.[tipoView] ?? {};
  const list = viewType === "c" ? Object.keys(object).toReversed() : Object.keys(object);
  
  const [mode, setMode] = useState<string>("list");
  const [selectedElement, setSelectedElement] = useState<string>("");

  useEffect(() => {
    const getMode = async () => {
      try {
        const tempMode: string | null = await AsyncStorage.getItem("@mode");
        if (tempMode === "grid") setMode(tempMode);
      } catch (error) {
        console.log("[getMode] ->", error);
      }
    };

    getMode();
  }, []);

  useEffect(() => {
    const getSavedSelectedElement = async (): Promise<void> => {
      let el: string | null = null;
      if (viewType === "c") el = await AsyncStorage.getItem("@selected_class");
      else if (viewType === "d") el = await AsyncStorage.getItem("@selected_teacher");
      else el = await AsyncStorage.getItem("@selected_classroom");
      if (el) setSelectedElement(el);
      else setSelectedElement(list[0]);
    };
    getSavedSelectedElement();
  }, [isLoadingOrario]);

  if (object[selectedElement] !== undefined) return (
    <View style={styles.container}>
      <View style={styles.mainView}>
        <View style={styles.changer}>
          <Pressable onPress={mode === "grid" ? () => setMode("list") : null} style={StyleSheet.flatten([styles.schedaChanger, {borderTopLeftRadius: 15, borderBottomLeftRadius: 15, borderRightWidth: 1}, mode === "list" && {backgroundColor: "rgba(255, 255, 255, 0.8)"}])}><Image source={require("@/assets/images/list.png")} style={styles.img} /></Pressable>
          <Pressable onPress={mode === "list" ? () => setMode("grid") : null} style={StyleSheet.flatten([styles.schedaChanger, {borderLeftWidth: 1, borderTopRightRadius: 15, borderBottomRightRadius: 15}, mode === "grid" && {backgroundColor: "rgba(255, 255, 255, 0.8)"}])}><Image source={require("@/assets/images/grid.png")} style={styles.img} /></Pressable>
        </View>
        <Picker style={StyleSheet.flatten([styles.picker, viewType === "d" ? {width: 200} : {width: 100}])} selectedValue={selectedElement} onValueChange={setSelectedElement} >
          {list.map((element) => (
            <Picker.Item key={element} label={element} value={element} />
          ))}
        </Picker>
      </View>
      {mode === "list" ? <ListViewer viewType={viewType} object={object} selectedElement={selectedElement} /> : <WeekViewer viewType={viewType} object={object} selectedElement={selectedElement} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 20,
    width: "100%",
    marginTop: 100,
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  mainView: {
    flexDirection: "row",
    gap: 30,
    justifyContent: "center",
    alignItems: "center"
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

export default OrarioView;