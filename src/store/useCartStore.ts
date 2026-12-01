import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { CartItem, Product } from '@/types';

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  addItem: (product: Product) => void;
  addItemSilent: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      
      addItem: (product: Product) => {
        // Ensure image is always a string URL
        const normalizedProduct = {
          ...product,
          image: typeof product.image === 'string' ? product.image : (product.image as any)?.url || '/wasplek-icon-180.png',
        };
        const items = get().items;
        const existingItem = items.find(item => item.product.id === normalizedProduct.id);
        
        if (existingItem) {
          // Refresh price/image van bestaand item zodat oude (gepersisteerde) prijzen worden overschreven
          set({
            items: items.map(item =>
              item.product.id === normalizedProduct.id
                ? {
                    ...item,
                    quantity: item.quantity + 1,
                    product: {
                      ...item.product,
                      price: normalizedProduct.price,
                      compareAtPrice: normalizedProduct.compareAtPrice,
                      image: normalizedProduct.image,
                      name: normalizedProduct.name,
                    },
                  }
                : item
            ),
            isOpen: true
          });
        } else {
          set({ 
            items: [...items, { product: normalizedProduct, quantity: 1 }],
            isOpen: true
          });
        }
      },

      addItemSilent: (product: Product) => {
        // Ensure image is always a string URL
        const normalizedProduct = {
          ...product,
          image: typeof product.image === 'string' ? product.image : (product.image as any)?.url || '/wasplek-icon-180.png',
        };
        const items = get().items;
        const existingItem = items.find(item => item.product.id === normalizedProduct.id);
        
        if (existingItem) {
          // Refresh price/image van bestaand item zodat oude (gepersisteerde) prijzen worden overschreven
          set({
            items: items.map(item =>
              item.product.id === normalizedProduct.id
                ? {
                    ...item,
                    quantity: item.quantity + 1,
                    product: {
                      ...item.product,
                      price: normalizedProduct.price,
                      compareAtPrice: normalizedProduct.compareAtPrice,
                      image: normalizedProduct.image,
                      name: normalizedProduct.name,
                    },
                  }
                : item
            )
          });
        } else {
          set({ 
            items: [...items, { product: normalizedProduct, quantity: 1 }]
          });
        }
      },
      
      removeItem: (productId: string) => {
        set({
          items: get().items.filter(item => item.product.id !== productId)
        });
      },
      
      updateQuantity: (productId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        
        set({
          items: get().items.map(item =>
            item.product.id === productId
              ? { ...item, quantity }
              : item
          )
        });
      },
      
      clearCart: () => {
        set({ items: [] });
      },
      
      toggleCart: () => {
        set({ isOpen: !get().isOpen });
      },
      
      openCart: () => {
        set({ isOpen: true });
      },
      
      closeCart: () => {
        set({ isOpen: false });
      },
      
      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },
      
      getTotalPrice: () => {
        return get().items.reduce((total, item) => total + (item.product.price * item.quantity), 0);
      }
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items })
    }
  )
);