import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AccentTheme,
  InventoryItem,
  ListingItem,
  ListingType,
  PlatformType,
} from './models/listing.model';
import {
  GameSwapService,
  NewListingInput,
  PlatformFilter,
  TypeFilter,
} from './services/gameswap.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  readonly swapService = inject(GameSwapService);

  readonly typeFilters: TypeFilter[] = ['Todos', 'Compra', 'Venda', 'Troca'];
  readonly platformFilters: PlatformFilter[] = [
    'Todas',
    'PS5',
    'PC',
    'Xbox',
    'Nintendo',
    'Colecionável',
  ];
  readonly listingTypes: ListingType[] = ['Troca', 'Venda', 'Compra'];
  readonly platforms: PlatformType[] = [
    'PS5',
    'PC',
    'Xbox',
    'Nintendo',
    'Colecionável',
  ];
  readonly themes: { value: AccentTheme; label: string }[] = [
    { value: 'collectible', label: 'Cristal / Edição Especial' },
    { value: 'racing', label: 'Velocidade / Neon' },
    { value: 'medal', label: 'Medalha / Dourado' },
    { value: 'rpg', label: 'RPG / Esmeralda' },
  ];
  readonly presetImages: { label: string; path: string }[] = [
    { label: 'Sem imagem', path: '' },
    { label: 'Cristais', path: '/imagens/cristais-reino.jpeg' },
    { label: 'Corrida', path: '/imagens/velocidade-fantasma.jpeg' },
    { label: 'Medalha', path: '/imagens/medalha-ouro.jpeg' },
    { label: 'Lâminas', path: '/imagens/laminas-crepusculo.jpeg' },
    { label: 'Portátil', path: '/imagens/portatil-neon.jpeg' },
    { label: 'Amuleto', path: '/imagens/amuleto-dragao.jpeg' },
    { label: 'Capacete', path: '/imagens/protocolo-cibersombra.jpeg' },
    { label: 'Controle', path: '/imagens/controle-carbono.jpeg' },
    { label: 'Grimório', path: '/imagens/grimorio-runas.jpeg' },
  ];

  readonly tradeModalListing = signal<ListingItem | null>(null);
  readonly showCreateForm = signal<boolean>(false);
  readonly brokenImages = signal<Record<string, boolean>>({});
  readonly preparingInventoryItem = signal<InventoryItem | null>(null);

  selectedInventoryId = '';
  extraCash = 0;
  proposalNote = '';
  inventoryPublishImageUrl = '';

  newListing: NewListingInput = {
    title: '',
    subtitle: '',
    category: 'RPG',
    platform: 'PS5',
    type: 'Troca',
    price: 150,
    sellerName: 'Você',
    accentTheme: 'rpg',
    acceptsTrade: true,
    imageUrl: '',
  };

  constructor() {
    const firstInv = this.swapService.inventory()[0];
    if (firstInv) {
      this.selectedInventoryId = firstInv.id;
    }
  }

  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.swapService.setSearchQuery(input?.value ?? '');
  }

  onImageError(listingId: string): void {
    this.brokenImages.update((current) => ({ ...current, [listingId]: true }));
  }

  hasValidImage(item: ListingItem): boolean {
    return Boolean(item.imageUrl) && !this.brokenImages()[item.id];
  }

  onFileSelected(event: Event, target: 'listing' | 'inventory'): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'inventory') {
          this.inventoryPublishImageUrl = reader.result;
        } else {
          this.newListing.imageUrl = reader.result;
        }
      }
    };
    reader.readAsDataURL(file);
  }

  startInventoryPublish(inv: InventoryItem): void {
    this.preparingInventoryItem.set(inv);
    this.inventoryPublishImageUrl = '';
  }

  cancelInventoryPublish(): void {
    this.preparingInventoryItem.set(null);
    this.inventoryPublishImageUrl = '';
  }

  confirmInventoryPublish(): void {
    const inv = this.preparingInventoryItem();
    if (!inv) {
      return;
    }
    this.swapService.publishInventoryItem(inv, this.inventoryPublishImageUrl);
    this.cancelInventoryPublish();
  }

  openTradeModal(listing: ListingItem): void {
    this.tradeModalListing.set(listing);
    this.extraCash = 0;
    this.proposalNote = '';
    const firstInv = this.swapService.inventory()[0];
    if (firstInv && !this.selectedInventoryId) {
      this.selectedInventoryId = firstInv.id;
    }
  }

  closeTradeModal(): void {
    this.tradeModalListing.set(null);
  }

  confirmTradeProposal(): void {
    const listing = this.tradeModalListing();
    if (!listing || !this.selectedInventoryId) {
      return;
    }
    this.swapService.submitTradeProposal(
      listing,
      this.selectedInventoryId,
      this.extraCash,
      this.proposalNote
    );
    this.closeTradeModal();
  }

  handleDirectAction(listing: ListingItem): void {
    this.swapService.executeDirectTransaction(listing);
  }

  toggleCreateForm(): void {
    this.showCreateForm.update((v: boolean) => !v);
  }

  createListing(): void {
    if (!this.newListing.title.trim()) {
      return;
    }

    const subtitle =
      this.newListing.subtitle.trim() ||
      `${this.newListing.category} · ${this.newListing.platform} · Disponível no GameSwap`;

    this.swapService.addListing({
      ...this.newListing,
      subtitle,
      acceptsTrade:
        this.newListing.type === 'Troca' || this.newListing.acceptsTrade,
    });

    this.newListing = {
      title: '',
      subtitle: '',
      category: 'RPG',
      platform: 'PS5',
      type: 'Troca',
      price: 150,
      sellerName: 'Você',
      accentTheme: 'rpg',
      acceptsTrade: true,
      imageUrl: '',
    };
    this.showCreateForm.set(false);
  }

  formatCurrency(value: number): string {
    return `R$ ${value.toFixed(2).replace('.', ',')}`;
  }
}