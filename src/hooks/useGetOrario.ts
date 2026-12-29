import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState, useEffect } from "react";

type TabellaOrario = string[][][];
type MappaOrari = Record<string, TabellaOrario>;
interface JsonOrario {
  passwordStudente: string;
  passwordDocente: string;
  settimana: string;
  orario: {
    classe: MappaOrari;
    docente: MappaOrari;
    aula: MappaOrari;
  };
};
interface JsonFinale {
  success: boolean;
  message: string;
  settimana: {
    start: number;
    end: number;
  };
  data: JsonOrario;
};

const useGetOrario = () => {
  const [orario, setOrario] = useState<JsonFinale | undefined>(undefined);
  const [isLoadingOrario, setIsLoadingOrario] = useState<boolean>(true);
  useEffect(() => {
    const getJson = async (): Promise<void> => {
      try {
        const jsonTemp = await AsyncStorage.getItem("@json_orario");
        if (jsonTemp) {
          const jsonParsed = JSON.parse(jsonTemp);
          setOrario(jsonParsed);
        }
      } catch (error) {
        console.error("[useGetOrario] ->", error);
        await AsyncStorage.removeItem("@json_orario");
      } finally {
        setIsLoadingOrario(false);
      }
    };
    getJson();
  }, []);

  return {orario, isLoadingOrario};
};

export default useGetOrario;