import { Colors } from "@/constants/Colors";
import { Text, View, StyleSheet } from "react-native";

const notFound = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.oldStatusCode}>QUESTO NON È UN SEMPLICE 404</Text>
      <Text style={styles.newStatusCode}>67</Text>
      <Text style={styles.errorMessage}>Questa pagina non è stata trovata sul server</Text>
      <Text style={styles.errorMessage}>Hai inserito 67 vero? Geniale. Oppure hai cercato qualcosa che non esiste...</Text>
    </View>
  );
};

export default notFound;

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 20
  },
  newStatusCode: {
    width: "90%",
    fontWeight: "bold",
    fontSize: 100,
    textAlign: "center"
  },
  errorMessage: {
    width: "90%",
    fontWeight: "bold",
    fontSize: 30,
    textAlign: "center"
  },
  oldStatusCode: {
    width: "90%",
    fontWeight: "bold",
    fontSize: 30,
    textAlign: "center"
  }
});