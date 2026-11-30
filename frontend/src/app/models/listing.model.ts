export type ListingType = 'Compra' | 'Venda' | 'Troca';

export type PlatformType = 'PC' | 'PS5' | 'Xbox' | 'Nintendo' | 'Colecionável';

export type AccentTheme = 'collectible' | 'racing' | 'medal' | 'rpg';

export type OrderKind = 'Compra' | 'Negociação';

export interface ListingItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  platform: PlatformType;
  type: ListingType;
  price: number;
  sellerName: string;
  rating: number;
  tradesCount: number;
  accentTheme: AccentTheme;
  acceptsTrade: boolean;
  imageUrl?: string;
}

export interface InventoryItem {
  id: string;
  title: string;
  platform: PlatformType;
  condition: string;
  estimatedValue: number;
}

export interface TradeProposal {
  id: string;
  listingId: string;
  listingTitle: string;
  offeredItem: InventoryItem;
  extraCash: number;
  note: string;
  status: 'Match pendente';
}

export interface CartOrderItem {
  id: string;
  listingId: string;
  title: string;
  platform: PlatformType;
  sellerName: string;
  price: number;
  kind: OrderKind;
  status: 'Compra iniciada' | 'Em negociação' | 'Concluído';
}