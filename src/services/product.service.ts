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

// Capa de acceso a a la API: cada metodo representa una operacion del CRUD
export const productService = {
  // GET: Acepta tanto una lista directa como una respuesta envuelta

  async getAll(): Promise<Product[]> {
    const response = await fetch(API_PRODUCTS_URL);
    const raw = await handleResponse<Product[] | ApiResponseWrapper<Product[]>>(
      response,
    );
    if (Array.isArray(raw)) return raw;
    return raw.data ?? raw.products ?? [];
  },

  // Post: convierte los datos del fomrulario en JSON y devuelve el producto creado
  async create(payload: ProductFormValues): Promise<Product> {
    const response = await fetch(API_PRODUCTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const raw = await handleResponse<Product | ApiResponseWrapper<Product>>(
      response,
    );
    if ("_id" in raw) return raw;
    return (raw.data ?? raw.product) as Product;
  },
  //PUT: Envia los nuevos datos a la url del proudcto identificado por id.
  async update(id: string, payload: ProductFormValues): Promise<Product> {
    const response = await fetch(`${API_PRODUCTS_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const raw = await handleResponse<Product | ApiResponseWrapper<Product>>(
      response,
    );
    if ("_id" in raw) return raw;
    return (raw.data ?? raw.product) as Product;
  },
  // Delete: solo comprueba el estado HTTP, sin esperar un cuerpo de respuesta
  async remove(id: string): Promise<void> {
    const response = await fetch(`${API_PRODUCTS_URL}/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new Error(
        `No se pudo eliminar el producto (Error ${response.status})`,
      );
    }
  },
};
