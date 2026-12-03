import { useRef, useState, useEffect } from "react";
import { useProductStore } from "../store/useProductStore";
import type {
  FeedbackMessage,
  Product,
  ProductFormValues,
} from "../types/product.types";

// Este hook personalizado reune la logica de la pantalla de productos para que
// el componente de pàgina pueda cnetrarse en dibujar la interfaz. Combina el estado compartido
// de zustand con estado local y manejadores de eventos

export const useProductsManager = () => {
  // Zustand devuelve aqui las propiedades y acciones del store. La paguna puede consumirlas desde este hook
  // sin tener que conocer directamente el store
  const {
    products,
    selectedProduct,
    isLoading,
    isMutating,
    fetchProducts,
    error,
    addProduct,
    updateProduct,
    deleteProduct,
    setSelectedProduct,
    clearError,
  } = useProductStore();

  //   El aviso solo pertenece a esta pantalla, asi que no hace falta guardarlo en estado global. null significa que no hay ningun mensaje
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  //   useRef conserva una referencia al elemento del formulario entre renderizados
  // No provoca un nuevo render cuando cambia, se usa para desplazar la vista hasta el
  const formContainerRef = useRef<HTMLDivElement | null>(null);
  // Al montar la pantalla, pedimos el catálogo al store. fetchProducts actualiza
  // allí los productos, el indicador de carga y los posibles errores; void deja
  // claro que este efecto no espera ni utiliza el valor de la promesa.
  // La dependencia hace que el efecto vuelva a ejecutarse si cambia la función.
  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  // La selección representa el modo de edición. Cuando aparece o cambia un
  // producto seleccionado, llevamos suavemente el formulario a la zona visible.
  // La comprobación de current evita intentar desplazarnos si el elemento aún
  // no está montado en el DOM.
  useEffect(() => {
    if (selectedProduct && formContainerRef.current) {
      formContainerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  });

  // Los avisos desaparecen automáticamente a los cuatro segundos. Si el mensaje
  // cambia antes, o la pantalla se desmonta, la función de limpieza cancela el
  // temporizador anterior para que no actualice un estado que ya no corresponde.
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  // El mismo formulario sirve para crear y editar. La selección determina cuál
  // operación del store se ejecuta; en ambos casos esperamos el resultado para
  // mostrar éxito solo si la operación terminó correctamente.
  // Devolvemos ese booleano al formulario para que pueda, por ejemplo, decidir
  // si limpia los campos. Si falla, el store conserva el error para la interfaz.
  const handleSaveProduct = async (
    values: ProductFormValues,
  ): Promise<boolean> => {
    setFeedback(null);
    if (selectedProduct) {
      const updated = await updateProduct(selectedProduct._id, values);
      if (updated) {
        setFeedback({
          type: "success",
          text: `Producto "${values.name}" actualizado correctamente`,
        });
      }
      return updated;
    }
    const created = await addProduct(values);
    if (created) {
      setFeedback({
        type: "success",
        text: `Producto "${values.name}" creado correctamente`,
      });
    }
    return created;
  };
  const handleEditProduct = (product: Product) => {
    setFeedback(null);
    setSelectedProduct(product);
  };

  const handleCancelEdit = () => {
    setSelectedProduct(null);
  };

  // La eliminación es una acción destructiva, así que pedimos confirmación antes
  // de llamar al store. Si se cancela, no se realiza ninguna petición.
  // El store elimina el producto y devuelve si la operación tuvo éxito.
  // Solo mostramos el aviso después de una eliminación confirmada por el store.
  const handleDeleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar "${product.name}"?`,
    );
    if (!confirmed) return;
    const deleted = await deleteProduct(product._id);
    if (deleted) {
      setFeedback({
        type: "success",
        text: `Producto "${product.name}" eliminado.`,
      });
    }
  };
  // Permite recuperarse de un error de carga: limpiamos el mensaje visible y
  // solicitamos de nuevo el catálogo. La petición no se espera desde el evento.
  const handleRetry = () => {
    clearError();
    void fetchProducts();
  };

  // Exponemos a la página los datos que debe representar y las acciones que puede
  // ofrecer al usuario. Así se mantiene la interfaz separada de la coordinación
  // de operaciones, confirmaciones, avisos y efectos secundarios.
  return {
    products,
    selectedProduct,
    isLoading,
    isMutating,
    error,
    feedback,
    formContainerRef,
    handleSaveProduct,
    handleEditProduct,
    handleCancelEdit,
    handleDeleteProduct,
    handleRetry,
    clearError,
    dismissFeedback: () => setFeedback(null),
  };
};
