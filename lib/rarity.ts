// CS2 rarity colours, used for the glow and the rarity bar under every item. Safe on server and client.
const rarityColor: Record<string, string> = {
  "Mil-Spec": "#4b69ff",
  Restricted: "#8847ff",
  Classified: "#d32ce6",
  Covert: "#eb4b4b",
  Contraband: "#e4ae39",
  Extraordinary: "#f6d477",
  "★ Extraordinary": "#f6d477"
};

export function rarityHex(rarity: string) {
  return rarityColor[rarity] ?? "#9aa39a";
}
