import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/Colors";
import OrarioView from "@/components/OrarioView";

export default function Docenti() {
  return (
    <SafeAreaView style={styles.container}>
      <OrarioView viewType="d" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background
  },
  pickerView: {
    maxHeight: 100
  }
});