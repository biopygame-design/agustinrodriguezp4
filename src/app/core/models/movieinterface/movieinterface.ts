export interface movieinterface {
  id: string;
  nombre: string;
  duracion: string;
  genero: string;
  formato?: string;
  idioma: string;
  subtitulos: string;
  portada: string;
  horarios?: string[];
  precio: number;
  clasificacion: string;
  fecha_estreno: string;
  es_preventa: boolean;
  precio_preventa: number;
  sinopsis: string;
  fecha_reestreno: string | null;
}