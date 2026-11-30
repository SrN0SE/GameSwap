import { computed, Injectable, signal } from '@angular/core';
import { INITIAL_INVENTORY, INITIAL_LISTINGS } from '../data/mock-listings.data';
import {
  AccentTheme,
  CartOrderItem,
  InventoryItem,
  ListingItem,
  ListingType,
  OrderKind,
  PlatformType,
  TradeProposal,
} from '../models/listing.model';

export type TypeFilter = 'Todos' | ListingType;
export type PlatformFilter = 'Todas' | PlatformType;

export interface NewListingInput {
  title: string;
  subtitle: string;
  category: string;
  platform: PlatformType;
  type: ListingType;
  price: number;
  sellerName: string;
  accentTheme: AccentTheme;
  acceptsTrade: boolean;
  imageUrl?: string;
}

@Injectable({
  providedIn: 'root',
})
export class GameSwapService {
  readonly listings = signal<ListingItem[]>(INITIAL_LISTINGS);
  readonly inventory = signal<InventoryItem[]>(INITIAL_INVENTORY);
  readonly proposals = signal<TradeProposal[]>([]);
  readonly cartItems = signal<CartOrderItem[]>([]);

  readonly selectedType = signal<TypeFilter>('Todos');
  readonly selectedPlatform = signal<PlatformFilter>('Todas');
  readonly searchQuery = signal<string>('');
  readonly feedbackMessage = signal<string | null>(null);

  readonly filteredListings = computed(() => {
    const typeFilter = this.selectedType();
    const platformFilter = this.selectedPlatform();
    const query = this.searchQuery().trim().toLowerCase();

    return this.listings().filter((item) => {
      const matchesType = typeFilter === 'Todos' || item.type === typeFilter;
      const matchesPlatform =
        platformFilter === 'Todas' || item.platform === platformFilter;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.subtitle.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.platform.toLowerCase().includes(query) ||
        item.sellerName.toLowerCase().includes(query);

      return matchesType && matchesPlatform && matchesQuery;
    });
  });

  readonly cartTotal = computed(() =>
    this.cartItems()
      .filter((item) => item.status !== 'Concluído')
      .reduce((acc, item) => acc + Number(item.price || 0), 0)
  );

  setTypeFilter(type: TypeFilter): void {
    this.selectedType.set(type);
  }

  setPlatformFilter(platform: PlatformFilter): void {
    this.selectedPlatform.set(platform);
  }

  setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }

  clearFeedback(): void {
    this.feedbackMessage.set(null);
  }

  addListing(input: NewListingInput): void {
    const newItem: ListingItem = {
      id: `lst-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      category: input.category.trim(),
      platform: input.platform,
      type: input.type,
      price: Math.max(0, Number(input.price) || 0),
      sellerName: input.sellerName.trim() || 'Você',
      rating: 5.0,
      tradesCount: 0,
      accentTheme: input.accentTheme,
      acceptsTrade: input.acceptsTrade || input.type === 'Troca',
      imageUrl: input.imageUrl?.trim() || undefined,
    };

    this.listings.update((current) => [newItem, ...current]);
    this.feedbackMessage.set(`Anúncio "${newItem.title}" publicado na vitrine.`);
  }

  publishInventoryItem(inv: InventoryItem, imageUrl?: string): void {
    const cleanedImage = imageUrl?.trim() || undefined;
    const alreadyListed = this.listings().some(
      (item) =>
        item.sellerName === 'Você' &&
        item.title.toLowerCase() === inv.title.toLowerCase() &&
        item.platform === inv.platform
    );

    if (alreadyListed) {
      if (cleanedImage) {
        this.listings.update((current) =>
          current.map((item) =>
            item.sellerName === 'Você' &&
            item.title.toLowerCase() === inv.title.toLowerCase() &&
            item.platform === inv.platform
              ? { ...item, imageUrl: cleanedImage }
              : item
          )
        );
        this.feedbackMessage.set(
          `Imagem atualizada no anúncio de "${inv.title}".`
        );
        return;
      }

      this.feedbackMessage.set(
        `"${inv.title}" já está anunciado na vitrine para troca.`
      );
      return;
    }

    const themeMap: Record<PlatformType, AccentTheme> = {
      PS5: 'collectible',
      PC: 'racing',
      Xbox: 'rpg',
      Nintendo: 'rpg',
      Colecionável: 'medal',
    };

    this.addListing({
      title: inv.title,
      subtitle: `${inv.platform} · ${inv.condition} · Disponível para troca`,
      category: inv.platform === 'Colecionável' ? 'Colecionável' : 'Jogo',
      platform: inv.platform,
      type: 'Troca',
      price: inv.estimatedValue,
      sellerName: 'Você',
      accentTheme: themeMap[inv.platform] ?? 'rpg',
      acceptsTrade: true,
      imageUrl: cleanedImage,
    });
  }

  submitTradeProposal(
    listing: ListingItem,
    inventoryId: string,
    extraCash: number,
    note: string
  ): void {
    const offered = this.inventory().find((item) => item.id === inventoryId);
    if (!offered) {
      return;
    }

    const proposal: TradeProposal = {
      id: `prop-${Date.now()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      offeredItem: offered,
      extraCash: Math.max(0, Number(extraCash) || 0),
      note: note.trim(),
      status: 'Match pendente',
    };

    this.proposals.update((current) => [proposal, ...current]);
    this.feedbackMessage.set(
      `Proposta de troca enviada para "${listing.title}" oferecendo "${offered.title}".`
    );
  }

  executeDirectTransaction(listing: ListingItem): void {
    const isSale = listing.type === 'Venda';
    const kind: OrderKind = isSale ? 'Compra' : 'Negociação';
    const status = isSale ? 'Compra iniciada' : 'Em negociação';
    const numericPrice = Number(listing.price) || 0;
    const formattedPrice = `R$ ${numericPrice.toFixed(2).replace('.', ',')}`;

    const newOrder: CartOrderItem = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listingId: listing.id,
      title: listing.title,
      platform: listing.platform,
      sellerName: listing.sellerName,
      price: numericPrice,
      kind,
      status,
    };

    this.cartItems.update((current) => [newOrder, ...current]);
    this.feedbackMessage.set(
      isSale
        ? `"${listing.title}" adicionado ao carrinho (${status} · ${formattedPrice}).`
        : `Negociação com ${listing.sellerName} sobre "${listing.title}" adicionada ao acompanhamento (${formattedPrice}).`
    );
  }

  completeCartItem(orderId: string): void {
    this.cartItems.update((current) =>
      current.map((item) =>
        item.id === orderId ? { ...item, status: 'Concluído' } : item
      )
    );
  }

  removeCartItem(orderId: string): void {
    this.cartItems.update((current) => current.filter((item) => item.id !== orderId));
  }
}