import { create } from "zustand";
import { productService } from "../services/product.service";
import type { ProductStore } from "../types/product.types";

// Como una exepcion puede ser de cualquier tipo, primero comprobamos que es
// antes de acceder a su mensaje y mostrarlo en la interfaz

const getErrorMessage = (error: unknown): string => {
  if (error instanceof TypeError) {
    return "Error de conexion. Verifica tu acceso a internet o el estado de la API";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Ocurrio un error inesperado al comunicarse con el servidor";
};

// Zustand conserva un estado compartido, set actualiza propiedades indicadas y notifica a los componentes suscritos sin reemplazar el estado actual
export const useProductStore = create<ProductStore>()((set) => ({
  products: [],
  selectedProduct: null,
  isLoading: false,
  isMutating: false,
  error: null,

  // Durante la lectura se muestra el indicador de carga y se limpia el error
  fetchProducts: async () => {
    set({ isLoading: true, error: null });
    try {
      const products = await productService.getAll();
      set({ products, isLoading: false });
    } catch (error: unknown) {
      set({ error: getErrorMessage(error), isLoading: false });
    }
  },

  //   Las mutaciones bloquean las acciones de escritura mientras esperan a la api
  // Al crear, añadimos el resultado al principio sin modificar el array anterior
  addProduct: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const created = await productService.create(payload);
      set((state) => ({
        products: [created, ...state.products],
        isMutating: false,
      }));
      return true;
    } catch (error: unknown) {
      set({ error: getErrorMessage(error), isMutating: false });
      return false;
    }
  },

  //   map crea uina lista nueva y sustituye solo el producto con el id editado
  // Tras guardar correctamente, se sale del modo edicion
  updateProduct: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const updated = await productService.update(id, payload);
      set((state) => ({
        products: state.products.map((item) =>
          item._id === id ? updated : item,
        ),
        selectedProduct: null,
        isMutating: false,
      }));
      return true;
    } catch (error: unknown) {
      set({ error: getErrorMessage(error), isMutating: false });
      return false;
    }
  },

  //   Filter conserva los demas priductos, si el eliminado estaba seleccionado, tambien se limpia la seleccion
  // para que el formulario deje de editarlo
  deleteProduct: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await productService.remove(id);
      set((state) => ({
        products: state.products.filter((item) => item._id !== id),
        selectedProduct:
          state.selectedProduct?._id === id ? null : state.selectedProduct,
        isMutating: false,
      }));
      return true;
    } catch (error: unknown) {
      set({ error: getErrorMessage(error), isMutating: false });
      return false;
    }
  },

  setSelectedProduct: (product) =>
    set({ selectedProduct: product, error: null }),
  clearError: () => set({ error: null }),
}));
