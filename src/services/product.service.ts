import { API_PRODUCTS_URL } from "../data/productFormConfig";
import type { Product, ProductFormValues } from "../types/product.types";

// Algunas respuestas envuelven el resultado en data, product o products.
// El generico T permite reutilizar la misma estructura para o uno o varios productos
interface ApiResponseWrapper<T> {
  data?: T;
  product?: T;
  products?: T;
  message?: T;
}

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    let serverMessage = `Error HTTP ${response.status}: No se puedo completar la operacion`;
    try {
      const errorData = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (errorData.message || errorData.error) {
        serverMessage = errorData.message ?? errorData.error ?? serverMessage;
      }
    } catch {
      // Si el servidor no devuelve el json en el error, matenemos el mensaje por defecto
    }
    throw new Error(serverMessage);
  }
  return (await response.json()) as T;
};
