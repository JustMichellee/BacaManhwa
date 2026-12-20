import type { SourceAdapter, SourceLanguage } from "./types";
import { mangadexIdAdapter } from "./sources/mangadex";
import { komikuAdapter } from "./sources/komiku";
import { atsumaruAdapter } from "./sources/atsumaru";
import { weebcentralAdapter } from "./sources/weebcentral";
import { flamecomicsAdapter } from "./sources/flamecomics";

export class AdapterRegistry {
  private readonly adapters = new Map<string, SourceAdapter>();

  register(adapter: SourceAdapter): void {
    this.adapters.set(adapter.id, adapter);
  }

  get(id: string): SourceAdapter | undefined {
    return this.adapters.get(id);
  }

  list(language?: SourceLanguage): SourceAdapter[] {
    const all = Array.from(this.adapters.values());
    return language ? all.filter((a) => a.language === language) : all;
  }

  getAllowedImageHosts(): Set<string> {
    const hosts = new Set<string>();
    for (const adapter of this.adapters.values()) {
      for (const host of adapter.allowedImageHosts) {
        hosts.add(host.toLowerCase());
      }
    }
    return hosts;
  }
}

export const defaultRegistry = new AdapterRegistry();
defaultRegistry.register(mangadexIdAdapter);
defaultRegistry.register(komikuAdapter);
defaultRegistry.register(atsumaruAdapter);
defaultRegistry.register(weebcentralAdapter);
defaultRegistry.register(flamecomicsAdapter);
