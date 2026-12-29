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
export interface JsonFinale {
  success: boolean;
  message: string;
  settimana: {
    start: number;
    end: number;
  };
  v: string;
  data: JsonOrario;
};